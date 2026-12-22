"""The magpie and the persimmon as solids, turned in 3D and drawn in the magpie's dots
(2026-12-13). The magpie keeps flap.py's measures: its body, neck, head and bill as round
solids, the tail swept as an oval section along its side outline, the wings flap.py's own 3D
wing plates. The persimmon is a squat, faintly four-lobed ball with four sepals lying on its
top and a stem. Both are lit from the upper left; every dot cell gets the share the solids
cover (the dot's size, as in flap.py) and their lit colour (the dot's light).
"""
import math

import numpy as np
from PIL import Image, ImageDraw

import flap

YAW, ELEV = flap.YAW, flap.ELEV
L = np.array([-0.32, 0.48, 0.82]); L /= np.linalg.norm(L)
INK = np.array(flap.INK, np.float32)
WHITE_C = INK
BLACK_C = INK * flap.DIM
AMB = 0.55          # the magpie: soft shade, its black and white first
AMB_KAM = 0.38       # the persimmon: rounder


# -- geometry ---------------------------------------------------------------------------------------

def rotz(P, a, c=(0, 0)):
    ca, sa = math.cos(a), math.sin(a)
    x, y = P[..., 0] - c[0], P[..., 1] - c[1]
    out = P.copy()
    out[..., 0] = c[0] + x * ca - y * sa
    out[..., 1] = c[1] + x * sa + y * ca
    return out


def grid_tris(G):
    """A (rows, cols, 3) grid of points as triangles (N, 3, 3), each quad cut in two."""
    a, b = G[:-1, :-1], G[:-1, 1:]
    c, d = G[1:, :-1], G[1:, 1:]
    t1 = np.stack([a, b, d], -2).reshape(-1, 3, 3)
    t2 = np.stack([a, d, c], -2).reshape(-1, 3, 3)
    return np.concatenate([t1, t2])


def orient(tris, inner):
    """Wind each face so its normal points away from inner (a point, or one per face)."""
    n = np.cross(tris[:, 1] - tris[:, 0], tris[:, 2] - tris[:, 0])
    flip = ((tris.mean(1) - inner) * n).sum(1) < 0
    tris = tris.copy()
    tris[flip, 1], tris[flip, 2] = tris[flip, 2].copy(), tris[flip, 1].copy()
    return tris


def ellipsoid(center, radii, rot=0.0, nu=30, nv=16):
    th = np.linspace(0, math.pi, nv + 1)
    ph = np.linspace(0, 2 * math.pi, nu + 1)
    T, F = np.meshgrid(th, ph, indexing="ij")
    G = np.stack([radii[0] * np.sin(T) * np.cos(F), radii[1] * np.cos(T), radii[2] * np.sin(T) * np.sin(F)], -1)
    G = rotz(G, rot) + np.array(center, np.float32)
    return orient(grid_tris(G), np.array(center, np.float32)), "closed"


def cone(base, tip, ry, rz, nu=14, nv=6):
    base, tip = np.array(base, np.float32), np.array(tip, np.float32)
    t = np.linspace(0, 1, nv + 1)
    ph = np.linspace(0, 2 * math.pi, nu + 1)
    T, F = np.meshgrid(t, ph, indexing="ij")
    k = (1 - T) ** 0.9
    G = np.stack([base[0] + (tip[0] - base[0]) * T,
                  base[1] + (tip[1] - base[1]) * T + ry * k * np.cos(F),
                  rz * k * np.sin(F)], -1)
    C = np.stack([base[0] + (tip[0] - base[0]) * T, base[1] + (tip[1] - base[1]) * T, 0 * T], -1)
    return orient(grid_tris(G), grid_tris(C).mean(1)), "closed"


def _interp_outline(pts, xs):
    pts = sorted(pts)
    px = np.array([p[0] for p in pts]); py = np.array([p[1] for p in pts])
    return np.interp(xs, px, py)


