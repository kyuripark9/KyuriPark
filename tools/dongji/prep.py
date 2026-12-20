"""DONGJI — prepares the three photographs for the posters and the case study.

    python3 tools/dongji/prep.py

Reads src/kkotsin.png, src/beoseon.png, src/norigae.png (the originals, untouched)
and writes img/*.jpg: each enlarged by 5/3, graded into one series (one sky blue,
lifted film blacks, one grain), and, on the boots, the woven label replaced with
DONGJI's own (the crescent and the sun), so the boots carry the brand they are made for.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
SRC, OUT = HERE / "src", HERE / "img"
SCALE = 5 / 3
RNG = np.random.default_rng(1222)  # 12.22, Dongji

NAVY = (59, 90, 117)
PAT = (122, 38, 42)
SUN = (52, 34, 20)  # the sun of mark.svg: centre x, y and radius in its 120 x 70 box


def load(name):
    im = Image.open(SRC / name).convert("RGB")
    w, h = im.size
    im = im.resize((round(w * SCALE), round(h * SCALE)), Image.LANCZOS)
    return im.filter(ImageFilter.UnsharpMask(radius=1.6, percent=55, threshold=2))


def grade(im, sky_hue=None, sky_sat=1.0, shadow_tint=(0, 0, 0), lift=0.035, warm=0.0):
    """One film look for the series: blacks lifted, highlights held, blues brought to one hue."""
    a = np.asarray(im).astype(np.float32) / 255
    if sky_hue is not None:
        hsv = np.asarray(im.convert("HSV")).astype(np.float32)
        h, s = hsv[..., 0], hsv[..., 1]
        blue = np.clip(1 - np.abs(h - 145) / 22, 0, 1) * np.clip((s - 40) / 60, 0, 1)
        hsv[..., 0] = h + (sky_hue - h) * blue * 0.7
        hsv[..., 1] = s * (1 - blue * (1 - sky_sat))
        a = np.asarray(Image.merge("HSV", [Image.fromarray(hsv[..., i].astype(np.uint8)) for i in range(3)]).convert("RGB")).astype(np.float32) / 255
    lum = a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114
    shadow = np.clip(1 - lum / 0.35, 0, 1)[..., None]
    a = a + shadow * np.array(shadow_tint, np.float32) / 255
    a = lift + a * (0.975 - lift)                      # film: no true black, no clipped white
    a = a + warm * np.clip(lum - 0.6, 0, 1)[..., None] * np.array([1, 0.45, -0.6], np.float32)
    return Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8))


def grain(im, amount=4.2):
    a = np.asarray(im).astype(np.float32)
    n = np.clip(RNG.normal(128, amount * 4, a.shape[:2]), 0, 255).astype(np.uint8)
    n = (np.asarray(Image.fromarray(n).filter(ImageFilter.GaussianBlur(0.45))).astype(np.float32) - 128) / 4
    return Image.fromarray(np.clip(a + n[..., None], 0, 255).round().astype(np.uint8))


def label_texture(w=300, h=352):
    """DONGJI's woven label, flat: bone ground, a stitched edge, the crescent and the sun."""
    t = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(t)
    d.rectangle([0, 0, w - 1, h - 1], fill=(208, 203, 207, 255))
    # light falls from the right, as on the boot
    g = np.linspace(-8, 8, w)[None, :, None] * np.ones((h, 1, 1))
    a = np.asarray(t).astype(np.float32)
    a[..., :3] += g
    t = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(t)
    d.rectangle([0, 0, w - 1, h - 1], outline=(150, 132, 134, 255), width=7)
    for x in range(26, w - 26, 22):  # stitches
        d.line([(x, 26), (x + 12, 26)], fill=(176, 160, 162, 255), width=4)
        d.line([(x, h - 27), (x + 12, h - 27)], fill=(176, 160, 162, 255), width=4)
    for y in range(26, h - 26, 22):
        d.line([(26, y), (26, y + 12)], fill=(176, 160, 162, 255), width=4)
        d.line([(w - 27, y), (w - 27, y + 12)], fill=(176, 160, 162, 255), width=4)
    # the mark (mark.svg): the crescent, and the sun sunk into it behind a hairline of label
    k = 10
    mark = Image.new("L", (120 * k, 70 * k), 0)
    ImageDraw.Draw(mark).polygon(crescent_points(k), fill=255)
    gap = mark.filter(ImageFilter.MaxFilter(25))          # 2.5 units each side, as in the svg
    sun = Image.new("L", mark.size, 0)
    cx, cy, r = SUN
    ImageDraw.Draw(sun).ellipse([(cx - r) * k, (cy - r) * k, (cx + r) * k, (cy + r) * k], fill=255)
    sun = Image.fromarray(np.minimum(np.asarray(sun), 255 - np.asarray(gap)))
    mw = int(w * 0.74)
    mh = int(mw * 70 / 120)
    mark, sun = mark.resize((mw, mh), Image.LANCZOS), sun.resize((mw, mh), Image.LANCZOS)
    ox, oy = (w - mw) // 2, (h - mh) // 2 + 4
    t.paste(Image.new("RGBA", (mw, mh), NAVY + (255,)), (ox, oy), mark)
    t.paste(Image.new("RGBA", (mw, mh), PAT + (255,)), (ox, oy), sun)
    return t


