import { $ } from '../js/ui.js';
import { postCard, DEMO_PERSON } from '../js/l8-feeds.js';

function main() {
    $('#question').textContent = DEMO_PERSON.question;

    let html = '';
    for (let i = 0; i < DEMO_PERSON.posts.length; i = i + 1) {
        html = html + postCard(DEMO_PERSON.posts[i]);
    }
    $('#feed').innerHTML = html;

    $('#show').onclick = function () {
        $('#answer').innerHTML =
            '<div class="msg-why good">' +
            '<p class="scoreline">The answer is ' + DEMO_PERSON.answer + ' Street.</p>' +
            '<p>Post three says the street is named after the wattle on it. Post one says he lived there fifteen years. Post four even gives the number.</p>' +
            '<p><b>Not one of those posts was a mistake.</b> Hayfever, a garage sale, a fixed footpath. Every one is an ordinary thing to put online, and nobody leaked anything. They add up anyway, and that is the problem with the question, not with Tomas.</p>' +
            '</div>';
        $('#answer').hidden = false;
        $('#show').hidden = true;
    };
}

main();
