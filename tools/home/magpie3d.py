"""Home's magpie, modeled in 3D and lit, set in glyphs: each cell of the grid one glyph chosen
by how dark the bird is there (the user's ask of 2026-12-13, with Pinterest 555913147776422663,
"Ascii experiments", two birds from a film of real flight set in pink X-discs, cream crosses
and dark squares with a dot: "홈화면에 있는 에니메이션이 좀 더 이렇게 퀄리티가 있음 좋겠어").

The bird: body, neck and head as ellipsoids, a bill, the long graduated tail as a thin blade a
little keeled, and two wings, each an arm (the secondaries its trailing edge) and a hand (the
coverts and nine primaries, fanned, the outer ones parted into fingers), in the wingbeat of
tools/magpie-flight/flap.py (arm up 70 deg / down 46 in a tilted stroke plane, the hand lagging,
swept back and closed on the upstroke) but both wings now, in true 3D, seen a little from the
front and above so the far wing shows over the back. The body rises on the downstroke and
pitches a little; the tail answers it. The magpie's own black and white: white belly and
flanks, a white bar of scapulars on each side of the back, the primaries white two thirds out
with black tips; black glossed (a sharp highlight) on wings and tail.

Each frame is rasterized (z-buffer, SUPER px a cell) with one light from the upper left, and
each cell read for how much of it the bird covers and how light it is there. A covered cell
gets a glyph by its tone, darkest to lightest:

    1  a rounded square, a paper dot in its middle   black in shadow
    2  a disc with a paper X through it              black in the light, its gloss
    3  a cross                                       white in shadow
    4  a ring                                        white in the light
    5  a small dot                                   a thin part (fingers, bill tip)

    python3 tools/home/magpie3d.py OUT_DIR [--frames 20] [--fps 24] [--cells 60]
            [--yaw 40] [--elev 14] [--data PATH] [--sheet]

writes OUT_DIR/home-magpie.mp4 (ink glyphs on white, 8 beats) and with --data the frames for
assets/js/home-mark.js: {fps, cols, rows, frames: [one digit a cell, row by row]}.
"""
import argparse, json, math, os, subprocess, sys

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "magpie-flight"))
import flap  # noqa: E402  the wingbeat and the wing's feathers

SUPER = 12
CUT = 0.42         # a cell covered less than this has no glyph ...
THIN = 0.2         # ... but a small dot down to this, where no neighbour has a glyph
PAPER = (255, 255, 255)
INK = (14, 14, 14)


# -- meshes: (vertices N x 3, normals N x 3, white N, gloss N, triangles M x 3) ------------

def mesh(v, n, w, g, t):
    return [np.asarray(v, float), np.asarray(n, float), np.asarray(w, float),
            np.asarray(g, float), np.asarray(t, int)]


def ellipsoid(c, r, white=None, gloss=0.0, lat=26, lon=44, pitch=0.0):
    """An ellipsoid at c, radii r, pitched (about z); white(local point, normal) 0 or 1."""
    vs, ns = [], []
    cp, sp = math.cos(pitch), math.sin(pitch)
    for i in range(lat + 1):
        th = math.pi * i / lat
        for j in range(lon):
            ph = 2 * math.pi * j / lon
            ux, uy, uz = math.cos(th), math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph)
            p = np.array([r[0] * ux, r[1] * uy, r[2] * uz])
            n = np.array([ux / r[0], uy / r[1], uz / r[2]])
            n /= np.linalg.norm(n) or 1
            vs.append(p)
            ns.append(n)
    vs, ns = np.array(vs), np.array(ns)
    ws = np.array([white(p, n) if white else 0.0 for p, n in zip(vs, ns)])
    R = np.array([[cp, -sp, 0], [sp, cp, 0], [0, 0, 1]])
    vs = vs @ R.T + np.asarray(c)
    ns = ns @ R.T
    tris = []
    for i in range(lat):
        for j in range(lon):
            a, b = i * lon + j, i * lon + (j + 1) % lon
            c2, d = a + lon, b + lon
            tris += [(a, c2, b), (b, c2, d)]
    return mesh(vs, ns, ws, np.full(len(vs), gloss), tris)


