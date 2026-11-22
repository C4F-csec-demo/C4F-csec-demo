// Reads the notes a camera writes inside a JPEG (EXIF).
//
// Lifted almost unchanged from expo/photo.js, which was written for the Have a
// Go expo and already works offline. Turned into a module so the File X-ray can
// import it. If you fix a bug in one, fix it in the other.

const TYPE_SIZE = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];

export const IFD0_TAGS = {
    270: 'Description',
    271: 'Make',
    272: 'Model',
    274: 'Orientation',
    305: 'Software',
    306: 'DateTime',
    315: 'Artist',
    33432: 'Copyright'
};

export const EXIF_TAGS = {
    33434: 'ExposureTime',
    33437: 'FNumber',
    34855: 'ISO',
    36867: 'DateTimeOriginal',
    37386: 'FocalLength',
    40962: 'PixelX',
    40963: 'PixelY',
    42035: 'LensMake',
    42036: 'LensModel',
    37510: 'UserComment'
};

function readValue(view, tiffStart, entryOffset, little) {
    const type = view.getUint16(entryOffset + 2, little);
    const count = view.getUint32(entryOffset + 4, little);

    if (type < 1 || type > 12) {
        return null;
    }

    const total = TYPE_SIZE[type] * count;
    let valueOffset;

    if (total <= 4) {
        valueOffset = entryOffset + 8;
    } else {
        valueOffset = tiffStart + view.getUint32(entryOffset + 8, little);
    }

    if (valueOffset < 0 || valueOffset + total > view.byteLength) {
        return null;
    }

    const out = [];
    let i;

    if (type === 2) {
        let s = '';
        for (i = 0; i < count; i = i + 1) {
            const code = view.getUint8(valueOffset + i);
            if (code === 0) {
                break;
            }
            s = s + String.fromCharCode(code);
        }
        return s.replace(/^\s+|\s+$/g, '');
    }

    for (i = 0; i < count; i = i + 1) {
        const at = valueOffset + i * TYPE_SIZE[type];
        if (type === 1 || type === 6 || type === 7) {
            out.push(view.getUint8(at));
        } else if (type === 3) {
            out.push(view.getUint16(at, little));
        } else if (type === 4) {
            out.push(view.getUint32(at, little));
        } else if (type === 9) {
            out.push(view.getInt32(at, little));
        } else if (type === 5) {
            const num = view.getUint32(at, little);
            const den = view.getUint32(at + 4, little);
            out.push(den === 0 ? 0 : num / den);
        } else if (type === 10) {
            const snum = view.getInt32(at, little);
            const sden = view.getInt32(at + 4, little);
            out.push(sden === 0 ? 0 : snum / sden);
        } else {
            out.push(view.getUint8(at));
        }
    }

    if (out.length === 1) {
        return out[0];
    }
    return out;
}

function readIfd(view, tiffStart, ifdOffset, little) {
    const tags = {};

    if (ifdOffset + 2 > view.byteLength) {
        return tags;
    }

    const count = view.getUint16(ifdOffset, little);

    for (let i = 0; i < count; i = i + 1) {
        const entry = ifdOffset + 2 + i * 12;
        if (entry + 12 > view.byteLength) {
            break;
        }
        const tag = view.getUint16(entry, little);
        tags[tag] = readValue(view, tiffStart, entry, little);
    }

    return tags;
}

function readTiff(view, tiffStart) {
    if (tiffStart + 8 > view.byteLength) {
        return null;
    }

    const order = view.getUint16(tiffStart);
    let little;

    if (order === 0x4949) {
        little = true;
    } else if (order === 0x4D4D) {
        little = false;
    } else {
        return null;
    }

    if (view.getUint16(tiffStart + 2, little) !== 0x002A) {
        return null;
    }

    const firstIfd = view.getUint32(tiffStart + 4, little);
    const ifd0 = readIfd(view, tiffStart, tiffStart + firstIfd, little);

    let exif = {};
    let gps = {};

    if (ifd0[34665] !== undefined && typeof ifd0[34665] === 'number') {
        exif = readIfd(view, tiffStart, tiffStart + ifd0[34665], little);
    }

    if (ifd0[34853] !== undefined && typeof ifd0[34853] === 'number') {
        gps = readIfd(view, tiffStart, tiffStart + ifd0[34853], little);
    }

    return { ifd0: ifd0, exif: exif, gps: gps };
}

// Walks the JPEG's segments looking for the one marked Exif
export function findExif(buffer) {
    const view = new DataView(buffer);

    if (view.byteLength < 4) {
        return null;
    }

    if (view.getUint16(0) !== 0xFFD8) {
        return null;
    }

    let offset = 2;

    while (offset + 4 < view.byteLength) {
        if (view.getUint8(offset) !== 0xFF) {
            return null;
        }

        const marker = view.getUint8(offset + 1);

        if (marker === 0xD8 || marker === 0x01 || (marker >= 0xD0 && marker <= 0xD7)) {
            offset = offset + 2;
            continue;
        }

        if (marker === 0xDA || marker === 0xD9) {
            return null;
        }

        const size = view.getUint16(offset + 2);

        if (marker === 0xE1) {
            let tag = '';
            for (let i = 0; i < 4; i = i + 1) {
                tag = tag + String.fromCharCode(view.getUint8(offset + 4 + i));
            }
            if (tag === 'Exif') {
                return readTiff(view, offset + 10);
            }
        }

        offset = offset + 2 + size;
    }

    return null;
}

// Degrees, minutes, seconds to a plain decimal number
export function dms(parts, ref) {
    if (parts === null || parts === undefined) {
        return null;
    }

    let d = 0;
    let m = 0;
    let s = 0;

    if (typeof parts === 'number') {
        d = parts;
    } else {
        d = parts[0];
        if (parts.length > 1) {
            m = parts[1];
        }
        if (parts.length > 2) {
            s = parts[2];
        }
    }

    let dec = d + m / 60 + s / 3600;

    if (ref === 'S' || ref === 'W') {
        dec = -dec;
    }

    return dec;
}

// "2026:03:11 14:05:22" becomes "11/03/2026 at 14:05"
export function fmtDate(raw) {
    if (typeof raw !== 'string') {
        return null;
    }
    const m = raw.match(/^(\d{4}):(\d{2}):(\d{2})\s+(\d{2}):(\d{2})/);
    if (m === null) {
        return raw;
    }
    return m[3] + '/' + m[2] + '/' + m[1] + ' at ' + m[4] + ':' + m[5];
}
