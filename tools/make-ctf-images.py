#!/usr/bin/env python3
"""
Builds the four pictures and files the Lesson 10 CTF challenges need.

Run it:   python3 tools/make-ctf-media.py
          python3 tools/make-ctf-media.py --check     (re-test, don't rebuild)

To use your own photos, put them in tools/source/ under these names. Any
format, any size, any shape, straight off a phone:

    field-notes   a PNG that gets the word painted across it, then a .txt name
    sunset        gets the word typed into its description
    washedout     gets squashed dark and flat, with faint text added
    lastbit       gets Base64 written into the last bit of every pixel

The script crops to shape, prepares each one, hides the word, and checks the
result both ways: invisible to the eye, readable once developed.

The PNGs must stay PNGs. Saving washedout or lastbit as JPEG destroys them.
"""

import base64
import os
import sys
import struct
from PIL import Image, ImageDraw, ImageFont, ImageOps
import piexif

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
IMAGES = os.path.join(ROOT, "images")
FILES = os.path.join(ROOT, "files")
SOURCE = os.path.join(HERE, "source")

W, H = 960, 640

FLAG_MISLABELLED = "IBIS"
FLAG_SNAPSHOT = "harpoon"
FLAG_WASHEDOUT = "PORCUPINE"
FLAG_LASTBIT = "tuba"


def font(size):
    """A bold sans font at the size asked for.

    Pillow does not ship a scalable font, so this tries the usual names on
    Windows, macOS and Linux. On Windows a bare filename is enough, because
    Pillow searches the system font folder. The last resort is Pillow's own
    default at the right size, which is why the size argument is passed: the
    older load_default() with no size gives an 8-pixel bitmap font, and text
    drawn with that is far too small to hide a word in."""
    candidates = [
        "DejaVuSans-Bold.ttf", "arialbd.ttf", "Arial Bold.ttf", "seguisb.ttf",
        "Helvetica.ttc", "LiberationSans-Bold.ttf", "DejaVuSans.ttf", "arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/Library/Fonts/Arial Bold.ttf",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        "C:\\Windows\\Fonts\\arialbd.ttf",
    ]
    for name in candidates:
        try:
            return ImageFont.truetype(name, size)
        except (OSError, IOError):
            continue
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        return ImageFont.load_default()


def centred_mask(word, size=140):
    mask = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(mask)
    f = font(size)
    box = d.textbbox((0, 0), word, font=f)
    d.text(((W - (box[2] - box[0])) / 2 - box[0], (H - (box[3] - box[1])) / 2 - box[1]),
           word, font=f, fill=255)

    # If the font fell back to something tiny the word will be unreadable and
    # the challenge will not work, so say so here rather than at the end.
    if (box[2] - box[0]) < W * 0.2:
        print("  WARNING: no scalable font found, the text is only %d pixels wide."
              % (box[2] - box[0]))
        print("           Install DejaVu or Arial, or upgrade Pillow to 10.1 or newer.")
    return mask


def gradient(top, bottom):
    img = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(img)
    for y in range(H):
        t = y / (H - 1)
        d.line([(0, y), (W, y)], fill=(int(top[0] + (bottom[0] - top[0]) * t),
                                       int(top[1] + (bottom[1] - top[1]) * t),
                                       int(top[2] + (bottom[2] - top[2]) * t)))
    return img


def source_or(name, builder):
    """Your photo if there is one, otherwise something drawn. Crops to shape
    rather than squashing, and honours the rotation a phone writes in."""
    for ext in [".png", ".jpg", ".jpeg", ".JPG", ".PNG", ".webp", ".heic"]:
        path = os.path.join(SOURCE, name + ext)
        if os.path.exists(path):
            img = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
            return ImageOps.fit(img, (W, H), method=Image.LANCZOS)
    return builder()


def has_source(name):
    for ext in [".png", ".jpg", ".jpeg", ".JPG", ".PNG", ".webp", ".heic"]:
        if os.path.exists(os.path.join(SOURCE, name + ext)):
            return True
    return False


def squash_dark(img, floor=10, spread=3):
    """Flatten a photo into a few near-black shades, so faint text has
    somewhere to hide and the contrast stretch has room to work later."""
    grey = ImageOps.autocontrast(img.convert("L"), cutoff=1)
    out = Image.new("RGB", img.size)
    src = grey.load()
    dst = out.load()
    for y in range(img.size[1]):
        for x in range(img.size[0]):
            v = floor + int(src[x, y] / 255 * spread)
            dst[x, y] = (v, v, v + 2)
    return out