def cone(base, tip, r0, n=20):
    base, tip = np.asarray(base, float), np.asarray(tip, float)
    ax = tip - base
    L = np.linalg.norm(ax)
    ax /= L
    a = np.cross(ax, [0, 0, 1.0])
    if np.linalg.norm(a) < 1e-6:
        a = np.cross(ax, [0, 1.0, 0])
    a /= np.linalg.norm(a)
    b = np.cross(ax, a)
    vs, ns = [], []
    for j in range(n):
        ph = 2 * math.pi * j / n
        d = a * math.cos(ph) + b * math.sin(ph)
        vs.append(base + d * r0)
        nn = d + ax * (r0 / L)
        ns.append(nn / np.linalg.norm(nn))
    vs.append(tip)
    ns.append(ax)
    tris = [(j, (j + 1) % n, n) for j in range(n)]
    return mesh(vs, ns, np.zeros(n + 1), np.full(n + 1, 0.5), tris)


def flat(poly, white, gloss):
    """A flat polygon (3D points), fanned from its middle; its normal from Newell's sum."""
    P = np.asarray(poly, float)
    nrm = np.zeros(3)
    for i in range(len(P)):
        a, b = P[i], P[(i + 1) % len(P)]
        nrm += [(a[1] - b[1]) * (a[2] + b[2]), (a[2] - b[2]) * (a[0] + b[0]), (a[0] - b[0]) * (a[1] + b[1])]
    nrm /= np.linalg.norm(nrm) or 1
    c = P.mean(axis=0)
    vs = np.vstack([P, c])
    k = len(P)
    tris = [(i, (i + 1) % k, k) for i in range(k)]
    return mesh(vs, np.tile(nrm, (k + 1, 1)), np.full(k + 1, white), np.full(k + 1, gloss), tris)


# -- the bird -----------------------------------------------------------------------------

BODY_C = (9.6, 1.3, 0.0)


def belly_white(p, n):
    # the white of the flanks and belly: below the body's middle, from mid-body to the vent
    x, y = p[0], p[1]
    return 1.0 if ((x + 1.4) / 5.0) ** 2 + (max(y + 0.2, 0) / 1.7) ** 2 < 1 and y < 1.2 else 0.0


def scap_white(p, n):
    return 0.0


def tail_mesh(P, s_len=25.6, ns=30, nw=7):
    vs, ws = [], []
    for i in range(ns + 1):
        s = i / ns
        half = 1.1 + 2.6 * s ** 0.6 * (1 - s ** 5)
        if s > 0.9:    # the rounded tip
            q = (s - 0.9) / 0.1
            half *= math.sqrt(max(0.0, 1 - q * q)) * 0.9 + 0.1 * (1 - q)
        x = 2.0 - s * s_len
        y = 1.0 - 0.10 * s * s_len * 0.25
        row = []
        for j in range(nw):
            f = -1 + 2 * j / (nw - 1)
            row.append((x, y - 0.85 * (1 - f * f), f * half))   # folded down its middle, so it has depth even edge-on
        vs.append(row)
    V, T = [], []
    for i in range(ns + 1):
        for j in range(nw):
            V.append(vs[i][j])
    for i in range(ns):
        for j in range(nw - 1):
            a = i * nw + j
            T += [(a, a + nw, a + 1), (a + 1, a + nw, a + nw + 1)]
    V = np.array(V)
    # pitched about its root by the pose
    root = np.array([2.0, 1.0, 0.0])
    ca, sa = math.cos(P["tail"]), math.sin(P["tail"])
    d = V - root
    V = root + np.stack([d[:, 0] * ca - d[:, 1] * sa, d[:, 0] * sa + d[:, 1] * ca, d[:, 2]], 1)
    N = vertex_normals(V, np.array(T))
    return mesh(V, N, np.zeros(len(V)), np.full(len(V), 1.0), T)


def vertex_normals(V, T):
    N = np.zeros_like(V)
    fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    for k in range(3):
        np.add.at(N, T[:, k], fn)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)


SHOULDER = (11.4, 3.3, 2.3)
TILT = math.radians(18)


