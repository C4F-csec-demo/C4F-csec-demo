// Backstage (challenges/ctf-backstage.html)
//
// Fetches one file on load and does nothing with it. The answer is in the
// response, so the Network tab is the way in.

const SOURCE = '../data/backstage.json';

async function main() {
    try {
        const response = await fetch(SOURCE, { cache: 'no-store' });
        const data = await response.json();
        if (data.ok !== true) {
            console.log('backstage: odd answer');
        }
    } catch (err) {
        console.log('backstage: no answer');
    }
}

main();
