// The admin page (admin.html). Only admins can use it.
//
// Three tabs, picked by the part of the address after the #:
//   admin.html#teachers   approve, add and manage teachers (the default)
//   admin.html#lessons    approve, edit and delete lessons, and change lesson plan links
//   admin.html#classes    see every class, share or hand classes over to other teachers

import { sb, callDb, must, whoami, signOutAndGo } from './supabase.js';
import { $, esc, tip, toast, formatDay, onAction, onForm, redrawAfter } from './ui.js';
import { lessonTable, loadLessons, levelNames, hiddenFlag } from './teacher-curriculum.js';

const app = $('#app');
let me = null;
// The data from the last time the page was drawn (the Edit button uses it to fill in the form)
let lastData = null;

// Loading data

async function loadEverything() {
    const results = await Promise.all([
        sb.from('teachers').select('*').order('created_at'),
        sb.from('teacher_invites').select('*').order('created_at'),
        sb.from('classes').select('id, name, code, class_teachers(teacher_id), students(count)').order('name'),
        loadLessons()
    ]);
    return {
        teachers: must(results[0]),
        invites: must(results[1]),
        classes: must(results[2]),
        lessons: results[3].lessons,
        flags: results[3].flags,
        plans: results[3].plans
    };
}

function teacherName(teachers, id) {
    const teacher = teachers.find(function (t) { return t.id === id; });
    return teacher ? teacher.name : 'Unknown';
}

// Teachers tab

function teachersTab(data) {
    const pending = data.teachers.filter(function (t) { return !t.approved; });
    const approved = data.teachers.filter(function (t) { return t.approved; });

    let html = '';

    html += '<section class="card"><h2>Waiting for approval</h2>';
    if (pending.length) {
        html += '<table>' + pending.map(function (t) {
            return '<tr><td><b>' + esc(t.name) + '</b><br><span class="hint">' + esc(t.email) + '</span></td>' +
                '<td class="hint">Signed up ' + esc(formatDay(t.created_at.slice(0, 10))) + '</td>' +
                '<td class="actions"><button class="small" data-action="approve-teacher" data-id="' + t.id + '">Approve</button> ' +
                '<button class="alt small danger" data-action="delete-teacher" data-id="' + t.id + '" data-name="' + esc(t.name) + '">Reject and delete</button></td></tr>';
        }).join('') + '</table>';
    } else {
        html += '<p class="hint">Nobody is waiting.</p>';
    }
    html += '</section>';

    html += '<section class="card"><h2>Add a teacher ' +
        tip('This makes a one-time invite code. The new teacher goes to the Teacher login page, clicks Create account, and types the code. Their account is approved straight away.') + '</h2>' +
        '<form data-form="invite" class="row"><input name="teacher" maxlength="80" placeholder="Teacher\'s name" required><button>Make invite code</button></form>';
    if (data.invites.length) {
        html += '<h3>Unused invite codes</h3><table>' + data.invites.map(function (inv) {
            return '<tr><td>' + esc(inv.name) + '</td><td><b class="code small-code">' + esc(inv.code) + '</b></td>' +
                '<td class="actions"><button class="alt small" data-action="delete-invite" data-code="' + esc(inv.code) + '">Cancel code</button></td></tr>';
        }).join('') + '</table>';
    }
    html += '</section>';

    html += '<section class="card"><h2>Teachers (' + approved.length + ')</h2><table>' +
        '<tr><th>Name</th><th>Role ' + tip('Admins can use this page. Teachers can only see their own classes.') + '</th><th>Classes</th><th></th></tr>' +
        approved.map(function (t) {
            const classCount = data.classes.filter(function (c) {
                return c.class_teachers.some(function (link) { return link.teacher_id === t.id; });
            }).length;
            const isMe = t.id === me.id;
            const renameButton = '<button class="alt small" data-action="rename-teacher" data-id="' + t.id + '" data-name="' + esc(t.name) + '">Rename</button> ';
            const buttons = isMe ? '<span class="hint">This is you</span> ' + renameButton :
                '<button class="alt small" data-action="toggle-admin" data-id="' + t.id + '" data-admin="' + t.is_admin + '">' + (t.is_admin ? 'Remove admin' : 'Make admin') + '</button> ' +
                renameButton +
                '<button class="alt small" data-action="teacher-password" data-id="' + t.id + '" data-name="' + esc(t.name) + '">New password</button> ' +
                '<button class="alt small danger" data-action="delete-teacher" data-id="' + t.id + '" data-name="' + esc(t.name) + '">Delete</button>';
            return '<tr><td><b>' + esc(t.name) + '</b><br><span class="hint">' + esc(t.email) + '</span></td>' +
                '<td>' + (t.is_admin ? '<span class="pill pink">Admin</span>' : '<span class="pill">Teacher</span>') + '</td>' +
                '<td>' + classCount + '</td><td class="actions">' + buttons + '</td></tr>';
        }).join('') + '</table></section>';

    return html;
}