def wing_meshes(P, s):
    """side s +1 (near, +z) or -1: the arm and the hand's pieces as flat polygons."""
    th, de = P["theta"], P["delta"]
    sa, sh = P["sweep_arm"], P["sweep_hand"]
    S = np.array([SHOULDER[0], SHOULDER[1], s * SHOULDER[2]])
    ct, st = math.cos(TILT), math.sin(TILT)

    def place(u, v):
        return u * math.cos(sa) + v * math.sin(sa), -u * math.sin(sa) + v * math.cos(sa)

    wu, wv = place(flap.ARM, 3.0)

    def to3d(u, v, hand, lift=0.0):
        if hand:
            uh = u - wu
            y = wu * math.sin(th) + uh * math.sin(th + de)
            z = wu * math.cos(th) + uh * math.cos(th + de)
            # the hand's own normal, to lift a feather off the one under it
            ny, nz = math.cos(th + de), -math.sin(th + de)
        else:
            y, z = u * math.sin(th), u * math.cos(th)
            ny, nz = math.cos(th), -math.sin(th)
        y += lift * ny
        z += lift * nz
        v2, y2 = v * ct - y * st, v * st + y * ct
        return (S[0] + v2, S[1] + y2, s * (SHOULDER[2] + z))

    out = [flat([to3d(*place(u, v), False) for u, v in flap.arm_shape()], 0.0, 0.8)]
    shapes = flap.hand_shapes(P["spread"])
    n_black = (len(shapes)) // 2 + 1        # coverts + 9 primaries, then 9 whites
    for k, (shp, tone) in enumerate(shapes):
        pts = []
        white = tone == flap.WHITE
        # outer primaries under the inner ones; the whites just over their own feather
        idx = k if k < n_black else k - (n_black - 1)
        lift = (0.06 * (10 - idx) if k else 0.75) + (0.02 if white else 0.0)
        for a, b in shp:
            u = a * math.cos(sa + sh) + b * math.sin(sa + sh)
            v = -a * math.sin(sa + sh) + b * math.cos(sa + sh)
            pts.append(to3d(wu + u, wv + v, True, lift))
        out.append(flat(pts, 1.0 if white else 0.0, 0.0 if white else 0.6))
    return out


UP, DOWN_TO = 64, -16      # the arm's reach up and down, degrees


def pose(p):
    """The wingbeat at phase p (0 the top): flap.py's, with a shorter downstroke for this view,
    the hand flexing under at its foot, and the body's pitch and the tail answering the beat."""
    w = flap.warp(p)
    c = 0.45 * math.cos(2 * math.pi * w) + 0.55 * ((1 - 4 * w) if w < 0.5 else (-3 + 4 * w))
    s = math.sin(2 * math.pi * w)
    up = max(0.0, -s)
    mid = (UP + DOWN_TO) / 2
    return {
        "theta": math.radians(mid + (UP - mid) * c),
        "delta": math.radians(20 * s - 10 * max(0.0, -c) ** 2),
        "sweep_arm": math.radians(16 * up),
        "sweep_hand": math.radians(48 * up),
        "spread": 1.0 - 0.55 * up,
        "bob": -0.9 * c,
        "pitch": math.radians(3 + 2.5 * c),
        "tail": math.radians(6 - 2 * c),   # a droop, steady through the beat against the body's pitch
    }


def bird(p):
    P = pose(p)
    bob = P["bob"]
    parts = []
    parts.append(ellipsoid(BODY_C, (8.4, 3.6, 3.2), white=lambda q, n: belly_white(q, n), gloss=0.25,
                           pitch=math.radians(4)))
    # the scapulars: a white bar each side of the back, over the wing's root
    for s in (1, -1):
        parts.append(ellipsoid((8.4, 3.55, s * 2.0), (4.2, 0.75, 1.0), white=lambda q, n: 1.0,
                               pitch=math.radians(-5), lat=12, lon=20))
    parts.append(ellipsoid((15.6, 2.7, 0), (3.6, 2.9, 2.5), gloss=0.2, pitch=math.radians(30)))
    parts.append(ellipsoid((18.7, 3.2, 0), (3.0, 2.8, 2.5), gloss=0.3))
    parts.append(cone((20.9, 2.9, 0), (25.2, 2.0, 0), 1.05))
    parts.append(tail_mesh(P))
    for s in (1, -1):
        parts += wing_meshes(P, s)
    # the body lifted by the downstroke and pitched about its middle
    cp, sp = math.cos(P["pitch"]), math.sin(P["pitch"])
    R = np.array([[cp, -sp, 0], [sp, cp, 0], [0, 0, 1]])
    c = np.array(BODY_C)
    for m in parts:
        m[0] = (m[0] - c) @ R.T + c + [0, bob, 0]
        m[1] = m[1] @ R.T
    return parts


# -- camera and light ---------------------------------------------------------------------

def view(yaw, elev):
    a, e = math.radians(yaw), math.radians(elev)
    Ry = np.array([[math.cos(a), 0, -math.sin(a)], [0, 1, 0], [math.sin(a), 0, math.cos(a)]])
    Rx = np.array([[1, 0, 0], [0, math.cos(e), -math.sin(e)], [0, math.sin(e), math.cos(e)]])
    return Rx @ Ry


