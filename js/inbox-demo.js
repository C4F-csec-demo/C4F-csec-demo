// Taking a Message Apart (challenges/inbox-demo.html)


import { $, esc } from '../js/ui.js';
import { messageCard, DEMO_MESSAGES } from '../js/l8-messages.js';

function draw() {
    const box = $('#messages');
    let html = '';

    for (let i = 0; i < DEMO_MESSAGES.length; i = i + 1) {
        const message = DEMO_MESSAGES[i];
        html = html +
            '<section class="card">' +
            messageCard(message, i) +
            '<button data-tells="' + i + '">Show the tells</button>' +
            '<div id="tells-' + i + '" hidden></div>' +
            '</section>';
    }

    box.innerHTML = html;

    box.addEventListener('click', function (event) {
        const button = event.target.closest('[data-tells]');
        if (!button) {
            return;
        }

        const index = Number(button.dataset.tells);
        const message = DEMO_MESSAGES[index];
        const panel = $('#tells-' + index);

        let items = '';
        for (let j = 0; j < message.tells.length; j = j + 1) {
            items = items + '<li>' + esc(message.tells[j]) + '</li>';
        }

        panel.innerHTML =
            '<div class="msg-why ' + (message.scam ? 'bad' : 'good') + '">' +
            '<p class="scoreline">' + (message.scam ? 'This one is a scam.' : 'This one is real.') + '</p>' +
            '<ul class="tells">' + items + '</ul>' +
            '</div>';
        panel.hidden = false;
        button.hidden = true;
    });
}

draw();
