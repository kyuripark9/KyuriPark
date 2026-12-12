"""The dark hall round Light Life's lamp on its page, as light maps (README.md here).

    python3 tools/tile-stage/lamp_hall.py     # assets/prototypes/light-life/lamp/hall-*.webp

Since 2026-12-11 (the user's asks: the lamp's two functions didn't show in the sky alone; a
room round it read "촌스러운"; then, with a picture of a dark exhibition hall, a great white
screen at its back over a low stage, "어두운 이런 공간으로 해서 오른쪽의 블랙 배경 모바일
이미지와도 어울리게"). The hall is drawn here as a camera sees it, the screen at its back an
opening on the sky (lamp.css paints the sky of the time in it), the lamp on the stage in front;
and lit, each light alone, so the page can mix them as the app sets them:

    hall-day.webp     the hall lit by the sky in its opening (and its gloss on the floor)
    hall-house.webp   the hall's own light, a strip in the ceiling over the back, and the strip
    hall-color.webp   lit by the lamp's base, its color light, the hall round it
    hall-sun.webp     lit by the lamp's head, its sunlight, which faces you: the floor toward you

Each a white mask, its alpha the light (times what the surface is made of, through a
tone curve), so the page tints it: the sky's color, the color the app sets, the sunlight's
white. Drawn with the light's own geometry: the opening, the ceiling strip and the head's
round glass as area lights (Lambert's formula, exact), the base as a row of points; the stage's
edge and the lamp shadowing them; the floor's gloss mirroring each, blurred as polished
concrete does. The lamp itself is its render's layers (lamp_layers.py), set on this picture by
lamp.css where this script says (it prints the numbers).

Floor and walls: Poly Haven's "Concrete Floor Worn 001" and "Hangar Concrete Floor" (CC0, no
credit needed), their light and dark only, fetched once into ~/.cache/polyhaven.
"""
import json
import os
import urllib.request

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "assets/prototypes/light-life/lamp")
CACHE = os.path.expanduser("~/.cache/polyhaven")

W, H, SS = 1800, 1400, 2           # the picture, and its samples per pixel each way
FOC = 1501.0                       # focal length in pixels (about 50 degrees high)
CAM = np.array([0.0, 1.5, 0.0])    # the eye, looking straight down the hall (+z)
HX, HY, ZB = 7.5, 6.5, 18.0        # the hall: half its width, its height, its back wall
PX, PH, PZ0, PZ1 = 3.3, 0.3, 9.6, 15.0     # the stage: half its width, height, front, back
OPEN = (-4.5, 4.5, 0.5, 5.3)       # the opening in the back wall: x from, to, y from, to
STRIP = (-5.0, 5.0, 15.6, 16.3)    # the ceiling's light: x from, to, z from, to

# The lamp, as lamp.css sets its render: its foot on the stage at LZ, its height LH_PX in the
# picture; its head's glass and its base's light where they are in the render (lamp_layers.py:
# the head's middle .138 of the lamp's height over the lamp's middle, its radius .311; the
# base's middle .363 under).
LZ, LH_PX = 10.75, 434.0
LFRONT = 10.45                     # the front of its glass
FOOT_V = H / 2 + (CAM[1] - PH) / LZ * FOC
LH = LH_PX / FOC * LZ              # its height in the hall's measure
HEAD = (0.0, PH + LH * (0.5 + 0.138), LH * 0.311)
BASE_Y = PH + LH * (0.5 - 0.363)
BASE_HALF = LH * 0.29
LAMP_BOX = (1.15, PH, PH + LH * 0.97)      # what of it shades: half its width, y from, to

HOUSE_SPILL = 0.4                  # the strip's light on the hall, against the strip itself

TEXTURES = {"floor": "concrete_floor_worn_001", "wall": "hangar_concrete_floor"}


