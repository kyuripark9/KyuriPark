"""Light Life's page pictures, cut from the user's own files (2026-12-14, the user's ask: "lightlife
페이지 이미지들이 화질이 떨어지고 퀄리티가 떨어져서 보여. 이 파일에 있는 이미지들을 활용해 다시
이미지들을 선정/배치해줘. 이미지를 변형하는 것도 가능."; then, of the sharper renders on their gray
studio: "이미지 퀄리티는 훨씬 좋다! 다만 노란 배경이 회색보다 더 다채로운 느낌을 줘").

The page shows a picture edge to edge at about 1440 x 810 (2880px wide on a 2x screen), so only
sources over ~3000px wide go edge to edge (the stack-the-sun render in the 2024 slide's 4x
export, 5464). The 2000px renders go three across (a "cells" block, about 480 x 600 each, 960px
on a 2x screen). The page's first screen is the Work tile's lamp in the sky (hero.py here).

    python3 tools/light-life/images.py [SOURCE]           # SOURCE: the user's "light life" folder
    python3 tools/light-life/images.py --touch [SOURCE]   # also touch.webp (not on the page)
    python3 tools/light-life/images.py --three [SOURCE]   # lamp-three.webp alone
    python3 tools/light-life/images.py --lit [SOURCE]     # lamp-lit.webp and lamp-stacked.webp, cut wide

Writes into assets/images/light-life/ (each over 1500 wide with a -small.jpg, 1200 wide, for phones):
  stack.webp        lamps flipped and stacked (Light Lfie/Artboard 9_4x.png, the slide's lamps
                    without its words), the last lamp running off the right edge as on the slide.
  lamp-lit.webp, lamp-stacked.webp, lamp-color.webp
                    three 4:5 cells from the 2000px renders (A-1.247, A-1.258, A-1.259).
  lamp-three.webp   the page's first cell, three of the lamp in three lights (A-1.254; three()).
  lamp-lit.webp and lamp-stacked.webp are cut wider by lit() and stacked() since 2026-12-14, whole at
                    the phones' scale (lamps() still cuts the close ones; --lit makes the wide two alone).
  Each on the yellow of the 2024 pictures (hero.webp, lamps.webp, pair.webp here, the 2000px
  renders on a grainy yellow-to-blue gradient): the renders' own gray studio relit (relight),
  its light and shadow kept, through a soft field of cream with a yellow glow and a blue corner
  (field; the three cells one field across the row, so they meet without a seam).
  touch.webp        (with --touch; the page's first screen for an hour that day) a hand reaching
                    for the lit lamp (Image/S_이미지c.png), its cut-away left wall laid back on
                    the wall's own gray and grain and carried on left, the table's front down.
"""
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "assets", "images", "light-life")
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
SOURCE = ARGS[0] if ARGS else os.path.expanduser("~/Documents/Portfolio/Sejong/light life")
SMALL = 1200

# the 2024 pictures' colors (sampled from hero.webp, lamps.webp and pair.webp)
CREAM = (251, 247, 236)
YELLOW = (243, 214, 104)
DEEP = (229, 183, 84)
BLUE = (120, 186, 230)
FLOOR = (226, 224, 219)


def src(rel):
    path = os.path.join(SOURCE, rel)
    if not os.path.exists(path):  # (the Korean names come in either Unicode form)
        import unicodedata
        path = os.path.join(SOURCE, unicodedata.normalize("NFD", rel))
    return path


def save(im, name, width=None, quality=88):
    im = im.convert("RGB")
    if width and im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(os.path.join(OUT, name + ".webp"), "WEBP", quality=quality, method=6)
    print(f"{name}.webp {im.width}x{im.height}")
    if im.width <= SMALL * 1.25:  # (build.py's SMALL_WORTH: none for a cell's 900px)
        return
    small = im.resize((SMALL, round(im.height * SMALL / im.width)), Image.LANCZOS)
    small.save(os.path.join(OUT, name + "-small.jpg"), "JPEG", quality=86, optimize=True,
               progressive=True)


def crop(im, box):
    return im.crop(tuple(int(round(v)) for v in box))


