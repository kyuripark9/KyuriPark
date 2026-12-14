"""Light Life's lamp redrawn as shapes, for its page's first screen (hero.py).

Since 2026-12-14 (the user's ask, of the lamp in the sky there: "제품 이미지의 퀄리티가 떨어져.
이 이미지처럼 벡터화로", with the lamp beside the app, which lamp_layers.py draws so). The lamp is
the 2024 render, `linked_1.252.avi`, as lamp.py uses it: 1500 x 844, the lamp 633 px tall, cut
out of its studio pixel by pixel, so on a screen twice as fine as the render its edges broke into
steps and its noise into blotches, and its floor's shadow, kept in 8 bits and raised to a power,
drew rings in the sky. Here, at any size:

- the head and the base are each a rounded rectangle fitted to the render's outline (lamp_layers'
  fit), their thin dark rim drawn along them; the head turned and moved as the render turns it
  (frames 1 to 24: a rounded rectangle of the same size fitted to each frame, a turn and a place),
  its turn going up eased in and out (the render's jumps 5 degrees in one frame), coming down
  the render's own (slow off the top, faster, down in one beat);
- the base's top face, the base's outline swept up and back (fitted to frame 1), there in every
  frame: under the head while it stands, but for a wedge by its rounded corners; the sky in it a
  little, as in the base's rounded front edge;
- inside each, the render's own tones, sampled smoothly from far enough in that no edge pixel is
  in them: the head lit as in frame 172, its noise smoothed a little, turned with it; the base as
  lamp_layers draws it, ribbed glass, with each frame's own light (how much it is over the frame
  with the light off, smoothed along the ribs) through its flutes;
- the floor's shadow, each frame's, in floating point, carried under the lamp from round it; the
  base's light on the floor in front of it, a soft pool in the light's own color, as strong as
  the light; the head's sun glowing into the sky round it, not over the lamp's rim.

Needs what lamp.py needs (numpy, Pillow, scipy, an ffmpeg, the render at LAMP_AVI).
"""
import os
import sys

import numpy as np
from scipy import ndimage as nd
from scipy.optimize import least_squares

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, "tools", "tile-stage"))
import lamp  # noqa: E402
import lamp_layers as LL  # noqa: E402

LIT, OFF, UP = 172, 60, 1      # head and base lit; the base's light off; the head turned up most
TURNS = range(1, 25)           # the frames the head may be turned in (the rest stand upright)
RIM, DEEP = LL.RIM, LL.DEEP


def fill(img, keep):
    """img with each pixel outside keep set to the nearest one in it."""
    _, (iy, ix) = nd.distance_transform_edt(~keep, return_indices=True)
    return img[iy, ix]


def sample(img, yr, xr, order=3):
    if img.ndim == 2:
        return nd.map_coordinates(img, [yr, xr], order=order, mode="nearest")
    return np.dstack([nd.map_coordinates(img[..., c], [yr, xr], order=order, mode="nearest")
                      for c in range(img.shape[-1])])


def crossings(alpha, ymax):
    """Where the outline crosses half above row ymax: each row's two ends and each column's top."""
    pts = []
    for y in range(5, ymax):
        r = alpha[y]
        idx = np.where(r > .5)[0]
        if len(idx) < 2:
            continue
        i, j = idx[0], idx[-1]
        pts.append((i - 1 + (.5 - r[i - 1]) / (r[i] - r[i - 1]), y))
        pts.append((j + (r[j] - .5) / (r[j] - r[j + 1]), y))
    for x in range(300, 1200):
        c = alpha[:ymax, x]
        idx = np.where(c > .5)[0]
        if len(idx):
            i = idx[0]
            pts.append((x, i - 1 + (.5 - c[i - 1]) / (c[i] - c[i - 1])))
    return np.array(pts, np.float64)


