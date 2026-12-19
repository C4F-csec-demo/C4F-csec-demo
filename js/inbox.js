import { $, esc } from '../js/ui.js';
import { messageCard, INBOX_MESSAGES } from '../js/l8-messages.js';

const SECRET = [118, 111, 126, 126, 111, 124, 108, 121, 130];
const SHIFT = 10;

const picks = {};

function unscramble(codes, shift) {
    return codes.map(function (code) {
        return String.fromCharCode(code - shift);
    }).join('');
}

function draw() {
    let html = '';

    for (let i = 0; i < INBOX_MESSAGES.length; i = i + 1) {
        html = html +
            '<section class="card">' +
            messageCard(INBOX_MESSAGES[i], i) +
            '<div class="verdict">' +
            '  <button data-pick="safe" data-index="' + i + '">Safe</button>' +
            '  <button data-pick="scam" data-index="' + i + '">Scam</button>' +
            '</div>' +
            '<div id="why-' + i + '" hidden></div>' +
            '</section>';
    }

    $('#messages').innerHTML = html;
}

function countPicked() {
    return Object.keys(picks).length;
}

function updateScoreline() {
    const picked = countPicked();
    const total = INBOX_MESSAGES.length;

    if (picked === 0) {
        $('#score-head').textContent = 'Nothing marked yet';
        $('#score').textContent = 'Mark all six, then check.';
    } else if (picked < total) {
        $('#score-head').textContent = picked + ' of ' + total + ' marked';
        $('#score').textContent = 'Keep going.';
    } else {
        $('#score-head').textContent = 'All six marked';
        $('#score').textContent = 'Have a last look, then check them.';
    }

    $('#check').disabled = picked < total;
}

function clearMarking() {
    for (let i = 0; i < INBOX_MESSAGES.length; i = i + 1) {
        const card = document.querySelector('.msg-card[data-index="' + i + '"]');
        card.classList.remove('right', 'wrong');
        $('#why-' + i).hidden = true;
    }
}

function check() {
    let correct = 0;

    for (let i = 0; i < INBOX_MESSAGES.length; i = i + 1) {
        const message = INBOX_MESSAGES[i];
        const wanted = message.scam ? 'scam' : 'safe';
        const got = picks[i];
        const right = got === wanted;

        if (right) {
            correct = correct + 1;
        }

        const card = document.querySelector('.msg-card[data-index="' + i + '"]');
        card.classList.add(right ? 'right' : 'wrong');

        const panel = $('#why-' + i);
        panel.innerHTML =
            '<div class="msg-why ' + (right ? 'good' : 'bad') + '">' +
            '<p class="scoreline">' + (right ? 'Right. ' : 'Not this one. ') +
            (message.scam ? 'This is a scam.' : 'This one is real.') + '</p>' +
            '<p>' + esc(message.why) + '</p>' +
            '</div>';
        panel.hidden = false;
    }

    const total = INBOX_MESSAGES.length;
    $('#score-head').textContent = correct + ' of ' + total + ' right';
    $('#check').hidden = true;
    $('#reset').hidden = false;

    if (correct === total) {
        $('#score').textContent = 'All six. You read the addresses instead of the panic.';
        $('#secret-word').textContent = unscramble(SECRET, SHIFT);
        $('#result-box').hidden = false;
    } else {
        $('#score').textContent = 'Read the reasons under the red ones, then start again.';
    }
}

function restart() {
    Object.keys(picks).forEach(function (key) {
        delete picks[key];
    });

    draw();
    clearMarking();
    $('#result-box').hidden = true;
    $('#check').hidden = false;
    $('#reset').hidden = true;
    updateScoreline();
}

function main() {
    draw();
    updateScoreline();

    $('#messages').addEventListener('click', function (event) {
        const button = event.target.closest('[data-pick]');
        if (!button) {
            return;
        }

        const index = button.dataset.index;
        picks[index] = button.dataset.pick;

        const row = button.closest('.verdict');
        const buttons = row.querySelectorAll('button');
        for (let i = 0; i < buttons.length; i = i + 1) {
            buttons[i].classList.remove('picked-safe', 'picked-scam');
        }
        button.classList.add(button.dataset.pick === 'safe' ? 'picked-safe' : 'picked-scam');

        updateScoreline();
    });

    $('#check').onclick = check;
    $('#reset').onclick = restart;
}

main();
