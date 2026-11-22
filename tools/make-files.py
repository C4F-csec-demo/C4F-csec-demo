#!/usr/bin/env python3
"""
Builds the six files for Lesson 6 (Looking Inside Files).

Run it:      python3 tools/make-files.py
Output:      files/

The pictures it draws are placeholders. To use real photos instead, drop them
in as tools/source/<name>.jpg and the script will use those, keeping all the
payloads the same. Names it looks for:

    canteen.jpg     demo 1, the photo that gets renamed to shopping-list.txt
    beach.jpg       demo 2, gets a message stuck on the end
    holiday.jpg     demo 3, gets GPS and a description
    magpie.jpg      challenge 1, needs the flag word painted ON the picture
    rockpool.jpg    challenge 2, gets a message stuck on the end
    birthday.jpg    challenge 3, gets GPS and a description

The flags are at the top of this file so they are easy to change. Change one,
rerun, and update it in Curriculum on the site too.
"""

import os
import struct
from PIL import Image, ImageDraw, ImageFont
import piexif

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "files")
SOURCE = os.path.join(HERE, "source")

# ---------------------------------------------------------------- the answers

FLAG_WRONG_LABEL = "magpie"      # painted onto the picture
FLAG_BOTTLE = "driftwood"        # in the message stuck on the end
FLAG_SAY_CHEESE = "thunder"      # in the photo's description field

# The demo files use different answers, so the teacher can show the technique
# on the projector without solving a student's challenge.
DEMO_BOTTLE_WORD = "seagull"
DEMO_CHEESE_WORD = "postcard"

# Landmarks, never a house. Lat, lon, and what it is.
OPERA_HOUSE = (-33.85679, 151.21515, "Sydney Opera House")
LUNA_PARK = (-33.84731, 151.21060, "Luna Park, Milsons Point")

# ------------------------------------------------------------ drawing helpers


def font(size):
    for path in [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def gradient(width, height, top, bottom):
    img = Image.new("RGB", (width, height))
    draw = ImageDraw.Draw(img)
    for y in range(height):
        t = y / max(1, height - 1)
        draw.line(
            [(0, y), (width, y)],
            fill=(
                int(top[0] + (bottom[0] - top[0]) * t),
                int(top[1] + (bottom[1] - top[1]) * t),
                int(top[2] + (bottom[2] - top[2]) * t),
            ),
        )
    return img


def centred(draw, text, y, size, fill):
    f = font(size)
    box = draw.textbbox((0, 0), text, font=f)
    draw.text((((1200 - (box[2] - box[0])) / 2), y), text, font=f, fill=fill)


def source_or(name, builder):
    """Use tools/source/<name>.jpg if it is there, otherwise draw one."""
    path = os.path.join(SOURCE, name + ".jpg")
    if os.path.exists(path):
        return Image.open(path).convert("RGB")
    return builder()


# ------------------------------------------------------------- the placeholders


def draw_canteen():
    img = gradient(1200, 800, (247, 183, 92), (214, 112, 74))
    d = ImageDraw.Draw(img)
    d.rectangle([120, 300, 1080, 700], fill=(60, 48, 64))
    d.rectangle([150, 330, 1050, 420], fill=(250, 240, 220))
    centred(d, "CANTEEN", 345, 56, (60, 48, 64))
    for i in range(5):
        d.rectangle([190 + i * 170, 470, 310 + i * 170, 660], fill=(96, 82, 102))
    centred(d, "placeholder photo", 730, 28, (255, 255, 255))
    return img


def draw_beach():
    img = gradient(1200, 800, (126, 196, 232), (36, 110, 158))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 560, 1200, 800], fill=(226, 206, 170))
    d.ellipse([930, 80, 1090, 240], fill=(255, 238, 170))
    for i in range(6):
        d.arc([-200 + i * 260, 480 + i * 12, 200 + i * 260, 620 + i * 12], 200, 340, fill=(255, 255, 255), width=5)
    centred(d, "placeholder photo", 720, 28, (120, 100, 80))
    return img