class Lamp:
    def __init__(self, frames):
        self.frames = frames
        self.pill = lamp.pill(frames)
        lit_raw = lamp.load(frames, LIT)
        a_lit, lit = lamp.key(lit_raw, self.pill)
        _, off = lamp.key(lamp.load(frames, OFF), self.pill)
        H, W = a_lit.shape
        self.yy, self.xx = np.mgrid[0:H, 0:W].astype(np.float32)
        yy, xx = self.yy, self.xx
        self.hp = LL.fit_rrect(LL.edge_points(a_lit, "head"), (750, 340, 231, 232, 76))
        self.bp = LL.fit_rrect(LL.edge_points(a_lit, "base"), (750, 655, 230, 83, 75))
        hp, bp = self.hp, self.bp

        # the head's turn and place in each frame it is turned in, from upright to most turned
        self.poses = {}
        q = np.array([hp[0], hp[1], 0.0])
        for n in sorted(TURNS, reverse=True):
            pts = crossings(lamp.key(lamp.load(frames, n), self.pill)[0], 520)
            q = least_squares(lambda p: self.head_sdf(pts[:, 0], pts[:, 1], p), q,
                              loss="soft_l1", f_scale=.5).x
            if abs(q[2]) > 1e-3:
                self.poses[n] = tuple(q)

        # the base's top face: its outline swept up and back, as the render draws it in frame 1
        a_up = lamp.key(lamp.load(frames, UP), self.pill)[0]
        sh_up = self.head_sdf(xx, yy, self.poses[UP])
        m = np.where(sh_up > 1.5, a_up, 0)
        pts = []
        for y in range(530, 600):
            idx = np.where(m[y, 480:760] > .5)[0]
            if len(idx):
                i = idx[0] + 480
                pts.append((i - 1 + (.5 - m[y, i - 1]) / (m[y, i] - m[y, i - 1]), y))
        for x in range(560, 770):
            idx = np.where(m[500:600, x] > .5)[0]
            if len(idx):
                i = idx[0] + 500
                pts.append((x, i - 1 + (.5 - m[i - 1, x]) / (m[i, x] - m[i - 1, x])))
        pts = np.array(pts)
        self.sweep = least_squares(lambda p: self.top_sdf(pts[:, 0], pts[:, 1], p), (31, .05, .05),
                                   loss="soft_l1", f_scale=.5).x
        # The turn drawn smooth (the user's ask of 2026-12-14, of the top face: "생겼다 사라지는
        # 문제 해결"): the render's head jumps from 0.2 to 5.6 degrees in one frame (19 to 20), so
        # the top face under it flashed in and out. The head's place as a function of its turn,
        # fitted to the render's frames (a cubic through upright and frames 1 to 19), and the
        # turn eased in and out over frames 24 to 1, upright to as far as frame 1 turns it.
        th = np.array([0.0] + [q[2] for q in self.poses.values()])
        w = np.array([20.0] + [1.0] * len(self.poses))
        self.at_turn = [np.polyfit(th, np.array([hp[i]] + [q[i] for q in self.poses.values()]), 3, w=w)
                        for i in (0, 1)]
        self.turn_max = self.poses[UP][2]
        print("head", np.round(hp, 2), "base", np.round(bp, 2), "top face", np.round(self.sweep, 3),
              "turned in", sorted(self.poses), "up to", round(np.degrees(self.turn_max), 2), "degrees")

        sh1, sb1 = LL.rrect_sdf(xx, yy, hp), LL.rrect_sdf(xx, yy, bp)
        self.sb1 = sb1
        self.rim_lit = np.median(lit[(sh1 > -1.8) & (sh1 < -.6) & (yy < 560)], axis=0)
        self.rim_off = np.median(off[(sb1 > -1.8) & (sb1 < -.6)], axis=0)
        # the head, lit, upright, its noise smoothed a little
        self.head = nd.gaussian_filter(fill(lit, (sh1 < -DEEP) & (yy < LL.HEAD_BOT)), (1.1, 1.1, 0))
        # the base, its light off; its glass's smoke (lamp_layers)
        self.deep_b = (sb1 < -DEEP) & (sh1 > 0)
        self.off = fill(off, self.deep_b)
        self.off_soft = nd.gaussian_filter(off, (.7, 2.6, 0))
        gm = (-sb1 >= 5).astype(np.float32)
        self.smoke = fill(nd.gaussian_filter(off * gm[..., None], (9, 9, 0))
                          / np.maximum(nd.gaussian_filter(gm, 9), 1e-3)[..., None], -sb1 >= 5)
        # the top face's tone: frame 1's, dimmed as lamp.key dims it, its left half mirrored
        raw = lamp.load(frames, UP) * .55
        core = (self.top_sdf(xx, yy) < -2.5) & (sh_up > 3) & (sb1 > 2.5) & (xx < bp[0])
        t = fill(nd.gaussian_filter(raw * core[..., None], (2, 2, 0))
                 / np.maximum(nd.gaussian_filter(core.astype(np.float32), 2), 1e-3)[..., None], core)
        shift = int(round(2 * bp[0] - (W - 1)))
        self.top = np.where((xx < bp[0])[..., None], t, np.roll(t[:, ::-1], shift, axis=1))
        self.light_full = 1.0
        self.light_full = self.base_light(lit_raw)[1]

    def head_sdf(self, x, y, pose):
        cx, cy, th = pose
        c, s = np.cos(th), np.sin(th)
        dx, dy = x - cx, y - cy
        return LL.rrect_sdf(c * dx + s * dy, -s * dx + c * dy, (0, 0, self.hp[2], self.hp[3], self.hp[4]))

    def top_sdf(self, x, y, p=None, steps=24):
        """The base's top face: its outline swept up by p[0], narrower by p[1] and lower by p[2]
        at the back."""
        up, sx, sy = self.sweep if p is None else p
        bp = self.bp
        d = np.full(np.shape(x), 1e9, np.float32)
        for t in np.linspace(0, 1, steps):
            d = np.minimum(d, LL.rrect_sdf(x, y, (bp[0], bp[1] - t * up, bp[2] * (1 - t * sx),
                                                  bp[3] * (1 - t * sy), bp[4] * (1 - t * min(sx, sy)))))
        return d

    def pose(self, n, fall=False):
        """The head's place and turn in frame n: going up, eased; coming down (fall), as the render
        turns it, frame by frame (the user's ask of 2026-12-14, once both were eased: "위 선라이트
        조명에 아래로 떨어질때의 속도 리듬감을 되돌려줘": slow off the top, faster and faster, and down
        in one beat, 5.6 degrees to none from frame 19 to 20)."""
        if not TURNS.start <= n < TURNS.stop:
            return (self.hp[0], self.hp[1], 0.0)
        if fall:
            th = self.poses[n][2] if n in self.poses else 0.0
        else:
            u = (TURNS.stop - 1 - n) / (TURNS.stop - 1 - TURNS.start)
            th = self.turn_max * (1 - np.cos(np.pi * u)) / 2
        return (np.polyval(self.at_turn[0], th), np.polyval(self.at_turn[1], th), th)

    def floor(self, n, a, fall=False):
        """The floor round the lamp in frame n, per channel, against the studio's unlit gray (1 none,
        less shadow, more light), carried under the lamp from round it."""
        pose = self.pose(n, fall)
        shape = np.minimum(self.head_sdf(self.xx, self.yy, pose), self.sb1)
        shape = np.minimum(shape, self.top_sdf(self.xx, self.yy))
        valid = np.clip(shape - 1, 0, 1)
        r = nd.gaussian_filter(a / lamp.STUDIO * valid[..., None], (5, 5, 0)) \
            / np.maximum(nd.gaussian_filter(valid, 5), 1e-3)[..., None]
        return 1 + (r - 1) * lamp.FLOOR[..., None]

    def base_light(self, a):
        """The base's light in a frame: its color (its brightest channel 1) and how strong, against
        the lamp lit (frame 172, 1)."""
        g = np.clip(nd.gaussian_filter(a, (.7, 2.6, 0)) - self.off_soft - 3, 0, None)[self.deep_b]
        tot = g.sum(0)
        return tot / max(tot.max(), 1e-3), g.max(1).mean() / self.light_full

    def pool(self, x, y):
        """The base's light on the floor in front of it, 1 at its middle: an oval a little wider
        than the base, its middle just in front of the base's foot, its falloff a bell that is 0
        at its edge (as the band's lamp's, lamp.css: never a straight fade, which draws an edge)."""
        bp = self.bp
        d = np.hypot((x - bp[0]) / (bp[2] * 1.55), (y - (bp[1] + bp[3] + 22)) / 64)
        e = np.exp(-1 / (2 * .36 ** 2))
        return np.clip((np.exp(-d ** 2 / (2 * .36 ** 2)) - e) / (1 - e), 0, 1)

    def draw(self, n, a, s, X, Y, box, env=None, fall=False):
        """The lamp of render frame n (its pixels a) at scale s, the render's (lamp.BX, lamp.BY) at
        (X, Y), over the box (x0, y0, x1, y1) of the frame: its colors, its coverage, and where
        its head's light is white-hot. env: the sky round it over the box, blurred, for what its
        top faces reflect."""
        x0, y0, x1, y1 = box
        Yo, Xo = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        xr = lamp.BX + (Xo + .5 - X) / s - .5
        yr = lamp.BY + (Yo + .5 - Y) / s - .5
        hp, bp = self.hp, self.bp
        pose = self.pose(n, fall)
        sh, sb = self.head_sdf(xr, yr, pose), LL.rrect_sdf(xr, yr, bp)
        cover = lambda d: np.clip(.5 - d * s, 0, 1)
        ah, ab = cover(sh), cover(sb)
        rim_h = np.clip(.5 + (RIM + sh) * s, 0, 1)[..., None]
        rim_b = np.clip(.5 + (RIM + sb) * s, 0, 1)[..., None]

        # the head: its upright picture turned with it
        cx, cy, th = pose
        c, si = np.cos(th), np.sin(th)
        u = c * (xr - cx) + si * (yr - cy)
        v = -si * (xr - cx) + c * (yr - cy)
        head = sample(self.head, v + hp[1], u + hp[0])
        head = head * (1 - rim_h) + self.rim_lit * rim_h
        hot = np.clip((head.mean(2) - 235) / 15, 0, 1) * ah * (1 - rim_h[..., 0])

        # the base: ribbed glass in its frame (lamp_layers), this frame's light through its flutes
        din = -sb
        ph = LL.flutes(yr)
        groove = LL.bump(ph, 0, .045) + LL.bump(ph, 1, .045)
        prof = .8 + .2 * LL.bump(ph, .36, .25) - .14 * np.clip((ph - .55) / .4, 0, 1) - .3 * groove
        spec = LL.bump(ph, .3, .045)
        top, bot = bp[1] - bp[3] + 5, bp[1] + bp[3] - 5
        vv = np.clip((yr - top) / (bot - top), 0, 1)
        across = np.clip(1 - ((xr - 750) / 260) ** 2, 0, 1)
        room = 1 + .22 * (1 - vv) ** 2 * (.5 + .5 * across)
        shade = (1 - .5 * np.exp(-np.maximum(din - 5, 0) / 4)) * (1 - .35 * np.exp(-np.maximum(yr - top, 0) / 7))
        glass = sample(self.smoke, yr, xr, order=1) * (prof * room * shade)[..., None] \
            + (24 * spec * (.35 + .65 * across) * shade)[..., None]
        glass_in = np.clip((din - 5) * s + .5, 0, 1)[..., None]
        base = sample(self.off, yr, xr) * (1 - glass_in) + glass * glass_in
        light = np.clip(nd.gaussian_filter(a, (.7, 2.6, 0)) - self.off_soft - 3, 0, None) * (1 + 3 / 255)
        light = sample(fill(light, self.deep_b), yr, xr, order=1)
        rib = (.76 + .24 * LL.bump(ph, .5, .35)) * (1 - .3 * groove)
        rib = rib[..., None] * glass_in + (1 - glass_in)
        inside = (np.clip((din - RIM) * s + .5, 0, 1) * (1 - .6 * np.exp(-np.maximum(din - 5, 0) / 3)))[..., None]
        base = base + light * rib * inside
        base = base * (1 - rim_b) + self.rim_off * rim_b

        # the base's top face: there in every frame, under the head while it stands
        st = self.top_sdf(xr, yr)
        at = cover(st)
        top_rgb = sample(self.top, yr, xr, order=1)
        if env is not None:
            # the sky in what faces up (the user's ask of 2026-12-14, of the top face: "하늘색이
            # 반사되는 효과 조금 더해줘 자연스럽게"): the sky round it, blurred and a little
            # lighter, as a dark gloss shows it at a low angle; more to the back, most along the
            # back's rounded edge; less where the head stands over it; and a touch on the base's
            # rounded front edge, along its top
            sky = env * .9 + 255 * .1
            up, sx, sy = self.sweep
            back, front = bp[1] - bp[3] * (1 - sy) - up, bp[1] - bp[3]
            v = np.clip((yr - back) / (front - back), 0, 1)
            f = (.2 + .24 * (1 - v) ** 1.3 + .3 * np.exp(-np.maximum(-st, 0) / 2.2))
            f = f * (1 - .6 * np.exp(-np.maximum(sh, 0) / 9))
            top_rgb = top_rgb + (sky - top_rgb) * f[..., None]
            edge = (din > 0) * np.clip(1 - (din - RIM) / 3, 0, 1) * np.exp(-np.maximum(yr - front, 0) / 6)
            base = base + (sky - base) * (.16 * edge * (1 - rim_b[..., 0]))[..., None]

        # together (premultiplied): the top face, the head on it, the base in front
        P, A = top_rgb * at[..., None], at
        P = head * ah[..., None] + P * (1 - ah)[..., None]
        A = ah + A * (1 - ah)
        P = base * ab[..., None] + P * (1 - ab)[..., None]
        A = ab + A * (1 - ab)
        return P / np.maximum(A, 1e-4)[..., None], A, hot * (1 - ab)


