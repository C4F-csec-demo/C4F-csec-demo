// The invented social posts for Lesson 8, Challenge 3 and its demo page.

import { esc } from '../js/ui.js';

export function postCard(post) {
    const initials = post.who.split(' ').map(function (part) {
        return part.charAt(0);
    }).join('').slice(0, 2);

    return '' +
        '<article class="post">' +
        '  <div class="post-head">' +
        '    <div class="avatar">' + esc(initials) + '</div>' +
        '    <div><div class="post-who">' + esc(post.who) + '</div>' +
        '      <div class="post-where">' + esc(post.where) + '</div></div>' +
        '  </div>' +
        '  <p class="post-text">' + esc(post.text) + '</p>' +
        '  <p class="post-when">' + esc(post.when) + '</p>' +
        '</article>';
}

// Demo: a different person, a different question, worked through on the projector so the students' challenge is not solved for them.
export const DEMO_PERSON = {
    name: 'Tomas Brandt',
    question: 'What street did you grow up on?',
    answer: 'Wattle',
    posts: [
        { who: 'Tomas Brandt', where: 'Chirp', text: 'Fifteen years in this house and the council has finally fixed the footpath. Only took about forty emails.', when: '4 March' },
        { who: 'Tomas Brandt', where: 'Snapgram', text: 'Moving day! Goodbye to the old place. Mum still lives round the corner so I will be back constantly anyway.', when: '2 January' },
        { who: 'Tomas Brandt', where: 'Chirp', text: 'Every single year the wattle on our street drops pollen everywhere and every single year I forget my hayfever tablets. Named the street after it and everything.', when: '11 August' },
        { who: 'Tomas Brandt', where: 'Chirp', text: 'Garage sale saturday, number 14, come and take my old speakers please', when: '19 October' }
    ]
};

// Challenge
export const TARGET_PERSON = {
    name: 'Priya Raman',
    question: 'What was the name of your first pet?',
    answer: 'biscuit',
    posts: [
        {
            who: 'Priya Raman',
            where: 'Chirp',
            text: 'Starting a new job on Monday and I have already bought three notebooks I do not need. This is who I am now.',
            when: '28 January'
        },
        {
            who: 'Priya Raman',
            where: 'Snapgram',
            text: 'Beach day. Sunburnt in exactly the shape of my sunglasses. Worth it.',
            when: '9 February'
        },
        {
            who: 'Priya Raman',
            where: 'Chirp',
            text: 'Ten years ago today we brought home a very small and very loud puppy and I have not had a quiet morning since.',
            when: '3 March'
        },
        {
            who: 'Priya Raman',
            where: 'Snapgram',
            text: 'My sister has started calling the dog "the beige menace" and honestly, fair.',
            when: '17 March'
        },
        {
            who: 'Priya Raman',
            where: 'Chirp',
            text: 'Vet says he is a healthy weight which is a surprise to everyone who has met him',
            when: '2 April'
        },
        {
            who: 'Priya Raman',
            where: 'Snapgram',
            text: 'Biscuit has worked out how to open the pantry door. Ten years old and only now does he reveal his powers.',
            when: '21 April'
        }
    ]
};
