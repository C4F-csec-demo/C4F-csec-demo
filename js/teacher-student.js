// Teacher page view: one student's progress (teacher.html#class/12/student/<student id>)
// Opened by clicking a student's name on the class page.
// Shows which challenges they solved, how many tries each took, how long
// they took, how that compares to the rest of the class, and what they're stuck on.
//
// "Time to solve" is from when they first opened the challenge page to when
// they got it right. Tracking started on 20 Dec 2026, so older solves have
// no attempts or time.

import { callDb } from './supabase.js';
import { esc, tip, formatDay } from './ui.js';
import { pageType, pageTitle } from './teacher-curriculum.js';

// 45 becomes "45s", 200 becomes "3m 20s", 4000 becomes "1h 6m", 200000 becomes "2d 7h"
export function formatDuration(totalSeconds) {
    if (totalSeconds === null || totalSeconds === undefined || isNaN(totalSeconds)) {
        return '-';
    }
    const s = Math.round(Number(totalSeconds));
    if (s < 60) {
        return s + 's';
    }
    const minutes = Math.floor(s / 60);
    if (minutes < 60) {
        return minutes + 'm ' + (s % 60) + 's';
    }
    const hours = Math.floor(minutes / 60);
    if (hours < 24) {
        return hours + 'h ' + (minutes % 60) + 'm';
    }
    return Math.floor(hours / 24) + 'd ' + (hours % 24) + 'h';
}

// "Sun 20 Dec, 3:15 pm"
function formatWhen(iso) {
    if (!iso) {
        return '-';
    }
    return new Date(iso).toLocaleString('en-AU', {
        weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'
    });
}

function average(numbers) {
    if (!numbers.length) {
        return null;
    }
    let total = 0;
    numbers.forEach(function (n) { total += Number(n); });
    return total / numbers.length;
}

function latest(dates) {
    const real = dates.filter(function (d) { return d; });
    if (!real.length) {
        return null;
    }
    real.sort();
    return real[real.length - 1];
}

// Where the student is up to on one challenge
function status(row) {
    if (row.solved_at) {
        return 'solved';
    }
    if (Number(row.attempts) > 0 || row.opened_at) {
        return 'trying';
    }
    return 'not-started';
}

// Solved before tracking started, so there's no attempts or time to show
function isOldSolve(row) {
    return row.solved_at && Number(row.attempts) === 0;
}

function statusPill(row) {
    const s = status(row);
    if (s === 'solved') {
        return '<span class="pill green">Solved</span>';
    }
    if (s === 'trying') {
        return Number(row.attempts) > 0
            ? '<span class="pill yellow">Still trying</span>'
            : '<span class="pill yellow">Opened, no answers yet</span>';
    }
    return '<span class="pill">Not started</span>';
}

// The page title from the curriculum (with its Teacher demo / Advanced label), or the challenge's own name
function challengeName(row) {
    const lesson = { title: row.page_title || row.challenge_title };
    let tag = '';
    if (pageType(lesson) === 'demo') {
        tag = ' <span class="pill pink">Teacher demo</span>';
    } else if (pageType(lesson) === 'adv') {
        tag = ' <span class="pill blue">Advanced</span>';
    }
    const where = row.num ? 'Lesson ' + esc(row.num) + ' &middot; ' : '';
    const notAssigned = row.unlocked_on ? '' : ' <span class="pill">Not assigned to this class</span>';
    return '<b>' + esc(pageTitle(lesson)) + '</b>' + tag + notAssigned +
        '<br><span class="hint small-print">' + where +
        '<a href="challenges/' + esc(row.slug) + '.html" target="_blank" rel="noopener">' + esc(row.slug) + '</a></span>';
}

function wrongAnswers(row) {
    const wrong = row.wrong_answers || [];
    if (!wrong.length) {
        return isOldSolve(row) ? '-' : '<span class="hint">None</span>';
    }
    const extra = Number(row.attempts) - (row.solved_at ? 1 : 0) - wrong.length;
    return '<details class="wrong"><summary>' + wrong.length + (extra > 0 ? '+' : '') + ' wrong</summary><ul>' +
        wrong.map(function (w) {
            return '<li><code>' + esc(w.answer) + '</code> <span class="hint small-print">' + esc(formatWhen(w.at)) + '</span></li>';
        }).join('') +
        (extra > 0 ? '<li class="hint">and ' + extra + ' older</li>' : '') +
        '</ul></details>';
}

