// Relay (challenges/ctf-relay.html)
//
// Fetches a file whose contents are Caesar-shifted. Network tab to find it,
// Lesson 2 to read it.

const SOURCE = '../data/relay-note.json';

async function main() {
    try {
        const response = await fetch(SOURCE, { cache: 'no-store' });
        await response.json();
    } catch (err) {
        console.log('relay: no answer');
    }
}

main();