def tail_solid(P):
    """The tail swept along its side outline: an oval section, as wide as it is deep."""
    top = flap.bez((2.0, 1.9), (-6, 1.8), (-15, 1.4), (-24.0, 1.0))
    bot = flap.bez((-24.0, -1.5), (-15, -1.7), (-6, -2.0), (2.0, -2.3))
    xs = list(np.linspace(1.6, -24.0, 22))
    sts = [(x, _interp_outline(top, x), _interp_outline(bot, x)) for x in xs]
    for t in (0.35, 0.7, 1.0, 1.25, 1.45, 1.55):
        x = -24.0 - 1.3 * math.sin(t)
        h = 1.25 * math.cos(t)
        sts.append((x, -0.25 + h, -0.25 - h))
    ph = np.linspace(0, 2 * math.pi, 13)
    rows, mids = [], []
    for x, yt, yb in sts:
        yc, hh = (yt + yb) / 2, max((yt - yb) / 2, 0.05)
        hw = hh * 1.05
        rows.append(np.stack([np.full_like(ph, x), yc + hh * np.cos(ph), hw * np.sin(ph)], -1))
        mids.append(np.stack([np.full_like(ph, x), np.full_like(ph, yc), 0 * ph], -1))
    out = []
    for G in (np.array(rows, np.float32), np.array(mids, np.float32)):
        G = rotz(G, P["tail"])
        G[..., 0] += flap.TAIL_ROOT[0]
        G[..., 1] += flap.TAIL_ROOT[1] + P["bob"]
        out.append(G)
    return orient(grid_tris(out[0]), grid_tris(out[1]).mean(1)), "closed"


def in_ellipse(x, y, cx, cy, a, b, rot):
    c, s = math.cos(-rot), math.sin(-rot)
    dx, dy = x - cx, y - cy
    u, v = dx * c - dy * s, dx * s + dy * c
    return (u / a) ** 2 + (v / b) ** 2 <= 1


def magpie(phase):
    """[(tris (N,3,3), colour per tri (N,3), centre or None (two-sided), group)] in bird units."""
    P = flap.pose(phase)
    bob = P["bob"]
    parts = []
    body, _ = ellipsoid((9.6, 1.3 + bob, 0), (8.6, 3.7, 3.3), math.radians(4))
    bc = np.array((9.6, 1.3 + bob, 0), np.float32)
    cen = body.mean(1)
    col = np.empty((len(body), 3), np.float32)
    for i, (x, y, z) in enumerate(cen):
        white = in_ellipse(x, y - bob, 7.6, -1.6, 6.4, 2.9, math.radians(6)) or \
            (in_ellipse(x, y - bob, 8.6, 3.1, 4.0, 1.15, math.radians(-6)) and abs(z) > 1.1)
        col[i] = WHITE_C if white else BLACK_C
    parts.append((body, col, "closed", "body"))
    for tris, c in (ellipsoid((16.4, 1.9 + bob, 0), (3.6, 3.0, 2.8), math.radians(-45)),
                    ellipsoid((18.7, 3.1 + bob, 0), (3.1, 2.95, 2.7)),
                    cone((20.4, 3.0 + bob, 0), (25.4, 2.3 + bob, 0), 1.05, 0.85)):
        parts.append((tris, np.tile(BLACK_C, (len(tris), 1)), c, "body"))
    tail, _ = tail_solid(P)
    parts.append((tail, np.tile(BLACK_C, (len(tail), 1)), "closed", "body"))
    parts.append((bc, None, "centre", "centre"))
    # the wings: flap.py's plates, as 3D polygons
    saved = flap.camera
    flap.camera = lambda x, y, z: (x, y, z)
    try:
        for side in (-1, 1):
            for k, (pts, tone, _) in enumerate(flap.wing(P, side)):
                parts.append((np.array(pts, np.float32), WHITE_C if tone == flap.WHITE else BLACK_C,
                              None, ("wing", side, k)))
    finally:
        flap.camera = saved
    return parts


# -- the persimmon -------------------------------------------------------------------------------------------

PR = 15.0           # its radius across, bird units
PB = 0.74           # its height, of the radius
NV = 2.3            # squarer up and down


def _fruit_y(theta):
    c = np.cos(theta)
    y = PB * PR * np.sign(c) * np.abs(c) ** (2 / NV)
    y = y - 0.1 * PR * np.exp(-(theta / 0.32) ** 2)
    return np.where(c < 0, y * 0.95, y)


