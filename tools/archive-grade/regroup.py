"""Move a thing standing free on a render's plain studio backdrop (a drone in the air) and its
shadow on the floor: lift both off, fill where they were with the backdrop round them, and lay
them down again elsewhere, so a picture's things can be brought closer together (and a cell
cropped closer round them, each bigger in it).

    python3 tools/archive-grade/regroup.py SRC OUT --lift LAYERS X0 Y0 X1 Y1 SX0 SY0 SX1 SY1
    python3 tools/archive-grade/regroup.py SRC OUT --lay LAYERS DX DY SDX SDY [--into BX BY BW]

--lift: X0 Y0 X1 Y1 a box round the thing, SX0 SY0 SX1 SY1 a box round its shadow, in SRC's
pixels, each with only the backdrop round it (no other thing). The thing is told from the
backdrop by being darker (or lighter) than it, its outline filled (what shows through its
frame goes with it) and widened a little, so its soft edges and the backdrop just round them go
with it. Where it was, the backdrop is filled in from round it, with a fresh grain as strong
as the backdrop's (mark.py's floor_under and grade.py's grain). The shadow is kept as how much
it darkens the floor (the floor's color over the floor's color without it, both blurred so it
takes no grain with it), and taken off by giving that light back: the file's own grain stays.
LAYERS (a .npz) keeps both.

--lay: the thing moved DX, DY and its shadow SDX, SDY, in SRC's pixels. With --into, OUT is the
box BX, BY, BW wide (and the cell's 18:25 tall) of SRC, cropped and scaled to SRC's width (as
crop.py cuts a cell), and both are laid where they would be in it, scaled with it. The shadow
first: it darkens the floor there, by its share of the floor's own light, so the grain stays;
only the floor, not a thing standing on it (a shadow on the floor behind a thing is hidden by
it). Then the thing: its backdrop brought to the one where it goes (the two backdrops' ratio,
so what shows through it is that backdrop), and its widened rim faded into the backdrop there,
the grain kept as strong across the fade.

Archive 015 (RO+A), since 2026-12-04, the user's ask, with the cell: "이 이미지 두 물체가 화면
밖으로 짤리지 않되, 둘다 크기를 더 키워줘. 물체 배치 위치나 구도가 바뀌어도 돼". The cell
already held the two drones as close as the render had them (crop.py's notes, db65d51); in the
cell's 18:25 the width of the two side by side held them small. So the flying drone, with its
parcel, is moved right, over the parked one's left side, and up, and its shadow right with it,
at the same depth on the floor (the drone the same size, as far off; only higher in the air):
its shadow goes behind the parked drone, which hides its right side. The box is then cut to
them as before: the parked drone's right side and the flying drone's left 43 px from the
cell's sides. Then ("두 물체들을 좀 더 중앙에 배치해줘") both pulled in from the sides, as big:
the flying drone farther over the parked one, 100 px round the two. A shadow that would fall
past the picture's side is cut off there (the floor runs on). The commands are in crop.py's
notes.

Needs numpy, scipy and Pillow.
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import (binary_closing, binary_dilation, binary_fill_holes, gaussian_filter,
                           label)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from grade import grain  # noqa: E402
from mark import fine, floor_under, load, save  # noqa: E402

PAD = 64      # backdrop read round a box, to carry its shading across
STEP = 0.04   # how much darker (or lighter) than the backdrop a pixel is, to be the thing's
GROW = 4      # px: the thing's outline widened by, its soft edges all in it
FADE = 10     # px: its rim, faded into the backdrop where it goes
SOFT = 6      # px: the shadow's blur, its grain left behind


def region(a, box, pad):
    x0, y0, x1, y1 = box
    H, W, _ = a.shape
    r = (max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(H, y1 + pad))
    inbox = np.zeros((r[3] - r[1], r[2] - r[0]), bool)
    inbox[y0 - r[1]:y1 - r[1], x0 - r[0]:x1 - r[0]] = True
    return r, inbox


def things(reg, floor):
    """Where reg's things are: a step off the floor under them, specks of grain left out."""
    d = np.abs(gaussian_filter(reg.mean(-1), 1.5) - floor.mean(-1))
    m = binary_closing(d > STEP, iterations=3)
    parts, n = label(m)
    if n:
        sizes = np.bincount(parts.ravel())
        m = (sizes >= 400)[parts] & m
    return m


def share(L, ends=0.35):
    """How much of grade.py's grain a tone gets (its grain(): the mids 1, blacks and whites
    ends)."""
    return ends + (1 - ends) * np.clip(4 * L * (1 - L), 0, 1)


def window(box, r, fade=24):
    """1 inside box, easing to 0 at its sides over fade px, 0 outside; over the region r."""
    x0, y0, x1, y1 = box
    xs = np.arange(r[0], r[2], dtype=np.float32)
    ys = np.arange(r[1], r[3], dtype=np.float32)
    def ramp(t, a, b):
        return np.clip(np.minimum(t - a, b - t) / fade, 0, 1)
    wx, wy = ramp(xs, x0, x1), ramp(ys, y0, y1)
    w = np.outer(wy, wx)
    return w * w * (3 - 2 * w)