def bezier(p0, p1, p2, p3, n=60):
    t = np.linspace(0, 1, n)[:, None]
    return ((1 - t) ** 3) * p0 + 3 * ((1 - t) ** 2) * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3


def crescent_points(k=1.0):
    """The crescent of mark.svg (a 120 x 70 box): the 버선코 line, the bottom of the year's daylight."""
    P = lambda x, y: np.array([x, y], np.float32) * k
    segs = [
        (P(4, 26), P(14, 56), P(78, 68), P(102, 38)),
        (P(102, 38), P(107, 31), P(110, 21), P(117, 13)),
        (P(117, 13), P(105, 16), P(100, 26), P(94, 33)),
        (P(94, 33), P(72, 54), P(26, 50), P(4, 26)),
    ]
    pts = np.concatenate([bezier(*s) for s in segs])
    return [tuple(p) for p in pts]


def perspective_coeffs(dst, src):
    """Coefficients for Image.transform(PERSPECTIVE): maps output (dst) points back to src."""
    m = []
    for (x, y), (u, v) in zip(dst, src):
        m.append([x, y, 1, 0, 0, 0, -u * x, -u * y])
        m.append([0, 0, 0, x, y, 1, -v * x, -v * y])
    A = np.array(m, np.float64)
    B = np.array(src, np.float64).reshape(8)
    return np.linalg.solve(A, B).tolist()


def replace_label(im):
    # The old label's outer corners on the 960 x 1200 original, a pixel wider all round.
    quad = [(863, 336.5), (916.5, 332.5), (904, 393), (850, 399.5)]
    quad = [(x * SCALE, y * SCALE) for x, y in quad]
    tex = label_texture()
    tw, th = tex.size
    coeffs = perspective_coeffs(quad, [(0, 0), (tw, 0), (tw, th), (0, th)])
    warped = tex.transform(im.size, Image.PERSPECTIVE, coeffs, Image.BICUBIC)
    warped = warped.filter(ImageFilter.GaussianBlur(0.7))
    out = im.copy()
    out.paste(warped.convert("RGB"), (0, 0), warped.split()[3])
    return out


def main():
    OUT.mkdir(exist_ok=True)
    k = load("kkotsin.png")
    k = replace_label(k)
    k = grade(k, sky_hue=147, sky_sat=0.96, lift=0.03, warm=0.012)
    grain(k).save(OUT / "kkotsin.jpg", quality=93)

    b = load("beoseon.png")
    b = grade(b, sky_hue=147, sky_sat=1.0, lift=0.035, warm=0.01)
    grain(b).save(OUT / "beoseon.jpg", quality=93)

    n = load("norigae.png")
    n = grade(n, sky_hue=148, sky_sat=0.8, shadow_tint=(2, 9, 6), lift=0.04, warm=0.0)
    grain(n).save(OUT / "norigae.jpg", quality=93)

    # details for the case study: the label, the toes the mark is drawn from, the knot
    crops = {
        "detail-label": ("kkotsin", (1240, 430, 1600, 790)),
        "detail-boot-toe": ("kkotsin", (160, 1240, 1060, 1840)),
        "detail-stocking-toe": ("beoseon", (560, 700, 1720, 1570)),
        "detail-knot": ("norigae", (180, 360, 640, 820)),
        "detail-tassels": ("norigae", (260, 1000, 1300, 2000)),
    }
    for out, (name, box) in crops.items():
        Image.open(OUT / f"{name}.jpg").crop(box).save(OUT / f"{out}.jpg", quality=92)
    for name in ("kkotsin", "beoseon", "norigae"):
        print(name, Image.open(OUT / f"{name}.jpg").size)


if __name__ == "__main__":
    main()
