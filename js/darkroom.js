// The Darkroom. Loads a picture into a canvas and redraws it four ways:
// unchanged, contrast stretched, one colour channel, or the low bit of one
// channel. Nothing leaves the browser.

import { $ } from '../js/ui.js';

// Only these can be loaded by name, so ?img= can't point at anything else.
const SHELF = [
    { file: 'cave.png', label: 'cave' },
    { file: 'reef.png', label: 'reef' },
    { file: 'static.png', label: 'static' },
    { file: 'harbour-demo.png', label: 'harbour (demo)' },
    { file: 'forest-demo.png', label: 'forest (demo)' },
    { file: 'rooftop-demo.png', label: 'rooftop (demo)' },
    { file: 'washedout.png', label: 'washed out (CTF)' },
    { file: 'lastbit.png', label: 'last bit (CTF)' }
];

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

function onShelf(file) {
    for (let i = 0; i < SHELF.length; i = i + 1) {
        if (SHELF[i].file === file) {
            return true;
        }
    }
    return false;
}

function note(text) {
    $('#pick-note').textContent = text;
}

function loadByName(file) {
    if (!onShelf(file)) {
        note('There is no picture called that on the shelf. Pick one above.');
        return;
    }

    const img = new Image();
    img.onload = function () {
        source = img;
        markShelf(file);
        note('Nothing is uploaded. The picture is read on this laptop.');
        render();
    };
    img.onerror = function () {
        note('That picture would not load.');
    };
    img.src = '../images/' + file;
}

function loadFromDisk(chosen) {
    if (!chosen) {
        return;
    }

    const url = URL.createObjectURL(chosen);
    const img = new Image();
    img.onload = function () {
        source = img;
        markShelf('');
        render();
        URL.revokeObjectURL(url);
    };
    img.src = url;
}

// Map whatever range of values the picture uses onto 0-255, then push harder
// by the slider amount.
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
        out[i] = 128 + (scaled - 128) * amount;
    }

    return out;
}

function paintGrey(data, values) {
    for (let i = 0; i < values.length; i = i + 1) {
        data[i * 4] = values[i];
        data[i * 4 + 1] = values[i];
        data[i * 4 + 2] = values[i];
    }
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
        paintGrey(data, stretch(grey, Number($('#contrast').value)));
        ctx.putImageData(picture, 0, 0);
    } else if (mode === 'channel') {
        const one = new Uint8ClampedArray(count);
        for (let i = 0; i < count; i = i + 1) {
            one[i] = data[i * 4 + channel];
        }
        paintGrey(data, stretch(one, 1));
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

    const wanted = new URLSearchParams(location.search).get('img');
    loadByName(wanted === null ? SHELF[0].file : wanted);
}

main();
