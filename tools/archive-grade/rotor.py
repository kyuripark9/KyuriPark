"""Spin a render's propellers: each rotor's blades smeared round its own axis, in the plane of
its disc, as a camera sees blades turning: a short arc behind each blade, its leading edge kept
(the weights fade along the arc), so the blades still read as blades. The hub caps stay sharp;
a part in front of a disc (a bar crossing it) is clipped out and nothing is taken from it.

    python3 tools/archive-grade/rotor.py SRC OUT [--arc=DEG] [--fade=F] [--n=N] [--overlay]

--overlay draws the blade discs and hub caps on SRC instead (to check them).

Archive 015 (RO+A), since 2026-12-01, the user's ask: after a try at long-exposure light trails
(street lights at night, a drag-shutter portrait) read as smoke on the white studio and as flames
on a dark one, the user picked the gentle alternative ("2"): the propellers spinning, as just
before take-off, the design kept. ROTORS are measured on the render scaled to 2048 x 1536: the
parked drone's three top rotors in view and the two under its top seen from below (the two half
behind its legs left as they are: their visible slivers are mostly the gold wall), and the
flying drone's four, seen from below. Neighbors spin opposite ways, as a quadcopter's do. Then
015's grade (grade.py's docstring), unchanged:

    sips -Z 2048 ".../Sejong/rota-copter/최종3-logo-01.jpg" --out /tmp/rota-2048.jpg
    python3 tools/archive-grade/rotor.py /tmp/rota-2048.jpg /tmp/rota-spin.jpg
    python3 tools/archive-grade/grade.py /tmp/rota-spin.jpg assets/images/archive/015.jpg \\
        --blue=1 --cool=0 --amber=0 --split=0 --sat=1.0 --contrast=5 --pivot=0.5 --black=0.06 \\
        --white=0.99 --vignette=0.2 --grain=0.05 --lamp=2 --halation=1.0 --bloom=5 \\
        --bloom_g=0.95 --bloom_b=0.9 \\
        --mark_x0=0.055 --mark_y0=0.85 --mark_x1=0.22 --mark_y1=0.955
    sips -Z 800 assets/images/archive/015.jpg --out assets/images/archive/015-small.jpg

Tried: a 100 degree arc (the blades melt into empty discs) and 45 (the grade's curve blows the
top rotors' pale smear to white); 35 with fade 2 keeps them. Needs numpy, Pillow and scipy.
"""
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

# Each rotor's blade disc (to the blade tips): center, half axes, tilt (degrees, clockwise),
# spin (+1 / -1); the hub cap kept sharp (x, y, rx, ry); clip (a, b, c): only where
# a*x + b*y < c, for a part in front of the disc.
ROTORS = [
    # parked drone, top
    dict(c=(1066, 552), ax=(110, 23), tilt=2.5, spin=1, hub=(1050, 553, 22, 12)),
    dict(c=(1580, 642), ax=(124, 31), tilt=4.0, spin=-1, hub=(1577, 634, 22, 12)),
    dict(c=(1423, 707), ax=(121, 30), tilt=3.8, spin=1, hub=(1415, 702, 22, 12)),
    # parked drone, under its top, seen from below; a bar crosses the second
    dict(c=(1173, 1042), ax=(81, 37), tilt=3.0, spin=-1, hub=(1181, 1038, 20, 12)),
    dict(c=(1050, 1105), ax=(87, 45), tilt=5.0, spin=1, hub=(1062, 1104, 22, 13),
         clip=(115, -110, 115 * 1050 - 110 * 1040 - 900)),
    # flying drone, its four rotors seen from below (out of focus)
    dict(c=(492, 444), ax=(64, 16), tilt=-1.0, spin=1),
    dict(c=(675, 422), ax=(60, 16), tilt=-2.0, spin=-1),
    dict(c=(458, 476), ax=(56, 13), tilt=0.0, spin=-1),
    dict(c=(641, 476), ax=(57, 15), tilt=0.0, spin=1),
]
DEFAULTS = dict(arc=35, fade=2.0, n=48, feather=0.06)


def ellipse_points(r, k=200):
    (cx, cy), (A, B), t = r['c'], r['ax'], np.radians(r['tilt'])
    th = np.linspace(0, 2 * np.pi, k)
    xs = cx + A * np.cos(th) * np.cos(t) - B * np.sin(th) * np.sin(t)
    ys = cy + A * np.cos(th) * np.sin(t) + B * np.sin(th) * np.cos(t)
    return list(zip(xs, ys))


def spin(img, r, P):
    """img (float, h x w x 3) with rotor r's blades smeared, in place."""
    h, w, _ = img.shape
    (cx, cy), (A, B), t = r['c'], r['ax'], np.radians(r['tilt'])
    R = int(A + 6)
    x0, x1, y0, y1 = max(cx - R, 0), min(cx + R, w), max(cy - R, 0), min(cy + R, h)
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    # into the disc's own circle
    dx, dy = xx - cx, yy - cy
    u = (dx * np.cos(t) + dy * np.sin(t)) / A
    v = (-dx * np.sin(t) + dy * np.cos(t)) / B
    inside = np.clip((1 - np.hypot(u, v)) / P['feather'], 0, 1)
    if r.get('hub'):
        hx, hy, rx, ry = r['hub']
        inside *= np.clip((np.hypot((xx - hx) / rx, (yy - hy) / ry) - 1) / 0.35, 0, 1)
    if r.get('clip'):
        a, b, c = r['clip']
        inside *= np.clip((c - (a * xx + b * yy)) / np.hypot(a, b) / 3, 0, 1)
    src = img[y0:y1, x0:x1].copy()
    acc = np.zeros(src.shape, np.float32)
    wsum = np.zeros(xx.shape, np.float32)
    n = int(P['n'])
    for k in range(n):
        s = k / (n - 1)
        ang = -r['spin'] * np.radians(P['arc']) * s  # where this part of the blade was
        uu = u * np.cos(ang) - v * np.sin(ang)
        vv = u * np.sin(ang) + v * np.cos(ang)
        sx = cx + uu * A * np.cos(t) - vv * B * np.sin(t)
        sy = cy + uu * A * np.sin(t) + vv * B * np.cos(t)
        coords = np.stack([sy - y0, sx - x0])
        wk = ndi.map_coordinates(inside, coords, order=1, mode='constant') * (1 - s) ** P['fade']
        for ch in range(3):
            acc[..., ch] += ndi.map_coordinates(src[..., ch], coords, order=1, mode='nearest') * wk
        wsum += wk
    m = (inside * (wsum > 1e-3))[..., None]
    img[y0:y1, x0:x1] = src * (1 - m) + acc / np.maximum(wsum, 1e-6)[..., None] * m


def main():
    args = sys.argv[1:]
    overlay = '--overlay' in args
    P = dict(DEFAULTS)
    for a in args[2:]:
        if a.startswith('--') and '=' in a:
            k, v = a[2:].split('=')
            P[k] = float(v)
    im = Image.open(args[0]).convert('RGB')
    if overlay:
        d = ImageDraw.Draw(im)
        for r in ROTORS:
            d.line(ellipse_points(r), fill=(255, 0, 0), width=1)
            if r.get('hub'):
                hx, hy, rx, ry = r['hub']
                d.ellipse([hx - rx, hy - ry, hx + rx, hy + ry], outline=(0, 255, 0))
        im.save(args[1], quality=92)
        return
    img = np.asarray(im).astype(np.float32) / 255
    for r in ROTORS:
        spin(img, r, P)
    Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)).save(args[1], quality=95)


if __name__ == '__main__':
    main()
