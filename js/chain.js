// Chain Reaction (challenges/chain.html)
//
// Challenge 3. Two requests, and the second one's address is only known once
// the first has answered. Reading this file, or the page source, gives away
// the first address and nothing else, so the Network tab is the way through.
//
// The page lights up three dots as it goes, which tells a student that
// something happened without telling them what.

const START = '../data/chain-start.json';

function light(id) {
    document.querySelector(id).classList.add('lit');
}

function say(text) {
    document.querySelector('#relay-status').textContent = text;
}

async function main() {
    light('#node1');
    say('Asking the server for the first file...');

    try {
        const first = await fetch(START, { cache: 'no-store' });
        const hop = await first.json();

        light('#node2');
        say('The first file answered. Fetching what it pointed at...');

        // The next address comes from the response, not from this file
        const nextUrl = '../data/' + hop.next;

        await new Promise(function (done) {
            setTimeout(done, 600);
        });

        const second = await fetch(nextUrl, { cache: 'no-store' });

        if (second.ok) {
            light('#node3');
            say('Done. Two files fetched, and neither one is on your screen.');
        } else {
            say('The second file answered ' + second.status + '.');
        }
    } catch (err) {
        say('Something went wrong on the way. Try reloading.');
    }
}

main();
