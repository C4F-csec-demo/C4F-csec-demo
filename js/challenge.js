// Used by every page in the challenges folder
//
// Each challenge page has <body data-challenge="caesar"> (its id) and a
// <form id="flag"> where the answer box goes.
//
// Hints aren't written in the page (so students can't find them with Inspect).
// Pages with hints have an empty <div id="hints"></div>, and this script asks
// the database for them. Students only get them if their teacher turned hints
// on for that lesson (or Live CTF). Teachers always get them.
//
// Two ways a challenge page can be opened:
//   Normal (practice):  the answer box is shown and checked on the server.
//   Inside a Live CTF:  the page is opened with ?mode=ctf. The header and
//                       answer box are hidden, because the Live CTF screen
//                       has its own answer box and timer.

import { sb, callDb } from '../js/supabase.js';
import { $, showMessage } from '../js/ui.js';

const challengeId = document.body.dataset.challenge;
const insideLiveCtf = new URLSearchParams(location.search).get('mode') === 'ctf';

function showAnswerBox() {
    const form = $('#flag');
    form.innerHTML =
        '<label>Your answer<input name="answer" autocomplete="off" required></label>' +
        '<button>Check answer</button><p id="result" class="msg"></p>';

    form.onsubmit = async function (event) {
        event.preventDefault();
        const result = $('#result');
        try {
            const correct = await callDb('check_answer', { challenge_slug: challengeId, answer_text: form.elements.answer.value });
            if (correct) {
                showMessage(result, 'Correct! You got in.');
            } else {
                showMessage(result, 'Not quite. Have another look and try again.', true);
            }
        } catch (err) {
            showMessage(result, err.message, true);
        }
    };
}

// Fills in <div id="hints"></div> if the page has one
async function showHints() {
    const box = $('#hints');
    if (!box) {
        return;
    }
    let result = null;
    try {
        result = await callDb('challenge_hints', { challenge_slug: challengeId, in_live_ctf: insideLiveCtf });
    } catch (err) {
        console.warn('Could not load hints:', err.message);
        return;
    }
    if (!result || result.status === 'none') {
        box.innerHTML = '';
    } else if (result.status === 'teacher') {
        box.innerHTML = '<p class="hints-note teacher">Teacher view: you always see the hints. Students only see them if hints are on for their class.</p>' + result.html;
    } else if (result.status === 'shown') {
        box.innerHTML = result.html;
    } else {
        box.innerHTML = '<p class="hints-note">' + (insideLiveCtf
            ? 'No hints in this Live CTF. You\'ve got this!'
            : 'Hints are turned off for this challenge. Have another go, or ask your teacher if you\'re really stuck.') + '</p>';
    }
}

function showLogInFirst() {
    $('#flag').innerHTML =
        '<p><b>Want to check your answer?</b></p>' +
        '<p><a href="../index.html">Log in</a> first, then come back to this page.</p>';
}

async function main() {
    if (insideLiveCtf) {
        document.body.classList.add('in-live-ctf');
    }
    const session = (await sb.auth.getSession()).data.session;
    if (insideLiveCtf) {
        if (session) {
            showHints();
        }
        return;
    }
    if (session) {
        showAnswerBox();
        showHints();
        // Records when a student first opens this page, for their teacher's stats.
        // Does nothing for teachers. If it fails, the page still works
        callDb('challenge_opened', { challenge_slug: challengeId }).catch(function (err) {
            console.warn('Could not record opening this challenge:', err.message);
        });
    } else {
        showLogInFirst();
    }
}

main();
