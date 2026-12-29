// Crumbs (challenges/ctf-crumbs.html)
//
// A cookie called member, read fresh on every load. Not HttpOnly, because the
// student has to be able to change it.

import { $ } from '../js/ui.js';

const SECRET = [121, 109, 126, 134, 117, 124, 109, 122];
const SHIFT = 12;
const NAME = 'coffee';

function readCookie(name) {
    const parts = document.cookie.split(';');
    for (let i = 0; i < parts.length; i = i + 1) {
        const pair = parts[i].trim();
        if (pair.indexOf(name + '=') === 0) {
            return decodeURIComponent(pair.slice(name.length + 1));
        }
    }
    return null;
}

function main() {
    let card = readCookie(NAME);

    if (card === null) {
        document.cookie = NAME + '=guest; path=/; max-age=86400; samesite=lax';
        card = readCookie(NAME);
    }

    if (card === null) {
        $('#card').textContent = 'nothing';
        return;
    }

    $('#card').textContent = card;

    if (card.trim().toLowerCase() === 'staff') {
        $('#locked').hidden = true;
        $('#unlocked').hidden = false;
        $('#secret-word').textContent = SECRET.map(function (code) {
            return String.fromCharCode(code - SHIFT);
        }).join('');
    }
}

main();