LIGHT = np.array([-0.45, 0.75, 0.5])
LIGHT = LIGHT / np.linalg.norm(LIGHT)
HALF = (LIGHT + [0, 0, 1]) / np.linalg.norm(LIGHT + [0, 0, 1])


def raster(parts, R, origin, unit, cols, rows, white_out=None, sup=None):
    """z-buffer at SUPER px a cell: coverage, tone (0 black .. 1 white) per pixel; with
    white_out a list, the white feathers' pixels appended to it."""
    SUPER = sup or globals()["SUPER"]
    W, H = cols * SUPER, rows * SUPER
    depth = np.full((H, W), -1e9)
    whitepx = np.zeros((H, W), bool)
    tone = np.zeros((H, W))
    k = SUPER / unit
    ox, oy = origin
    for V, N, Wt, G, T in parts:
        Vc = V @ R.T
        Nc = np.nan_to_num(N) @ R.T
        X = (Vc[:, 0] - ox) * k
        Y = (oy - Vc[:, 1]) * k
        Z = Vc[:, 2]
        for t in T:
            i0, i1, i2 = t
            x0, y0, x1, y1, x2, y2 = X[i0], Y[i0], X[i1], Y[i1], X[i2], Y[i2]
            area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
            if abs(area) < 1e-9:
                continue
            bx0, bx1 = max(int(math.floor(min(x0, x1, x2))), 0), min(int(math.ceil(max(x0, x1, x2))), W - 1)
            by0, by1 = max(int(math.floor(min(y0, y1, y2))), 0), min(int(math.ceil(max(y0, y1, y2))), H - 1)
            if bx1 < bx0 or by1 < by0:
                continue
            px, py = np.meshgrid(np.arange(bx0, bx1 + 1) + 0.5, np.arange(by0, by1 + 1) + 0.5)
            w0 = ((x1 - px) * (y2 - py) - (x2 - px) * (y1 - py)) / area
            w1 = ((x2 - px) * (y0 - py) - (x0 - px) * (y2 - py)) / area
            w2 = 1 - w0 - w1
            inside = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6)
            if not inside.any():
                continue
            z = w0 * Z[i0] + w1 * Z[i1] + w2 * Z[i2]
            sub = depth[by0:by1 + 1, bx0:bx1 + 1]
            win = inside & (z > sub)
            if not win.any():
                continue
            n = w0[..., None] * Nc[i0] + w1[..., None] * Nc[i1] + w2[..., None] * Nc[i2]
            n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)
            n = np.where(n[..., 2:3] < 0, -n, n)        # two-sided: the side we see
            wh = (w0 * Wt[i0] + w1 * Wt[i1] + w2 * Wt[i2]) >= 0.5
            gl = w0 * G[i0] + w1 * G[i1] + w2 * G[i2]
            lam = np.clip(n @ LIGHT, 0, 1)
            spec = np.clip(n @ HALF, 0, 1) ** 24
            black = 0.04 + 0.22 * lam + gl * 0.75 * spec
            white = 0.42 + 0.58 * lam
            tv = np.where(wh, white, black)
            sub[win] = z[win]
            tone[by0:by1 + 1, bx0:bx1 + 1][win] = tv[win]
            whitepx[by0:by1 + 1, bx0:bx1 + 1][win] = wh[win]
    cov = (depth > -1e8).astype(float)
    if white_out is not None:
        white_out.append(whitepx)
    return cov, tone


# -- the band: the bird in the site's dots, moving through the beat -----------------------
#
# (the user's asks of 2026-12-13 evening, of the glyph bird drawn big on Home: "너무 빨리
# 움직여 좀 늦춰줘", "픽셀 디자인은 로고와 다른 곳에 쓰인 픽셀스타일로 통일해줘. 이에 따라 픽셀의
# 크기도 더 작아야해", and of their four Figma frames, the bird placed by hand at four moments
# of the beat: "까치가 날기만 하는게 아니라 왼쪽 오른쪽 위 아래로 날갯짓에 따라 위치가 바뀌는데")
# The dots are the site's: round, as wide as the share of the cell the bird covers allows
# (flap.level), the black feathers in ink, the white ones in light gray (About's pied
# magpie), on one grid fixed to Home's band, PITCH px a cell at 1440px. The bird moves on that
# grid: KEYS are where the user put its body's middle (px, at 1440 by 548) and how big (px a
# bird unit) in those four frames, measured by fitting each frame to the wingbeat (the four
# are its frames 0, 6, 10 and 15 of 20), and between them it goes on a smooth loop (a
# periodic spline): forward and up through the downstroke, back and down through the
# upstroke. Its size changes SCALE_KEEP of what the frames show (a little nearer in the glide).