def fetch(pid):
    path = os.path.join(CACHE, f"{pid}_diff_1k.jpg")
    if not os.path.exists(path):
        os.makedirs(CACHE, exist_ok=True)
        get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "texture-fetch"}))
        with get(f"https://api.polyhaven.com/files/{pid}") as r:
            url = json.load(r)["Diffuse"]["1k"]["jpg"]["url"]
        with get(url) as r, open(path, "wb") as f:
            f.write(r.read())
    return path


def mips(pid):
    a = np.asarray(Image.open(fetch(pid)).convert("L"), np.float32) / 255
    a = a / a.mean()
    levels = [a]
    while levels[-1].shape[0] > 8:
        b = levels[-1]
        levels.append((b[0::2, 0::2] + b[1::2, 0::2] + b[0::2, 1::2] + b[1::2, 1::2]) / 4)
    return levels


def bilinear(t, u, v):
    n = t.shape[0]
    u = u * n - 0.5
    v = v * n - 0.5
    x0 = np.floor(u).astype(np.int64)
    y0 = np.floor(v).astype(np.int64)
    fx, fy = u - x0, v - y0
    x0 %= n
    y0 %= n
    x1, y1 = (x0 + 1) % n, (y0 + 1) % n
    return (t[y0, x0] * (1 - fx) * (1 - fy) + t[y0, x1] * fx * (1 - fy)
            + t[y1, x0] * (1 - fx) * fy + t[y1, x1] * fx * fy)


def texture(levels, u, v, footprint):
    """The texture at (u, v) (in tiles), blurred to the size a pixel covers (in tiles)."""
    lod = np.clip(np.log2(np.maximum(footprint * levels[0].shape[0], 1e-6)), 0, len(levels) - 1.001)
    i = np.floor(lod).astype(int)
    f = lod - i
    out = np.zeros_like(u)
    for k in range(len(levels) - 1):
        m = i == k
        if m.any():
            out[m] = bilinear(levels[k], u[m], v[m]) * (1 - f[m]) + bilinear(levels[k + 1], u[m], v[m]) * f[m]
    return out


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def soft(x):
    return 0.5 + 0.5 * np.tanh(x * 1.6)


def form_factor(P, n, V):
    """Lambert's formula: how much of a lit polygon V ((K, 3), or per point (N, K, 3), in order)
    a point P with normal n sees, cosine-weighted (0 to 1; its sign says which side)."""
    K = V.shape[-2]
    corner = lambda i: (V[..., i % K, :] if V.ndim == 3 else V[i % K]) - P
    F = np.zeros(len(P))
    a = corner(0)
    a /= np.linalg.norm(a, axis=1, keepdims=True)
    first = a
    for i in range(K):
        if i == K - 1:
            b = first
        else:
            b = corner(i + 1)
            b /= np.linalg.norm(b, axis=1, keepdims=True)
        c = np.cross(a, b)
        cn = np.linalg.norm(c, axis=1)
        theta = np.arccos(np.clip((a * b).sum(1), -1, 1))
        F += theta * (c * n).sum(1) / np.maximum(cn, 1e-9)
        a = b
    return F / (2 * np.pi)


def stage_clip(P, z_light, y_light_plane):
    """Where the stage's front edge hides a light from points on the floor in front of it: the
    lowest height on the light's plane (z_light) the point still sees, blended out past the
    stage's sides."""
    front = (P[:, 2] < PZ0) & (P[:, 1] < PH)
    y = np.full(len(P), -1e9)
    d = np.maximum(PZ0 - P[:, 2], 1e-3)
    y_edge = P[:, 1] + (PH - P[:, 1]) * (z_light - P[:, 2]) / d
    w = smooth(PX + 1.0, PX - 0.5, np.abs(P[:, 0]))
    y[front] = (y_light_plane + w * (y_edge - y_light_plane))[front]
    return y


