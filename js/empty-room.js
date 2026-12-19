// The Empty Room (challenges/empty-room.html)
//
// Challenge 1. The page fetches a small JSON file on load and then does
// nothing visible with it. The answer is in that response, so the only way to
// read it is to watch the conversation in the Network tab.
//
// The fetch is deliberately plain and obvious in this file. A student who
// Inspects the page, finds this URL and opens it directly has worked it out a
// different way, which is fine. The Network tab is the route Challenge 3 will
// need, so it is the one worth practising here.

const ROOM = '../data/room.json';

async function main() {
    try {
        const response = await fetch(ROOM, { cache: 'no-store' });
        const data = await response.json();

        // On purpose: nothing from `data` is ever put on the page.
        if (data.ok !== true) {
            console.log('room: unexpected answer');
        }
    } catch (err) {
        console.log('room: the call did not get through');
    }
}

main();