// Lessons tab

function lessonsTab(data) {
    const pending = data.lessons.filter(function (l) { return !l.approved; });

    function pageButtons(lesson) {
        let buttons = '';
        if (!lesson.approved) {
            buttons += '<button class="small" data-action="approve-lesson" data-id="' + lesson.id + '">Approve</button> ';
        }
        buttons += '<button class="alt small" data-action="edit-lesson" data-id="' + lesson.id + '">Edit</button> ';
        buttons += '<button class="alt small danger" data-action="delete-lesson" data-id="' + lesson.id + '" data-title="' + esc(lesson.title) + '">Delete</button>';
        if (lesson.added_by && !lesson.approved) {
            buttons += '<br><span class="hint">Added by ' + esc(teacherName(data.teachers, lesson.added_by)) + '</span>';
        }
        return buttons;
    }

    function planButton(level, num, url) {
        return '<button class="alt small" data-action="edit-plan" data-level="' + esc(level) + '" data-num="' + esc(num) + '" data-url="' + esc(url) + '">' +
            (url ? 'Change link' : 'Add link') + '</button>';
    }

    const options = { plans: data.plans, pageButtons: pageButtons, planButton: planButton };

    return '<section class="card"><h2>Waiting for approval</h2>' +
        (pending.length ? lessonTable(pending, data.flags, options) : '<p class="hint">No lessons are waiting.</p>') +
        '</section>' +
        '<section class="card"><h2>All lessons ' + tip('Deleting a lesson removes it from every class it was assigned to. The challenge page itself is not deleted.') + '</h2>' +
        '<p class="hint">Each lesson has one lesson plan link, shown at the top of its block. Click <b>Edit</b> on a page to change its level, lesson number, title, challenge id or flag.</p>' +
        lessonTable(data.lessons, data.flags, options) + '</section>' +
        editDialog(data);
}

// The pop-up form for editing a page. It's filled in by the edit-lesson action
function editDialog(data) {
    return '<dialog id="edit-lesson" class="edit-box">' +
        '<form data-form="edit-lesson">' +
        '<h2>Edit page</h2>' +
        '<input type="hidden" name="id">' +
        '<div class="grid">' +
        '<label>Level<input name="level" list="edit-levels" maxlength="60" required></label>' +
        '<datalist id="edit-levels">' + levelNames(data.lessons).map(function (v) { return '<option value="' + esc(v) + '">'; }).join('') + '</datalist>' +
        '<label>Lesson number<input name="num" type="number" min="1" required></label>' +
        '</div>' +
        '<label>Title ' + tip('Start the title with (DEMO) for a teacher demo, or (ADV) for an advanced challenge.') +
        '<input name="title" maxlength="120" required></label>' +
        '<label>Challenge id (optional) ' + tip('The name of the challenge page in the challenges folder, without .html. Leave it empty if this page has no challenge.') +
        '<input name="challenge" placeholder="inspect-html"></label>' +
        '<label>New flag (optional) ' + tip('Leave it empty to keep the current answer. If you type a new one, it changes the answer for every page and Live CTF that uses this challenge.') +
        '<input name="flag" autocomplete="off" placeholder="Leave empty to keep the current answer"></label>' +
        '<p class="hint small-print" id="edit-current-flag"></p>' +
        '<p class="msg bad" id="edit-error"></p>' +
        '<div class="row"><button>Save changes</button>' +
        '<button type="button" class="alt" data-action="close-edit">Cancel</button></div>' +
        '</form></dialog>';
}

// Classes tab