def render():
    floor, wall = mips(TEXTURES["floor"]), mips(TEXTURES["wall"])
    Wn, Hn = W * SS, H * SS
    f = FOC * SS
    maps = {k: np.zeros((Hn, Wn), np.float32) for k in ("day", "house", "color", "sun")}
    spec = {k: np.zeros((Hn, Wn), np.float32) for k in maps}
    u = (np.arange(Wn) + 0.5)
    rows = 100
    for r0 in range(0, Hn, rows):
        vv, uu = np.meshgrid((np.arange(r0, min(Hn, r0 + rows)) + 0.5), u, indexing="ij")
        shape = vv.shape
        d = np.stack([(uu - Wn / 2) / f, -(vv - Hn / 2) / f, np.ones_like(uu)], -1).reshape(-1, 3)
        N = len(d)
        # Where each ray meets the hall.
        t = np.full(N, np.inf)
        sid = np.zeros(N, np.int8)
        with np.errstate(divide="ignore", invalid="ignore"):
            for plane, val, s, axis in ((0.0, None, 0, 1), (HY, None, 1, 1), (-HX, None, 2, 0), (HX, None, 3, 0), (ZB, None, 4, 2)):
                tt = (plane - CAM[axis]) / d[:, axis]
                ok = (tt > 0) & (tt < t)
                if axis == 1:
                    ok &= (d[:, 1] < 0) if s == 0 else (d[:, 1] > 0)
                if axis == 0:
                    ok &= (d[:, 0] < 0) if s == 2 else (d[:, 0] > 0)
                t = np.where(ok, tt, t)
                sid = np.where(ok, s, sid)
            # the stage (its top and its front; its sides face away from the eye)
            tx0, tx1 = np.sort(np.stack([(-PX - CAM[0]) / d[:, 0], (PX - CAM[0]) / d[:, 0]]), 0)
            ty0, ty1 = np.sort(np.stack([(0 - CAM[1]) / d[:, 1], (PH - CAM[1]) / d[:, 1]]), 0)
            tz0, tz1 = (PZ0 - CAM[2]) / d[:, 2], (PZ1 - CAM[2]) / d[:, 2]
        tmin = np.maximum(np.maximum(tx0, ty0), tz0)
        tmax = np.minimum(np.minimum(tx1, ty1), tz1)
        hit = (tmin < tmax) & (tmin > 0) & (tmin < t)
        top = hit & (ty0 >= np.maximum(tx0, tz0))
        t = np.where(hit, tmin, t)
        sid = np.where(top, 5, np.where(hit, 6, sid))
        P = CAM + d * t[:, None]
        n = np.zeros((N, 3))
        n[sid == 0, 1] = 1
        n[sid == 5, 1] = 1
        n[sid == 1, 1] = -1
        n[sid == 2, 0] = 1
        n[sid == 3, 0] = -1
        n[sid == 4, 2] = -1
        n[sid == 6, 2] = -1
        opening = (sid == 4) & (P[:, 0] > OPEN[0]) & (P[:, 0] < OPEN[1]) & (P[:, 1] > OPEN[2]) & (P[:, 1] < OPEN[3])

        # What it's made of: concrete floor and stage, darker concrete walls, a dark ceiling
        # with its two rails; the stage's face dark; the opening nothing (it's the sky).
        foot = t * np.linalg.norm(d, axis=1) / f
        cosv = np.abs((n * d).sum(1)) / np.linalg.norm(d, axis=1)
        fp = foot / np.maximum(cosv, 0.08)
        alb = np.zeros(N)
        m = (sid == 0) | (sid == 5)
        alb[m] = 0.36 * (1 + (texture(floor, P[m, 0] / 3.2 + (sid[m] == 5) * 0.37, P[m, 2] / 3.2, fp[m] / 3.2) - 1) * 1.1)
        alb[sid == 5] *= 1.12
        for s, (a, b) in ((2, (2, 1)), (3, (2, 1)), (4, (0, 1))):
            m = sid == s
            alb[m] = 0.14 * (1 + (texture(wall, P[m, a] / 4.0, P[m, b] / 4.0, fp[m] / 4.0) - 1) * 1.3)
        m = sid == 1
        rails = np.abs(np.abs(P[m, 0]) - 4.2) < 0.14
        alb[m] = np.where(rails, 0.12, 0.05)
        alb[sid == 6] = 0.06
        alb[opening] = 0
        alb = np.maximum(alb, 0)

        # The sky in the opening: the hall lit by it, the stage's edge and the lamp shading it.
        V = np.zeros((N, 4, 3))
        y0 = np.maximum(OPEN[2], stage_clip(P, ZB, OPEN[2]))
        V[:, 0] = np.stack([np.full(N, OPEN[0]), y0, np.full(N, ZB)], 1)
        V[:, 1] = np.stack([np.full(N, OPEN[0]), np.full(N, OPEN[3]), np.full(N, ZB)], 1)
        V[:, 2] = np.stack([np.full(N, OPEN[1]), np.full(N, OPEN[3]), np.full(N, ZB)], 1)
        V[:, 3] = np.stack([np.full(N, OPEN[1]), y0, np.full(N, ZB)], 1)
        E = np.clip(-form_factor(P, n, V), 0, None) * (y0 < OPEN[3]) * (sid != 4)
        near = (P[:, 2] < LZ - 0.2) & (P[:, 1] < PH + 0.01) & (E > 0)
        if near.any():
            Q = P[near]
            vis = np.zeros(len(Q))
            sx, sy = np.meshgrid(np.linspace(OPEN[0] + 0.375, OPEN[1] - 0.375, 12), np.linspace(OPEN[2] + 0.33, OPEN[3] - 0.33, 6))
            for x_s, y_s in zip(sx.ravel(), sy.ravel()):
                a = (LZ - Q[:, 2]) / (ZB - Q[:, 2])
                x = Q[:, 0] + a * (x_s - Q[:, 0])
                y = Q[:, 1] + a * (y_s - Q[:, 1])
                vis += 1 - (smooth(LAMP_BOX[0] + 0.15, LAMP_BOX[0] - 0.15, np.abs(x)) * smooth(LAMP_BOX[1], LAMP_BOX[1] + 0.1, y) * smooth(LAMP_BOX[2] + 0.2, LAMP_BOX[2] - 0.2, y))
            E[near] *= vis / sx.size
        day = alb * E

        # The ceiling's strip, lit, and the hall lit by it.
        Vs = np.array([[STRIP[0], HY - 0.01, STRIP[2]], [STRIP[1], HY - 0.01, STRIP[2]], [STRIP[1], HY - 0.01, STRIP[3]], [STRIP[0], HY - 0.01, STRIP[3]]])
        Eh = np.clip(-form_factor(P, n, Vs), 0, None) * (sid != 1)
        house = alb * Eh
        lamp_strip = (sid == 1) & (P[:, 0] > STRIP[0]) & (P[:, 0] < STRIP[1]) & (P[:, 2] > STRIP[2]) & (P[:, 2] < STRIP[3])

        # The base's color: a row of lights across its glass, strongest in front, the stage's
        # edge shading the floor right under it; a little of it everywhere, off the walls.
        Ec = np.zeros(N)
        for xb in np.linspace(-BASE_HALF, BASE_HALF, 9):
            L = np.array([xb, BASE_Y, LFRONT]) - P
            r2 = (L * L).sum(1)
            Ld = L / np.sqrt(r2)[:, None]
            cos = np.clip((Ld * n).sum(1), 0, None)
            facing = np.where(P[:, 2] < LFRONT, 1.0, 0.3)
            hidden = np.ones(N)
            fr = (P[:, 2] < PZ0) & (P[:, 1] < PH)
            h = P[fr, 1] + (BASE_Y - P[fr, 1]) * (PZ0 - P[fr, 2]) / (LFRONT - P[fr, 2])
            w = smooth(PX + 0.6, PX - 0.3, np.abs(P[fr, 0]))
            hidden[fr] = 1 - w * (1 - smooth(PH - 0.1, PH + 0.1, h))
            Ec += cos * facing * hidden / (r2 + 1.2) / 9
        color = alb * (Ec + 0.012)

        # The head's sunlight: its round glass facing you, an area light; only what's in front of
        # it sees it, the stage's edge shading the floor at its foot.
        ang = np.linspace(0, 2 * np.pi, 20, endpoint=False)
        Vd = np.stack([HEAD[0] + HEAD[2] * np.cos(ang), HEAD[1] + HEAD[2] * np.sin(ang), np.full(20, LFRONT)], 1)
        Es = np.abs(form_factor(P, n, Vd))
        ahead = P[:, 2] < LFRONT - 0.02
        facing = np.zeros(N)
        L = np.array([HEAD[0], HEAD[1], LFRONT]) - P
        facing[ahead] = np.clip(((L / np.linalg.norm(L, axis=1, keepdims=True)) * n).sum(1)[ahead], 0, None) > 0
        Es *= ahead * facing
        yc = stage_clip(P, LFRONT, -1e9)
        hcut = np.clip((yc - HEAD[1]) / HEAD[2], -1, 1)
        frac = (np.arccos(hcut) - hcut * np.sqrt(1 - hcut * hcut)) / np.pi
        Es *= np.where(yc > -1e8, frac, 1)
        sun = alb * (Es + 0.004)

        # The floor's and the stage's gloss: each light mirrored in them, blurred with distance.
        gl = (sid == 0) | (sid == 5)
        if gl.any():
            Q = P[gl]
            rd = d[gl].copy()
            rd[:, 1] *= -1
            rd /= np.linalg.norm(rd, axis=1, keepdims=True)
            fres = 0.04 + 0.96 * (1 - rd[:, 1]) ** 5
            tex = alb[gl] / 0.36
            k = fres * (0.55 + 0.45 * np.clip(tex, 0, 2))
            def blocked_by_stage(zl):
                a = Q[:, 2] < PZ0
                h = Q[:, 1] + rd[:, 1] * (PZ0 - Q[:, 2]) / rd[:, 2]
                return np.where(a & (Q[:, 1] < PH), smooth(PH + 0.05, PH - 0.05, h) * smooth(PX + 0.3, PX - 0.3, np.abs(Q[:, 0] + rd[:, 0] * (PZ0 - Q[:, 2]) / rd[:, 2])), 0)
            def at_plane_z(z):
                tt = (z - Q[:, 2]) / rd[:, 2]
                return Q + rd * tt[:, None], tt
            X, tt = at_plane_z(ZB)
            s = 0.13 * tt + 0.2
            cov = soft((X[:, 0] - OPEN[0]) / s) * soft((OPEN[1] - X[:, 0]) / s) * soft((X[:, 1] - OPEN[2]) / s) * soft((OPEN[3] - X[:, 1]) / s)
            Xl, _ = at_plane_z(LZ)
            behind = Q[:, 2] < LZ
            lamp_hides = behind * 0.7 * smooth(LAMP_BOX[0] + 0.6, LAMP_BOX[0] - 0.4, np.abs(Xl[:, 0])) * smooth(LAMP_BOX[2] + 0.4, LAMP_BOX[2] - 0.4, Xl[:, 1])
            sp = np.zeros(N)
            sp[gl] = k * cov * (1 - blocked_by_stage(ZB)) * (1 - lamp_hides) * 0.32
            spec["day"].reshape(-1)[r0 * Wn: r0 * Wn + N] = sp
            X, tt = at_plane_z(LFRONT)
            s = 0.16 * np.abs(tt) + 0.1
            dist = np.hypot(X[:, 0] - HEAD[0], X[:, 1] - HEAD[1])
            sp = np.zeros(N)
            sp[gl] = k * soft((HEAD[2] - dist) / s) * (Q[:, 2] < LFRONT) * (1 - blocked_by_stage(LFRONT)) * 0.45
            spec["sun"].reshape(-1)[r0 * Wn: r0 * Wn + N] = sp
            sbx = BASE_HALF + 0.15
            sp = np.zeros(N)
            sp[gl] = k * soft((sbx - np.abs(X[:, 0])) / s) * soft((X[:, 1] - (BASE_Y - 0.28)) / s) * soft(((BASE_Y + 0.28) - X[:, 1]) / s) * (Q[:, 2] < LFRONT) * (1 - blocked_by_stage(LFRONT)) * 0.9
            spec["color"].reshape(-1)[r0 * Wn: r0 * Wn + N] = sp
            tt = (HY - Q[:, 1]) / np.maximum(rd[:, 1], 1e-4)
            X = Q + rd * tt[:, None]
            s = 0.05 * tt + 0.02
            cov = soft((X[:, 0] - STRIP[0]) / s) * soft((STRIP[1] - X[:, 0]) / s) * soft((X[:, 2] - STRIP[2]) / s) * soft((STRIP[3] - X[:, 2]) / s)
            sp = np.zeros(N)
            sp[gl] = k * cov * 0.5
            spec["house"].reshape(-1)[r0 * Wn: r0 * Wn + N] = sp

        sl = slice(r0, r0 + shape[0])
        maps["day"][sl] = day.reshape(shape)
        maps["house"][sl] = (house + lamp_strip * 1e3).reshape(shape)
        maps["color"][sl] = color.reshape(shape)
        maps["sun"][sl] = sun.reshape(shape)
        print(f"rows {r0}-{r0 + shape[0]} of {Hn}", end="\r", flush=True)
    print()
    return maps, spec


