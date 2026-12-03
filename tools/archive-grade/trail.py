"""Long-exposure traces on Archive 015's cell (RO+A, the delivery drone), each one a thing the
drone does, as a slow shutter would catch it in its own light: its flight, its frame's turn,
its propellers. The studio stays light (015 is the light cell between two dark ones in
Archive's first row), so the traces are the drone's own: its dark body leaves a ghost on the
light floor, and its lights leave lines across the dark of its body.

    python3 tools/archive-grade/trail.py SRC OUT --lay LAYERS DX DY SDX SDY --into BX BY BW

SRC is the cell cut without the flying drone (crop.py's cell of regroup.py's clean render),
LAYERS the drone lifted off by regroup.py --lift; DX DY SDX SDY and --into BX BY BW are what
regroup.py --lay is given, so the drone ends where it would: this takes regroup.py --lay's place.

- Flight (FLIGHT): the flying drone, with its parcel, comes in from the upper right, turning a
  little as it comes, and the shutter is open all the way. Where it was, its body leaves a
  ghost, its parcel a brown one, its bright edges and lit discs thin lines; it hung a moment
  twice on the way (ECHOES), so two copies of it show through the ghost, as a drag-shutter
  portrait doubles a face. At the end a flash freezes it: the drone sharp where it is, as
  regroup.py lays it, its shadow too. The ghost's darkness is averaged as a print shows it
  (display tones), its light in linear light, so the lights add.
- Turn (TURN): the frame that turns to lock the parcel (one face turns 90 degrees round the
  center axis, the poster's "TOP view - Rotation") has turned on the parked drone: the light of
  its two rings (the front one, the back one) swept a quarter round the axis in the plane of
  the top, from where the other face's rings are, so a warm arc lies between the front ring
  and the right one.
- Propellers (SPIN): the blades smeared farther round their discs than rotor.py's (that one,
  on the render, again on the cell), and in the discs under the top, dark from below, thin
  lines of light, each a blade's tip or edge drawn round as it turns, fading behind its head.
- Bleed (BLEED): the gold rings' light, and what went past white, bleeding out round them.

Archive 015, 2026-12-04, the user's ask, with a drag-shutter portrait and street lights' long
exposure: "Rota copter 드론의 기능에 맞게 회전, 이동, 날개 움직임 등에 있어서 빛 번짐이나
움직임 흔적 등의 효과를 넣어줘". An earlier try (rotor.py's notes) laid light trails over the
picture and they read as smoke on the light studio, as flames on a dark one; here every trace
comes from a part of the drone and the way it moves. Tried: one long even streak (no echoes)
read as a pale swoosh, not a photograph; a ghost twice as long washed out. The commands are in
crop.py's notes. Needs numpy, scipy and Pillow.
"""
import os
import sys

import numpy as np
from scipy.ndimage import affine_transform, binary_dilation, binary_erosion, gaussian_filter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import regroup  # noqa: E402
import rotor  # noqa: E402
from grade import grain  # noqa: E402
from mark import load, save  # noqa: E402

# In the cell's px (1080 wide): where the drone's middle was when the shutter opened, the
# curve's pull, how far it turned since (degrees), how big it was then (farther off), how many
# places it is laid at.
FLIGHT = dict(start=(700, 190), bend=(520, 250), turn=14.0, far=0.9, n=240, fadein=0.08,
              base=0.6, lights=1.0, lit_from=0.85, flash_erode=5)
ECHOES = ((0.25, 1.2), (0.6, 1.6))  # where on the way it hung (0 start, 1 end), how long
# The parked drone's top: its center axis, and the two arms (to the right ring, to the
# front ring), in the cell's px; the turn in degrees, its strength.
TURN = dict(center=(600, 758), right=(229, 32), front=(91, 89), degrees=90, n=90, ease=1.5,
            strength=2.2)
