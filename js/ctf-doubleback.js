// Double Back (challenges/ctf-doubleback.html)
//
// A hidden field holding Base64. Finding it is Lesson 5, undoing it is
// Lesson 3. The button does nothing except say so.

import { $, showMessage } from '../js/ui.js';

function main() {
    $('#signup-button').onclick = function () {
        showMessage($('#signup-msg'), 'Sign-ups are closed. Nothing on this form does anything.');
    };
}

main();