# How bright each light reads at its strongest: the light falling where it falls brightest
# (the 99.7th percentile of the hall, not the lights themselves) comes to `peak` on a curve
# that holds its highlights.
EXPOSE = {"day": 2.2, "house": 1.4, "color": 2.0, "sun": 1.4}


def main():
    os.makedirs(OUT, exist_ok=True)
    maps, spec = render()
    for k, m in maps.items():
        lit = m[m < 1e2]
        ref = np.percentile(lit[lit > 0], 99.7)
        x = np.where(m >= 1e2, 6.0, m / ref * EXPOSE[k] * (HOUSE_SPILL if k == "house" else 1)) + spec[k] * 3.0
        a = 1 - np.exp(-x)
        a = a.reshape(H, SS, W, SS).mean((1, 3))
        img = np.zeros((H, W, 4), np.uint8)
        img[..., :3] = 255
        img[..., 3] = np.round(a * 255).astype(np.uint8)
        path = os.path.join(OUT, f"hall-{k}.webp")
        Image.fromarray(img, "RGBA").save(path, "WEBP", quality=80, alpha_quality=78, method=6)
        print(path, os.path.getsize(path) // 1024, "KB")
    # Where lamp.css sets things on this picture, in its own percent.
    to_v = lambda y, z: H / 2 - (y - CAM[1]) / z * FOC
    to_u = lambda x, z: W / 2 + x / z * FOC
    print(json.dumps({
        "aspect": f"{W} / {H}",
        "opening": {"left": round(to_u(OPEN[0], ZB) / W * 100, 3), "top": round(to_v(OPEN[3], ZB) / H * 100, 3),
                    "width": round((to_u(OPEN[1], ZB) - to_u(OPEN[0], ZB)) / W * 100, 3),
                    "height": round((to_v(OPEN[2], ZB) - to_v(OPEN[3], ZB)) / H * 100, 3)},
        "lamp": {"lh": round(LH_PX / H * 100, 3), "foot": round(FOOT_V / H * 100, 3), "x": 50},
    }, indent=1))


if __name__ == "__main__":
    main()