def _top_y(s):
    """The fruit's top surface height at horizontal distance s from its axis."""
    st = np.clip(s / PR, 0, 0.999)
    return _fruit_y(np.arcsin(st))


def persimmon(fruit_c=WHITE_C, leaf_c=BLACK_C, nu=40, nv=22, even=False):
    """even: its sepals exactly alike and a quarter turn apart, its stem upright, so a quarter
    turn brings it back to itself (the footer's, tools/logo/kam_film.py); the films' are not."""
    parts = []
    th = np.linspace(0, math.pi, nv + 1)
    ph = np.linspace(0, 2 * math.pi, nu + 1)
    T, F = np.meshgrid(th, ph, indexing="ij")
    rh = PR * (1 + 0.035 * np.cos(4 * F)) * np.sin(T)
    G = np.stack([rh * np.cos(F), _fruit_y(T), rh * np.sin(F)], -1).astype(np.float32)
    fruit = orient(grid_tris(G), np.zeros(3, np.float32))
    parts.append((fruit, np.tile(fruit_c, (len(fruit), 1)), "closed", "fruit"))
    parts.append((np.zeros(3, np.float32), None, "centre", "centre"))
    rnd = np.random.default_rng(7)
    for k in range(4):
        phi = math.radians(45 + 90 * k + rnd.uniform(-9, 9) * (not even))
        s0, s1 = 0.02 * PR, 0.62 * PR * (rnd.uniform(0.92, 1.05) if not even else 1.0)
        dx, dz = math.cos(phi), math.sin(phi)
        px, pz = -dz, dx
        rows = []
        for i in range(10):
            u = i / 9
            s = s0 + (s1 - s0) * u
            w = 0.2 * PR * math.sin(math.pi * u ** 0.72) ** 0.85
            y = float(_top_y(np.array(s))) + 0.035 * PR + 0.1 * PR * u ** 3
            row = []
            for j in range(5):
                t = -1 + 2 * j / 4
                # the leaf's sides curl up a little
                row.append((dx * s + px * t * w, y + 0.03 * PR * t * t, dz * s + pz * t * w))
            rows.append(row)
        leaf = grid_tris(np.array(rows, np.float32))
        parts.append((leaf, np.tile(leaf_c, (len(leaf), 1)), None, ("leaf", k)))
    y0 = float(_top_y(np.array(0.0)))
    return parts + [_stem(y0, leaf_c, lean=0.0 if even else 0.15)]


def _stem(y0, col, n=10, lean=0.15):
    ph = np.linspace(0, 2 * math.pi, n + 1)
    ys = np.linspace(y0 - 0.03 * PR, y0 + 0.17 * PR, 4)
    G = np.stack([np.stack([0.06 * PR * np.cos(ph) + lean * (y - y0), np.full_like(ph, y), 0.06 * PR * np.sin(ph)], -1)
                  for y in ys]).astype(np.float32)
    C = np.stack([np.stack([lean * (y - y0) + 0 * ph, np.full_like(ph, y), 0 * ph], -1) for y in ys]).astype(np.float32)
    tris = orient(grid_tris(G), grid_tris(C).mean(1))
    return (tris, np.tile(col, (len(tris), 1)), "closed", "stem")


# -- placing, turning, the camera -------------------------------------------------------------------------------

def roll_about_x(V, a, ay):
    ca, sa = math.cos(a), math.sin(a)
    out = V.copy()
    y, z = V[..., 1] - ay, V[..., 2]
    out[..., 1] = ay + y * ca - z * sa
    out[..., 2] = y * sa + z * ca
    return out


def yaw_about_y(V, b):
    cb, sb = math.cos(b), math.sin(b)
    out = V.copy()
    x, z = V[..., 0], V[..., 2]
    out[..., 0] = x * cb + z * sb
    out[..., 2] = -x * sb + z * cb
    return out


