// The File X-ray (challenges/xray.html)
//
// A teaching tool, not a challenge. Drop a file in and it shows:
//   1. the first 16 bytes, and what file type those bytes mean
//   2. whether the name on the file and the bytes inside it agree
//   3. every run of readable text found anywhere in the file
//   4. for a JPEG, the notes the camera wrote (including where it was taken)
//
// Everything happens here in the browser. The file is never sent anywhere.

import { $, esc } from '../js/ui.js';
import { findExif, dms, fmtDate, IFD0_TAGS, EXIF_TAGS } from '../js/xray-exif.js';

// How many bytes to show in the hex dump
const PEEK = 16;

// The handshake at the start of each file type. "bytes" is matched from the
// very start of the file unless an offset is given.
const SIGNATURES = [
    { bytes: [0x89, 0x50, 0x4E, 0x47], name: 'PNG image', ext: ['png'], image: true },
    { bytes: [0xFF, 0xD8, 0xFF], name: 'JPEG photo', ext: ['jpg', 'jpeg'], image: true },
    { bytes: [0x47, 0x49, 0x46, 0x38], name: 'GIF image', ext: ['gif'], image: true },
    { bytes: [0x42, 0x4D], name: 'BMP image', ext: ['bmp'], image: true },
    { bytes: [0x25, 0x50, 0x44, 0x46], name: 'PDF document', ext: ['pdf'], image: false },
    { bytes: [0x50, 0x4B, 0x03, 0x04], name: 'ZIP archive (or a Word, Excel or PowerPoint file)', ext: ['zip', 'docx', 'xlsx', 'pptx'], image: false },
    { bytes: [0x49, 0x44, 0x33], name: 'MP3 audio', ext: ['mp3'], image: false },
    { bytes: [0x4F, 0x67, 0x67, 0x53], name: 'OGG audio', ext: ['ogg'], image: false },
    { bytes: [0x66, 0x74, 0x79, 0x70], offset: 4, name: 'MP4 video', ext: ['mp4', 'm4v', 'mov'], image: false },
    { bytes: [0x1F, 0x8B], name: 'GZIP archive', ext: ['gz'], image: false }
];

function extensionOf(name) {
    const dot = name.lastIndexOf('.');
    if (dot < 0 || dot === name.length - 1) {
        return '';
    }
    return name.slice(dot + 1).toLowerCase();
}

function matches(bytes, signature) {
    const start = signature.offset === undefined ? 0 : signature.offset;
    if (bytes.length < start + signature.bytes.length) {
        return false;
    }
    for (let i = 0; i < signature.bytes.length; i = i + 1) {
        if (bytes[start + i] !== signature.bytes[i]) {
            return false;
        }
    }
    return true;
}

function identify(bytes) {
    for (let i = 0; i < SIGNATURES.length; i = i + 1) {
        if (matches(bytes, SIGNATURES[i])) {
            return SIGNATURES[i];
        }
    }
    return null;
}

// Does this look like it is just letters all the way down?
function looksLikeText(bytes) {
    const limit = Math.min(bytes.length, 512);
    if (limit === 0) {
        return false;
    }
    let readable = 0;
    for (let i = 0; i < limit; i = i + 1) {
        const b = bytes[i];
        if (b === 9 || b === 10 || b === 13 || (b >= 32 && b <= 126)) {
            readable = readable + 1;
        }
    }
    return readable / limit > 0.95;
}

function hex(n) {
    return n.toString(16).toUpperCase().padStart(2, '0');
}

function printable(n) {
    if (n >= 32 && n <= 126) {
        return String.fromCharCode(n);
    }
    return '.';
}

// The first 16 bytes, hex on the left and letters on the right. The bytes that
// gave the file away are highlighted in both.
function drawHexdump(bytes, signature) {
    const count = Math.min(bytes.length, PEEK);
    let markFrom = -1;
    let markTo = -1;

    if (signature !== null) {
        markFrom = signature.offset === undefined ? 0 : signature.offset;
        markTo = markFrom + signature.bytes.length;
    }

    let hexCells = '';
    let textCells = '';

    for (let i = 0; i < count; i = i + 1) {
        const isMark = i >= markFrom && i < markTo;
        const h = hex(bytes[i]) + (i === count - 1 ? '' : ' ');
        const t = esc(printable(bytes[i]));
        hexCells = hexCells + (isMark ? '<b>' + h + '</b>' : h);
        textCells = textCells + (isMark ? '<b>' + t + '</b>' : t);
    }

    $('#hexdump').innerHTML =
        '<div class="hex-row">' +
        '<span class="hex-offset">00000000</span>' +
        '<span class="hex-bytes">' + hexCells + '</span>' +
        '<span class="hex-text">' + textCells + '</span>' +
        '</div>';
}