def draw_holiday():
    img = gradient(1200, 800, (255, 196, 140), (122, 74, 132))
    d = ImageDraw.Draw(img)
    d.ellipse([480, 180, 720, 420], fill=(255, 232, 170))
    d.polygon([(0, 800), (300, 470), (620, 800)], fill=(58, 44, 72))
    d.polygon([(420, 800), (760, 420), (1200, 800)], fill=(42, 32, 54))
    centred(d, "placeholder photo", 720, 28, (255, 255, 255))
    return img


def draw_magpie():
    """Challenge 1. The flag is painted on, because the student solves this one
    by looking at the picture."""
    img = gradient(1200, 800, (238, 242, 248), (198, 210, 226))
    d = ImageDraw.Draw(img)
    d.ellipse([430, 250, 770, 560], fill=(28, 28, 34))
    d.ellipse([500, 200, 640, 330], fill=(28, 28, 34))
    d.ellipse([470, 330, 700, 470], fill=(250, 250, 252))
    d.polygon([(620, 250), (720, 272), (620, 292)], fill=(220, 190, 120))
    d.ellipse([556, 236, 578, 258], fill=(250, 250, 252))
    d.ellipse([562, 242, 572, 252], fill=(20, 20, 24))
    centred(d, FLAG_WRONG_LABEL.upper(), 620, 96, (28, 28, 34))
    centred(d, "placeholder picture", 740, 24, (120, 130, 150))
    return img


def draw_rockpool():
    img = gradient(1200, 800, (84, 168, 170), (22, 74, 92))
    d = ImageDraw.Draw(img)
    for box, fill in [
        ([80, 520, 520, 800], (62, 70, 72)),
        ([600, 580, 1140, 800], (52, 60, 64)),
        ([300, 300, 900, 620], (106, 182, 176)),
    ]:
        d.ellipse(box, fill=fill)
    d.ellipse([420, 380, 780, 560], fill=(140, 208, 200))
    centred(d, "placeholder photo", 720, 28, (230, 245, 245))
    return img


def draw_birthday():
    img = gradient(1200, 800, (255, 214, 232), (176, 120, 196))
    d = ImageDraw.Draw(img)
    d.rectangle([340, 420, 860, 700], fill=(250, 240, 230))
    d.rectangle([340, 420, 860, 480], fill=(238, 150, 176))
    for i in range(5):
        x = 400 + i * 100
        d.rectangle([x, 320, x + 18, 420], fill=(255, 255, 255))
        d.ellipse([x - 8, 286, x + 26, 326], fill=(255, 200, 80))
    centred(d, "placeholder photo", 730, 28, (90, 60, 90))
    return img


# ------------------------------------------------------------------- payloads


def save_jpeg(img, path, exif_bytes=None):
    if exif_bytes is None:
        img.save(path, "JPEG", quality=88)
    else:
        img.save(path, "JPEG", quality=88, exif=exif_bytes)


def add_comment_segment(path, text):
    """Puts a JPEG comment (FF FE) right after the start marker. Gives the
    strings list a couple of boring entries so the interesting one is not the
    only thing in there."""
    with open(path, "rb") as f:
        data = f.read()
    payload = text.encode("ascii")
    segment = b"\xff\xfe" + struct.pack(">H", len(payload) + 2) + payload
    with open(path, "wb") as f:
        f.write(data[:2] + segment + data[2:])


def append_after_end(path, text):
    """Sticks text on after the JPEG's end marker. The photo still opens
    everywhere, because every viewer stops reading at FF D9."""
    with open(path, "rb") as f:
        data = f.read()
    if data[-2:] != b"\xff\xd9":
        raise SystemExit("expected " + path + " to end with FFD9")
    with open(path, "ab") as f:
        f.write(b"\n" + text.encode("ascii") + b"\n")


def deg_to_rational(value):
    value = abs(value)
    d = int(value)
    m = int((value - d) * 60)
    s = round((value - d - m / 60) * 3600 * 10000)
    return [(d, 1), (m, 1), (s, 10000)]


