// Shared by the Lesson 8 inbox pages (inbox-demo and inbox).

import { esc } from '../js/ui.js';

// Draws one message as a card. `reveal` decides whether the tells are shown
// underneath straight away (the demo) or stay hidden until marked (the
// challenge).
export function messageCard(message, index) {
    return '' +
        '<article class="msg-card" data-index="' + index + '">' +
        '  <div class="msg-head">' +
        '    <div class="msg-from"><span class="msg-name">' + esc(message.fromName) + '</span>' +
        '      <span class="msg-addr">&lt;' + esc(message.fromAddress) + '&gt;</span></div>' +
        '    <div class="msg-when">' + esc(message.when) + '</div>' +
        '  </div>' +
        '  <h3 class="msg-subject">' + esc(message.subject) + '</h3>' +
        '  <div class="msg-body">' + message.body + '</div>' +
        '</article>';
}

export const DEMO_MESSAGES = [
    {
        fromName: 'Hillview High IT',
        fromAddress: 'no-reply@hillview-high-security.example',
        when: 'Today, 4:52 am',
        subject: 'URGENT: your account will be DELETED in 24 hours',
        scam: true,
        body: '<p>Dear Student,</p>' +
            '<p>Our records show your Hillview High account has not been verified. ' +
            'If you do not confirm within <b>24 hours</b> your account and all of your ' +
            'work will be permanently deleted.</p>' +
            '<p><span class="fake-link">Click here to keep your account</span></p>' +
            '<p>Do not ignore this message.</p>',
        tells: [
            'It is in a hurry. Nothing real at a school is ever a 24 hour deadline.',
            'It calls you "Dear Student". The school knows your name.',
            'The address after the @ is hillview-high-security.example, which is not the school.',
            'It arrived at 4:52 in the morning.'
        ]
    },
    {
        fromName: 'Hillview High IT',
        fromAddress: 'support@hillviewhigh.example.account-check.example',
        when: 'Today, 11:03 am',
        subject: 'Action needed on your library account',
        scam: true,
        body: '<p>Hi Sam,</p>' +
            '<p>There is a problem with your library record and two books are showing as ' +
            'overdue. Please sign in and check before Friday so you do not get a fine.</p>' +
            '<p><span class="fake-link">Review your library account</span></p>' +
            '<p>Thanks,<br>Hillview High Library</p>',
        tells: [
            'This one is much better. It uses a name, it is not shouting, and a library fine is a believable thing.',
            'The address is the giveaway. Read it to the end: the real site is the last bit before the first slash, which is account-check.example.',
            'hillviewhigh.example is sitting in the middle as decoration. Anybody can put any words at the front.'
        ]
    },
    {
        fromName: 'Hillview High Library',
        fromAddress: 'library@hillviewhigh.example',
        when: 'Tuesday, 2:15 pm',
        subject: 'Book club moved to Thursday',
        scam: false,
        body: '<p>Hi Sam,</p>' +
            '<p>Quick one: book club is moving to Thursday lunch this week because the ' +
            'library is being used for Year 9 exams on Wednesday.</p>' +
            '<p>Same room, same time. No need to reply.</p>' +
            '<p>Ms Oyelaran</p>',
        tells: [
            'Dull, specific and true to life. Nothing is on fire.',
            'The address after the @ is just hillviewhigh.example, with nothing bolted on.',
            'It does not want you to do anything, which is the strongest signal of all.'
        ]
    }
];

export const INBOX_MESSAGES = [
    {
        fromName: 'Pixel Pals Support',
        fromAddress: 'security@pixelpals-verify.example',
        when: 'Today, 3:31 am',
        subject: 'Someone logged into your account from Brazil',
        scam: true,
        body: '<p>We detected a login to your Pixel Pals account from <b>Brazil</b> at 3:14 am.</p>' +
            '<p>If this was not you, secure your account <b>immediately</b>. This link expires in 15 minutes.</p>' +
            '<p><span class="fake-link">Secure my account now</span></p>',
        why: 'Scares you, rushes you, and gives you one button. The address after the @ is pixelpals-verify.example, which is not Pixel Pals.'
    },
    {
        fromName: 'Hillview High',
        fromAddress: 'admin@hillviewhigh.example',
        when: 'Monday, 9:02 am',
        subject: 'Year 8 camp: permission form due 14 March',
        scam: false,
        body: '<p>Hi Sam,</p>' +
            '<p>A reminder that the Year 8 camp permission form is due on 14 March. ' +
            'Paper copies are at the front office if you have lost yours.</p>' +
            '<p>If you have already handed it in, ignore this.</p>' +
            '<p>Hillview High Office</p>',
        why: 'Real. A deadline two weeks away is not a rush, the address is the plain school one, and it tells you how to ignore it.'
    },
    {
        fromName: 'Sam Okafor',
        fromAddress: 'sam.okafor@hillviewhigh.example',
        when: 'Today, 12:40 pm',
        subject: 'did you get the maths sheet',
        scam: false,
        body: '<p>hey did mr d send the maths sheet to you? i cant find it anywhere</p>' +
            '<p>also are you going on thursday</p>',
        why: 'Real. A friend asking a normal question. Nothing to click, nothing to log into, nothing to lose.'
    },
    {
        fromName: 'Hillview High IT Helpdesk',
        fromAddress: 'it-helpdesk@hillviewhigh-support.example',
        when: 'Today, 5:08 am',
        subject: 'Mailbox full - action required',
        scam: true,
        body: '<p>Dear User,</p>' +
            '<p>Your mailbox has reached 99% capacity. Incoming mail will be rejected ' +
            'unless you increase your quota today.</p>' +
            '<p><span class="fake-link">Increase mailbox quota</span></p>',
        why: 'Scam. "Dear User" instead of your name, a made-up emergency, and the address has -support bolted onto the end of the school name.'
    },
    {
        fromName: 'ParcelDrop',
        fromAddress: 'tracking@parceldrop-au-delivery.example',
        when: 'Today, 7:22 am',
        subject: 'Your parcel could not be delivered',
        scam: true,
        body: '<p>Your parcel is being held at our depot because a small customs fee ' +
            'of <b>$2.40</b> is outstanding.</p>' +
            '<p>Pay within 48 hours or your parcel will be returned to sender.</p>' +
            '<p><span class="fake-link">Pay $2.40 and release my parcel</span></p>',
        why: 'Scam, and a famous one. The tiny amount is the trick: $2.40 feels too small to bother checking. They are not after $2.40, they are after your card.'
    },
    {
        fromName: 'Hillview High Library',
        fromAddress: 'library@hillviewhigh.example',
        when: 'Today, 10:15 am',
        subject: 'Overdue: The Hobbit',
        scam: false,
        body: '<p>Hi Sam,</p>' +
            '<p>The Hobbit was due back on Friday. No fine yet, just bring it to the ' +
            'library desk whenever you are next passing.</p>' +
            '<p>Ms Oyelaran</p>',
        why: 'Real, and a good one to get wrong. It says overdue, which sounds alarming, but look at what it actually asks: bring a book back some time. No link, no deadline, correct address.'
    }
];
