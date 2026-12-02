"""A flat print file laid on a table under one light from above, seen from above, as an Archive
cell (18:25, 1800 x 2500): the print whole and crisp, in its own colors; the light falling off
over the paper toward its foot and corners, a faint tooth in the paper, a soft shadow under it,
the light's pool on the table round it, a fine grain over all. The defaults: a black table (about
5-12 of 255, near neutral), the print 85% of the frame's width. The tables tried before:

    the first black one, 2026-11-30 (as Work's printed pieces, tools/tile-stage/print.html; warmer,
    a browner pool round the paper):
    --size=0.78 --table=0.022 --pool=0.11 --warm=1 --shadow=0.75 --soft=0.35 --wide=0.3 --spill=0.1
    the light gray one, 2026-11-30:
    --size=0.88 --table=0.76 --pool=0.14 --warm=0.3 --shadow=0.4 --soft=0.3 --wide=0.12 --spill=0
    the off-white one, 2026-12-01 (about 233-235 of 255, a hint warm):
    --size=0.88 --table=0.91 --pool=0.04 --warm=0.12 --shadow=0.35 --soft=0.3 --wide=0.12 --spill=0

    python3 tools/archive-grade/table.py SRC OUT [--name=value ...] [--seed=N]

Archive 002 (A Designer's Anatomy, the poster), since 2026-11-30, the user's ask ("아카이브에 이
포스터 이 웹사이트에 잘 어울리게 하는 법", with the poster in its cell): it was the only flat file
edge to edge on Archive, every other cell a thing in a space, with light and dark round it; the
lightest, pinkest cell, between two black ones (011, 005); and cropped at its sides, its title
on the cell's edge. First on a black table, as the cells round it (011, 005, 026); then (the
user's ask, the same day: "포스터를 키워줘. 그리고 배경색을 블랙 말고 밝은 거로 해줘") the print
bigger (78% of the frame's width to 88%) on a light gray table, its shadow lighter and tighter;
then (2026-12-01, "배경색을 이런 느낌으로", with a studio portrait on a pale gray seamless backdrop)
the table lighter still, off-white like that backdrop, even, near neutral, the shadow a touch lighter;
then (2026-12-01, "이 이미지 배경 블랙으로", with the cell) black again, the print kept at 88%: a
neutral black, its pool and spill fainter than the first black table's, so no brown round the paper; then ("포스터 사이즈를 아주 조금 줄여줘") the print a little smaller,
85% of the frame's width (83% was compared too), a little more black round it in the cell.
Made from the print file (002.webp, kept; the same file as
~/Documents/Portfolio/Archive/New archive/Editorial/002.webp), with the defaults:

    python3 tools/archive-grade/table.py assets/images/archive/002.webp assets/images/archive/002.jpg
    sips -Z 800 assets/images/archive/002.jpg --out assets/images/archive/002-small.jpg

and its cell, the poster whole with a rim of table (tools/archive-grade/crop.py's box):

    python3 tools/archive-grade/crop.py assets/images/archive/002.jpg assets/images/archive/002-cell.jpg 82 99 1636 2272
    sips -s format jpeg -s formatOptions 82 -Z 800 assets/images/archive/002-cell.jpg --out assets/images/archive/002-cell-small.jpg

Needs numpy and Pillow, and grade.py next to it (blur, grain, parse).
"""
import os
import sys
import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grade  # noqa: E402  (blur, grain, parse)

DEFAULTS = dict(
    W=1800, H=2500,      # the file, 18:25
    size=0.85,           # the print's width, of the frame's
    rise=0.015,          # its middle above the frame's, of the height
    turn=-0.6,           # degrees, as if put down by hand
    table=0.015,         # the table's tone (0-1) away from the light: 0.91 an off-white table
    pool=0.06,           # the light's pool on the table, added at its middle
    pool_r=0.62,         # its reach, of the frame's diagonal
    warm=0.5,            # the table's warmth (1: G x .975, B x .94; 0: a neutral gray)
    fall=0.10,           # the light falling off over the paper, top to foot
    corner=0.10,         # and toward its corners
    shadow=0.75,         # the shadow under the paper
    soft=0.35,           # its soft part round the paper (the dark line where it lies is .55)
    wide=0.3,            # its wide, faint part
    spill=0.06,          # the paper's light spilling onto the table round it
    tooth=0.012,         # the paper's surface
    grain=0.035, grain_ends=0.85, grain_lights=0.3,
)


