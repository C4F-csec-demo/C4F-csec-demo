// Teacher page view: the curriculum (teacher.html#curriculum)
// Shows every lesson grouped by level, then by lesson number, and a form to
// add new pages. A lesson can have several pages (student challenges, teacher
// demos and advanced challenges), so each lesson number gets its own coloured
// block. Each lesson has ONE lesson plan link, shown in the block's heading
// Pages added by normal teachers wait for an admin to approve them
// Only admins can edit or delete pages, and change plan links (from the Admin page)

import { sb, callDb, must } from './supabase.js';
import { esc, tip, toast, safeUrl } from './ui.js';

// How many colours we cycle through before starting again
const GROUP_COLOURS = 4;

// The answer is blurred until you click it, so it isn't accidentally shown on a projector
export function hiddenFlag(flag) {
    if (!flag) {
        return '-';
    }
    return '<button type="button" class="spoiler" data-action="reveal" title="Click to show the answer">' + esc(flag) + '</button>';
}

// Title markers:
//   "(DEMO) The Canteen" is a teacher demo
//   "(ADV) The Vault" is an advanced challenge (for classes with lots of programming experience)
// Anything else is a normal student challenge
export function pageType(lesson) {
    const title = String(lesson.title || '');
    if (/^\(DEMO\)/i.test(title)) {
        return 'demo';
    }
    if (/^\(ADV\)/i.test(title)) {
        return 'adv';
    }
    return '';
}

// The title without the (DEMO) or (ADV) marker
export function pageTitle(lesson) {
    return String(lesson.title || '').replace(/^\((DEMO|ADV)\)\s*/i, '');
}

function typeTag(lesson) {
    const type = pageType(lesson);
    if (type === 'demo') {
        return ' <span class="pill pink">Teacher demo</span>';
    }
    if (type === 'adv') {
        return ' <span class="pill blue">Advanced</span>';
    }
    return '';
}

// Plan links are stored per lesson, so they're looked up by level + lesson number
export function planKey(level, num) {
    return level + '\n' + num;
}

// Splits a list of lessons into blocks, one per lesson number.
// The list is already sorted by level then num, so rows with the same
// number sit next to each other
function groupByNumber(lessons) {
    const groups = [];
    lessons.forEach(function (lesson) {
        const last = groups[groups.length - 1];
        if (last && last.num === lesson.num) {
            last.rows.push(lesson);
        } else {
            groups.push({ level: lesson.level, num: lesson.num, rows: [lesson] });
        }
    });
    return groups;
}

// "6 pages, 3 teacher demos, 1 advanced" - only shown when a lesson has more than one page
function groupCount(rows) {
    if (rows.length < 2) {
        return '';
    }
    const demos = rows.filter(function (r) { return pageType(r) === 'demo'; }).length;
    const advanced = rows.filter(function (r) { return pageType(r) === 'adv'; }).length;
    let text = rows.length + ' pages';
    if (demos > 0) {
        text += ', ' + demos + ' teacher ' + (demos === 1 ? 'demo' : 'demos');
    }
    if (advanced > 0) {
        text += ', ' + advanced + ' advanced';
    }
    return ' <span class="pages">' + text + '</span>';
}

// The lesson plan link in a block's heading, plus the admin's edit button if there is one
function planCell(group, plans, planButton) {
    const url = safeUrl(plans[planKey(group.level, group.num)]);
    let html = url
        ? '<a class="button small" href="' + esc(url) + '" target="_blank" rel="noopener">Lesson plan</a>'
        : '<span class="hint">No lesson plan yet</span>';
    if (planButton) {
        html += ' ' + planButton(group.level, group.num, url);
    }
    return '<span class="plan">' + html + '</span>';
}

function pageRow(lesson, flags, pageButtons) {
    const status = lesson.approved ? '' : ' <span class="pill yellow">Waiting for approval</span>';
    return '<tr><td>' + esc(pageTitle(lesson)) + typeTag(lesson) + status + '</td>' +
        '<td>' + (lesson.challenge ? '<a href="challenges/' + esc(lesson.challenge) + '.html" target="_blank" rel="noopener">' + esc(lesson.challenge) + '</a>' : '-') + '</td>' +
        '<td>' + hiddenFlag(flags[lesson.challenge]) + '</td>' +
        (pageButtons ? '<td class="actions">' + pageButtons(lesson) + '</td>' : '') + '</tr>';
}

