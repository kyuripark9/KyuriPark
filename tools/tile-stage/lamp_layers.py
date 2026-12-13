"""Light Life's lamp as layers, for the lamp beside the app on its project page (README.md here).

    python3 tools/tile-stage/lamp_layers.py          # assets/prototypes/light-life/lamp/*.webp

Since 2026-12-11 (the user's ask: the product on the left in a day going by, the app on the
right, both changing together as the app is set, so it reads as one connected product). The
lamp is its own 2024 render, as lamp.py uses it (`linked_1.252.avi`, the front view): frame 172
both lights on, frame 60 the base's light off. The render never turns the head's light off, so
its unlit head is drawn here from the render's own tones: the tube's inside the darkest gray of
its face, the glass a frosted gray, lit from above. The page puts the layers back together
(lamp.css): the lamp unlit, dimmed by the daylight round it; the head lit over it as strong as
the app's sunlight; the base's light in the app's color, as strong as its color light, and its
white-hot middle; the floor's shadow and the base's light on the floor.

All layers share one box of the render, x 250 to 1250 and y 20 to 844 (1000 x 824):
    off.webp          the lamp, both lights off (RGBA)
    head.webp         its head, lit (RGBA)
    base.webp         where the base's light is, and how strong (a white mask)
    core.webp         its white-hot middle (a white mask)
    floor-light.webp  the base's light on the floor (a white mask)
    shadow.webp       the floor's shadow (gray, to multiply; white where there is none)
and clouds.webp, the clouds of lamp.py's sky photo (a white mask, 720 x 1000), for the sky the
page painted in the day's colors (no longer used since that evening, nor kept in the site: the
lamp stands alone on the app's head's frame's colors).

Needs what lamp.py needs (numpy, Pillow, scipy, an ffmpeg, the render at LAMP_AVI).
"""
import os
import subprocess
import sys
import tempfile
import shutil

import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
import lamp  # noqa: E402
from make import find_ffmpeg  # noqa: E402

OUT = os.path.join(ROOT, "assets/prototypes/light-life/lamp")
LIT, BASE_OFF = 172, 60
X0, Y0, X1, Y1 = 250, 20, 1250, 844           # the layers' box in the render
DISC = (750, 352, 197)                       # the head's round glass: middle and radius
HEAD_BOT = 566                               # the head's foot (the base's top is 568)
FLUTE, GROOVE = 18.0, 583.0                  # the base's ribbed glass: its flutes' pitch, and a
                                             # groove between two (the darkest rows unlit)


def flutes(yy):
    """Where each row is across its flute, 0 at the groove above it to 1 at the one below."""
    return np.mod((yy - GROOVE) / FLUTE, 1.0)


def bump(x, at, w):
    return np.exp(-((x - at) / w) ** 2)


K = 2                                        # the layers drawn at twice the render's size
RIM = 2.0                                    # the dark rim round head and base, px of the render
DEEP = 3.2                                   # the render's tones taken from this far inside


def rrect_sdf(x, y, p):
    """How far outside a rounded rectangle (middle cx cy, half sizes hx hy, corners r) each
    point is (negative inside)."""
    cx, cy, hx, hy, r = p
    qx = np.abs(x - cx) - (hx - r)
    qy = np.abs(y - cy) - (hy - r)
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r


def edge_points(alpha, part):
    """Where the render's outline crosses half, along rows and columns, for the head (above the
    seam) or the base (below it)."""
    pts = []
    rows = range(108, 560) if part == "head" else range(580, 737)
    for y in rows:
        r = alpha[y]
        idx = np.where(r > 0.5)[0]
        if len(idx) < 2:
            continue
        i, j = idx[0], idx[-1]
        pts.append((i - 1 + (0.5 - r[i - 1]) / (r[i] - r[i - 1]), y))
        pts.append((j + (r[j] - 0.5) / (r[j] - r[j + 1]), y))
    for x in range(515, 985):
        c = alpha[:, x]
        idx = np.where(c > 0.5)[0]
        if not len(idx):
            continue
        runs = np.split(idx, np.where(np.diff(idx) > 1)[0] + 1)
        cross = []
        for rr in runs:
            i, j = rr[0], rr[-1]
            cross.append((i - 1 + (0.5 - c[i - 1]) / (c[i] - c[i - 1]), j + (c[j] - 0.5) / (c[j] - c[j + 1])))
        if part == "head":
            pts.append((x, cross[0][0]))
            if len(cross) > 1:
                pts.append((x, cross[0][1]))
        else:
            pts.append((x, cross[-1][1]))
            if len(cross) > 1:
                pts.append((x, cross[-1][0]))
    return np.array(pts, np.float64)