function drawVerdict(name, bytes, signature) {
    const box = $('#verdict');
    const ext = extensionOf(name);
    const extLabel = ext === '' ? 'no ending at all' : '.' + ext;

    if (signature === null) {
        if (looksLikeText(bytes)) {
            box.className = 'verdict';
            box.innerHTML = 'These bytes are all ordinary letters, so this really is <b>a plain text file</b>. Nothing is pretending to be anything.';
        } else {
            box.className = 'verdict';
            box.innerHTML = 'These first bytes do not match any file type the X-ray knows. That does not mean the file is broken, just that it is something unusual.';
        }
        return;
    }

    const agrees = signature.ext.indexOf(ext) > -1;

    if (agrees) {
        box.className = 'verdict';
        box.innerHTML = 'The name says <b>' + esc(extLabel) + '</b> and the bytes say <b>' + esc(signature.name) + '</b>. They agree. This file is what it says it is.';
    } else {
        box.className = 'verdict mismatch';
        box.innerHTML = 'The name says <b>' + esc(extLabel) + '</b>, but the bytes say <b>' + esc(signature.name) + '</b>. The name is wrong. Believe the bytes.';
    }
}

// Every run of 4 or more readable characters, and roughly where it sits
function findStrings(bytes) {
    const found = [];
    let run = '';
    let runStart = 0;

    for (let i = 0; i < bytes.length; i = i + 1) {
        const b = bytes[i];
        if (b >= 32 && b <= 126) {
            if (run === '') {
                runStart = i;
            }
            run = run + String.fromCharCode(b);
        } else {
            if (run.length >= 4) {
                found.push({ at: runStart, text: run });
            }
            run = '';
        }
    }

    if (run.length >= 4) {
        found.push({ at: runStart, text: run });
    }

    return found;
}