# More spin (rotor.py's spin, on the cell) and the lines in the discs: (radius of the disc,
# where its head is (degrees), its tail (degrees), its strength).
SPIN = dict(arc=30, fade=2.0, n=40, feather=0.06, width=1.3, strength=1.0,
            lines=((0.93, 40, 150, 0.55), (0.78, 200, 110, 0.35), (0.6, 110, 80, 0.22)))
BLEED = 0.6
WARM = np.array([1.0, 0.93, 0.78], np.float32)


def lin(a):
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


def srgb(x):
    x = np.clip(x, 0, None)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(x, 1 / 2.4) - 0.055)


def bezier(p0, c, p1, s):
    s = s[:, None]
    return (1 - s) ** 2 * np.asarray(p0) + 2 * (1 - s) * s * np.asarray(c) + s ** 2 * np.asarray(p1)


def flight(cell, thing, shadow, at, sat, scale):
    """The drone's way in, its ghost and its lights' lines, then the drone sharp at its end."""
    H, W, _ = cell.shape
    rgb = regroup.resize(np.asarray(thing['rgb'], np.float32), scale)
    alpha = np.clip(regroup.resize(np.asarray(thing['alpha'], np.float32), scale), 0, 1)
    h, w = alpha.shape
    x1, y1 = at
    end = np.array([x1 + w / 2, y1 + h / 2])
    F = FLIGHT
    lit = np.clip((rgb.mean(-1) - F['lit_from']) / (0.97 - F['lit_from']), 0, 1) ** 2
    light = lin(rgb) * (1 + F['lights'] * lit[..., None]) * alpha[..., None]
    tone = rgb * alpha[..., None]

    t = np.linspace(0, 1, F['n'])
    pos = bezier(F['start'], F['bend'], end, t)
    wts = F['base'] * np.clip(t / F['fadein'], 0, 1) ** 1.5
    for tk, k in ECHOES:
        wts = wts + k * np.exp(-0.5 * ((t - tk) / 0.012) ** 2)
    A = np.zeros((H, W), np.float32)
    Lacc = np.zeros((H, W, 3), np.float32)
    Tacc = np.zeros((H, W, 3), np.float32)
    pad = int(max(h, w) * 0.75)
    for (px, py), wt, yaw, sc in zip(pos, wts, F['turn'] * (1 - t), F['far'] + (1 - F['far']) * t):
        th = np.radians(yaw)
        M = np.array([[np.cos(th), -np.sin(th)], [np.sin(th), np.cos(th)]]) / sc  # (row, col)
        off = np.array([h / 2, w / 2]) - M @ np.array([pad, pad])
        X0, Y0 = int(round(px)) - pad, int(round(py)) - pad
        ys0, xs0 = max(0, -Y0), max(0, -X0)
        ys1, xs1 = min(2 * pad, H - Y0), min(2 * pad, W - X0)
        if ys1 <= ys0 or xs1 <= xs0:
            continue
        sl = (slice(Y0 + ys0, Y0 + ys1), slice(X0 + xs0, X0 + xs1))
        cut = (slice(ys0, ys1), slice(xs0, xs1))

        def moved(layer):
            return affine_transform(layer, M, off, output_shape=(2 * pad, 2 * pad), order=1)[cut]
        A[sl] += wt * moved(alpha)
        for c in range(3):
            Lacc[sl + (c,)] += wt * moved(light[..., c])
            Tacc[sl + (c,)] += wt * moved(tone[..., c])
    tot = wts.sum()
    A, Lacc, Tacc = A / tot, Lacc / tot, Tacc / tot
    dark = lin(cell * (1 - A[..., None]) + Tacc)  # the ghost, as a print shows it
    amb = dark + np.clip(lin(cell) * (1 - A[..., None]) + Lacc - dark, 0, None)  # its lights
    over = np.clip(amb - 0.92, 0, None)
    amb = (np.minimum(amb, 0.92) + 0.08 * (1 - np.exp(-over / 0.08))
           + gaussian_filter(over, (6, 6, 0)) * 0.9 + gaussian_filter(over, (22, 22, 0)) * 0.6)
    ghost = srgb(amb)
    # the ghost's grain averaged away: a fresh one, as strong as the floor's
    g = grain(ghost, {'grain': 0.05, 'grain_size': 1.1}, 21) - ghost
    ghost = ghost + g * np.clip(A * 3, 0, 1)[..., None] * 0.8
    where = gaussian_filter(binary_dilation(A > 0.002, iterations=30).astype(np.float32), 10)
    res = cell * (1 - where[..., None]) + ghost * where[..., None]

    # the flash: the drone sharp where it ended, as regroup.py lays it (on the clean floor, so
    # its rim matches); its widened rim not laid over the ghost (it would show as a light line)
    plain = regroup.lay(cell, thing, shadow, at, sat, scale)
    a = np.zeros((H, W), np.float32)
    a[y1:y1 + h, x1:x1 + w] = alpha
    core = gaussian_filter(binary_erosion(a >= 0.999, iterations=F['flash_erode'])
                           .astype(np.float32), 1.2)
    m = np.clip(gaussian_filter(A, 4) * 8, 0, 1)
    k = (a * (1 - m) + np.minimum(a, core) * m)[..., None]
    out = res * (1 - k) + plain * k
    # its shadow, on the floor round it
    return out * np.where(a[..., None] > 0, 1, np.minimum(plain / np.maximum(cell, 1e-3), 1))