def field(w, h, blobs):
    """A w x h field of color: cream, each blob (its middle cx, cy as shares of the width and
    height, its reach r as a share of the height, its color, its strength) laid on it as a soft
    round glow, and the foot (the renders' floor, from 70% down) eased toward a pale warm gray,
    as the 2024 pictures kept their floor gray under the colored wall."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    u, v = x / w, y / h
    g = np.empty((h, w, 3), np.float32)
    g[:] = CREAM
    for cx, cy, r, color, strength in blobs:
        d2 = ((u - cx) * w / h) ** 2 + (v - cy) ** 2
        wt = (strength * np.exp(-d2 / (2 * r * r)))[..., None]
        g = g * (1 - wt) + np.array(color, np.float32) * wt
    t = np.clip((v - 0.70) / 0.30, 0, 1)
    t = (t * t * (3 - 2 * t) * 0.55)[..., None]
    return g * (1 - t) + np.array(FLOOR, np.float32) * t


def relight(im, g, bg):
    """A render's gray studio (its unlit gray, bg) relit in the field g, as if the lamp stood in
    that light: what is darker than the studio's gray takes g times its own share of the gray
    (the shadows and the silver darkened as they were; the darker, the grayer the g it takes, so
    the metal stays metal and doesn't go olive); what is lighter eases from g to white (the lit
    floor, the lamp's white light stay white). A pixel with a color of its own (the lamp's
    lights: the yellow and blue glass, the pale blue disc) keeps it."""
    a = np.asarray(im.convert("RGB")).astype(np.float32)
    share = a / bg
    gl = (g * [0.299, 0.587, 0.114]).sum(2, keepdims=True)
    sat = np.sqrt(np.clip(share.mean(2, keepdims=True), 0, 1))
    low = share * (gl + (g - gl) * sat)
    high = g + (255 - g) * np.clip((a - bg) / (255 - bg), 0, 1)
    out = np.where(a <= bg, low, high)
    chroma = a.max(2) - a.min(2)
    keep = np.clip((chroma - 8) / 16, 0, 1)
    keep = (keep * keep * (3 - 2 * keep))[..., None]
    out = out * (1 - keep) + a * keep
    return Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8))


def touch():
    im = Image.open(src("Image/S_이미지c.png"))
    a = np.asarray(im).astype(np.float32)
    rgb, alpha = a[..., :3], a[..., 3:] / 255
    # the wall's own gray and grain, from its untouched part over the lamp (x 3300-5000, y 0-400)
    patch = rgb[0:400, 3300:5000]
    mean, std = patch.mean(), patch.std()
    rng = np.random.default_rng(7)
    wall = mean + rng.normal(0, std, alpha.shape[:2])[..., None]
    out = rgb * alpha + wall * (1 - alpha)
    # As cut, the lamp stood too low for a first screen under the title's paper (the table's
    # edge at 80% of the height), and on a wide window the hand ran off the top: the render's
    # own wall carried on to the left and its table's front down, each row as its first 64
    # columns have it (the table's lit edge included) and each column as its last 100 rows have
    # it, with the grain: the table's edge at 75% of the height, 1.95 across.
    h, w = out.shape[:2]
    left, foot = 2385, 289
    rows = out[:, :64].mean(axis=1, keepdims=True)
    out = np.concatenate([np.repeat(rows, left, axis=1)
                          + rng.normal(0, std, (h, left, 1)), out], axis=1)
    cols = out[-100:].mean(axis=0, keepdims=True)
    out = np.concatenate([out, np.repeat(cols, foot, axis=0)
                          + rng.normal(0, std, (foot, w + left, 1))], axis=0)
    save(Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8)), "touch", 3840)


def stack():
    im = Image.open(src("Light Lfie/Artboard 9_4x.png")).convert("RGB")
    # under the slide's words (to y 620) and its labels; 16:9, the lamps from x 1791
    im = crop(im, (1400, 700, 5464, 700 + 4064 * 9 / 16))
    # as lamps.webp: the blue low at the left, the yellow high over the stack
    g = field(im.width, im.height, [(0.62, 0.05, 0.32, YELLOW, 0.95),
                                    (0.66, 0.0, 0.14, DEEP, 0.55),
                                    (0.0, 1.0, 0.30, BLUE, 0.95)])
    save(relight(im, g, 215), "stack", 3600)


def lamps():
    cells = (("lamp-lit", "Image/A-1.247.png", 235, (340, 0, 1240, 1125)),
             ("lamp-stacked", "Image/A-1.258.jpg", 215, (203, 0, 1103, 1125)),
             ("lamp-color", "Image/A-1.259.jpg", 215, (935, 0, 1835, 1125)))
    # one field across the row of three: the yellow high over the first two, blue low at either end
    g = field(2700, 1125, [(0.42, 0.18, 0.30, YELLOW, 0.95), (0.40, 0.12, 0.12, DEEP, 0.6),
                           (0.0, 1.0, 0.28, BLUE, 0.95), (1.0, 0.95, 0.22, BLUE, 0.6)])
    for i, (name, rel, bg, box) in enumerate(cells):
        im = crop(Image.open(src(rel)).convert("RGB"), box)
        save(relight(im, g[:, i * 900:(i + 1) * 900], bg), name)


def roomy(rel, x0, x1, up, down, bg):
    """A render cut wider than its lamp, x0 to x1, its studio carried up (its wall's flat gray, bg) and its
    floor down (each column as its last rows have it), so the lamp stands whole with room round it."""
    a = np.asarray(Image.open(src(rel)).convert("RGB")).astype(np.float32)[:, x0:x1]
    return np.concatenate([np.full((up, a.shape[1], 3), bg, np.float32), a,
                           np.repeat(a[-24:].mean(axis=0, keepdims=True), down, axis=0)], axis=0)


def lit():
    """lamp-lit.webp, the page's third cell, the lit lamp from the side (A-1.247), whole and at about the
    phones' scale beside it (2026-12-14, the user, of the same render cut close, filling its cell and cut
    at the top: "너무 이쁜데 전체적인 조화를 봤을때 약간 안어울리나 싶어"): 1172 x 1465 round the lamp
    (x 430-1160, y 110-945 in the render), made the cells' 900 x 1125 and relit on the yellow."""
    a = roomy("Image/A-1.247.png", 210, 1382, 205, 135, 235)
    im = Image.fromarray(np.clip(a + 0.5, 0, 255).astype(np.uint8)).resize((900, 1125), Image.LANCZOS)
    g = field(900, 1125, [(0.78, 0.12, 0.30, YELLOW, 0.95), (0.80, 0.08, 0.12, DEEP, 0.6),
                          (0.0, 1.0, 0.28, BLUE, 0.9)])
    save(relight(im, g, 235), "lamp-lit")