// Squeezed photos and pictures throw up a lot of four-character accidents that
// look like text but are not ("}a\"g", "P8yJ"). Showing all of it sends a Year 7
// off hunting through noise, so by default we only keep runs that look like
// something a person wrote. The checkbox brings the rest back.
function looksWritten(text) {
    if (text.length < 6) {
        return false;
    }
    let letters = 0;
    for (let i = 0; i < text.length; i = i + 1) {
        const c = text.charAt(i);
        if ((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === ' ') {
            letters = letters + 1;
        }
    }
    if (letters / text.length < 0.6) {
        return false;
    }

    // Real writing has at least a couple of word-shaped pieces in it. A chunk
    // of squeezed photo data might have one by accident, rarely two.
    const words = text.match(/[A-Za-z]{2,}/g);
    if (words === null) {
        return false;
    }

    let wordish = 0;
    for (let i = 0; i < words.length; i = i + 1) {
        const word = words[i];
        const hasVowel = /[aeiou]/i.test(word);
        const allOneLetter = new Set(word.toLowerCase()).size === 1;
        if (hasVowel && !allOneLetter) {
            wordish = wordish + 1;
        }
    }

    return wordish >= 2;
}

let allStrings = [];

function drawStrings(bytes) {
    allStrings = findStrings(bytes);
    renderStrings(bytes.length);
}

function renderStrings(fileLength) {
    const box = $('#strings');
    const showEverything = $('#show-noise').checked;
    const found = showEverything ? allStrings : allStrings.filter(function (item) {
        return looksWritten(item.text);
    });

    $('#noise-count').textContent = showEverything
        ? ''
        : (allStrings.length - found.length) + ' scraps of binary noise hidden';

    if (found.length === 0) {
        box.innerHTML = showEverything
            ? '<p class="nothing">No readable text in this file at all.</p>'
            : '<p class="nothing">Nothing in this file looks like writing. Tick the box to see the raw scraps.</p>';
        return;
    }

    // Anything in the last 2% of the file is worth a second look, because that
    // is where things get stuck on the end
    const tailFrom = fileLength - Math.max(64, Math.floor(fileLength * 0.02));

    let rows = '';
    const shown = found.slice(0, 400);

    for (let i = 0; i < shown.length; i = i + 1) {
        const item = shown[i];
        const isTail = item.at >= tailFrom;
        rows = rows +
            '<div class="string-row' + (isTail ? ' tail' : '') + '">' +
            '<span class="string-at">' + (isTail ? 'near the end' : 'byte ' + item.at) + '</span>' +
            '<span class="string-text">' + esc(item.text) + '</span>' +
            '</div>';
    }

    if (found.length > shown.length) {
        rows = rows + '<p class="nothing">' + (found.length - shown.length) + ' more, not shown.</p>';
    }

    box.innerHTML = rows;
}

function factRow(label, value, hot) {
    return '<div class="fact-row' + (hot === true ? ' hot' : '') + '">' +
        '<span class="fact-label">' + esc(label) + '</span>' +
        '<span class="fact-value">' + esc(value) + '</span>' +
        '</div>';
}

function drawExif(buffer, signature) {
    const box = $('#exif');
    const map = $('#mapwrap');
    map.hidden = true;

    const isJpeg = signature !== null && signature.name === 'JPEG photo';

    if (!isJpeg) {
        box.innerHTML = '<p class="nothing">Only photos carry camera notes, and this is not one.</p>';
        return;
    }

    const data = findExif(buffer);

    if (data === null) {
        box.innerHTML = '<p class="nothing">This photo has no camera notes in it. Either the camera did not write any, or something stripped them out on the way here.</p>';
        return;
    }

    let rows = '';

    const ifd0Keys = Object.keys(IFD0_TAGS);
    for (let i = 0; i < ifd0Keys.length; i = i + 1) {
        const tag = ifd0Keys[i];
        const value = data.ifd0[tag];
        if (value !== undefined && value !== null && value !== '') {
            const label = IFD0_TAGS[tag];
            const hot = label === 'Description' || label === 'Artist';
            rows = rows + factRow(label, label === 'DateTime' ? fmtDate(value) : value, hot);
        }
    }

    const exifKeys = Object.keys(EXIF_TAGS);
    for (let i = 0; i < exifKeys.length; i = i + 1) {
        const tag = exifKeys[i];
        const value = data.exif[tag];
        if (value !== undefined && value !== null && value !== '') {
            const label = EXIF_TAGS[tag];
            const hot = label === 'UserComment';
            rows = rows + factRow(label, label === 'DateTimeOriginal' ? fmtDate(value) : value, hot);
        }
    }

    const lat = dms(data.gps[2], data.gps[1]);
    const lon = dms(data.gps[4], data.gps[3]);

    if (lat !== null && lon !== null && !Number.isNaN(lat) && !Number.isNaN(lon)) {
        rows = rows + factRow('Taken at', lat.toFixed(5) + ', ' + lon.toFixed(5), true);
        $('#maplink').href = 'https://www.google.com/maps?q=' + lat + ',' + lon;
        map.hidden = false;
    }

    if (rows === '') {
        box.innerHTML = '<p class="nothing">This photo has no camera notes in it.</p>';
        return;
    }

    box.innerHTML = rows;
}

let objectUrl = null;
let currentLength = 0;

function clearPicture() {
    if (objectUrl !== null) {
        URL.revokeObjectURL(objectUrl);
        objectUrl = null;
    }
    $('#rendered').hidden = true;
    $('#render').hidden = true;
}

function setUpRenderButton(file, signature) {
    if (signature === null || signature.image !== true) {
        return;
    }

    $('#render').hidden = false;
    $('#render').onclick = function () {
        objectUrl = URL.createObjectURL(new Blob([file], { type: 'image/*' }));
        $('#rendered-img').src = objectUrl;
        $('#rendered').hidden = false;
        $('#render').hidden = true;
    };
}

function fmtSize(bytes) {
    if (bytes < 1024) {
        return bytes + ' bytes';
    }
    if (bytes < 1048576) {
        return Math.round(bytes / 1024) + ' KB (' + bytes + ' bytes)';
    }
    return (Math.round(bytes / 104857.6) / 10) + ' MB (' + bytes + ' bytes)';
}

function show(file, buffer) {
    const bytes = new Uint8Array(buffer);
    const signature = identify(bytes);
    currentLength = bytes.length;

    $('#filename').textContent = file.name;
    $('#filesize').textContent = fmtSize(bytes.length);

    clearPicture();
    drawHexdump(bytes, signature);
    drawVerdict(file.name, bytes, signature);
    drawStrings(bytes);
    drawExif(buffer, signature);
    setUpRenderButton(file, signature);

    $('#scanning').hidden = true;
    $('#results').hidden = false;
    $('#results').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function handle(file) {
    if (!file) {
        return;
    }

    $('#results').hidden = true;
    $('#scanning').hidden = false;

    const reader = new FileReader();

    reader.onload = function () {
        // A beat on the scanning line, so the kids see it happen
        setTimeout(function () {
            show(file, reader.result);
        }, 450);
    };

    reader.onerror = function () {
        $('#scanning').hidden = true;
        window.alert('That file could not be read.');
    };

    reader.readAsArrayBuffer(file);
}

function main() {
    const drop = $('#drop');
    const input = $('#file');

    input.onchange = function () {
        handle(input.files[0]);
    };

    drop.addEventListener('dragover', function (event) {
        event.preventDefault();
        drop.classList.add('over');
    });

    drop.addEventListener('dragleave', function () {
        drop.classList.remove('over');
    });

    drop.addEventListener('drop', function (event) {
        event.preventDefault();
        drop.classList.remove('over');
        if (event.dataTransfer && event.dataTransfer.files.length > 0) {
            handle(event.dataTransfer.files[0]);
        }
    });

    drop.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            input.click();
        }
    });

    $('#show-noise').onchange = function () {
        renderStrings(currentLength);
    };

    $('#again').onclick = function () {
        $('#results').hidden = true;
        input.value = '';
        clearPicture();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
}

main();