# Since 8:30pm (the user's ask, with the same four frames redrawn: "까치의 크기와 내 이름 위치를
# 이렇게 바꿔줘"): the bird a little under half as big and whole in the band, its body's middle
# moving round (740-840, 360-406), the name in the header's middle. Before, the bird far bigger,
# cut by the band and the window: (0, 742.7, 434.4, 33.50), (.3, 930.1, 378.8, 39.00),
# (.5, 1054.5, 261.2, 41.57), (.75, 876.8, 367.5, 45.47).
# Since 8:45pm (the user's ask, the first frame redrawn: "이렇게 바꿔줘"): the bird in the
# header's middle, where the logo is on the other pages, the band only as tall as it (the
# tiles from 231px at 1440), no name; the bird 0.427 as big as in the frames of 8:30pm (its
# first frame fitted again: 4.87px a cell of theirs, not 11.40), its dots as many as before,
# so half as big (PITCH 5). Its path is theirs, made as much smaller round its first place:
# key' = (767.6, 177.9) + .427 (key - (799.9, 406.0)), and FLAT_DX, FLAT_DY with it. At 8:30pm:
# (0, 799.9, 406.0, 14.60), (.3, 738.1, 393.9, 16.68), (.5, 779.0, 360.0, 17.91),
# (.75, 841.8, 384.1, 18.98), FLAT_DX 10, FLAT_DY -91, BAND_H 550, PITCH 10.
KEYS = [(0.00, 767.6, 177.9, 6.237), (0.30, 741.2, 172.7, 7.126),
        (0.50, 758.7, 158.2, 7.651), (0.75, 785.5, 168.5, 8.108)]
BAND_W, BAND_H = 1440, 230     # the band at 1440px (231, as drawn, to a whole row)
PITCH = 5                      # px a dot's cell at 1440px
SCALE_KEEP = 0.4
LIT_B, LIT_W = 0.5, 0.45       # how much smaller a dot is where the light falls full on it


# HOLD (since 8:50pm, the user's ask: "까치가 제자리에서 날개짓만 하게 다시 바꿔줘. 상하좌우로
# 움직이는 거 빼줘"): the bird beats its wings in one place, not moving round its path: its
# body's middle at (x, y) px at 1440, the size of the path's first frame (the user's frame).
# None for the path. Placed so the whole beat sits in the band's middle, both ways.
HOLD = (753.0, 165.4, 6.237)


def path(t):
    if HOLD:
        return HOLD
    from scipy.interpolate import CubicSpline
    ts = [k[0] for k in KEYS] + [1.0]
    out = []
    for j in (1, 2, 3):
        v = [k[j] for k in KEYS] + [KEYS[0][j]]
        out.append(float(CubicSpline(ts, v, bc_type="periodic")(t % 1.0)))
    x, y, s = out
    mean = sum(k[3] for k in KEYS) / len(KEYS)
    return x, y, mean + SCALE_KEEP * (s - mean)


def band(n, yaw, elev, sup=6):
    """The beat's n frames on the band's grid: per frame a string, a character a cell, row by
    row: 0 none, 1-9 an ink dot of that many ninths, a-i a light one."""
    R = view(yaw, elev)
    P0 = np.array(BODY_C) @ R.T
    cols, rows = BAND_W // PITCH, BAND_H // PITCH
    out = []
    for i in range(n):
        t = i / n
        X, Y, sc = path(t)
        unit = PITCH / sc
        origin = (P0[0] - X / sc, P0[1] + Y / sc)
        wl = []
        cov, tone = raster(bird(t), R, origin, unit, cols, rows, white_out=wl, sup=sup)
        c = cov.reshape(rows, sup, cols, sup).mean(axis=(1, 3))
        wp = wl[0] & (cov > 0)
        w = wp.reshape(rows, sup, cols, sup).mean(axis=(1, 3))
        # the light on it, 0 (shade) to 1 (lit), each feather's own: a halftone, as About's
        # persimmon, the dots smaller where the light falls, so the form shows
        lit_b = np.clip((tone - 0.04) / 0.3, 0, 1) * (cov > 0) * ~wp
        lit_w = np.clip((tone - 0.42) / 0.58, 0, 1) * wp
        nb = np.maximum(((cov > 0) & ~wp).reshape(rows, sup, cols, sup).sum(axis=(1, 3)), 1)
        nw = np.maximum(wp.reshape(rows, sup, cols, sup).sum(axis=(1, 3)), 1)
        lb = lit_b.reshape(rows, sup, cols, sup).sum(axis=(1, 3)) / nb
        lw = lit_w.reshape(rows, sup, cols, sup).sum(axis=(1, 3)) / nw
        chars = []
        for r in range(rows):
            for q in range(cols):
                white = w[r, q] >= c[r, q] * 0.5
                shade = 1 - (LIT_W * lw[r, q] if white else LIT_B * lb[r, q])
                lv = int(round(flap.level(c[r, q]) * shade * 9))
                if not lv:
                    chars.append("0")
                elif white:
                    chars.append("abcdefghi"[lv - 1])
                else:
                    chars.append(str(lv))
        out.append("".join(chars))
        print(f"frame {i}: at ({X:.0f}, {Y:.0f}), {sc:.1f} px a unit", file=sys.stderr)
    return cols, rows, out