def exif_for(make, model, taken, description=None, gps=None, software=None):
    zeroth = {
        piexif.ImageIFD.Make: make,
        piexif.ImageIFD.Model: model,
        piexif.ImageIFD.DateTime: taken,
    }
    if description is not None:
        zeroth[piexif.ImageIFD.ImageDescription] = description
    if software is not None:
        zeroth[piexif.ImageIFD.Software] = software

    exif = {
        piexif.ExifIFD.DateTimeOriginal: taken,
        piexif.ExifIFD.FNumber: (18, 10),
        piexif.ExifIFD.ExposureTime: (1, 250),
        piexif.ExifIFD.ISOSpeedRatings: 64,
        piexif.ExifIFD.FocalLength: (26, 10),
        piexif.ExifIFD.LensModel: "Wide camera 26mm f/1.8",
    }

    gps_ifd = {}
    if gps is not None:
        lat, lon, _ = gps
        gps_ifd = {
            piexif.GPSIFD.GPSLatitudeRef: "S" if lat < 0 else "N",
            piexif.GPSIFD.GPSLatitude: deg_to_rational(lat),
            piexif.GPSIFD.GPSLongitudeRef: "W" if lon < 0 else "E",
            piexif.GPSIFD.GPSLongitude: deg_to_rational(lon),
        }

    return piexif.dump({"0th": zeroth, "Exif": exif, "GPS": gps_ifd, "1st": {}, "thumbnail": None})


# ----------------------------------------------------------------------- main


def main():
    os.makedirs(OUT, exist_ok=True)
    built = []

    def done(name, note):
        built.append((name, note))

    # --- demo 1 + challenge 1: a PNG wearing a .txt name -------------------
    for out_name, source_name, builder, note in [
        ("shopping-list.txt", "canteen", draw_canteen, "DEMO. A PNG called .txt"),
        ("homework-notes.txt", "magpie", draw_magpie, "CHALLENGE 1. A PNG called .txt, flag painted on it"),
    ]:
        img = source_or(source_name, builder)
        path = os.path.join(OUT, out_name)
        img.save(path, "PNG")
        done(out_name, note)

    # --- demo 2 + challenge 2: a message after the end ---------------------
    for out_name, source_name, builder, boring, message, note in [
        (
            "beach-day.jpg", "beach", draw_beach,
            "Shot on Pixel 8. Edited in Snapseed.",
            "If you are reading this you went looking past the end of the photo. The word is " + DEMO_BOTTLE_WORD + ".",
            "DEMO. Message stuck on the end",
        ),
        (
            "rockpool.jpg", "rockpool", draw_rockpool,
            "Created with Photos 6.2. Exported for web.",
            "Nobody reads this far. The word is " + FLAG_BOTTLE + ".",
            "CHALLENGE 2. Message stuck on the end",
        ),
    ]:
        img = source_or(source_name, builder)
        path = os.path.join(OUT, out_name)
        save_jpeg(img, path)
        add_comment_segment(path, boring)
        append_after_end(path, message)
        done(out_name, note)

    # --- demo 3 + challenge 3: camera notes --------------------------------
    for out_name, source_name, builder, description, taken, gps, note in [
        (
            "holiday.jpg", "holiday", draw_holiday,
            "Last night of the trip. Word for the class: " + DEMO_CHEESE_WORD,
            "2026:01:14 19:42:08", OPERA_HOUSE,
            "DEMO. GPS on the Opera House, plus a description",
        ),
        (
            "birthday.jpg", "birthday", draw_birthday,
            "Mum took this one. The word for the class is " + FLAG_SAY_CHEESE + ".",
            "2026:03:11 18:05:33", LUNA_PARK,
            "CHALLENGE 3. Flag in the description, GPS on Luna Park",
        ),
    ]:
        img = source_or(source_name, builder)
        path = os.path.join(OUT, out_name)
        save_jpeg(img, path, exif_for("Apple", "iPhone 15", taken, description=description, gps=gps, software="17.3.1"))
        done(out_name, note)

    print("Written to " + OUT)
    for name, note in built:
        size = os.path.getsize(os.path.join(OUT, name))
        print("  %-22s %8d bytes   %s" % (name, size, note))

    print("")
    print("Flags for the Curriculum form:")
    print("  wrong-label   " + FLAG_WRONG_LABEL)
    print("  bottle        " + FLAG_BOTTLE)
    print("  say-cheese    " + FLAG_SAY_CHEESE)


if __name__ == "__main__":
    main()