def lift(a, box, sbox, seed=15):
    out = a.copy()

    # the thing
    (rx0, ry0, rx1, ry1), inbox = region(a, box, PAD)
    reg = a[ry0:ry1, rx0:rx1]
    floor = floor_under(reg, inbox)  # a first floor, the whole box left out
    body = binary_fill_holes(things(reg, floor) & inbox)
    parts, n = label(body)
    sizes = np.bincount(parts.ravel())
    sizes[0] = 0
    body = parts == sizes.argmax()  # the thing, one piece
    hole = binary_dilation(body, iterations=GROW + FADE + 4)
    floor = floor_under(reg, hole)  # the backdrop behind it, only it left out
    alpha = gaussian_filter(binary_dilation(body, iterations=GROW + FADE // 2)
                            .astype(np.float32), FADE / 3)
    alpha[binary_dilation(body, iterations=GROW)] = 1
    alpha[alpha < 0.004] = 0
    ys, xs = np.nonzero(alpha)
    cy, cx = slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1)
    ring = binary_dilation(hole, iterations=24) & ~hole
    g = grain(floor, {'grain': 0.05, 'grain_size': 1.1}, seed) - floor
    g *= fine(reg.mean(-1))[ring].std() / max(float(fine(g.mean(-1))[hole].std()), 1e-6)
    feather = gaussian_filter(hole.astype(np.float32), 1.2)[..., None]
    out[ry0:ry1, rx0:rx1] = reg * (1 - feather) + (floor + g) * feather
    thing = dict(rgb=reg[cy, cx], alpha=alpha[cy, cx], floor=floor[cy, cx],
                 x=rx0 + xs.min(), y=ry0 + ys.min())

    # its shadow: how much it darkens the floor, given back
    r, sin = region(out, sbox, PAD)
    sx0, sy0, sx1, sy1 = r
    sreg = out[sy0:sy1, sx0:sx1]
    others = binary_dilation((gaussian_filter(sreg.mean(-1), 2) < 0.8) & ~sin, iterations=12)
    sfloor = floor_under(sreg, sin | others)
    ratio = np.minimum(gaussian_filter(sreg, (SOFT, SOFT, 0)) / np.maximum(sfloor, 1e-3), 1)
    # to nothing at the box's sides, where only floor is
    dark = (1 - ratio) * window(sbox, r)[..., None]
    lit = sreg + sfloor * dark
    # grade.py's grain is stronger in the mids than in the lights: the shadow's, lit again, as
    # thin as the floor's round it at its tone (measured on the floor round it, against
    # grade.py's share for each tone)
    hp = sreg - gaussian_filter(sreg, (3, 3, 0))  # its clumps too, not only its finest
    spread = np.sqrt(gaussian_filter(hp.mean(-1) ** 2, 8))
    now = gaussian_filter(lit.mean(-1), SOFT)
    plain = (dark.max(-1) < 0.003) & ~others
    k = np.median(spread[plain] / share(now[plain]))
    w = np.clip(dark.max(-1) / 0.02, 0, 1)
    f = 1 + w * (k * share(now) / np.maximum(spread, 1e-4) - 1)
    out[sy0:sy1, sx0:sx1] = lit + hp * (np.minimum(f, 1) - 1)[..., None]
    ys, xs = np.nonzero(dark.max(-1) > 0.002)
    cy, cx = slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1)
    shadow = dict(dark=dark[cy, cx], x=sx0 + xs.min(), y=sy0 + ys.min())
    return out, thing, shadow


def resize(x, scale):
    """A float array (2D, or 3D by channel) scaled, as the picture is."""
    if scale == 1:
        return x
    h, w = x.shape[:2]
    size = (max(1, round(w * scale)), max(1, round(h * scale)))
    if x.ndim == 2:
        return np.asarray(Image.fromarray(x.astype(np.float32)).resize(size, Image.LANCZOS))
    return np.stack([resize(x[..., i], scale) for i in range(x.shape[2])], -1)


def backdrop(a, x0, y0, x1, y1, pad):
    """The backdrop's soft shading over a box of a, carried across the things on it; and where
    they are."""
    H, W, _ = a.shape
    rx0, ry0, rx1, ry1 = max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(H, y1 + pad)
    reg = a[ry0:ry1, rx0:rx1]
    rough = gaussian_filter(reg, (40, 40, 0), mode='nearest')
    on = things(reg, rough)
    floor = floor_under(reg, binary_dilation(on, iterations=6))
    on = things(reg, floor)  # again, against a floor the things don't darken
    floor = floor_under(reg, binary_dilation(on, iterations=6))
    c = (slice(y0 - ry0, y1 - ry0), slice(x0 - rx0, x1 - rx0))
    return floor[c], on[c]


