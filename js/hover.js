// Follow the Sign (challenges/hover.html)
//
// Challenge 2. Eight links whose visible words all claim to be the school.
// Three of them really go there. The rest are lookalikes of the kinds that
// catch adults: decoration at the front, a letter swapped, a hyphen added,
// and a different site entirely.
//
// The hrefs are real, so the browser's own status bar does the teaching. They
// all point at .example addresses, which can never resolve, and a click is
// caught and turned into a teaching moment rather than a navigation.

import { $, esc } from '../js/ui.js';

const SECRET = [121, 111, 109, 116, 118, 117, 121, 122];
const SHIFT = 6;

const REAL_HOST = 'hillviewhigh.example';

const LINKS = [
    {
        text: 'www.hillviewhigh.example/library',
        href: 'https://hillviewhigh.example/library',
        real: true,
        why: 'Real. The address ends at hillviewhigh.example before the first slash, with nothing added.'
    },
    {
        text: 'Hillview High student portal',
        href: 'https://hillviewhigh.example.login-check.example/portal',
        real: false,
        why: 'Not the school. Read to the first single slash: the site is login-check.example. The school name is sitting in the middle as decoration.'
    },
    {
        text: 'www.hillviewhigh.example/canteen',
        href: 'https://hillviewhlgh.example/canteen',
        real: false,
        why: 'Look again at the spelling: hillviewhlgh, with an l where the i should be. At reading speed nobody sees it.'
    },
    {
        text: 'Check your library account',
        href: 'https://hillviewhigh.example/library/account',
        real: true,
        why: 'Real. The words do not mention the school at all, but the address does, and the address is what counts.'
    },
    {
        text: 'hillviewhigh.example',
        href: 'https://hillview-high.example/',
        real: false,
        why: 'A hyphen has appeared. This is a different address that somebody else can buy, and the words above it are just words.'
    },
    {
        text: 'Year 8 camp permission form',
        href: 'https://hillviewhigh.example/forms/camp',
        real: true,
        why: 'Real. Plain school address, ordinary path.'
    },
    {
        text: 'www.hillviewhigh.example',
        href: 'https://secure-hillviewhigh.example.verify-now.example/',
        real: false,
        why: 'Two tricks at once: secure- on the front, and the actual site is verify-now.example at the end. The longer an address is, the more carefully you have to read the end of it.'
    },
    {
        text: 'Hillview High homework help',
        href: 'https://hillviewhigh.example.homework-helper.example/signin',
        real: false,
        why: 'The same trick as number two, and the word signin at the end should make you slow right down. Anything asking you to sign in deserves a second read.'
    }
];

const ticks = {};

function unscramble(codes, shift) {
    return codes.map(function (code) {
        return String.fromCharCode(code - shift);
    }).join('');
}

function draw() {
    let html = '';

    for (let i = 0; i < LINKS.length; i = i + 1) {
        const link = LINKS[i];
        html = html +
            '<li data-index="' + i + '">' +
            '<a href="' + esc(link.href) + '" data-link="' + i + '">' + esc(link.text) + '</a>' +
            '<p class="claim"><label><input type="checkbox" data-tick="' + i + '"> This one really goes to the school</label></p>' +
            '<div id="verdict-' + i + '" hidden></div>' +
            '</li>';
    }

    $('#links').innerHTML = html;
}

function updateScoreline() {
    const ticked = Object.keys(ticks).filter(function (k) {
        return ticks[k];
    }).length;

    if (ticked === 0) {
        $('#score-head').textContent = 'Nothing ticked yet';
    } else {
        $('#score-head').textContent = ticked + ' ticked';
    }
}

function check() {
    let correct = 0;

    for (let i = 0; i < LINKS.length; i = i + 1) {
        const link = LINKS[i];
        const ticked = ticks[i] === true;
        const right = ticked === link.real;

        if (right) {
            correct = correct + 1;
        }

        const panel = $('#verdict-' + i);
        panel.innerHTML =
            '<div class="msg-why ' + (right ? 'good' : 'bad') + '">' +
            '<p><b>' + (right ? 'Right.' : 'Missed it.') + '</b> ' + esc(link.why) + '</p>' +
            '<p class="claim">Really goes to: <code>' + esc(link.href) + '</code></p>' +
            '</div>';
        panel.hidden = false;
    }

    $('#score-head').textContent = correct + ' of ' + LINKS.length + ' right';
    $('#check').hidden = true;
    $('#reset').hidden = false;

    if (correct === LINKS.length) {
        $('#score').textContent = 'All eight. You read the end of the address, not the start.';
        $('#secret-word').textContent = unscramble(SECRET, SHIFT);
        $('#result-box').hidden = false;
    } else {
        $('#score').textContent = 'Read the reasons, then start again. Three of the eight are genuine.';
    }
}

function restart() {
    Object.keys(ticks).forEach(function (key) {
        delete ticks[key];
    });
    draw();
    $('#result-box').hidden = true;
    $('#check').hidden = false;
    $('#reset').hidden = true;
    updateScoreline();
    $('#score').textContent = 'Tick every link that genuinely goes to the school, then check.';
}

function main() {
    draw();

    $('#links').addEventListener('click', function (event) {
        const anchor = event.target.closest('[data-link]');
        if (anchor) {
            // Nothing here should ever navigate. A click is the mistake this
            // challenge is about, so say so instead of going anywhere.
            event.preventDefault();
            const index = anchor.dataset.link;
            const link = LINKS[Number(index)];
            const row = anchor.closest('li');

            let note = row.querySelector('.clicked');
            if (!note) {
                note = document.createElement('div');
                note.className = 'clicked';
                row.appendChild(note);
            }
            note.innerHTML = link.real
                ? '<b>You clicked.</b> This one was genuine, so no harm done. But you did not know that before you clicked, and that is the habit worth changing. Hover first.'
                : '<b>You clicked.</b> On a real message, that was the moment. Hover first, every time, and the trick stops working.';
            return;
        }

        const box = event.target.closest('[data-tick]');
        if (box) {
            ticks[box.dataset.tick] = box.checked;
            updateScoreline();
        }
    });

    $('#check').onclick = check;
    $('#reset').onclick = restart;
}

main();
