"""Make a crisp, generated silhouette against a white sky look like a phone snapshot of an
overcast day, as the monkey on the wires does on gougoucore.com/13/: the outlines soft, as a
phone's digital zoom leaves them, no bright rim round them, the sky an even light gray, never
blown to white, with faint gray clouds drifting in it, the blacks a deep near-black, and a fine
grain; colors in the frame (the persimmons) keep their own hue.

    python3 tools/archive-grade/overcast.py SRC OUT [MASK] [--name=value ...] [--seed=N]

MASK (optional): the subject, white on black, the source's size, blurred more than the rest by
--subject_blur, as the monkey is softer than the wires round it (out of focus, its fur).

Archive 027 (a magpie on a bare persimmon tree), since 2026-12-01, the user's ask ("이 이미지로
할게, 너가 예 이 이미지와 비슷한 분위기로 해주고, 뿌연 느낌 등등도. 그리고 archive 페이지에 올려줘",
with gougoucore.com/13/'s monkey on the wires,
https://i-p.rmcdn.net/6585782c7017cf003cbdeed3/5876658/image-7e9fa834-6c0d-4e81-8124-d1de5ad27db2.png):
the user's Midjourney image (made with that photo as its style reference; the magpie is the
user's hometown, 까치울, a place of many magpies, and the persimmons left on the tree are 까치밥),
kept as it came, ~/Documents/Portfolio/Archive/New archive/Magpie/027.png. Then, the same day
("예시 이미지처럼 까치 된부분을 좀 더 블러해줘"), the magpie alone blurred more, the branch it
sits on kept sharp below its feet, as the monkey is softer than the wires: 3 px (5 px first,
"너무 과해"; 8 lost its beak). Its mask, kept as 027-bird.png beside it, is the magpie by
mask.swift with the branch below its feet taken off (in the source's pixels, everything below
y 1430 left of x 980):

    swift tools/archive-grade/mask.swift ".../Magpie/027.png" /tmp/bird.png 300,480,1600,1700
    python3 tools/archive-grade/overcast.py ".../Magpie/027.png" assets/images/archive/027.jpg \
        ".../Magpie/027-bird.png"
    sips -Z 800 assets/images/archive/027.jpg --out assets/images/archive/027-small.jpg

The defaults are the values used. Measured against the monkey photo: its sky's middle is about
.91 of white and its brightest .98 (never clipped), with gray patches down to about .68; its
blacks about .02; its outlines a few pixels soft. The Midjourney image had its sky blown to pure
white at the top (about a tenth of the frame), a smooth gradient with no clouds, razor outlines,
and a thin white rim round the bird, as AI images often have.

Steps: (1) the sky behind everything, guessed from the sky round the shapes; (2) any pixel
brighter than that sky near a shape (the white rim) brought down to it (--halo over it);
(2b) with a MASK, the subject blurred by --subject_blur, the blur fading out round it;
(3) the frame made small and big again (--zoom) and blurred (--soften), a phone's digital zoom;
(4) the sky's top-to-bottom gradient evened out (--flat), its middle set to --sky, its top
eased under --top; (5) clouds: slow gray patches (--clouds, their size --cloud_r of the width),
and the sky a little grayer toward the corners (--corners);
(6) the blacks lifted to --black; (7) a fine grain (grade.py's).

Needs numpy, Pillow and SciPy, and grade.py next to it (grain, parse).
"""
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grade  # noqa: E402  (lum, grain, parse)

DEFAULTS = dict(
    halo=0.01,      # (2) how much brighter than the sky round it a pixel by a shape may be
    subject_blur=3,  # (2b) the MASK's subject blurred this much more, in pixels (0: not)
    zoom=0.42,      # (3) made this small and back: a phone's digital zoom
    soften=1.1,     # (3) then a blur, in pixels
    flat=0.6,       # (4) how much of the sky's top-to-bottom gradient goes (1: none left)
    sky=0.93,       # (4) the sky's middle, 0-1
    top=0.985,      # (4) its brightest
    clouds=0.22,    # (5) how dark the clouds' darkest parts get, of the sky
    cloud_r=0.09,   # (5) their size, of the frame's width
    corners=0.10,   # (5) the sky darker toward the corners, most at the top, of the sky
    black=0.018,    # (6) the blacks
    grain=0.022, grain_ends=0.6,  # (7)
)


