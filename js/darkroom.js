// The Darkroom (challenges/darkroom.html)
//
// A teaching tool, not a challenge. Four ways of developing a picture:
//
//   As it comes          what your eye sees
//   Turn up the contrast stretches a narrow range of shades across the whole
//                        scale, so a word painted five shades lighter than a
//                        black background becomes white on black
//   Split the colours    shows one colour channel on its own, stretched, so
//                        something written into the blue alone stands out
//   The bottom bit       shows only the very last bit of each pixel's value.
//                        That bit changes a colour by 1 part in 255, so it is
//                        invisible, which makes it a good place to hide a
//                        picture inside a picture.
//
// Everything runs here in the browser. No picture is uploaded anywhere.

import { $ } from '../js/ui.js';

// Only pictures from this site's own images folder can be loaded by name
const SHELF = [
    { file: 'cave.png', label: 'cave' },
    { file: 'reef.png', label: 'reef' },
    { file: 'static.png', label: 'static' },
    { file: 'harbour-demo.png', label: 'harbour (demo)' },
    { file: 'forest-demo.png', label: 'forest (demo)' },
    { file: 'rooftop-demo.png', label: 'rooftop (demo)' }
];

const EXPLAIN = {
    plain: 'This is the picture as your eye sees it. If something is hidden in here, it is hidden <b>in the pixels</b>, not stuck on the end of the file. That was last week.',
    contrast: 'Stretching the shades. If a whole picture only uses shades 11 to 16, your eye calls all of it black. Spread those six shades across the full range from black to white and anything painted in them becomes obvious.',
    channel: 'Every pixel is three numbers: how much red, how much green, how much blue. Looking at one on its own, stretched out, shows anything written into that colour alone. Your eye can only see all three mixed together.',
    bit: 'The last bit of a number changes it by one. A blue of 140 against a blue of 141 is the same blue to any eye and any screen. So the bottom bit is free space, and a whole picture fits in it. White here means that bit was a 1.'
};

const canvas = $('#canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

let source = null;
let mode = 'plain';
let channel = 2;

function drawShelf() {
    let html = '';
    for (let i = 0; i < SHELF.length; i = i + 1) {
        html = html + '<button data-pic="' + SHELF[i].file + '">' + SHELF[i].label + '</button>';
    }
    $('#shelf').innerHTML = html;
}

function markShelf(file) {
    const buttons = $('#shelf').querySelectorAll('button');
    for (let i = 0; i < buttons.length; i = i + 1) {
        buttons[i].classList.toggle('on', buttons[i].dataset.pic === file);
    }
}

function loadByName(file) {
    let allowed = false;
    for (let i = 0; i < SHELF.length; i = i + 1) {
        if (SHELF[i].file === file) {
            allowed = true;
        }
    }
    if (!allowed) {
        return;
    }

    const img = new Image();
    img.onload = function () {
        source = img;
        markShelf(file);
        render();
    };
    img.src = '../images/' + file;
}

function loadFromDisk(blobFile) {
    if (!blobFile) {
        return;
    }
    const url = URL.createObjectURL(blobFile);
    const img = new Image();
    img.onload = function () {
        source = img;
        markShelf('');
        render();
        URL.revokeObjectURL(url);
    };
    img.src = url;
}

// Spread whatever range of values the picture actually uses across 0 to 255,
// then push it further by the slider amount
function stretch(values, amount) {
    let low = 255;
    let high = 0;

    for (let i = 0; i < values.length; i = i + 1) {
        if (values[i] < low) {
            low = values[i];
        }
        if (values[i] > high) {
            high = values[i];
        }
    }

    const span = Math.max(1, high - low);
    const out = new Uint8ClampedArray(values.length);

    for (let i = 0; i < values.length; i = i + 1) {
        const scaled = ((values[i] - low) / span) * 255;
        const mid = 128 + (scaled - 128) * amount;
        out[i] = mid;
    }

    return out;
}

function render() {
    if (source === null) {
        return;
    }

    canvas.width = source.naturalWidth;
    canvas.height = source.naturalHeight;
    ctx.drawImage(source, 0, 0);

    const picture = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = picture.data;
    const count = data.length / 4;

    if (mode === 'contrast') {
        const grey = new Uint8ClampedArray(count);
        for (let i = 0; i < count; i = i + 1) {
            grey[i] = (data[i * 4] * 299 + data[i * 4 + 1] * 587 + data[i * 4 + 2] * 114) / 1000;
        }
        const lifted = stretch(grey, Number($('#contrast').value));
        for (let i = 0; i < count; i = i + 1) {
            data[i * 4] = lifted[i];
            data[i * 4 + 1] = lifted[i];
            data[i * 4 + 2] = lifted[i];
        }
        ctx.putImageData(picture, 0, 0);
    } else if (mode === 'channel') {
        const one = new Uint8ClampedArray(count);
        for (let i = 0; i < count; i = i + 1) {
            one[i] = data[i * 4 + channel];
        }
        const lifted = stretch(one, 1);
        for (let i = 0; i < count; i = i + 1) {
            data[i * 4] = lifted[i];
            data[i * 4 + 1] = lifted[i];
            data[i * 4 + 2] = lifted[i];
        }
        ctx.putImageData(picture, 0, 0);
    } else if (mode === 'bit') {
        for (let i = 0; i < count; i = i + 1) {
            const on = (data[i * 4 + channel] & 1) === 1 ? 255 : 0;
            data[i * 4] = on;
            data[i * 4 + 1] = on;
            data[i * 4 + 2] = on;
        }
        ctx.putImageData(picture, 0, 0);
    }

    $('#explain').innerHTML = EXPLAIN[mode];
    $('#contrast-controls').hidden = mode !== 'contrast';
    $('#channel-controls').hidden = mode !== 'channel' && mode !== 'bit';
}

function setMode(next) {
    mode = next;
    const buttons = document.querySelectorAll('.modes button');
    for (let i = 0; i < buttons.length; i = i + 1) {
        buttons[i].classList.toggle('on', buttons[i].dataset.mode === next);
    }
    render();
}

function setChannel(next) {
    channel = next;
    const buttons = document.querySelectorAll('.channel-row button');
    for (let i = 0; i < buttons.length; i = i + 1) {
        buttons[i].classList.toggle('on', Number(buttons[i].dataset.channel) === next);
    }
    render();
}

function main() {
    drawShelf();

    $('#shelf').addEventListener('click', function (event) {
        const button = event.target.closest('[data-pic]');
        if (button) {
            loadByName(button.dataset.pic);
        }
    });

    document.querySelector('.modes').addEventListener('click', function (event) {
        const button = event.target.closest('[data-mode]');
        if (button) {
            setMode(button.dataset.mode);
        }
    });

    $('#channel-controls').addEventListener('click', function (event) {
        const button = event.target.closest('[data-channel]');
        if (button) {
            setChannel(Number(button.dataset.channel));
        }
    });

    $('#contrast').oninput = function () {
        $('#contrast-value').textContent = $('#contrast').value + 'x';
        render();
    };

    const input = $('#file');
    const drop = $('#drop');

    input.onchange = function () {
        loadFromDisk(input.files[0]);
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
            loadFromDisk(event.dataTransfer.files[0]);
        }
    });

    // A challenge page can send you here with the right picture already loaded
    const wanted = new URLSearchParams(location.search).get('img');
    loadByName(wanted === null ? SHELF[0].file : wanted);
}

main();