// Draws the curriculum tables, one per level.
// options (all optional):
//   plans        { planKey: url } lookup from loadLessons()
//   pageButtons  function(lesson) that returns buttons for the end of each page row (admin page)
//   planButton   function(level, num, url) that returns a button next to the lesson plan link (admin page)
export function lessonTable(lessons, flags, options) {
    const opts = options || {};
    const plans = opts.plans || {};
    const columns = opts.pageButtons ? 4 : 3;
    const levels = [];
    lessons.forEach(function (lesson) {
        if (levels.indexOf(lesson.level) < 0) {
            levels.push(lesson.level);
        }
    });

    return levels.map(function (level) {
        const inLevel = lessons.filter(function (l) { return l.level === level; });

        const blocks = groupByNumber(inLevel).map(function (group, index) {
            const colour = 'lg-' + ((index % GROUP_COLOURS) + 1);
            const head = '<tr class="group-head"><td colspan="' + columns + '"><div class="group-line">' +
                '<span><span class="lesson-no">Lesson ' + esc(group.num) + '</span>' + groupCount(group.rows) + '</span>' +
                planCell(group, plans, opts.planButton) + '</div></td></tr>';
            const rows = group.rows.map(function (l) { return pageRow(l, flags, opts.pageButtons); }).join('');
            return '<tbody class="lesson-group ' + colour + '">' + head + rows + '</tbody>';
        }).join('');

        return '<h3>' + esc(level) + '</h3><table class="lessons">' +
            '<thead><tr><th>Page</th><th>Challenge</th>' +
            '<th>Flag ' + tip('The answer to the challenge. Click to show it.') + '</th>' +
            (opts.pageButtons ? '<th></th>' : '') + '</tr></thead>' + blocks + '</table>';
    }).join('');
}

// Loads lessons, a { challengeId: flag } lookup and a { planKey: url } lookup
export async function loadLessons() {
    const results = await Promise.all([
        sb.from('lessons').select('*').order('level').order('num').order('id'),
        sb.from('challenges').select('slug, flag'),
        sb.from('lesson_plans').select('level, num, plan_url')
    ]);
    const flags = {};
    must(results[1]).forEach(function (ch) { flags[ch.slug] = ch.flag; });
    const plans = {};
    must(results[2]).forEach(function (p) { plans[planKey(p.level, p.num)] = p.plan_url; });
    return { lessons: must(results[0]), flags: flags, plans: plans };
}

// Every level name used so far, for the "Level" suggestions
export function levelNames(lessons) {
    const levels = [];
    lessons.forEach(function (l) {
        if (levels.indexOf(l.level) < 0) {
            levels.push(l.level);
        }
    });
    return levels;
}

export async function render(app, me, tabsHtml) {
    const data = await loadLessons();
    const levels = levelNames(data.lessons);
    const isAdmin = me.role === 'admin';

    const approvalNote = isAdmin
        ? 'You\'re an admin, so your lessons are approved straight away.'
        : 'New lessons need an admin (Ben or Grig) to approve them before they can be assigned to a class.';

    const planTip = isAdmin
        ? 'One link per lesson, shared by all of its pages. If you type one here it replaces the lesson\'s current link. Leave it empty to keep the current one.'
        : 'One link per lesson, shared by all of its pages. It\'s only saved if the lesson doesn\'t have a link yet. To change an existing link, ask an admin.';

    app.innerHTML = tabsHtml +
        '<section class="card"><h2>Curriculum</h2>' +
        '<p class="hint">A lesson can have more than one page. Each block below is one lesson, with its lesson plan link at the top.</p>' +
        (data.lessons.length ? lessonTable(data.lessons, data.flags, { plans: data.plans }) : '<p class="hint">No lessons yet.</p>') +
        '</section>' +
        '<section class="card"><h2>Add a lesson</h2><p class="hint">' + approvalNote + '</p>' +
        '<p class="hint">Tip: start the title with <b>(DEMO)</b> and the page is labelled <span class="pill pink">Teacher demo</span>, ' +
        'or with <b>(ADV)</b> and it\'s labelled <span class="pill blue">Advanced</span> (for classes with lots of programming experience). ' +
        'For example "(DEMO) The Canteen" or "(ADV) The Vault".</p>' +
        '<form data-form="add-lesson" class="grid">' +
        '<label>Level<input name="level" list="levels" placeholder="Cyber Level 1" required></label>' +
        '<datalist id="levels">' + levels.map(function (v) { return '<option value="' + esc(v) + '">'; }).join('') + '</datalist>' +
        '<label>Lesson number<input name="num" type="number" min="1" required></label>' +
        '<label>Title ' + tip('Start the title with (DEMO) for a teacher demo, or (ADV) for an advanced challenge. Anything else is a normal student challenge.') +
        '<input name="title" maxlength="120" required></label>' +
        '<label>Lesson plan link (optional) ' + tip(planTip) +
        '<input name="plan" placeholder="https://..."></label>' +
        '<label>Challenge id (optional) ' + tip('The name of the challenge page in the challenges folder, without .html. For example "caesar" for challenges/caesar.html.') +
        '<input name="challenge" placeholder="inspect-html"></label>' +
        '<label>Flag (the answer) ' + tip('Only needed for a new challenge. Leave it empty if the challenge already exists.') +
        '<input name="flag" autocomplete="off"></label>' +
        '<button>Add lesson</button></form></section>';
}

export const actions = {
    'reveal': function (data, button) {
        button.classList.toggle('shown');
        return false;
    }
};

export const forms = {
    'add-lesson': async function (form) {
        const f = form.elements;
        await callDb('add_lesson', {
            lesson_level: f.level.value,
            lesson_num: Number(f.num.value),
            lesson_title: f.title.value,
            plan_link: f.plan.value,
            challenge_slug: f.challenge.value,
            challenge_answer: f.flag.value
        });
        toast('Lesson added.');
    }
};