def paint_faint(img, word, lift=3):
    """One flat value, a few shades above the brightest thing in the picture."""
    img = img.copy()
    px = img.load()
    mask = centred_mask(word, size=112).load()
    brightest = 0
    for y in range(H):
        for x in range(W):
            v = max(px[x, y])
            if v > brightest:
                brightest = v
    target = min(255, brightest + lift)
    for y in range(H):
        for x in range(W):
            if mask[x, y] > 128:
                px[x, y] = (target, target, target)
    return img


def write_bottom_bit(img, text):
    img = img.copy()
    px = img.load()
    mask = centred_mask(text, size=120).load()
    for y in range(H):
        for x in range(W):
            r, g, b = px[x, y]
            px[x, y] = (r, g, (b & ~1) | (1 if mask[x, y] > 128 else 0))
    return img


def ink_fraction(channel):
    values = list(channel.getdata())
    high = max(values)
    low = min(values)
    if high - low < 2:
        return 0.0
    cut = low + (high - low) * 0.75
    return sum(1 for v in values if v > cut) / len(values)


def worst_visible_change(before, after):
    a = before.load()
    b = after.load()
    worst = 0.0
    for y in range(0, H, 2):
        for x in range(0, W, 2):
            r1, g1, b1 = a[x, y]
            r2, g2, b2 = b[x, y]
            dr, dg, db = r2 - r1, g2 - g1, b2 - b1
            seen = (0.30 * dr * dr + 0.59 * dg * dg + 0.11 * db * db) ** 0.5
            if seen > worst:
                worst = seen
    return worst


def verdict(seen):
    if seen < 4:
        return "invisible"
    if seen < 10:
        return "faintly visible"
    return "TOO VISIBLE"


# -- the four pieces of media ----------------------------------------------

def draw_bird():
    img = gradient((226, 238, 248), (176, 198, 220))
    d = ImageDraw.Draw(img)
    d.ellipse([300, 180, 660, 420], fill=(250, 250, 252))
    d.polygon([(560, 270), (700, 296), (560, 322)], fill=(226, 180, 90))
    d.ellipse([380, 240, 420, 280], fill=(40, 40, 48))
    return img


def draw_sunset():
    img = gradient((250, 206, 150), (134, 90, 140))
    d = ImageDraw.Draw(img)
    d.ellipse([600, 150, 790, 340], fill=(255, 238, 180))
    d.polygon([(0, H), (320, 400), (640, H)], fill=(58, 46, 74))
    return img


def draw_night():
    img = Image.new("RGB", (W, H), (14, 13, 19))
    d = ImageDraw.Draw(img)
    d.polygon([(0, H), (300, 400), (600, H)], fill=(17, 16, 22))
    d.rectangle([700, 300, 900, H], fill=(16, 15, 21))
    return img


def draw_water():
    img = gradient((120, 176, 196), (40, 72, 104))
    d = ImageDraw.Draw(img)
    d.ellipse([120, 180, 500, 500], fill=(86, 140, 170))
    d.ellipse([520, 240, 860, 540], fill=(70, 116, 150))
    return img


def build_mislabelled():
    """A PNG under a .txt name, with the word painted plainly on the picture.
    Students find out what it really is, then look at it."""
    img = source_or("field-notes", draw_bird)
    d = ImageDraw.Draw(img)
    f = font(110)
    box = d.textbbox((0, 0), FLAG_MISLABELLED, font=f)
    x = (W - (box[2] - box[0])) / 2 - box[0]
    if (box[2] - box[0]) < W * 0.2:
        print("  WARNING: no scalable font found, the painted word is tiny.")
    # a dark plate behind the word so it stays readable on any photo
    d.rectangle([x - 24, 436, x + (box[2] - box[0]) + 24, 436 + (box[3] - box[1]) + 40],
                fill=(18, 20, 28))
    d.text((x, 450), FLAG_MISLABELLED, font=f, fill=(255, 255, 255))
    path = os.path.join(FILES, "field-notes.txt")
    img.save(path, "PNG")
    return path, "field-notes", 0.0, "PNG under a .txt name, word painted on it"