def shots(seq):
    """The loop's frames as (render frame, coming down): coming down where the render's frame
    numbers rise through TURNS (frame 1 the head turned up most)."""
    return [(n, i > 0 and n in TURNS and n > seq[i - 1]) for i, n in enumerate(seq)]


def scene(L, n, sky, s, X, Y, k, fall=False):
    """Frame n of the loop: the lamp at scale s, the render's (lamp.BX, lamp.BY) at (X, Y), over
    its floor on sky (H x W x 3, floats), the head's sun glowing round it (k, the glow's scale,
    as lamp.place's). Floats, 0 to 255."""
    H, W = sky.shape[:2]
    a = lamp.load(L.frames, n)
    o = sky.copy()
    if getattr(L, "_env_of", None) is not sky:
        q = 8
        small = sky[:H // q * q, :W // q * q].reshape(H // q, q, W // q, q, 3).mean((1, 3))
        env = nd.zoom(nd.gaussian_filter(small, (60 / q, 60 / q, 0)), (q, q, 1), order=1)
        L._env = np.zeros_like(sky)
        L._env[:env.shape[0], :env.shape[1]] = env
        L._env[env.shape[0]:] = L._env[env.shape[0] - 1]
        L._env[:, env.shape[1]:] = L._env[:, env.shape[1] - 1:env.shape[1]]
        L._env_of = sky
    # the floor, where lamp.FLOOR is: its shadow; and the base's light on it in the light's own
    # color (the user's ask of 2026-12-14: "바닥에 컬러 조명색 비추는 것도 추가"), a pool in front
    # of the base (Lamp.pool) where the sky takes on a pale of that color, as strong as the light
    fy, fx = np.where(lamp.FLOOR > 0)
    x0 = max(int(X + (fx.min() - lamp.BX) * s) - 2, 0)
    x1 = min(int(X + (fx.max() - lamp.BX) * s) + 3, W)
    y0 = max(int(Y + (fy.min() - lamp.BY) * s) - 2, 0)
    y1 = min(int(Y + (fy.max() - lamp.BY) * s) + 3, H)
    Yo, Xo = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    yr, xr = lamp.BY + (Yo + .5 - Y) / s - .5, lamp.BX + (Xo + .5 - X) / s - .5
    r = sample(L.floor(n, a, fall), yr, xr, order=1)
    f = o[y0:y1, x0:x1] * np.minimum(r, 1) ** 2.6
    hue, level = L.base_light(a)
    tone = 255 * (.28 + .72 * hue)
    p = (L.pool(xr, yr) * .68 * min(level, 1.2))[..., None]
    o[y0:y1, x0:x1] = f + (tone - f) * p
    # the lamp
    x0, y0 = max(int(X) - 2, 0), max(int(Y) - 2, 0)
    x1, y1 = min(int(X + lamp.BW * s) + 3, W), min(int(Y + lamp.BH * s) + 3, H)
    rgb, A, hot = L.draw(n, a, s, X, Y, (x0, y0, x1, y1), L._env[y0:y1, x0:x1], fall)
    o[y0:y1, x0:x1] = o[y0:y1, x0:x1] * (1 - A[..., None]) + rgb * A[..., None]
    # the head's sun into the sky round it (a quarter size, then back up)
    q = 4
    glow = np.zeros((H // q * q, W // q * q), np.float32)
    glow[y0:y1, x0:x1] = hot[:glow.shape[0] - y0, :glow.shape[1] - x0]
    glow = glow.reshape(H // q, q, W // q, q).mean((1, 3))
    glow = nd.zoom(nd.gaussian_filter(glow, 40 * k / q), q, order=1)
    g = np.zeros((H, W), np.float32)
    g[:glow.shape[0], :glow.shape[1]] = glow
    cover = np.zeros((H, W), np.float32)
    cover[y0:y1, x0:x1] = A
    return o + (255 - o) * (g * .45 * (1 - .9 * cover))[..., None]