def camera(V):
    x, y, z = V[..., 0], V[..., 1], V[..., 2]
    x2 = x * math.cos(YAW) - z * math.sin(YAW)
    z2 = x * math.sin(YAW) + z * math.cos(YAW)
    y3 = y * math.cos(ELEV) - z2 * math.sin(ELEV)
    z3 = y * math.sin(ELEV) + z2 * math.cos(ELEV)
    return np.stack([x2, y3, z3], -1)


def place(parts, fn):
    """Apply fn (on points in the last axis) to every part."""
    return [(fn(t), c, kind, grp) for t, c, kind, grp in parts]


# -- drawing in dots ------------------------------------------------------------------------------------------------

def faces(parts):
    """Every face as (2D points, rgb, depth), in camera space, lit; sorted far to near."""
    out = []
    centre = [t for t, c, kind, grp in parts if kind == "centre"]
    body_depth = float(centre[0][2]) if centre else None
    for tris, col, kind, grp in parts:
        if kind == "centre":
            continue
        if tris.ndim == 2:            # one flat polygon (a wing plate), two-sided
            P = tris
            n = np.zeros(3)
            for i in range(len(P)):
                a, b = P[i], P[(i + 1) % len(P)]
                n += [(a[1] - b[1]) * (a[2] + b[2]), (a[2] - b[2]) * (a[0] + b[0]), (a[0] - b[0]) * (a[1] + b[1])]
            n /= np.linalg.norm(n) + 1e-9
            if n[2] < 0:
                n = -n
            depth = float(P[:, 2].mean())
            if body_depth is not None and isinstance(grp, tuple) and grp[0] == "wing":
                # its root is inside the body: the whole plate goes in front of it or behind
                depth = body_depth + (8.0 if depth > body_depth else -8.0) + grp[2] * 1e-3
            amb = AMB_KAM if grp in ("fruit", "stem") or (isinstance(grp, tuple) and grp[0] == "leaf") else AMB
            lit = col * (amb + (1 - amb) * max(0.0, float(n @ L)))
            out.append((P[:, :2], lit, depth))
            continue
        n = np.cross(tris[:, 1] - tris[:, 0], tris[:, 2] - tris[:, 0])
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
        if kind != "closed":              # two-sided: face the viewer
            n[n[:, 2] < 0] *= -1
        else:                             # a closed solid: the faces turned away are hidden
            keep = n[:, 2] > -0.05
            tris, n, col = tris[keep], n[keep], col[keep]
        amb = AMB_KAM if grp in ("fruit", "stem") or (isinstance(grp, tuple) and grp[0] == "leaf") else AMB
        lit = col * (amb + (1 - amb) * np.clip(n @ L, 0, 1))[:, None]
        d = tris.mean(1)[:, 2]
        if isinstance(grp, tuple) and grp[0] == "leaf":
            d = d + 0.8                   # the sepals lie on the skin
        for k in range(len(tris)):
            out.append((tris[k, :, :2], lit[k], float(d[k])))
    out.sort(key=lambda f: f[2])
    return out


def cells(parts, center, unit, n=85, sup=6):
    """Draw the faces at sup x sup per dot cell, n cells each way centred on center (camera
    space x, y), unit bird units a cell. Returns coverage (n, n) and mean colour (n, n, 3)."""
    N = n * sup
    k = sup / unit
    cx, cy = center
    img = Image.new("RGB", (N, N), (0, 0, 0))
    m = Image.new("L", (N, N), 0)
    di, dm = ImageDraw.Draw(img), ImageDraw.Draw(m)
    for pts, rgb, _ in faces(parts):
        xy = [((x - cx) * k + N / 2, (cy - y) * k + N / 2) for x, y in pts]
        c = tuple(int(v) for v in np.clip(rgb, 0, 255))
        di.polygon(xy, fill=c, outline=c)
        dm.polygon(xy, fill=255, outline=255)
    a = np.asarray(m, np.float32) / 255
    cov = a.reshape(n, sup, n, sup).mean(axis=(1, 3))
    rgb = np.asarray(img, np.float32).reshape(n, sup, n, sup, 3).sum(axis=(1, 3))
    rgb = rgb / np.maximum(cov[..., None] * sup * sup, 1e-6)
    return cov, rgb