def build_snapshot():
    """An ordinary JPEG with the word typed into its description field."""
    img = source_or("sunset", draw_sunset)
    exif = piexif.dump({
        "0th": {
            piexif.ImageIFD.Make: "Canon",
            piexif.ImageIFD.Model: "EOS 200D",
            piexif.ImageIFD.DateTime: "2026:11:02 18:41:10",
            piexif.ImageIFD.ImageDescription: "Last one before the battery died. Word for the CTF is " + FLAG_SNAPSHOT + ".",
        },
        "Exif": {
            piexif.ExifIFD.DateTimeOriginal: "2026:11:02 18:41:10",
            piexif.ExifIFD.FNumber: (56, 10),
            piexif.ExifIFD.ISOSpeedRatings: 200,
        },
        "GPS": {}, "1st": {}, "thumbnail": None,
    })
    path = os.path.join(FILES, "sunset.jpg")
    img.save(path, "JPEG", quality=90, exif=exif)
    return path, "sunset", 0.0, "JPEG with the word in its description"


def build_washedout():
    base = squash_dark(source_or("washedout", draw_night))
    img = paint_faint(base, FLAG_WASHEDOUT)
    path = os.path.join(IMAGES, "washedout.png")
    img.save(path, "PNG")
    return path, "washedout", worst_visible_change(base, img), "faint text, needs the contrast"


def build_lastbit():
    coded = base64.b64encode(FLAG_LASTBIT.encode()).decode()
    base = source_or("lastbit", draw_water)
    img = write_bottom_bit(base, coded)
    path = os.path.join(IMAGES, "lastbit.png")
    img.save(path, "PNG")
    return path, "lastbit", worst_visible_change(base, img), "bottom bit holds " + coded + ", decodes to " + FLAG_LASTBIT


def check_file(path, kind):
    img = Image.open(path)
    fmt = img.format
    img = img.convert("RGB")

    if kind == "mislabelled":
        if fmt != "PNG":
            return False, "the bytes are not a PNG any more, so the challenge makes no sense"
        return True, "really a PNG, word painted on it"

    if kind == "snapshot":
        if fmt != "JPEG":
            return False, "should be a JPEG"
        raw = piexif.load(path)
        desc = raw["0th"].get(piexif.ImageIFD.ImageDescription, b"").decode("utf-8", "ignore")
        return FLAG_SNAPSHOT in desc, "description reads: " + desc[:60]

    if kind == "washedout":
        if fmt != "PNG":
            return False, "NOT A PNG, which breaks this one completely"
        ink = ink_fraction(ImageOps.autocontrast(img.convert("L"), cutoff=0))
        return 0.01 < ink < 0.35, "word covers %.1f%% once the contrast goes up" % (ink * 100)

    if fmt != "PNG":
        return False, "NOT A PNG, which breaks this one completely"
    plane = img.split()[2].point(lambda v: 255 if (v & 1) else 0)
    ink = ink_fraction(plane)
    return 0.01 < ink < 0.35, "text covers %.1f%% of the bottom bit" % (ink * 100)


def main():
    only_check = "--check" in sys.argv

    os.makedirs(IMAGES, exist_ok=True)
    os.makedirs(FILES, exist_ok=True)

    jobs = [
        (build_mislabelled, "mislabelled"),
        (build_snapshot, "snapshot"),
        (build_washedout, "washedout"),
        (build_lastbit, "lastbit"),
    ]

    made = []

    if not only_check:
        for build, kind in jobs:
            path, source_name, seen, note = build()
            made.append((path, kind, source_name, seen, note))

        print("Built:")
        for path, kind, source_name, seen, note in made:
            where = "your photo" if has_source(source_name) else "placeholder"
            shown = verdict(seen) if seen > 0 else "n/a"
            print("  %-18s %8d bytes  %-12s %-16s %s"
                  % (os.path.basename(path), os.path.getsize(path), where, shown, note))
        print("")

    print("Checking:")
    all_ok = True
    for path, kind in [(os.path.join(FILES, "field-notes.txt"), "mislabelled"),
                       (os.path.join(FILES, "sunset.jpg"), "snapshot"),
                       (os.path.join(IMAGES, "washedout.png"), "washedout"),
                       (os.path.join(IMAGES, "lastbit.png"), "lastbit")]:
        if not os.path.exists(path):
            print("  %-18s not built yet" % os.path.basename(path))
            all_ok = False
            continue
        ok, detail = check_file(path, kind)
        if not ok:
            all_ok = False
        print("  %-18s %-6s %s" % (os.path.basename(path), "ok" if ok else "CHECK", detail))

    print("")
    print("All four passed." if all_ok else "Something did not pass. Try a different source photo.")
    print("")
    print("Flags:")
    print("  ctf-mislabelled  " + FLAG_MISLABELLED.lower())
    print("  ctf-snapshot     " + FLAG_SNAPSHOT)
    print("  ctf-washedout    " + FLAG_WASHEDOUT.lower())
    print("  ctf-lastbit      " + FLAG_LASTBIT)


if __name__ == "__main__":
    main()