function classesTab(data) {
    const approved = data.teachers.filter(function (t) { return t.approved; });

    const rows = data.classes.map(function (cls) {
        const teacherIds = cls.class_teachers.map(function (link) { return link.teacher_id; });
        const chips = teacherIds.map(function (id) {
            return '<span class="chip">' + esc(teacherName(data.teachers, id)) +
                ' <button class="chip-x" data-action="unshare-class" data-class="' + cls.id + '" data-teacher="' + id + '" ' +
                'data-name="' + esc(teacherName(data.teachers, id)) + '" title="Take this teacher off the class" aria-label="Remove">&times;</button></span>';
        }).join(' ');
        const options = approved
            .filter(function (t) { return teacherIds.indexOf(t.id) < 0; })
            .map(function (t) { return '<option value="' + t.id + '">' + esc(t.name) + '</option>'; })
            .join('');
        const studentCount = cls.students.length ? cls.students[0].count : 0;

        return '<tr><td><b>' + esc(cls.name) + '</b><br><span class="hint">Code ' + esc(cls.code) + ' &middot; ' + studentCount + ' students</span></td>' +
            '<td>' + (chips || '<b class="bad">No teacher</b>') +
            (options ? '<form data-form="share-class" data-class="' + cls.id + '" class="row tight"><select name="teacher" aria-label="Teacher">' + options + '</select><button class="small">Add</button></form>' : '') +
            '</td>' +
            '<td class="actions"><a class="button alt small" href="teacher.html#class/' + cls.id + '">Open</a> ' +
            '<button class="alt small danger" data-action="delete-class" data-id="' + cls.id + '" data-name="' + esc(cls.name) + '">Delete</button></td></tr>';
    }).join('');

    return '<section class="card"><h2>Every class (' + data.classes.length + ')</h2>' +
        '<p class="hint">To <b>share</b> a class (for example with a substitute), add another teacher. ' +
        'To <b>hand a class over</b>, add the new teacher, then click &times; next to the old one.</p>' +
        (rows ? '<table><tr><th>Class</th><th>Teachers</th><th></th></tr>' + rows + '</table>' : '<p class="hint">No classes yet.</p>') +
        '</section>';
}

// Drawing the page

async function render() {
    const data = await loadEverything();
    lastData = data;
    const current = location.hash.replace('#', '') || 'teachers';
    const waitingTeachers = data.teachers.filter(function (t) { return !t.approved; }).length;
    const waitingLessons = data.lessons.filter(function (l) { return !l.approved; }).length;

    function tab(hash, label, waiting) {
        return '<a class="tab' + (current === hash ? ' on' : '') + '" href="#' + hash + '">' + label +
            (waiting ? ' <span class="count">' + waiting + '</span>' : '') + '</a>';
    }

    let body = teachersTab(data);
    if (current === 'lessons') {
        body = lessonsTab(data);
    } else if (current === 'classes') {
        body = classesTab(data);
    }

    app.innerHTML = '<h1>Admin</h1>' +
        '<nav class="tabs">' + tab('teachers', 'Teachers', waitingTeachers) + tab('lessons', 'Lessons', waitingLessons) + tab('classes', 'Classes', 0) + '</nav>' +
        body;
}