# FLAT (since later that evening, the user's ask: "까치가 입체적이여서 이상해 2d 로"): the bird
# drawn flat, side on, as the waiting screen's and About's magpie (tools/magpie-flight/flap.py's
# shapes, its own wingbeat at any phase), in the same dots without the halftone's light: each
# dot as big as the share of its cell the bird covers, black feathers in ink, white in light
# gray. It moves on the same path; side on it is longer than the 3D bird seen from the front,
# so it is drawn FLAT_K of the path's size, FLAT_DX px further right and FLAT_DY px higher
# (its wing hangs further below it on the downstroke): with the frames of 8:30pm, as big as
# lets every frame of the beat stay whole in the band, 34 to 505px down, as the user's birds
# are, and in the middle of where theirs are across. (With the big frames before: .6, 0, -30.)
FLAT_K = 0.68
FLAT_DX = 4.3
FLAT_DY = -38.9


def band_flat(n):
    cols, rows = BAND_W // PITCH, BAND_H // PITCH
    ax, ay = flap.camera(9.6, 1.3, 0.0)       # the body's middle, still
    out = []
    for i in range(n):
        t = i / n
        X, Y, sc = path(t)
        X += FLAT_DX
        Y += FLAT_DY
        sc *= FLAT_K
        unit = PITCH / sc
        origin = (ax - X / sc, ay + Y / sc)
        cov, white, _ = flap.coverage(flap.frame_pieces(t), cols, rows, unit, origin)
        chars = []
        for r in range(rows):
            for q in range(cols):
                lv = int(round(flap.level(cov[r, q]) * 9))
                if not lv:
                    chars.append("0")
                elif white[r, q] >= 0.5:
                    chars.append("abcdefghi"[lv - 1])
                else:
                    chars.append(str(lv))
        out.append("".join(chars))
    return cols, rows, out


def draw_dots(frame, cols, rows, pitch, light=(189, 188, 183)):
    S = 3
    im = Image.new("RGB", (cols * pitch * S, rows * pitch * S), PAPER)
    d = ImageDraw.Draw(im)
    for i, ch in enumerate(frame):
        if ch == "0":
            continue
        lv = (ord(ch) - 96) if ch.isalpha() else int(ch)
        rad = pitch * flap.DOT / 2 * lv / 9 * S
        cx, cy = ((i % cols) + 0.5) * pitch * S, ((i // cols) + 0.5) * pitch * S
        d.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], fill=light if ch.isalpha() else INK)
    return im.resize((cols * pitch, rows * pitch), Image.LANCZOS)


def crop(cols, rows, frames, pad=4):
    """Only the columns the bird reaches in the beat, and as many on each side of the band's
    middle, so the band's grid is the crop's, centered (grid cols across; the page draws the
    crop where it falls, and on a phone the crop alone, as wide as the window)."""
    lit = [q for f in frames for i, ch in enumerate(f) if ch != "0" for q in (i % cols,)]
    half = max(cols / 2 - min(lit), max(lit) + 1 - cols / 2) + pad
    half = int(min(cols / 2, math.ceil(half)))
    c0 = cols // 2 - half
    out = ["".join(f[r * cols + c0:r * cols + c0 + 2 * half] for r in range(rows)) for f in frames]
    return 2 * half, c0, out


