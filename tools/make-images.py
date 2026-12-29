#!/usr/bin/env python3
"""
Builds the six images for Lesson 9 (Hiding Things in Pictures).

Run it:   python3 tools/make-images.py
Output:   images/

Every image MUST stay a PNG. JPEG throws away exactly the information these
three tricks rely on: the faint one gets crushed, the blue one gets smeared,
and the bottom-bit one is destroyed completely. Do not re-save these as JPEG,
do not let an image optimiser near them.

To use your own photos, drop them in tools/source/ with these names. Any
common format, any size, any shape, straight off a phone is fine:

    harbour     demo 1, gets faint text
    forest      demo 2, gets blue-channel text
    rooftop     demo 3, gets bottom-bit text
    cave        challenge 1, gets faint text
    reef        challenge 2, gets blue-channel text
    static      challenge 3, gets bottom-bit text

The script crops to shape, prepares each photo so its trick will work, hides
the word, and checks the result. Run it with --check to re-test the pictures
already in images/ without rebuilding them.

The flags are the constants below. Change one, rerun, and update it in
Curriculum on the site too.
"""

import os
import sys
from PIL import Image, ImageDraw, ImageFont, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "images")
SOURCE = os.path.join(HERE, "source")

W, H = 960, 640

# ---------------------------------------------------------------- the answers

FLAG_FAINT = "LANTERN"
FLAG_CHANNEL = "PELICAN"
FLAG_BOTTOM = "ANCHOVY"

DEMO_FAINT = "BEACON"
DEMO_CHANNEL = "WALRUS"
DEMO_BOTTOM = "PICKLE"