def lay(a, thing, shadow, at, sat, scale=1.0, seed=16):
    out = a.copy()
    H, W, _ = a.shape

    # the shadow, on the floor only, its grain as much stronger as grade.py's is in the mids
    dark = np.clip(resize(np.asarray(shadow['dark'], np.float32), scale), 0, 1)
    x, y = sat
    # the floor runs on past the picture's sides: what of it falls outside is cut off
    dark = dark[max(0, -y):H - y, max(0, -x):W - x]
    x, y = max(0, x), max(0, y)
    h, w = dark.shape[:2]
    if h <= 0 or w <= 0:
        sys.exit('The shadow would fall outside the image.')
    floor, on = backdrop(out, x, y, x + w, y + h, 3 * PAD)
    bare = 1 - gaussian_filter(binary_dilation(on, iterations=2).astype(np.float32), 1.5)
    under = out[y:y + h, x:x + w]
    shaded = under - floor * dark * bare[..., None]
    was, now = floor.mean(-1), (floor * (1 - dark * bare[..., None])).mean(-1)
    g = grain(floor, {'grain': 0.05, 'grain_size': 1.1}, seed + 1) - floor
    plain = bare > 0.99
    g *= fine(under.mean(-1))[plain].std() / max(float(fine(g.mean(-1))[plain].std()), 1e-6)
    more = np.sqrt(np.maximum((share(now) / share(was)) ** 2 - 1, 0)) * bare
    out[y:y + h, x:x + w] = shaded + g * more[..., None]

    # the thing, its backdrop that of where it goes
    rgb = resize(np.asarray(thing['rgb'], np.float32), scale)
    src = resize(np.asarray(thing['floor'], np.float32), scale)
    alpha = np.clip(resize(np.asarray(thing['alpha'], np.float32), scale), 0, 1)
    x, y = at
    h, w = alpha.shape
    if not (0 <= x and x + w <= W and 0 <= y and y + h <= H):
        sys.exit(f'The thing ({w} x {h}) would leave the image at {x}, {y}.')
    floor, _ = backdrop(out, x, y, x + w, y + h, 3 * PAD)
    rgb = rgb * gaussian_filter(floor / np.maximum(src, 1e-3), (4, 4, 0))
    under = out[y:y + h, x:x + w]
    k = alpha[..., None]
    # two grains faded into each other are weaker than either: a fresh one makes it up
    g = grain(floor, {'grain': 0.05, 'grain_size': 1.1}, seed) - floor
    band = (alpha > 0.02) & (alpha < 0.98)
    if band.any():
        g *= fine(under.mean(-1))[band].std() / max(float(fine(g.mean(-1))[band].std()), 1e-6)
    out[y:y + h, x:x + w] = under * (1 - k) + rgb * k + g * np.sqrt(2 * k * (1 - k))
    return out


def into(p, box, width):
    """A point of SRC where it is in the box cut out of it and scaled to width."""
    bx, by, bw = box
    s = width / bw
    return round((p[0] - bx) * s), round((p[1] - by) * s)


if __name__ == '__main__':
    args = sys.argv[1:]
    if len(args) < 4:
        sys.exit(__doc__)
    src, dst = args[0], args[1]
    if args[2] == '--lift' and len(args) == 12:
        box = tuple(int(v) for v in args[4:8])
        sbox = tuple(int(v) for v in args[8:12])
        out, thing, shadow = lift(load(src), box, sbox)
        np.savez(args[3], **{f'thing_{k}': v for k, v in thing.items()},
                 **{f'shadow_{k}': v for k, v in shadow.items()})
        h, w = thing['alpha'].shape
        print(f'the thing: {w} x {h}, its top left at {thing["x"]}, {thing["y"]}; '
              f'its shadow: {shadow["dark"].shape[1]} x {shadow["dark"].shape[0]}, '
              f'at {shadow["x"]}, {shadow["y"]}')
        save(out, dst)
    elif args[2] == '--lay' and len(args) in (8, 12):
        z = np.load(args[3])
        thing = {k[6:]: z[k] for k in z.files if k.startswith('thing_')}
        shadow = {k[7:]: z[k] for k in z.files if k.startswith('shadow_')}
        dx, dy, sdx, sdy = (int(v) for v in args[4:8])
        a = load(src)
        p = (int(thing['x']) + dx, int(thing['y']) + dy)
        sp = (int(shadow['x']) + sdx, int(shadow['y']) + sdy)
        scale = 1.0
        if len(args) == 12 and args[8] == '--into':
            box = tuple(int(v) for v in args[9:12])
            scale = a.shape[1] / box[2]
            p, sp = into(p, box, a.shape[1]), into(sp, box, a.shape[1])
        save(lay(a, thing, shadow, p, sp, scale), dst)
    else:
        sys.exit(__doc__)
