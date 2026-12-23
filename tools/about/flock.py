"""What About's film (shot.py) draws with: film.py's grid of dots, the flying magpies, and the cursor
that draws a selection round the persimmon."""
import math, os, sys
import numpy as np
ROOT = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + "/../..")
sys.path[:0] = [ROOT + "/tools/about", ROOT + "/tools/opening"]
import film as F
V, C, spin, solid, flap = F.V, F.C, F.spin, F.V.solid, F.flap
P, X0, Y0, I0, J0, R = 4.4, 2.8, 2.0, 163, 95, 1.628     # the film's grid, its middle dot, a whole dot
WHITE, ORANGE = np.array((246, 246, 240.)), np.array((250, 122, 48.))
GREY = np.asarray(solid.BLACK_C, float) * 1.15            # the magpie's black, as the film lights it
own = V.figure_dots
level = np.vectorize(flap.level)
JJ, II = np.mgrid[-95:110, -163:164].astype(float)


def ramp(t, a, b):
    x = min(1., max(0., (t - a) / (b - a))); return x * x * x * (x * (6 * x - 15) + 10)


def out_(t, a, d, k=3.2): return 1 - (1 - min(1., max(0., (t - a) / d))) ** k


def cells(ds):
    return {(round((d[0] - X0) / P) - I0, round((d[1] - Y0) / P) - J0): (d[2], np.asarray(d[3], float)) for d in ds}


def dots(c): return [(X0 + (i + I0) * P, Y0 + (j + J0) * P, r, rgb, 1.0) for (i, j), (r, rgb) in c.items() if r > .12]


def put(out, w, rgb, k=1., over=False):
    """A field of coverage 0..1 over the whole frame, as dots; over: it hides what is behind."""
    for y, x in zip(*np.nonzero(w > .06)):
        q, r = (x - 163, y - 95), R * k * math.sqrt(w[y, x])
        if over and w[y, x] > .5 or q not in out or r > out[q][0]:
            out[q] = (r, rgb[y, x] if getattr(rgb, "ndim", 1) == 3 else rgb)


def sprite(out, lv, rgb, i, j, k=1., over=True):
    """A figure's levels, n x n, its middle on the dot (i, j)."""
    n = lv.shape[0] // 2
    for y, x in zip(*np.nonzero(lv > .05)):
        q, r = (x - n + i, y - n + j), R * k * lv[y, x]
        if q not in out or over and lv[y, x] > .5 or r > out[q][0]: out[q] = (r, rgb[y, x])


# -- flying magpies ------------------------------------------------------------------------------------------

_fly = {}
def flying(out, x, y, size, ph, k=1., flip=False, pitch=0):
    """The film's magpie at size, its middle at (x, y): between dots its edge dots change size, so it glides."""
    i, j = math.floor(x), math.floor(y); fx, fy = round((x - i) * 4) / 4, round((y - j) * 4) / 4
    key = (size, round(ph * 48) % 48, fx, fy, flip, round(pitch / 3) * 3)
    if key not in _fly:
        u = spin.UNIT / size; s = -1 if flip else 1
        lift = math.radians(key[5])                                          # its head up, to land
        parts = solid.place(solid.magpie(key[1] / 48), lambda v: solid.camera(solid.rotz(v, lift, spin.PIVOT[:2])))
        n = int(76 * size) | 1
        cov, rgb = solid.cells(parts, (spin.CENTER[0] - s * fx * u, spin.CENTER[1] + fy * u), u, n=n)
        if flip: cov, rgb = cov[:, ::-1], rgb[:, ::-1]
        _fly[key] = level(cov), np.minimum(255, rgb * 1.2)
    sprite(out, *_fly[key], i, j, k)


#        x,   y,  size, comes at
FLOCK = [(-30, -40, .50, 2.34), (74, -26, .62, 2.50), (-88, 18, .62, 2.62), (34, -62, .34, 2.74), (92, 30, .42, 2.80),
         (-78, -62, .34, 2.86), (30, 34, .42, 2.92), (128, -56, .34, 3.00), (-130, -30, .42, 3.04), (-36, 40, .34, 3.12),
         (138, 4, .34, 3.20), (-134, 38, .34, 3.26)]
def flock(t, out):
    """In from the left, slowing beside the one; on ahead of it, to the right, as the next line comes."""
    for x, y, size, at in sorted(FLOCK, key=lambda b: b[2]):
        if t < at: continue
        a, b = out_(t, at, 1.7, 3.), max(0., t - 5.02 - .22 * (.62 - size) / .28)
        px = x - 230 * (1 - a) + 5 * (t - 4) * size + 330 * b ** 2.2
        py = y + 16 * (1 - a) * (1 if y > 0 else -1) * .6 + (110 if 10 < y < 25 else -26) * b ** 2.2 + 1.2 * math.sin(t * 1.5 + x)
        if abs(px) < 200: flying(out, px, py, size, t / 1.6 + x * .013, .80 + .2 * size)


# -- the selection --------------------------------------------------------------------------------

CURSOR = ["#........", "##.......", "###......", "####.....", "#####....", "######...", "#######..", "########.", "#########", "#####....", "##.##....", "#...##...", "....##..."]


def box(x0, y0, x1, y1, rad, out, k=1., rgb=WHITE):
    x0, y0, x1, y1 = map(round, (x0, y0, x1, y1)); cx, cy, a, b = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2
    rad = min(rad, a, b)
    x, y = abs(II - cx) - (a - rad), abs(JJ - cy) - (b - rad)
    d = np.hypot(np.maximum(x, 0), np.maximum(y, 0)) + np.minimum(np.maximum(x, y), 0) - rad
    put(out, np.clip(1 - abs(d), 0, 1), rgb, .84 * k)


A, T0, T1 = 25, -23, 21                                                      # the selection round the fruit
def design(t, out):
    """A cursor draws the selection over a quiet grid."""
    bye = 1 - ramp(t, 17.66, 17.9)
    g = ramp(t, 15.80, 16.25) * bye
    if g > .02:
        quiet = 1 - np.exp(-(abs(II) / 82) ** 6 - (abs(JJ - 60) / 11) ** 4)
        w = (II % 10 == 0) & (JJ % 10 == 0) & ((abs(II) > A + 2) | (JJ < T0 - 2) | (JJ > T1 + 2))
        put(out, w * .19 * g * quiet * np.clip(1.25 - np.hypot(II, JJ) / 190, 0, 1), WHITE)
    d = ramp(t, 16.12, 16.86); x, y = -A + 2 * A * d, T0 + (T1 - T0) * d
    if t > 16.12 and t < 17.72: box(-A, T0, x, y, 0, out)
    for n, (i, j) in enumerate(((-A, T0), (0, T0), (A, T0), (A, -1), (A, T1), (0, T1), (-A, T1), (-A, -1))):
        k = out_(t, 16.12 if n == 0 else 16.84, .22) * bye
        if k > .05:
            for a in (-1, 0, 1):
                for b in (-1, 0, 1): out[(i + a, j + b)] = (R * k, ORANGE)
    come = out_(t, 15.72, .40); k = come * (1 - ramp(t, 17.30, 17.55))
    if k > .05:
        cx, cy = round(x - 14 * (1 - come)) + 2, round(y - 12 * (1 - come)) + 2
        for b, row in enumerate(CURSOR):
            for a, c in enumerate(row):
                if c == "#": out[(cx + a, cy + b)] = (R * k, WHITE)