def font(size):
    for path in [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def text_mask(word, size=150):
    """A black and white stencil of the word, same size as the images."""
    mask = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(mask)
    f = font(size)
    box = d.textbbox((0, 0), word, font=f)
    x = (W - (box[2] - box[0])) / 2 - box[0]
    y = (H - (box[3] - box[1])) / 2 - box[1]
    d.text((x, y), word, font=f, fill=255)
    return mask


def source_or(name, builder):
    """Your photo if there is one, otherwise a drawn placeholder.

    Crops to the right shape rather than squashing to it, and honours the
    rotation a phone writes into the file, so portrait shots do not come out
    sideways."""
    for ext in [".png", ".jpg", ".jpeg", ".JPG", ".PNG", ".jpeg", ".webp", ".heic"]:
        path = os.path.join(SOURCE, name + ext)
        if os.path.exists(path):
            img = Image.open(path)
            img = ImageOps.exif_transpose(img).convert("RGB")
            return ImageOps.fit(img, (W, H), method=Image.LANCZOS)
    return builder()


# ------------------------------------------------------------- placeholders

def gradient(top, bottom):
    img = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(img)
    for y in range(H):
        t = y / (H - 1)
        d.line([(0, y), (W, y)], fill=(
            int(top[0] + (bottom[0] - top[0]) * t),
            int(top[1] + (bottom[1] - top[1]) * t),
            int(top[2] + (bottom[2] - top[2]) * t),
        ))
    return img


def draw_dark(tint):
    """A very dark, very FLAT scene. Flatness matters twice over: a few shades
    of lift vanish against it, and when the contrast is pushed up later there
    is no gradient competing with the word for the range."""
    img = Image.new("RGB", (W, H), tint)
    d = ImageDraw.Draw(img)
    d.polygon([(0, H), (260, 420), (520, H)], fill=(tint[0] + 2, tint[1] + 2, tint[2] + 2))
    d.polygon([(420, H), (700, 380), (W, H)], fill=(tint[0] + 1, tint[1] + 1, tint[2] + 1))
    return img


def draw_colourful(a, b, blobs, flat_blue=None):
    """flat_blue pins the blue channel to one value. The blue-channel trick
    needs a flat channel to hide in: on a picture whose blue is already busy,
    a small lift disappears into the noise, and a large one shows up as a
    tint in the ordinary view."""
    img = gradient(a, b)
    d = ImageDraw.Draw(img)
    for box, fill in blobs:
        d.ellipse(box, fill=fill)
    if flat_blue is not None:
        r, g, _ = img.split()
        flat = Image.new("L", img.size, flat_blue)
        img = Image.merge("RGB", (r, g, flat))
    return img


def draw_noise():
    """Fine detail. Bottom-bit hiding is invisible anywhere, but busy pictures
    are where it is used in real life, so the challenge image looks the part."""
    import random
    random.seed(7)
    img = Image.new("RGB", (W, H))
    px = img.load()
    for y in range(H):
        for x in range(W):
            base = 90 + int(70 * ((x / W) * 0.5 + (y / H) * 0.5))
            jitter = random.randint(-26, 26)
            v = max(0, min(255, base + jitter))
            px[x, y] = (v, max(0, min(255, v - 8 + random.randint(-10, 10))), max(0, min(255, v + 6)))
    return img


# ---------------------------------------------------------------- preparing
#
# Two of the three tricks need the photo to have room for them. Rather than
# make you go and shoot a very specific kind of picture, the script squeezes
# whatever you give it into the right shape first.

def prepare_faint(img, floor=10, spread=5):
    """Crush the photo down to a handful of very dark shades.

    The word then goes a few shades above that. Two things have to be true at
    once: the gap must be too small for an eye to catch, and the whole picture
    must fit in a narrow enough band that pushing the contrast up later has
    somewhere to push. A normal photo with a bright sky in it fails the second
    one, so we flatten everything first. The photo is still in there, and it
    comes back when the contrast goes up."""
    grey = img.convert("L")
    grey = ImageOps.autocontrast(grey, cutoff=1)
    out = Image.new("RGB", img.size)
    src = grey.load()
    dst = out.load()
    for y in range(img.size[1]):
        for x in range(img.size[0]):
            v = floor + int(src[x, y] / 255 * spread)
            dst[x, y] = (v, v, v + 2)
    return out


def prepare_channel(img, keep=0.0):
    """Flatten the blue channel, leaving red and green alone.

    keep=0 sets blue to one value across the whole picture. That sounds
    drastic and barely shows: nearly everything you see in a photo is carried
    by red and green, so the picture still looks like itself. What it buys is
    a blue channel with nothing in it at all, so the word written there later
    is the only thing in it.

    The picture still looks like itself, because most of what you see is in
    the other two. But blue now has almost no variation of its own, so a word
    written into it has nothing to compete with when the channel is pulled out
    and stretched."""
    r, g, b = img.split()
    pixels = list(b.getdata())
    mean = sum(pixels) / len(pixels)
    flat = b.point(lambda v: int(mean + (v - mean) * keep))
    return Image.merge("RGB", (r, g, flat))


def prepare_bottom_bit(img):
    """Nothing to do. The bottom bit is free on every picture ever taken."""
    return img


# ----------------------------------------------------------------- payloads

def hide_faint(img, word, lift=6):
    """Draw the word a few shades lighter than the dark background. Invisible
    on a normal screen, obvious once the contrast is pushed up."""
    img = img.copy()
    px = img.load()
    mask = text_mask(word).load()
    for y in range(H):
        for x in range(W):
            if mask[x, y] > 128:
                r, g, b = px[x, y]
                px[x, y] = (min(255, r + lift), min(255, g + lift), min(255, b + lift))
    return img


def hide_in_blue(img, word, lift=9):
    """Push the word into the blue channel only. Barely a tint in the full
    picture, plain as day with red and green switched off."""
    img = img.copy()
    px = img.load()
    mask = text_mask(word).load()
    for y in range(H):
        for x in range(W):
            if mask[x, y] > 128:
                r, g, b = px[x, y]
                px[x, y] = (r, g, min(255, b + lift))
    return img


def hide_in_bottom_bit(img, word):
    """Write the word into the very last bit of each pixel's blue value. The
    largest change this can make to any pixel is 1 part in 255, so no eye and
    no screen will ever show it."""
    img = img.copy()
    px = img.load()
    mask = text_mask(word).load()
    for y in range(H):
        for x in range(W):
            r, g, b = px[x, y]
            bit = 1 if mask[x, y] > 128 else 0
            px[x, y] = (r, g, (b & ~1) | bit)
    return img


# ---------------------------------------------------------------- checking
#
# Every picture has to pass two opposite tests: invisible to the eye, and
# obvious once developed. A photo that fails one of them makes a challenge
# that is either impossible or pointless, and you will not reliably spot
# either by squinting at your own monitor. So the script checks.

def has_source(name):
    for ext in [".png", ".jpg", ".jpeg", ".JPG", ".PNG", ".webp", ".heic"]:
        if os.path.exists(os.path.join(SOURCE, name + ext)):
            return True
    return False


def spread_of(channel):
    values = list(channel.getdata())
    return max(values) - min(values)


def ink_fraction(channel):
    """Roughly how much of the picture is the brightest thing in it. A word
    covers a few per cent. A photo covers far more."""
    values = list(channel.getdata())
    high = max(values)
    low = min(values)
    if high - low < 2:
        return 0.0
    cut = low + (high - low) * 0.75
    return sum(1 for v in values if v > cut) / len(values)


def check_faint(img):
    grey = img.convert("L")
    spread = spread_of(grey)
    developed = ImageOps.autocontrast(grey, cutoff=0)
    ink = ink_fraction(developed)
    readable = 0.01 < ink < 0.35
    return True, readable, "whole picture spans %d shades, word covers %.1f%% once developed" % (spread, ink * 100)


def worst_visible_change(before, after):
    """The biggest change the hiding made to any one pixel, weighted the way
    an eye weighs the three colours.

    This is the only honest way to ask "would anyone notice": compare the
    picture against what it was a moment before the word went in. Under about
    4 is not something a person spots on a photo. Over about 10 is a smudge
    somebody will see."""
    a = before.load()
    b = after.load()
    w, h = before.size
    worst = 0.0
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            r1, g1, b1 = a[x, y]
            r2, g2, b2 = b[x, y]
            dr = r2 - r1
            dg = g2 - g1
            db = b2 - b1
            seen = (0.30 * dr * dr + 0.59 * dg * dg + 0.11 * db * db) ** 0.5
            if seen > worst:
                worst = seen
    return worst


def check_channel(img):
    stretched = ImageOps.autocontrast(img.split()[2], cutoff=0)
    ink = ink_fraction(stretched)
    return True, 0.01 < ink < 0.35, "word covers %.1f%% of the blue channel" % (ink * 100)


def check_bottom_bit(img):
    b = img.split()[2]
    plane = b.point(lambda v: 255 if (v & 1) else 0)
    ink = ink_fraction(plane)
    return True, 0.01 < ink < 0.35, "word covers %.1f%% of the bottom bit" % (ink * 100)


CHECKS = {
    "faint": check_faint,
    "channel": check_channel,
    "bottom": check_bottom_bit,
}


def run_check(out_name, kind):
    path = os.path.join(OUT, out_name)
    if not os.path.exists(path):
        return False, out_name + ": not built yet"

    img = Image.open(path)
    if img.format != "PNG":
        return False, out_name + ": NOT A PNG. This will not work, see the notes at the top."

    img = img.convert("RGB")
    hidden, readable, detail = CHECKS[kind](img)

    if hidden and readable:
        return True, "%-20s ok    %s" % (out_name, detail)

    problem = []
    if not readable:
        problem.append("the word may not come out clearly when developed")
    return False, "%-20s CHECK %s (%s)" % (out_name, "; ".join(problem), detail)


# --------------------------------------------------------------------- main

def main():
    only_check = "--check" in sys.argv

    if not only_check:
        os.makedirs(OUT, exist_ok=True)

    built = []

    jobs = [
        ("harbour-demo.png", "harbour", lambda: draw_dark((12, 14, 22)), hide_faint, prepare_faint, DEMO_FAINT,
         "faint", "DEMO. Faint text, needs contrast"),
        ("cave.png", "cave", lambda: draw_dark((10, 10, 16)), hide_faint, prepare_faint, FLAG_FAINT,
         "faint", "CHALLENGE 1. Faint text, needs contrast"),

        ("forest-demo.png", "forest", lambda: draw_colourful((108, 160, 96), (34, 72, 54), [
            ((60, 300, 420, 620), (46, 92, 62)), ((520, 260, 900, 600), (38, 80, 56))], flat_blue=96),
         hide_in_blue, prepare_channel, DEMO_CHANNEL, "channel", "DEMO. Blue channel only"),
        ("reef.png", "reef", lambda: draw_colourful((236, 170, 120), (196, 96, 92), [
            ((80, 260, 460, 580), (214, 128, 104)), ((500, 300, 880, 610), (226, 150, 112)),
            ((300, 120, 640, 360), (242, 186, 132))], flat_blue=104),
         hide_in_blue, prepare_channel, FLAG_CHANNEL, "channel", "CHALLENGE 2. Blue channel only"),

        ("rooftop-demo.png", "rooftop", lambda: draw_colourful((250, 196, 140), (122, 74, 132), [
            ((430, 150, 700, 420), (255, 232, 170))]),
         hide_in_bottom_bit, prepare_bottom_bit, DEMO_BOTTOM, "bottom", "DEMO. Bottom bit"),
        ("static.png", "static", draw_noise, hide_in_bottom_bit, prepare_bottom_bit, FLAG_BOTTOM,
         "bottom", "CHALLENGE 3. Bottom bit"),
    ]

    if not only_check:
        for out_name, source_name, builder, hide, prepare, word, kind, note in jobs:
            base = prepare(source_or(source_name, builder))
            img = hide(base, word)
            img.save(os.path.join(OUT, out_name), "PNG")
            built.append((out_name, note, has_source(source_name), worst_visible_change(base, img)))

        print("Written to " + OUT)
        for name, note, own, seen in built:
            size = os.path.getsize(os.path.join(OUT, name))
            where = "your photo" if own else "placeholder"
            verdict = "invisible" if seen < 4 else ("faintly visible" if seen < 10 else "TOO VISIBLE")
            print("  %-20s %9d bytes  %-12s %-16s %s" % (name, size, where, verdict, note))
        print("")
        print("  (invisible means the biggest change to any one pixel is too small to notice.)")
        print("")

    print("Checking each picture gives its word up when developed:")
    all_ok = True
    for out_name, source_name, builder, hide, prepare, word, kind, note in jobs:
        ok, line = run_check(out_name, kind)
        if not ok:
            all_ok = False
        print("  " + line)

    print("")
    if only_check:
        print("  (readability only. Rerun without --check to measure visibility too.)")
        print("")

    if all_ok:
        print("All six passed.")
    else:
        print("Something did not pass. The usual fix is a different source photo:")
        print("  faint   needs a photo with detail in it, not a flat wall or a blank sky")
        print("  channel needs a photo that is not almost entirely one colour")
        print("  bottom  works on anything, so a failure here means the file was re-saved as JPEG")

    print("")
    print("Flags for the Curriculum form:")
    print("  faint       " + FLAG_FAINT.lower())
    print("  channel     " + FLAG_CHANNEL.lower())
    print("  bottom-bit  " + FLAG_BOTTOM.lower())


if __name__ == "__main__":
    main()
