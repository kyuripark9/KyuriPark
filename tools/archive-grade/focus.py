"""A camera's focus on Archive 015's cell (RO+A): the parked drone sharp, and everything else as
out of focus as it is far from its front, as a lens with its aperture open would show it (with
DRONE_SHARP off, the drone's own far parts too).

    python3 tools/archive-grade/focus.py SRC PLAIN OUT

SRC is the cell after trail.py, PLAIN the cell before it (crop.py's, without the flying drone):
what differs between them in the air is the flying drone and its ghost.

How far a thing is, the floor tells. On a level floor how out of focus a point is grows evenly
with how far it lies, in the picture, off the floor's line in focus (FLOOR: through the feet of
the parked drone's front column and of its right side, the two parts reaching toward the
camera); a thing on the floor or above it is as out of focus as the floor under it. So:
- the floor and the backdrop by the floor (up to MOST);
- the flying drone and its ghost as the floor under its shadow, behind the parked drone (MOST);
- the parked drone part by part (PARTS: a point of it and the floor under it, its foot): its two
  faces cross at its center axis, the front column (one face's front) and the right side (the
  other's right) near, the center farther, the left side and the back (seen through the frame,
  inside it) farthest. Between the points, the blur is eased from one to the next.
The parked drone is cut in two (NEAR, its front column, front arm and right side, and the rest,
behind them) and each is blurred on its own and laid over what is behind it: the floor, then
its far parts, then its near ones, so the far parts' blur doesn't spread over the front
column's edge, nor the floor's light into the drone.

The blur is a lens's, a disc, not a Gaussian: done in linear light with the lights stretched
first (as a sensor sees them past white), so a light spot spreads into a disc. (Stretching the
floor's light gray too, light wrapping round every dark edge, made the flying drone's darks
hard blocks, posterized.) The grain the blur takes away is given back, as fine and as strong
as the floor's (the sensor's, not the lens's).

Archive 015, 2026-12-04, the user's asks: "카메라로 찍은 것처럼 초점과 블러 효과를 추가해줘",
after trail.py's long exposure; then, with the parked drone, "이 메인 물체 안에서도 초점과
포커싱을 적용" (at first the drone was blurred only a little toward its left, by x alone, and
it read as all in focus; then, at 0.0189 px a px, the left side 5.6 px, the back 5.8, the flying
drone 8.5: "조금 과해", so about two thirds of that); then "이 메인 물체 다시 선명하게 해줘":
the parked drone all sharp again (DRONE_SHARP), as trail.py leaves it, while the floor round it,
the backdrop and the flying drone keep their blur. The render had a little depth of field of
its own (the flying drone soft); this one is shallower, as a camera's. The RO+A logo is laid after (mark.py), so it stays
sharp. The commands are in crop.py's notes. Needs numpy, scipy and Pillow.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import (binary_closing, binary_dilation, binary_fill_holes, binary_opening,
                           gaussian_filter, label)
from scipy.signal import fftconvolve

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rotor  # noqa: E402
from grade import grain  # noqa: E402
from mark import fine, load, save  # noqa: E402

BOX = (637, -256, 1228)  # the cell's box in the render (crop.py), for rotor.ROTORS
# The floor in focus: a line through two feet (the front column's, the right side's), and how
# many px of blur (the disc's radius) a px off it.
FLOOR = dict(at=(740, 1400), along=(990, 1320), per_px=0.012)
MOST = 6.5  # the farthest: the backdrop, and the flying drone (its shadow's floor is past it)
# The parked drone's feet (in the cell's px): where its parts stand on the floor.
FEET = dict(front=(740, 1400), right=(990, 1320), center=(610, 1285), left=(240, 1250),
            back=(480, 1160))
MID = lambda a, b: ((FEET[a][0] + FEET[b][0]) / 2, (FEET[a][1] + FEET[b][1]) / 2)  # noqa: E731
# Points of the parked drone and the floor under each: the near part's, the far part's.
PARTS = dict(
    near=[((740, 1100), 'front'), ((740, 1390), 'front'), ((620, 1330), 'front'),
          ((690, 847), 'front'), ((660, 880), 'front'), ((600, 760), 'center'),
          ((650, 715), 'center'),
          ((560, 790), ('front', 'center')), ((720, 770), ('center', 'right')),
          ((830, 790), 'right'), ((1000, 790), 'right'), ((950, 1050), 'right'),
          ((870, 1300), 'right')],
    far=[((600, 760), 'center'), ((610, 725), 'center'), ((540, 725), ('center', 'left')),
         ((600, 1260), 'center'), ((560, 1000), ('center', 'back')),
         ((540, 1320), ('front', 'center')), ((450, 1280), ('center', 'left')),
         ((480, 1135), 'back'), ((420, 950), 'back'), ((440, 800), 'back'), ((490, 684), 'back'),
         ((380, 712), 'left'), ((230, 800), 'left'), ((270, 1000), 'left'), ((300, 1225), 'left'),
         ((360, 1150), 'left')])
EASE = 90  # px: how far a point's blur reaches before the next one's takes over
# (the top's middle, where the near and the far part meet, has a point of each, both the
# center's, so the top's back edge doesn't step from sharp to soft there)
# The near part: the front column with the front arm over it and the bottom's front ring, the
# top's right half, the right side.
NEAR = [(640, 698), (1010, 760), (1030, 820), (1025, 1300), (995, 1352), (840, 1392),
        (790, 1412), (650, 1412), (600, 1396), (556, 1342), (578, 1288), (624, 1280),
        (626, 900), (502, 792), (600, 782)]
# The parked drone all in focus, every part sharp (the user, after the part-by-part focus:
# "이 메인 물체 다시 선명하게 해줘"); False gives the part-by-part focus of PARTS back.
DRONE_SHARP = True
LEVELS = (0, 0.75, 1.5, 2.25, 3, 3.75, 4.5, 5.5, 6.5)
STRETCH = (0.9, 3.0)  # lights past this (linear) stretched up to this much more before the blur


def lin(a):
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


def srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(x, 1 / 2.4) - 0.055)


def stretch(x):
    """The lights only (the floor's light gray is under them) stretched past white, as a
    sensor would have seen them; unstretch undoes it."""
    t, k = STRETCH
    return x * (1 + k * np.clip((x - t) / (1 - t), 0, 1) ** 2)


def unstretch(y):
    xs = np.linspace(0, 1, 4097, dtype=np.float32)
    return np.interp(np.clip(y, 0, None), stretch(xs), xs).astype(np.float32)


def disc(r):
    """A lens's blur of radius r px: a disc, its rim anti-aliased."""
    n = int(np.ceil(r + 1))
    yy, xx = np.mgrid[-n:n + 1, -n:n + 1]
    k = np.clip(r + 0.5 - np.hypot(xx, yy), 0, 1).astype(np.float32)
    return k / k.sum()


def floor_blur(x, y):
    """How out of focus the floor is at x, y (px of blur)."""
    (ax, ay), (bx, by) = FLOOR['at'], FLOOR['along']
    n = np.array([-(by - ay), bx - ax], np.float32)
    n /= np.hypot(*n)
    return FLOOR['per_px'] * np.abs(n[0] * (x - ax) + n[1] * (y - ay))


def foot(f):
    return FEET[f] if isinstance(f, str) else MID(*f)


def eased(points, xx, yy):
    """The blur over the picture from points' (each its foot's): each point's held near it,
    eased into the next."""
    d2 = np.stack([(xx - px) ** 2 + (yy - py) ** 2 for (px, py), _ in points])
    w = np.exp(-0.5 * (d2 - d2.min(0)) / EASE ** 2)  # far from them all, the nearest's
    c = np.array([floor_blur(*foot(f)) for _, f in points], np.float32)
    return (w * c[:, None, None]).sum(0) / w.sum(0)


def parked_drone(plain):
    """Where the parked drone is (1) and isn't (0): its dark, its discs, its thin lit edges."""
    H, W, _ = plain.shape
    L = gaussian_filter(plain.mean(-1), 1.0)
    dark = binary_opening(L < 0.7, iterations=1)
    parts, _ = label(dark)
    sizes = np.bincount(parts.ravel())
    sizes[0] = 0
    body = parts == sizes.argmax()
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    s = W / BOX[2]
    # its rotors' discs and rings (rotor.py's, where they are in the cell), and the top's back
    # one, behind the others (not in rotor.ROTORS)
    discs = [((cx - BOX[0]) * s, (cy - BOX[1]) * s, A * s, B * s, r['tilt'])
             for r in rotor.ROTORS[:5] for (cx, cy), (A, B) in [(r['c'], r['ax'])]]
    discs.append((488, 684, 92, 22, 2.5))
    for cx, cy, A, B, tilt in discs:
        t = np.radians(tilt)
        # the ring round the blades: a little wider, much taller (seen flat, its rim's depth)
        u = ((xx - cx) * np.cos(t) + (yy - cy) * np.sin(t)) / (A * 1.12)
        v = (-(xx - cx) * np.sin(t) + (yy - cy) * np.cos(t)) / (B * 1.75)
        body |= np.hypot(u, v) < 1
    # its lit edges, and the render's thin blue fringe round its outline
    body = binary_closing(binary_dilation(body, iterations=3), iterations=3)
    holes = binary_fill_holes(body) & ~body  # specks, not the gaps through its frame
    parts, n = label(holes)
    sizes = np.bincount(parts.ravel())
    body |= (sizes < 1500)[parts] & holes
    return gaussian_filter(body.astype(np.float32), 1.5)


def near_part(shape):
    H, W = shape
    im = Image.new('L', (W, H), 0)
    ImageDraw.Draw(im).polygon(NEAR, fill=255)
    return gaussian_filter(np.asarray(im, np.float32) / 255, 1.2)


def flying(src, plain):
    """Where the flying drone and its ghost are."""
    d = np.abs(src - plain).max(-1) > 0.012
    d[620:] = False
    d = binary_dilation(binary_closing(d, iterations=4), iterations=8)
    return gaussian_filter(d.astype(np.float32), 8)


def blur(layer, weight, coc):
    """layer (premultiplied by weight) blurred by a disc as wide as coc at each pixel: the
    nearest two of LEVELS mixed. Returns the blurred layer and weight."""
    H, W = coc.shape
    out = np.zeros(layer.shape, np.float32)
    wout = np.zeros((H, W), np.float32)
    c = np.clip(coc, LEVELS[0], LEVELS[-1])
    for i, r in enumerate(LEVELS):
        # a tent over the levels: c between two of them is a mix of the two
        share = np.interp(c, LEVELS, np.eye(len(LEVELS))[i]).astype(np.float32)
        if not share.any():
            continue
        if r < 0.5:
            bl, bw = layer, weight
        else:
            k = disc(r)
            bw = fftconvolve(weight, k, mode='same')
            bl = np.stack([fftconvolve(layer[..., ch], k, mode='same') for ch in range(3)], -1)
        out += bl * share[..., None]
        wout += bw * share
    return out, wout


def focus(src, plain):
    H, W, _ = src.shape
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    P = parked_drone(plain)
    N = P * near_part((H, W))
    Fr = P - N
    F = flying(src, plain)
    floor = np.minimum(floor_blur(xx, yy), MOST)
    air = floor * (1 - F) + MOST * F
    if DRONE_SHARP:  # the parked drone as trail.py left it, all of it
        c_near = c_far = np.zeros((H, W), np.float32)
    else:
        c_near = eased(PARTS['near'], xx, yy)
        c_far = eased(PARTS['far'], xx, yy)

    hdr = stretch(lin(src))
    w = 1 - P
    rest, rw = blur(hdr * w[..., None], w, air)
    out = rest / np.maximum(rw, 1e-4)[..., None]
    for layer, c in ((Fr, c_far), (N, c_near)):  # back to front
        lay, lw = blur(hdr * layer[..., None], layer, c)
        out = out * (1 - np.clip(lw, 0, 1))[..., None] + lay
    res = srgb(unstretch(out))  # the lights back under white

    # the grain the blur took: given back, as strong as the floor's
    blurred = np.clip(air * (1 - P) + c_far * Fr + c_near * N, 0, 1)
    g = grain(res, {'grain': 0.05, 'grain_size': 1.1}, 31) - res
    plainfloor = (P < 0.01) & (yy > 1420) & (xx > 500)  # the floor, still sharp in src
    g *= fine(src.mean(-1))[plainfloor].std() / max(float(fine(g.mean(-1))[plainfloor].std()), 1e-6)
    return res + g * blurred[..., None]


def overlay(src, plain, out):
    """The blur drawn over the picture (red, 0 to MOST px), the near part's outline, the points."""
    H, W, _ = src.shape
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    P = parked_drone(plain)
    N = P * near_part((H, W))
    c = (np.minimum(floor_blur(xx, yy), MOST) * (1 - P) + eased(PARTS['far'], xx, yy) * (P - N)
         + eased(PARTS['near'], xx, yy) * N)
    t = (c / MOST)[..., None]
    im = Image.fromarray((np.clip(src * (1 - 0.6 * t) + np.array([1, 0, 0]) * 0.6 * t, 0, 1)
                          * 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    d.line(NEAR + [NEAR[0]], fill=(0, 160, 255), width=2)
    for part in PARTS.values():
        for (px, py), f in part:
            d.ellipse([px - 4, py - 4, px + 4, py + 4], outline=(0, 0, 0))
            d.text((px + 6, py - 6), f'{floor_blur(*foot(f)):.1f}', fill=(0, 0, 0))
    im.save(out, quality=90)


if __name__ == '__main__':
    args = sys.argv[1:]
    if len(args) == 4 and args[3] == '--overlay':
        overlay(load(args[0]), load(args[1]), args[2])
    elif len(args) == 3:
        save(focus(load(args[0]), load(args[1])), args[2])
    else:
        sys.exit(__doc__)