def fblur(x, r):
    """A Gaussian blur in floating point (grade.blur goes through 8 bits, too coarse for a
    smooth sky or slow clouds)."""
    return ndimage.gaussian_filter(x.astype(np.float32), r, mode="nearest")


def spread(L, m, r):
    """L where m is 1, carried in where it is 0: a blur of L over m over a blur of m."""
    num, den = fblur(L * m, r), fblur(m, r)
    return np.where(den > 1e-4, num / np.maximum(den, 1e-4), float(L[m > 0].mean()))


def clouds(h, w, r, rng):
    """Slow gray patches, 0 (clear) to 1 (the darkest), as in an overcast sky."""
    c = np.zeros((h, w), np.float32)
    for k, amp in ((1, 1.0), (0.5, 0.45), (0.25, 0.2)):
        b = fblur(rng.standard_normal((h, w)), r * k)
        c += amp * b / max(float(b.std()), 1e-9)
    c /= float(c.std())
    t = np.clip((c + 0.4) / 2.0, 0, 1)
    return t * t * (3 - 2 * t)


def make(src, P, seed=7, mask=None):
    img = Image.open(src).convert("RGB")
    w, h = img.size
    a = np.asarray(img).astype(np.float32) / 255
    L = grade.lum(a)
    dark = L < 0.5
    # the sky behind everything, from the sky away from the shapes' edges
    open_sky = ~ndimage.binary_dilation(dark, iterations=6)
    S = spread(L, open_sky.astype(np.float32), w / 40).astype(np.float32)

    # (2) the white rim: in a thin band round the shapes, nothing brighter than the sky just
    # beyond it
    band = ndimage.binary_dilation(dark, iterations=4) & ~dark
    local = spread(L, open_sky.astype(np.float32), 8)
    a = np.where(band[..., None], np.minimum(a, (local + P["halo"])[..., None]), a)

    # (2b) the subject out of focus: blurred by --subject_blur, the blur fading out round it
    r = P["subject_blur"]
    if mask is not None and r > 0:
        m = np.asarray(Image.open(mask).convert("L").resize((w, h))) > 127
        m = ndimage.binary_dilation(m, iterations=max(1, round(2.5 * r)))
        k = np.clip(fblur(m.astype(np.float32), 1.5 * r) * 1.6, 0, 1)[..., None]
        soft = np.stack([fblur(a[..., i], r) for i in range(3)], -1)
        a = a + k * (soft - a)

    # (3) a phone's digital zoom
    z = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
    z = z.resize((round(w * P["zoom"]), round(h * P["zoom"])), Image.LANCZOS)
    z = z.resize((w, h), Image.BICUBIC)
    a = np.asarray(z).astype(np.float32) / 255
    a = np.stack([fblur(a[..., i], P["soften"]) for i in range(3)], -1)

    # (4) the sky evened out and never white; everything in front scaled with it, so the
    # blacks stay black and the persimmons keep their hue
    ratio = a / np.maximum(S, 1e-3)[..., None]
    mid = float(np.median(S))
    T = P["sky"] + (S - mid) * (1 - P["flat"])
    knee = P["sky"] + 0.4 * (P["top"] - P["sky"])
    over = np.maximum(T - knee, 0)
    T = np.minimum(T, knee) + (P["top"] - knee) * (1 - np.exp(-over / (P["top"] - knee)))

    # (5) clouds
    rng = np.random.default_rng(seed)
    T = T * (1 - P["clouds"] * clouds(h, w, P["cloud_r"] * w, rng))
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = ((xx / w - 0.5) / 0.5) ** 2 + ((yy / h - 0.55) / 0.55) ** 2
    T = T * (1 - P["corners"] * np.clip(d / 2, 0, 1) ** 1.2)
    a = ratio * T[..., None]

    # (6) the blacks
    a = P["black"] + a * (1 - P["black"])

    # (7) grain
    a = grade.grain(a, P, seed)
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


if __name__ == "__main__":
    src, out = sys.argv[1], sys.argv[2]
    rest = sys.argv[3:]
    mask = rest.pop(0) if rest and not rest[0].startswith("--") else None
    P, seed = grade.parse(rest, DEFAULTS)
    img = make(src, P, seed, mask)
    if out.lower().endswith((".jpg", ".jpeg")):
        img.save(out, quality=88, optimize=True, progressive=True)
    else:
        img.save(out)