// Faster or slower than the class average, e.g. "40% faster"
function comparedToClass(seconds, classSeconds) {
    if (!seconds || !classSeconds) {
        return '';
    }
    const ratio = seconds / classSeconds;
    if (ratio < 0.9) {
        return ' <span class="pill green">' + Math.round((1 - ratio) * 100) + '% faster</span>';
    }
    if (ratio > 1.1) {
        return ' <span class="pill yellow">' + Math.round((ratio - 1) * 100) + '% slower</span>';
    }
    return ' <span class="pill">About average</span>';
}

function statTile(label, value, detail, help) {
    return '<div class="stat"><div class="stat-label">' + label + (help ? ' ' + tip(help) : '') + '</div>' +
        '<div class="stat-value">' + value + '</div>' +
        (detail ? '<div class="stat-detail">' + detail + '</div>' : '') + '</div>';
}

function summary(data) {
    const rows = data.challenges;
    const assigned = rows.filter(function (r) { return r.unlocked_on; });
    const solved = rows.filter(function (r) { return r.solved_at; });
    const tracked = solved.filter(function (r) { return !isOldSolve(r); });
    const timed = tracked.filter(function (r) { return r.seconds !== null; });
    const firstTry = tracked.filter(function (r) { return Number(r.attempts) === 1; });
    const stuck = rows.filter(function (r) { return status(r) === 'trying'; });
    const assignedSolved = assigned.filter(function (r) { return r.solved_at; });

    const avgTime = average(timed.map(function (r) { return r.seconds; }));
    // Class average on the SAME challenges this student was timed on, so it's a fair comparison
    const classTimes = timed.filter(function (r) { return r.class_avg_seconds !== null; });
    const classAvg = average(classTimes.map(function (r) { return r.class_avg_seconds; }));
    const avgAttempts = average(tracked.map(function (r) { return r.attempts; }));
    const totalAttempts = rows.reduce(function (sum, r) { return sum + Number(r.attempts); }, 0);
    const lastActive = latest(rows.map(function (r) {
        return latest([r.last_attempt_at, r.opened_at, r.solved_at]);
    }));

    const extraSolved = solved.length - assignedSolved.length;

    return '<div class="stat-grid">' +
        statTile('Solved', assignedSolved.length + ' <small>of ' + assigned.length + '</small>',
            extraSolved > 0 ? '+ ' + extraSolved + ' not assigned to this class' : 'challenges assigned so far',
            'Challenges assigned to this class that have unlocked, and how many of them this student has solved.') +
        statTile('Average time to solve', formatDuration(avgTime),
            classAvg ? 'Class: ' + formatDuration(classAvg) + comparedToClass(avgTime, classAvg) : (timed.length ? '' : 'Nothing timed yet'),
            'From first opening the challenge page to getting it right. Breaks count too, so a challenge left overnight looks slow. The class figure is the class average on the same challenges.') +
        statTile('Average tries per solve', avgAttempts === null ? '-' : (Math.round(avgAttempts * 10) / 10),
            tracked.length ? firstTry.length + ' of ' + tracked.length + ' solved first try' : '',
            'How many answers they typed before getting it right, including the right one. 1 means first try.') +
        statTile('Still working on', stuck.length,
            stuck.length ? 'opened or tried, not solved yet' : 'nothing',
            'Challenges they have opened or answered but not solved yet.') +
        statTile('Total answers typed', totalAttempts, '', 'Every answer they have checked in normal lessons (not Live CTFs).') +
        statTile('Last active', lastActive ? '<span class="stat-text">' + esc(formatWhen(lastActive)) + '</span>' : '-', '',
            'The last time they opened a challenge page or checked an answer.') +
        '</div>';
}