def main_band(a):
    cols, rows, frames = band_flat(a.frames) if a.flat else band(a.frames, a.yaw, a.elev)
    if a.data:
        # (held in place the bird needs only 42 columns; 11 more each side keep it on a phone,
        # where the crop is as wide as the window, as big as it was while it moved there)
        sub, c0, cut = crop(cols, rows, frames, pad=11 if HOLD else 4)
        with open(a.data, "w") as f:
            json.dump({"fps": a.fps, "cols": sub, "rows": rows, "grid": cols, "col0": c0,
                       "dot": flap.DOT, "band": True, "frames": cut}, f, separators=(",", ":"))
        print("wrote", a.data, f"{sub} of {cols} x {rows}, {len(frames)} frames")
    os.makedirs(a.out, exist_ok=True)
    tmp = os.path.join(a.out, "_b")
    os.makedirs(tmp, exist_ok=True)
    imgs = [draw_dots(f, cols, rows, PITCH) for f in frames]
    for i, im in enumerate(imgs):
        im.save(os.path.join(tmp, f"{i:03d}.png"))
    ff = flap.find_ffmpeg()
    mp4 = os.path.join(a.out, a.name + "-band.mp4")
    subprocess.run([ff, "-v", "error", "-y", "-stream_loop", "5", "-framerate", str(a.fps),
                    "-i", os.path.join(tmp, "%03d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p",
                    "-crf", "16", "-movflags", "+faststart", mp4], check=True)
    if a.sheet:
        per, t = 4, 480
        th = int(rows * PITCH * t / (cols * PITCH))
        sheet = Image.new("RGB", (per * t, ((len(imgs) + per - 1) // per) * (th + 6)), (230, 0, 0))
        for i, im in enumerate(imgs):
            sheet.paste(im.resize((t, th), Image.LANCZOS), ((i % per) * t, (i // per) * (th + 6)))
        sheet.save(os.path.join(a.out, a.name + "-band-sheet.png"))
    print("wrote", mp4)


GLYPH_TONES = (0.13, 0.42, 0.74)   # tone steps between glyphs 1|2, 2|3, 3|4


def glyphs(cov, tone, cols, rows):
    c = cov.reshape(rows, SUPER, cols, SUPER).mean(axis=(1, 3))
    tsum = (tone * cov).reshape(rows, SUPER, cols, SUPER).sum(axis=(1, 3))
    t = np.where(c > 0, tsum / np.maximum(c * SUPER * SUPER, 1e-9), 0)
    g = np.zeros((rows, cols), int)
    full = c >= CUT
    g[full] = 1 + np.searchsorted(GLYPH_TONES, t[full])
    thin = (c >= THIN) & ~full
    g[thin] = 5
    return g


# -- drawing (the preview; the site draws the same glyphs on its canvas) ------------------

def glyph_image(kind, px, S=4):
    """One glyph, px square, ink alpha 0..255, drawn S times over and brought down."""
    n = px * S
    im = Image.new("L", (n, n), 0)
    d = ImageDraw.Draw(im)
    m = n / 2
    if kind == 1:   # rounded square, a paper dot in it
        q = n * 0.06
        d.rounded_rectangle([q, q, n - q, n - q], radius=n * 0.16, fill=255)
        r = n * 0.15
        d.ellipse([m - r, m - r, m + r, m + r], fill=0)
    elif kind == 2:  # disc, a paper X through it
        r = n * 0.46
        d.ellipse([m - r, m - r, m + r, m + r], fill=255)
        w = n * 0.1
        a = r * 0.62
        d.line([m - a, m - a, m + a, m + a], fill=0, width=int(w))
        d.line([m - a, m + a, m + a, m - a], fill=0, width=int(w))
    elif kind == 3:  # cross
        w = n * 0.15
        a = n * 0.44
        d.rectangle([m - w, m - a, m + w, m + a], fill=255)
        d.rectangle([m - a, m - w, m + a, m + w], fill=255)
    elif kind == 4:  # ring
        r = n * 0.38
        w = n * 0.1
        d.ellipse([m - r, m - r, m + r, m + r], fill=255)
        d.ellipse([m - r + w, m - r + w, m + r - w, m + r - w], fill=0)
    elif kind == 5:  # small dot
        r = n * 0.16
        d.ellipse([m - r, m - r, m + r, m + r], fill=255)
    return im.resize((px, px), Image.LANCZOS)


def draw(g, pitch, size, glyph_cache):
    W, H = size
    rows, cols = g.shape
    alpha = Image.new("L", (W, H), 0)
    x0 = int((W - cols * pitch) / 2)
    y0 = int((H - rows * pitch) / 2)
    for r in range(rows):
        for c in range(cols):
            k = g[r, c]
            if k:
                alpha.paste(glyph_cache[k], (x0 + c * pitch, y0 + r * pitch), glyph_cache[k])
    a = np.asarray(alpha, np.float32)[..., None] / 255
    rgb = np.array(PAPER, np.float32) * (1 - a) + np.array(INK, np.float32) * a
    return Image.fromarray(rgb.astype(np.uint8))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--frames", type=int, default=20)
    ap.add_argument("--fps", type=float, default=24)
    ap.add_argument("--cells", type=int, default=60, help="the bird's longest reach, in cells")
    ap.add_argument("--yaw", type=float, default=40)
    ap.add_argument("--elev", type=float, default=14)
    ap.add_argument("--pitch", type=int, default=18, help="preview px a cell")
    ap.add_argument("--data")
    ap.add_argument("--sheet", action="store_true")
    ap.add_argument("--name", default="home-magpie")
    ap.add_argument("--band", action="store_true",
                    help="the site's dots on Home's band, the bird moving through the beat")
    ap.add_argument("--flat", action="store_true",
                    help="with --band: the waiting screen's flat magpie, side on, not the 3D one")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    if a.band:
        return main_band(a)

    R = view(a.yaw, a.elev)
    frames = [bird(i / a.frames) for i in range(a.frames)]
    pts = np.vstack([m[0] for f in frames for m in f]) @ R.T
    x0, y0 = pts[:, 0].min(), pts[:, 1].min()
    x1, y1 = pts[:, 0].max(), pts[:, 1].max()
    unit = max(x1 - x0, y1 - y0) / a.cells
    cols = int(math.ceil((x1 - x0) / unit)) + 2
    rows = int(math.ceil((y1 - y0) / unit)) + 2
    origin = (x0 - unit, y1 + unit)
    print(f"grid {cols} x {rows} cells, unit {unit:.3f}")

    G = []
    for i, f in enumerate(frames):
        cov, tone = raster(f, R, origin, unit, cols, rows)
        G.append(glyphs(cov, tone, cols, rows))
    # cut to the box every frame's glyphs fit in
    lit = np.any([g > 0 for g in G], axis=0)
    rs, cs = np.where(lit)
    r0, r1, c0, c1 = rs.min(), rs.max() + 1, cs.min(), cs.max() + 1
    G = [g[r0:r1, c0:c1] for g in G]
    rows, cols = r1 - r0, c1 - c0
    print(f"cut to {cols} x {rows}")

    if a.data:
        out = {"fps": a.fps, "cols": int(cols), "rows": int(rows),
               "frames": ["".join(str(int(v)) for v in g.ravel()) for g in G]}
        with open(a.data, "w") as f:
            json.dump(out, f, separators=(",", ":"))
        print("wrote", a.data)

    cache = {k: glyph_image(k, a.pitch) for k in range(1, 6)}
    size = ((cols * a.pitch + 80) // 2 * 2, (rows * a.pitch + 80) // 2 * 2)
    imgs = [draw(g, a.pitch, size, cache) for g in G]
    tmp = os.path.join(a.out, "_f")
    os.makedirs(tmp, exist_ok=True)
    for i, im in enumerate(imgs):
        im.save(os.path.join(tmp, f"{i:03d}.png"))
    ff = flap.find_ffmpeg()
    mp4 = os.path.join(a.out, a.name + ".mp4")
    subprocess.run([ff, "-v", "error", "-y", "-stream_loop", "7", "-framerate", str(a.fps),
                    "-i", os.path.join(tmp, "%03d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p",
                    "-crf", "14", "-movflags", "+faststart", mp4], check=True)
    if a.sheet:
        per = 5
        t = 420
        sc = t / size[0]
        th = int(size[1] * sc)
        n = len(imgs)
        sheet = Image.new("RGB", (per * t, ((n + per - 1) // per) * th), PAPER)
        for i, im in enumerate(imgs):
            sheet.paste(im.resize((t, th), Image.LANCZOS), ((i % per) * t, (i // per) * th))
        sheet.save(os.path.join(a.out, a.name + "-sheet.png"))
    imgs[0].save(os.path.join(a.out, a.name + "-0.png"))
    imgs[len(imgs) // 2].save(os.path.join(a.out, a.name + "-mid.png"))
    print("wrote", mp4)


if __name__ == "__main__":
    main()