def to_cell(r, box, s):
    """A rotor of rotor.ROTORS (the render scaled to 2048) where it is in the cell."""
    bx, by, _ = box
    q = dict(r)
    cx, cy = r['c']
    q['c'] = (int(round((cx - bx) * s)), int(round((cy - by) * s)))
    q['ax'] = (r['ax'][0] * s, r['ax'][1] * s)
    if r.get('hub'):
        hx, hy, rx, ry = r['hub']
        q['hub'] = ((hx - bx) * s, (hy - by) * s, rx * s, ry * s)
    if r.get('clip'):
        a, b, c = r['clip']
        q['clip'] = (a / s, b / s, c - a * bx - b * by)
    return q


def lines(shape, r):
    """A rotor's lines of light: thin ellipses in its disc, each fading behind its head."""
    H, W = shape
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    (cx, cy), (A, B), t = r['c'], r['ax'], np.radians(r['tilt'])
    dx, dy = xx - cx, yy - cy
    u = (dx * np.cos(t) + dy * np.sin(t)) / A
    v = (-dx * np.sin(t) + dy * np.cos(t)) / B
    rho, ang = np.hypot(u, v), np.arctan2(v, u)
    seen = np.clip((1 - rho) / 0.04, 0, 1)
    if r.get('hub'):
        hx, hy, rx, ry = r['hub']
        seen *= np.clip((np.hypot((xx - hx) / rx, (yy - hy) / ry) - 1) / 0.35, 0, 1)
    if r.get('clip'):
        a, b, c = r['clip']
        seen *= np.clip((c - (a * xx + b * yy)) / np.hypot(a, b) / 3, 0, 1)
    rng = np.random.default_rng(int(cx))
    px = np.hypot(A * np.cos(ang), B * np.sin(ang))  # px per unit of radius, round the disc
    out = np.zeros((H, W), np.float32)
    for rad, head, tail, k in SPIN['lines']:
        d = np.abs(rho - rad) * px
        h = np.radians(head) + rng.uniform(-0.3, 0.3)
        behind = np.mod(r['spin'] * (h - ang), 2 * np.pi)
        out += k * np.exp(-0.5 * (d / SPIN['width']) ** 2) * np.exp(-behind / np.radians(tail))
    return out * seen


def gold(a):
    """How much a pixel is the rings' gold light."""
    L = a.mean(-1)
    return (np.clip(((a[..., 0] + a[..., 1]) / 2 - a[..., 2] - 0.06) / 0.12, 0, 1)
            * np.clip((L - 0.45) / 0.3, 0, 1))