const actions = {
    'approve-teacher': function (data) {
        return callDb('admin_update_teacher', { teacher_uuid: data.id, make_approved: true, make_admin: false });
    },
    'toggle-admin': function (data) {
        const makeAdmin = data.admin !== 'true';
        return callDb('admin_update_teacher', { teacher_uuid: data.id, make_approved: true, make_admin: makeAdmin });
    },
    'delete-teacher': function (data) {
        if (!confirm('Delete ' + data.name + '\'s account completely? Their classes will stay (you can give them to another teacher).')) {
            return false;
        }
        return callDb('admin_remove_teacher', { teacher_uuid: data.id });
    },
    'rename-teacher': async function (data) {
        const name = prompt('New name for ' + data.name + ':', data.name);
        if (name === null || name.trim() === data.name) {
            return false;
        }
        await callDb('admin_rename_teacher', { teacher_uuid: data.id, new_name: name });
        toast('Renamed to ' + name.trim() + '.');
    },
    'teacher-password': async function (data) {
        const password = prompt('Type a new password for ' + data.name + ' (8+ characters).\nDon\'t reuse a password from anywhere else.');
        if (!password) {
            return false;
        }
        await callDb('admin_set_teacher_password', { teacher_uuid: data.id, new_password: password });
        toast('Done. Give ' + data.name + ' the new password.');
        return false;
    },
    'delete-invite': async function (data) {
        must(await sb.from('teacher_invites').delete().eq('code', data.code));
    },
    'approve-lesson': async function (data) {
        must(await sb.from('lessons').update({ approved: true }).eq('id', data.id));
    },
    'edit-lesson': function (data) {
        const lesson = lastData.lessons.find(function (l) { return String(l.id) === data.id; });
        if (!lesson) {
            return false;
        }
        const dialog = $('#edit-lesson');
        const f = dialog.querySelector('form').elements;
        f.id.value = lesson.id;
        f.level.value = lesson.level;
        f.num.value = lesson.num;
        f.title.value = lesson.title;
        f.challenge.value = lesson.challenge || '';
        f.flag.value = '';
        const flag = lastData.flags[lesson.challenge];
        $('#edit-current-flag').innerHTML = flag ? 'Current answer: ' + hiddenFlag(flag) : '';
        $('#edit-error').textContent = '';
        dialog.showModal();
        return false;
    },
    'close-edit': function () {
        $('#edit-lesson').close();
        return false;
    },
    'edit-plan': async function (data) {
        const url = prompt('Lesson plan link for ' + data.level + ', Lesson ' + data.num +
            '\nEvery page in this lesson uses this link. Leave it empty to remove the link.', data.url);
        if (url === null) {
            return false;
        }
        await callDb('admin_set_lesson_plan', { lesson_level: data.level, lesson_num: Number(data.num), plan_link: url });
        toast(url.trim() ? 'Lesson plan link saved.' : 'Lesson plan link removed.');
    },
    'delete-lesson': async function (data) {
        if (!confirm('Delete "' + data.title + '"? It will also be unassigned from every class.')) {
            return false;
        }
        must(await sb.from('lessons').delete().eq('id', data.id));
    },
    'unshare-class': async function (data) {
        if (!confirm('Take ' + data.name + ' off this class?')) {
            return false;
        }
        must(await sb.from('class_teachers').delete().eq('class_id', data.class).eq('teacher_id', data.teacher));
    },
    'delete-class': function (data) {
        const typed = prompt('This deletes "' + data.name + '", all its students\' logins, and its Live CTF results. It can\'t be undone.\n\nType DELETE to confirm.');
        if (typed !== 'DELETE') {
            return false;
        }
        return callDb('admin_delete_class', { class_ref: Number(data.id) });
    },
    'reveal': function (data, button) {
        button.classList.toggle('shown');
        return false;
    }
};

const forms = {
    'invite': async function (form) {
        const code = await callDb('admin_create_invite', { teacher_name: form.elements.teacher.value });
        alert('Give this invite code to ' + form.elements.teacher.value + ':\n\n' + code +
            '\n\nThey go to the Teacher login page, click "Create account", and type the code in.');
    },
    'edit-lesson': async function (form) {
        const f = form.elements;
        try {
            await callDb('admin_edit_lesson', {
                lesson_ref: Number(f.id.value),
                lesson_level: f.level.value,
                lesson_num: Number(f.num.value),
                lesson_title: f.title.value,
                challenge_slug: f.challenge.value,
                challenge_answer: f.flag.value
            });
        } catch (err) {
            // Show the problem inside the pop-up, so it isn't hidden behind it
            $('#edit-error').textContent = err.message;
            return false;
        }
        $('#edit-lesson').close();
        toast('Changes saved.');
    },
    'share-class': async function (form) {
        must(await sb.from('class_teachers').insert({ class_id: Number(form.dataset.class), teacher_id: form.elements.teacher.value }));
        toast('Class shared.');
    }
};

async function main() {
    $('#out').onclick = function () { signOutAndGo('teacher.html'); };
    me = await whoami();
    if (!me || me.role !== 'admin') {
        app.innerHTML = '<section class="card narrow"><h2>Admins only</h2><p>This page is only for admins. <a href="teacher.html">Go to the teacher page</a>.</p></section>';
        return;
    }
    me.id = (await sb.auth.getSession()).data.session.user.id;
    onAction(app, redrawAfter(actions, render));
    onForm(app, redrawAfter(forms, render));
    window.addEventListener('hashchange', render);
    await render();
}

main();
