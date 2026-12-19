// The Switchboard (challenges/switchboard.html)
//
// The teacher's demonstration for the 5 to 15 minute block. On load it makes
// six calls to the server and prints what came back, so the class can watch
// the same six rows appear in the Network tab and match them up.
//
// The 404s are deliberate. Nothing here is broken.
//
// It is also extension task 1: the button makes a seventh call, and the word
// is in that response. The page never prints it, so the only way to read it
// is the Network tab.

import { $, showMessage } from '../js/ui.js';

const CALLS = [
    { path: '../index.html', note: 'The front page of this site' },
    { path: '../style.css', note: 'The file that makes everything look nice' },
    { path: '../c4f-logo.png', note: 'A picture' },
    { path: '../challenges/caesar.html', note: 'A challenge page from Lesson 2' },
    { path: '../files/the-real-answers.txt', note: 'A file that does not exist' },
    { path: '../secret-plans/', note: 'A folder that does not exist either' }
];

const EXTRA = '../data/switchboard-extra.json';

function meaning(status) {
    if (status === 200) {
        return 'Found it, here it is';
    }
    if (status === 404) {
        return 'There is nothing at that address';
    }
    if (status >= 200 && status < 300) {
        return 'Fine, here you go';
    }
    if (status >= 300 && status < 400) {
        return 'It moved somewhere else';
    }
    if (status >= 400 && status < 500) {
        return 'You asked wrong';
    }
    if (status >= 500) {
        return 'The server broke, not your fault';
    }
    return 'Something unusual';
}

function pillClass(status) {
    if (status >= 200 && status < 300) {
        return 'code-pill code-2';
    }
    if (status >= 400 && status < 500) {
        return 'code-pill code-4';
    }
    return 'code-pill code-x';
}

function addRow(call, status, text) {
    const row = document.createElement('tr');

    const pathCell = document.createElement('td');
    pathCell.className = 'path';
    pathCell.textContent = call.path;

    const codeCell = document.createElement('td');
    const pill = document.createElement('span');
    pill.className = pillClass(status);
    pill.textContent = status === 0 ? 'no answer' : status + ' ' + text;
    codeCell.appendChild(pill);

    const meaningCell = document.createElement('td');
    meaningCell.textContent = status === 0 ? 'The call never got through' : meaning(status);

    const noteLine = document.createElement('div');
    noteLine.className = 'hint';
    noteLine.style.margin = '4px 0 0';
    noteLine.textContent = call.note;
    meaningCell.appendChild(noteLine);

    row.appendChild(pathCell);
    row.appendChild(codeCell);
    row.appendChild(meaningCell);
    $('#calls').appendChild(row);
}

async function makeCall(call) {
    try {
        const response = await fetch(call.path, { cache: 'no-store' });
        addRow(call, response.status, response.statusText);
    } catch (err) {
        addRow(call, 0, '');
    }
}

async function main() {
    $('#calls').innerHTML = '';

    for (let i = 0; i < CALLS.length; i = i + 1) {
        // One at a time, with a beat between, so the class can watch them
        // land in the Network tab in order
        await makeCall(CALLS[i]);
        await new Promise(function (done) {
            setTimeout(done, 250);
        });
    }

    $('#extra').onclick = async function () {
        const message = $('#extra-msg');
        try {
            const response = await fetch(EXTRA, { cache: 'no-store' });
            showMessage(message, 'Called. It answered ' + response.status + '. Go and read it in the Network tab.');
        } catch (err) {
            showMessage(message, 'That call did not get through.', true);
        }
    };
}

main();