def rect_mask(w, h, pw, ph, cx, cy, turn, pad=0):
    m = Image.new("L", (pw + 2 * pad, ph + 2 * pad), 0)
    m.paste(255, (pad, pad, pad + pw, pad + ph))
    m = m.rotate(turn, resample=Image.BICUBIC, expand=True)
    out = Image.new("L", (w, h), 0)
    out.paste(m, (round(cx - m.width / 2), round(cy - m.height / 2)))
    return np.asarray(out, np.float32) / 255


def make(src, P, seed=7):
    W, H = int(P["W"]), int(P["H"])
    poster = Image.open(src).convert("RGB")
    pw = round(W * P["size"]); ph = round(pw * poster.height / poster.width)
    cx, cy = W / 2, H / 2 - P["rise"] * H
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

    # the paper: the print, lit from above (brightest a little above its middle)
    p = np.asarray(poster.resize((pw, ph), Image.LANCZOS), np.float32) / 255
    py, px = np.mgrid[0:ph, 0:pw].astype(np.float32)
    v = py / ph
    light = 1 - P["fall"] * np.clip((v - 0.15) / 0.85, 0, 1) ** 1.3
    d = np.sqrt(((px / pw - 0.5) / 0.5) ** 2 + ((v - 0.4) / 0.6) ** 2) / np.sqrt(2)
    light *= 1 - P["corner"] * np.clip(d, 0, 1) ** 2
    rng = np.random.default_rng(seed + 1)
    tooth = grade.blur(rng.standard_normal((ph, pw)).astype(np.float32) * 0.18 + 0.5, 0.8)
    light *= 1 + P["tooth"] * (tooth - 0.5) / 0.18 * 0.5
    p = np.clip(p * light[..., None], 0, 1)
    pim = Image.fromarray((p * 255 + 0.5).astype(np.uint8)).convert("RGBA")
    pim = pim.rotate(P["turn"], resample=Image.BICUBIC, expand=True)

    # the table, the light's pool on it
    r = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / np.hypot(W, H)
    pool = P["pool"] * np.exp(-(r / (P["pool_r"] * 0.5)) ** 2)
    tint = 1 - P["warm"] * np.array([0.0, 0.025, 0.06], np.float32)
    table = (P["table"] + pool)[..., None] * tint

    # the paper's shadow: a dark line where it lies, a soft one round it, a wide faint one,
    # a little more toward the foot (the light is a little behind the head)
    m = rect_mask(W, H, pw, ph, cx, cy, P["turn"])
    sh = 0.55 * grade.blur(np.roll(m, 3, 0), 2) + P["soft"] * grade.blur(np.roll(m, 16, 0), 18) \
        + P["wide"] * grade.blur(np.roll(m, 40, 0), 60)
    table *= (1 - P["shadow"] * np.clip(sh, 0, 1))[..., None]

    # the paper's light spilling onto the table (on a dark one)
    spill = grade.blur(m, 45) * P["spill"]
    table = 1 - (1 - table) * (1 - spill[..., None] * np.array([1.0, 0.96, 0.92], np.float32))

    # lay the paper down
    canvas = Image.fromarray((np.clip(table, 0, 1) * 255 + 0.5).astype(np.uint8)).convert("RGBA")
    canvas.alpha_composite(pim, (round(cx - pim.width / 2), round(cy - pim.height / 2)))
    a = np.asarray(canvas.convert("RGB"), np.float32) / 255

    # a fine grain over all, mostly on the table
    a = grade.grain(a, P, seed)
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


if __name__ == "__main__":
    src, out = sys.argv[1], sys.argv[2]
    P, seed = grade.parse(sys.argv[3:], DEFAULTS)
    img = make(src, P, seed)
    if out.lower().endswith((".jpg", ".jpeg")):  # as grade.py saves: the red type's color kept sharp
        img.save(out, quality=90, subsampling=0, optimize=True, progressive=True)
    else:
        img.save(out)
