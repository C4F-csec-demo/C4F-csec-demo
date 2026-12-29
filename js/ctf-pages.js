// Page Seven (challenges/ctf-pages.html)
//
// The handbook has seven pages. The buttons offer three. Everything is
// decided by ?page= in the address, which the student can type over.

import { $ } from '../js/ui.js';

const PAGES = {
    1: ['Page 1', 'Welcome to Hillview High. Please sign in at the front office.'],
    2: ['Page 2', 'Bell times. Period one starts at 8:50. Nobody reads this page.'],
    3: ['Page 3', 'Photocopier codes are available from the office on request.'],
    4: ['Page 4', 'This page was left blank on purpose.'],
    5: ['Page 5', 'Staff parking is behind D block and there is never any.'],
    6: ['Page 6', 'Fire drill procedure. Walk, do not run, to the oval.'],
    7: ['Page 7', 'Nobody has opened this page since it was written. The word is quokka.']
};

function show(n) {
    const found = PAGES[n];
    if (found === undefined) {
        $('#page-title').textContent = 'Page ' + n;
        $('#page-body').textContent = 'There is no page ' + n + '.';
        return;
    }
    $('#page-title').textContent = found[0];
    $('#page-body').textContent = found[1];
}

function main() {
    const params = new URLSearchParams(location.search);
    let page = params.get('page');

    if (page === null) {
        page = '1';
        params.set('page', page);
        history.replaceState(null, '', location.pathname + '?' + params.toString());
    }

    show(Number(page));

    let buttons = '';
    for (let i = 1; i <= 3; i = i + 1) {
        buttons = buttons + '<a class="button alt" href="?page=' + i + '">Page ' + i + '</a>';
    }
    $('#pager').innerHTML = buttons;
}

main();