def parked(a, box):
    """The parked drone: more spin and its lines, the face's turn, the rings' light bleeding."""
    H, W, _ = a.shape
    s = W / box[2]
    rotors = [to_cell(r, box, s) for r in rotor.ROTORS[:5]]  # the parked drone's
    a = a.copy()
    for r in rotors:
        rotor.spin(a, r, {k: SPIN[k] for k in ('arc', 'fade', 'n', 'feather')})
    x = lin(a)
    x = x + SPIN['strength'] * 0.5 * sum(lines((H, W), r) for r in rotors)[..., None] * WARM

    # the turn: the turning face's two rings' light, swept round the axis in the top's plane
    C = np.array(TURN['center'], np.float32)
    e1, e2 = np.array(TURN['right'], np.float32), np.array(TURN['front'], np.float32)
    P = np.stack([e1, e2], 1)  # the top's plane (a quarter turn = e1 to e2) to the cell
    Pi = np.linalg.inv(P)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    rings = np.zeros((H, W), np.float32)
    for sgn in (1, -1):
        c = C + sgn * e2
        rings = np.maximum(rings, (np.hypot((xx - c[0]) / 125, (yy - c[1]) / 45) < 1))
    em = lin(a) * (gold(a) * rings)[..., None]
    acc, wsum = np.zeros_like(x), 0.0
    Cyx = C[::-1]
    for i in range(TURN['n']):
        f = i / (TURN['n'] - 1)  # 0 when the shutter opened, 1 now
        phi = np.radians(TURN['degrees']) * (1 - f)
        R = np.array([[np.cos(phi), -np.sin(phi)], [np.sin(phi), np.cos(phi)]], np.float32)
        G = P @ R @ Pi  # where, now, the light at a place then is
        Gyx = np.array([[G[1, 1], G[1, 0]], [G[0, 1], G[0, 0]]], np.float32)
        off = Cyx - Gyx @ Cyx
        wt = f ** TURN['ease']
        for ch in range(3):
            acc[..., ch] += wt * affine_transform(em[..., ch], Gyx, off, order=1)
        wsum += wt
    x = x + TURN['strength'] * acc / wsum

    # the rings' light (and what went past white) bleeding out, round the rings only
    near = np.zeros((H, W), bool)
    for r in rotors:
        (cx, cy), (A, B) = r['c'], r['ax']
        near |= np.hypot((xx - cx) / (A * 1.25), (yy - cy) / (B * 1.6)) < 1
    near = gaussian_filter(near.astype(np.float32), 6)
    gl = lin(a) * (gold(a) * near)[..., None]
    over = np.clip(x - 0.9, 0, None) * near[..., None]
    hal = (gaussian_filter(gl, (5, 5, 0)) * 0.5 + gaussian_filter(gl, (16, 16, 0)) * 0.5
           + gaussian_filter(gl, (40, 40, 0)) * 0.4 + gaussian_filter(over, (8, 8, 0)) * 0.5)
    x = 1 - (1 - np.clip(x, 0, 1)) * (1 - np.clip(BLEED * hal, 0, 1))
    return srgb(x)


if __name__ == '__main__':
    args = sys.argv[1:]
    if len(args) != 12 or args[2] != '--lay' or args[8] != '--into':
        sys.exit(__doc__)
    src, dst = args[0], args[1]
    z = np.load(args[3])
    thing = {k[6:]: z[k] for k in z.files if k.startswith('thing_')}
    shadow = {k[7:]: z[k] for k in z.files if k.startswith('shadow_')}
    dx, dy, sdx, sdy = (int(v) for v in args[4:8])
    box = tuple(int(v) for v in args[9:12])
    cell = load(src)
    scale = cell.shape[1] / box[2]
    at = regroup.into((int(thing['x']) + dx, int(thing['y']) + dy), box, cell.shape[1])
    sat = regroup.into((int(shadow['x']) + sdx, int(shadow['y']) + sdy), box, cell.shape[1])
    save(parked(flight(cell, thing, shadow, at, sat, scale), box), dst)