def fit_rrect(pts, p0):
    from scipy.optimize import least_squares
    res = least_squares(lambda p: rrect_sdf(pts[:, 0], pts[:, 1], p), p0, loss="soft_l1", f_scale=0.5)
    return res.x


def save_rgba(a, path):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(path, "WEBP", quality=88, method=6)


def save_mask(m, path):
    m = np.clip(m, 0, 1)
    a = np.dstack([np.full(m.shape, 255.0)] * 3 + [m * 255])
    save_rgba(a, path)


def main():
    os.makedirs(OUT, exist_ok=True)
    ff = find_ffmpeg()
    tmp = tempfile.mkdtemp(prefix="lamp-layers-")
    try:
        subprocess.run([ff, "-loglevel", "error", "-i", lamp.AVI, os.path.join(tmp, "%04d.png")], check=True)
        pill = lamp.pill(tmp)
        alpha, lit = lamp.key(lamp.load(tmp, LIT), pill)
        _, off = lamp.key(lamp.load(tmp, BASE_OFF), pill)
    finally:
        shutil.rmtree(tmp)

    H, W = alpha.shape
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    head = (yy < HEAD_BOT) & (alpha > 0)
    base = (yy >= HEAD_BOT) & (alpha > 0)
    L = lamp.lum(lit)

    # The unlit head. Its face (inside the dark outline): the tube's inside the darkest gray the
    # face shows, a little lighter at the top, where the studio's light falls, and darker into
    # its corners, away from the glass; the glass a frosted gray, lighter in the middle and at the
    # top, a soft shade at its rim where it sits in the tube.
    face = head & (L > 85)
    g = np.percentile(lit[face], 3, axis=0)
    cx, cy, r = DISC
    d = np.hypot(xx - cx, yy - cy) / r
    shade = (1.12 - 0.22 * np.clip((yy - 108) / 460, 0, 1)) * (1 - 0.16 * np.clip((d - 1.02) / 0.4, 0, 1))
    tube = g * shade[..., None]
    glass = (182 - 26 * d ** 2 + 10 * np.clip((cy - yy) / r, -1, 1))[..., None] * np.array([.985, .99, 1.01])
    glass = glass - (34 * np.clip((d - .94) / .06, 0, 1) ** 2)[..., None]
    inside = nd.gaussian_filter((d < 1).astype(np.float32), 1.2)[..., None]
    unlit = tube * (1 - inside) + glass * inside
    unlit = np.where(face[..., None], unlit, lit)

    # Drawn at twice the render's size, its outline as shapes (the user's ask of 2026-12-13, of
    # its edges at 2x: "이렇게 누끼가 잘 안따져 보이거나 픽셀로 깨져 보이는 것들을 수정해줘. 백터
    # 느낌이 나게"; the render is small, the lamp 633 px tall, and was cut out pixel by pixel):
    # the head and the base each a rounded rectangle fitted to the render's outline, their thin
    # dark rim drawn along them, the base's glass set in its frame by the same shape; inside,
    # the render's own tones, sampled smoothly, from far enough in that no edge pixel is in them.
    hp_ = fit_rrect(edge_points(alpha, "head"), (750, 340, 231, 232, 76))
    bp_ = fit_rrect(edge_points(alpha, "base"), (750, 655, 230, 83, 75))
    print("head", np.round(hp_, 2), "base", np.round(bp_, 2))
    sh1, sb1 = rrect_sdf(xx, yy, hp_), rrect_sdf(xx, yy, bp_)
    Yh, Xh = np.mgrid[0:(Y1 - Y0) * K, 0:(X1 - X0) * K].astype(np.float32)
    yr = Y0 + (Yh + 0.5) / K - 0.5
    xr = X0 + (Xh + 0.5) / K - 0.5
    sh, sb = rrect_sdf(xr, yr, hp_), rrect_sdf(xr, yr, bp_)
    ah = np.clip(0.5 - sh * K, 0, 1)
    ab = np.clip(0.5 - sb * K, 0, 1)
    rim_h = np.clip(0.5 + (RIM + sh) * K, 0, 1)[..., None]
    rim_b = np.clip(0.5 + (RIM + sb) * K, 0, 1)[..., None]
    band = ((sh1 > -1.8) & (sh1 < -0.6)) | ((sb1 > -1.8) & (sb1 < -0.6))
    rim_off = np.median(off[band], axis=0)
    rim_lit = np.median(lit[band], axis=0)

    def sample(img, deep, order=3):
        _, (iy, ix) = nd.distance_transform_edt(~deep, return_indices=True)
        full = img[iy, ix]
        if full.ndim == 2:
            return nd.map_coordinates(full, [yr, xr], order=order, mode="nearest")
        return np.dstack([nd.map_coordinates(full[..., c], [yr, xr], order=order, mode="nearest")
                          for c in range(full.shape[-1])])

    deep_h = (sh1 < -DEEP) & (yy < HEAD_BOT)
    deep_b = (sb1 < -DEEP) & (sh1 > 0)
    din1 = -sb1
    din = -sb

    # The base's glass, unlit, as ribbed glass is (the user's ask of 2026-12-13, of the base: "하단
    # 조명 부분, 재질과 형태 등을 좀 더 자연스럽고 현실적으로"; the render's ribs are soft stripes,
    # flat): each flute a round lens, the room's light a fine bright line high on it and a soft
    # sheen round that, darker to its foot, a fine dark groove between two; the glass's own smoke
    # the render's (its tone and color, the flutes taken out); set back in its frame, so the frame
    # shades its edge, most along its top; and the room a little brighter in its top.
    gm = (din1 >= 5).astype(np.float32)
    smoke1 = nd.gaussian_filter(off * gm[..., None], (9, 9, 0)) / np.maximum(nd.gaussian_filter(gm, 9), 1e-3)[..., None]
    smoke = sample(smoke1, din1 >= 5, order=1)
    ph = flutes(yr)
    # (half as round since the next ask: "굴곡진 걸 덜하게 해줘")
    groove = bump(ph, 0, 0.045) + bump(ph, 1, 0.045)
    prof = (0.8 + 0.2 * bump(ph, 0.36, 0.25) - 0.14 * np.clip((ph - 0.55) / 0.4, 0, 1) - 0.3 * groove)
    spec = bump(ph, 0.3, 0.045)
    top = bp_[1] - bp_[3] + 5
    bot = bp_[1] + bp_[3] - 5
    v = np.clip((yr - top) / (bot - top), 0, 1)
    across = np.clip(1 - ((xr - 750) / 260) ** 2, 0, 1)
    room = 1 + 0.22 * (1 - v) ** 2 * (0.5 + 0.5 * across)
    shade = (1 - 0.5 * np.exp(-np.maximum(din - 5, 0) / 4)) * (1 - 0.35 * np.exp(-np.maximum(yr - top, 0) / 7))
    glass = smoke * (prof * room * shade)[..., None] + (24 * spec * (0.35 + 0.65 * across) * shade)[..., None]
    glass_in = np.clip((din - 5) * K + 0.5, 0, 1)

    head_off = sample(unlit, deep_h)
    head_lit = sample(lit, deep_h)
    base_off = sample(off, deep_b)
    base_off = base_off * (1 - glass_in[..., None]) + glass * glass_in[..., None]
    head_off = head_off * (1 - rim_h) + rim_off * rim_h
    head_lit = head_lit * (1 - rim_h) + rim_lit * rim_h
    base_off = base_off * (1 - rim_b) + rim_off * rim_b
    A = ah + ab * (1 - ah)
    rgb = (head_off * ah[..., None] + base_off * (ab * (1 - ah))[..., None]) / np.maximum(A, 1e-4)[..., None]
    rgba = lambda c, a: np.dstack([c, a * 255])
    save_rgba(rgba(rgb, A), os.path.join(OUT, "off.webp"))
    save_rgba(rgba(head_lit, ah), os.path.join(OUT, "head.webp"))

    # The base's light: how much the lit frame is over the unlit one, its brightest channel (the
    # render's light is a yellow; the page colors it), and the middle where it goes white.
    # As light through ribbed glass, not a flat shape (the user's ask of 2026-12-13, of the base
    # lit: "빛부분을 좀 더 자연스러운 사실적으로 보이게"; the render's light is clipped white, flat
    # across its waves): softened along the ribs, strongest in its middle and falling off to the
    # waves' tips; its white-hot middle only in the middle. Both only inside the base's rim (at
    # full to its edge, its foot drew a thin line of light under the lamp, "이부분 누끼 이상해").
    gain = np.clip(lit - off, 0, None).max(2)
    gain = np.where(base, gain / np.percentile(gain[base], 99.5), 0)
    gain = nd.gaussian_filter(gain, (0.7, 2.6))
    # through the flutes: each a lens, the light gathered to a bright band in its middle, dimmer
    # to its grooves, a fine dark line at each groove; the frame's ring round it dark
    rib = (0.76 + 0.24 * bump(ph, 0.5, 0.35)) * (1 - 0.3 * groove)
    rib = rib * glass_in + (1 - glass_in)
    fall = 0.5 + 0.5 * np.exp(-(((xr - 750) / 200) ** 2 + ((yr - 640) / 90) ** 2))
    a_in = np.clip((din - RIM) * K + 0.5, 0, 1) * (1 - 0.6 * np.exp(-np.maximum(din - 5, 0) / 3)) * (1 - ah)
    g_hi = np.clip(sample(gain, deep_b), 0, None)
    save_mask(np.clip(g_hi * rib * fall, 0, 1) * a_in, os.path.join(OUT, "base.webp"))
    hot = np.clip((L - 205) / 45, 0, 1) * np.exp(-(((xx - 750) / 120) ** 2 + ((yy - 628) / 48) ** 2))
    hot = nd.gaussian_filter(np.where(base, hot, 0), (0.7, 2.6))
    hot_hi = np.clip(sample(hot, deep_b), 0, None) * (glass_in * (0.7 + 0.3 * bump(ph, 0.5, 0.35)) + (1 - glass_in))
    save_mask(hot_hi * a_in, os.path.join(OUT, "core.webp"))

    # The floor: its shadow, the studio floor against the studio's unlit gray in the frame with
    # the base dark, as lamp.py lays it on the sky; and the base's light on it. Round the lamp's
    # fitted outline, a pixel out from it, so no edge of the cutout is in them.
    shape1 = np.clip(0.5 - (np.minimum(sh1, sb1) - 1.5), 0, 1)
    around = lamp.FLOOR * (1 - shape1)
    ratio = np.clip(lamp.lum(off) / lamp.STUDIO, 0, 1)
    shadow = 1 - (1 - ratio ** 2.6) * around
    shadow = nd.gaussian_filter(shadow, 2.5)
    box = (slice(Y0, Y1), slice(X0, X1))
    save_rgba(rgba(np.dstack([shadow * 255] * 3), np.ones_like(shadow))[box], os.path.join(OUT, "shadow.webp"))
    spill = nd.gaussian_filter(np.clip(lit - off, 0, None).max(2) * around, 4)
    save_mask((spill / spill.max())[box], os.path.join(OUT, "floor-light.webp"))

    # The sky's clouds, by lightness, as lamp.py's tint_sky finds them, half size.
    sky = np.asarray(Image.open(lamp.SKY).convert("RGB")).astype(np.float32)
    s = sky.mean(2)
    lo, hi = np.percentile(s, 20), np.percentile(s, 92)
    m = np.clip((s - lo) / (hi - lo), 0, 1) ** 1.6
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((720, 1000), Image.LANCZOS)) / 255
    save_mask(m, os.path.join(OUT, "clouds.webp"))
    for f in sorted(os.listdir(OUT)):
        print(os.path.join(OUT, f), os.path.getsize(os.path.join(OUT, f)) // 1024, "KB")


if __name__ == "__main__":
    main()