def stacked():
    """lamp-stacked.webp, the page's fifth cell, two lamps stacked (A-1.258), whole as the lit one beside it is
    since 2026-12-14 (cut close it filled its cell and ran off its foot): 1224 x 1530 round the stack (x 284-972,
    y 48-1060 in the render), made 900 x 1125 and relit on the yellow."""
    a = roomy("Image/A-1.258.jpg", 18, 1242, 211, 194, 215)
    im = Image.fromarray(np.clip(a + 0.5, 0, 255).astype(np.uint8)).resize((900, 1125), Image.LANCZOS)
    g = field(900, 1125, [(0.30, 0.12, 0.30, YELLOW, 0.95), (0.28, 0.08, 0.12, DEEP, 0.6),
                          (1.0, 0.98, 0.26, BLUE, 0.7)])
    save(relight(im, g, 215), "lamp-stacked")


def three():
    """lamp-three.webp: three of the lamp in three of its lights (Image/A-1.254.jpg, 1500 x 844: one
    white over yellow, one white over blue, one with its head tipped over orange), the first of the
    page's cells since 2026-12-14 (the user, of the 2023 competition lamp there: "이 이미지도 최종 버전
    제품으로 해줘"). The three are wider than a 4:5 cut of the render is: its studio, a flat 215 gray,
    carried up over them and its floor down under them (each column as its last rows have it), then
    the cut, 1180 x 1475, made the cells' 900 x 1125 and relit on the yellow as the others are."""
    a = np.asarray(Image.open(src("Image/A-1.254.jpg")).convert("RGB")).astype(np.float32)
    a = a[:, 131:1311]                                  # the three, x 161-1281, and their shadows
    up, down = 450, 181                                 # the lamps' foot at about 71% of the height
    a = np.concatenate([np.full((up, a.shape[1], 3), 215, np.float32), a,
                        np.repeat(a[-24:].mean(axis=0, keepdims=True), down, axis=0)], axis=0)
    im = Image.fromarray(np.clip(a + 0.5, 0, 255).astype(np.uint8)).resize((900, 1125), Image.LANCZOS)
    g = field(900, 1125, [(0.55, 0.16, 0.30, YELLOW, 0.95), (0.52, 0.10, 0.12, DEEP, 0.6),
                          (0.0, 1.0, 0.28, BLUE, 0.9)])
    save(relight(im, g, 215), "lamp-three")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    if "--three" in sys.argv[1:]:   # the first cell alone
        three()
        sys.exit()
    if "--lit" in sys.argv[1:]:     # the third and fifth cells alone
        lit()
        stacked()
        sys.exit()
    stack()
    lamps()
    three()
    lit()
    stacked()
    if "--touch" in sys.argv[1:]:
        touch()
