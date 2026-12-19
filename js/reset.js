// The Password Reset (challenges/reset.html)

import { $ } from '../js/ui.js';
import { postCard, TARGET_PERSON } from '../js/l8-feeds.js';

function main() {
    $('#question').textContent = TARGET_PERSON.question;

    let html = '';
    for (let i = 0; i < TARGET_PERSON.posts.length; i = i + 1) {
        html = html + postCard(TARGET_PERSON.posts[i]);
    }
    $('#feed').innerHTML = html;
}

main();
