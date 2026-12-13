"""Frames of the 3D spin in the magpie's dots, for video.py and cine.py (2026-12-13)."""
import math, os, sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "tools/magpie-flight"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import flap   # noqa: E402
import solid  # noqa: E402

W, H = 1440, 900
P = 4.4                    # px a dot
UNIT = 0.85                # bird units a dot
CX, CY = W / 2, 420
N = 91
SS = 3
ORANGE = np.array((255, 124, 50), np.float32)

_fr = [flap.frame_pieces(i / 12) for i in range(12)]
_x0, _y0, _x1, _y1 = flap.bounds(_fr)
BCX = (_x0 + _x1) / 2


def _axis_y():
    pts = [q for pc, _, k in _fr[0] if k != "paint" for q in pc]
    return (max(pts, key=lambda q: q[0])[1] + min(pts, key=lambda q: q[0])[1]) / 2


AY = _axis_y()                        # the head-to-tail line
PIVOT = np.array((BCX, AY, 0.0), np.float32)
CENTER = solid.camera(PIVOT)[:2]      # where the line's middle lands, camera space


def bird_cells(phase, roll=0.0):
    parts = solid.magpie(phase)
    parts = solid.place(parts, lambda V: solid.camera(solid.roll_about_x(V, roll, AY)))
    return solid.cells(parts, CENTER, UNIT, n=N)


def kam_cells(roll=0.0, yaw=0.0, scale=1.0, colour=False):
    parts = solid.persimmon(fruit_c=ORANGE if colour else solid.WHITE_C)

    def fn(V):
        V = solid.yaw_about_y(V * scale, yaw)
        V = solid.roll_about_x(V, roll, 0.0)
        return solid.camera(V + PIVOT)
    return solid.cells(solid.place(parts, fn), CENTER, UNIT, n=N)


def mix(a, b, w):
    """Cell by cell between two drawings: the dot's size and its light."""
    (ca, ra), (cb, rb) = a, b
    la = np.vectorize(flap.level)(ca)
    lb = np.vectorize(flap.level)(cb)
    lv = la * (1 - w) + lb * w
    wa = la * (1 - w)
    wb = lb * w
    rgb = (ra * wa[..., None] + rb * wb[..., None]) / np.maximum(wa + wb, 1e-6)[..., None]
    return lv, rgb


def to_dots(cells, levels=None):
    cov, rgb = cells
    lv = levels if levels is not None else np.vectorize(flap.level)(cov)
    out = []
    for r, c in zip(*np.nonzero(lv)):
        out.append((CX + (c - N // 2) * P, CY + (r - N // 2) * P, P * flap.DOT / 2 * lv[r, c], rgb[r, c], 1.0))
    return out


def dots_image(dots, bg=(0, 0, 0), glow=True):
    img = Image.new("RGB", (W * SS, H * SS), bg)
    d = ImageDraw.Draw(img)
    for x, y, r, rgb, a in dots:
        if r <= 0.05 or a <= 0.01:
            continue
        c = np.asarray(rgb, np.float32) * a
        d.ellipse([(x - r) * SS, (y - r) * SS, (x + r) * SS, (y + r) * SS], fill=tuple(int(v) for v in np.clip(c, 0, 255)))
    img = img.resize((W, H), Image.LANCZOS)
    return glow_of(img) if glow else img


def glow_of(img):
    a = np.asarray(img, np.float32) / 255
    g = np.stack([gaussian_filter(a[..., i], P * 0.35) * 0.8 + gaussian_filter(a[..., i], P * 1.4) * 0.45
                  for i in range(3)], -1)
    a = 1 - (1 - a) * (1 - np.clip(g * flap.GLOW, 0, 1))
    return Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))


# -- the spin --------------------------------------------------------------------------------------

TURNS = 2.0          # whole turns from bird at rest to persimmon at rest
KAM_REST = math.radians(30)   # the persimmon at rest: its top tipped a little toward us
SWAP = (0.44, 0.58)  # where in the spin the dots go from bird to persimmon


def spin_curve(t):
    """0..1 -> 0..1: slow start, fast middle, a soft landing."""
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t) if t < 0.5 else 1 - (1 - t) ** 2.2 * 0.5 / 0.5 ** 2.2


def spin_cells(t, phase0=0.0, colour=False):
    a = 2 * math.pi * TURNS * spin_curve(t)
    phase = (phase0 + t * 1.1) % 1.0
    w = min(1.0, max(0.0, (t - SWAP[0]) / (SWAP[1] - SWAP[0])))
    w = w * w * (3 - 2 * w)
    if w <= 0:
        cb = bird_cells(phase, a)
        return np.vectorize(flap.level)(cb[0]), cb[1]
    # the persimmon arrives on the same turn, landing upright at the end
    ak = a - 2 * math.pi * TURNS + KAM_REST
    ck = kam_cells(roll=ak, colour=colour)
    if w >= 1:
        return np.vectorize(flap.level)(ck[0]), ck[1]
    return mix(bird_cells(phase, a), ck, w)


def spin_dots(t, **k):
    lv, rgb = spin_cells(t, **k)
    return to_dots((None, rgb), levels=lv)