// Challenges they've tried but not solved, the ones a teacher might want to help with
function stuckSection(rows) {
    const stuck = rows.filter(function (r) { return status(r) === 'trying'; });
    if (!stuck.length) {
        return '';
    }
    return '<section class="card"><h2>Might need help ' + tip('Challenges they have opened or answered but not solved yet, most tries first.') + '</h2>' +
        '<table><tr><th>Challenge</th><th>Tries</th><th>Opened</th><th>Last wrong answer</th></tr>' +
        stuck.slice().sort(function (a, b) { return Number(b.attempts) - Number(a.attempts); }).map(function (r) {
            const lastWrong = r.wrong_answers && r.wrong_answers.length ? '<code>' + esc(r.wrong_answers[0].answer) + '</code>' : '<span class="hint">None yet</span>';
            return '<tr><td>' + challengeName(r) + '</td><td>' + esc(r.attempts) + '</td>' +
                '<td>' + esc(formatWhen(r.opened_at)) + '</td><td>' + lastWrong + '</td></tr>';
        }).join('') + '</table></section>';
}

function challengeTable(data) {
    const rows = data.challenges;
    if (!rows.length) {
        return '<section class="card"><h2>Challenges</h2><p class="hint">No challenges have unlocked for this class yet, and this student hasn\'t opened any.</p></section>';
    }
    const body = rows.map(function (r) {
        const oldSolve = isOldSolve(r);
        const notStarted = status(r) === 'not-started';
        const attempts = oldSolve || notStarted ? '-' : esc(r.attempts);
        const time = r.solved_at
            ? (r.seconds !== null ? formatDuration(r.seconds) + comparedToClass(r.seconds, r.class_avg_seconds) : '-')
            : '';
        return '<tr><td>' + challengeName(r) + '</td>' +
            '<td>' + statusPill(r) + '</td>' +
            '<td>' + attempts + '</td>' +
            '<td>' + time + '</td>' +
            '<td>' + formatDuration(r.class_avg_seconds) + '<br><span class="hint small-print">' + esc(r.class_solved) + ' of ' + esc(data.class_size) + ' solved</span></td>' +
            '<td>' + (r.solved_at ? esc(formatWhen(r.solved_at)) : '-') + '</td>' +
            '<td>' + (notStarted ? '-' : wrongAnswers(r)) + '</td></tr>';
    }).join('');

    const hasOld = rows.some(isOldSolve);

    return '<section class="card"><h2>Challenges</h2><table class="student-stats">' +
        '<tr><th>Challenge</th><th>Status</th>' +
        '<th>Tries ' + tip('Answers typed until they got it right, including the right one.') + '</th>' +
        '<th>Time to solve ' + tip('From first opening the challenge page to getting it right.') + '</th>' +
        '<th>Class average ' + tip('Average time to solve for everyone in this class who has solved it.') + '</th>' +
        '<th>Solved on</th><th>Wrong answers</th></tr>' + body + '</table>' +
        (hasOld ? '<p class="hint small-print">Solved, but no tries or time? It was solved before tracking started on 20 Dec 2026.</p>' : '') +
        '</section>';
}

export async function render(app, me, classId, studentId) {
    let data;
    try {
        data = await callDb('teacher_student_stats', { student_uuid: studentId });
    } catch (err) {
        app.innerHTML = '<p><a href="#class/' + esc(classId) + '">&larr; Back to the class</a></p>' +
            '<section class="card"><p>' + esc(err.message) + '</p></section>';
        return;
    }
    const kid = data.student;
    app.innerHTML =
        '<p><a href="#class/' + esc(kid.class_id) + '">&larr; Back to ' + esc(data.class_name) + '</a></p>' +
        '<h1>' + esc(kid.first + ' ' + kid.last) + '</h1>' +
        '<p class="hint">' + esc(data.class_name) + ' &middot; joined ' + esc(formatDay(String(kid.joined).slice(0, 10))) + '</p>' +
        summary(data) +
        stuckSection(data.challenges) +
        challengeTable(data);
}

export const actions = {};
export const forms = {};
