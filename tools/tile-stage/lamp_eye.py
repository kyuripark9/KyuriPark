"""Light Life's lamp at eye level, as layers, for the lamp beside the app on its project page.

    python3 tools/tile-stage/lamp_eye.py                 # assets/prototypes/light-life/lamp/eye/*
    python3 tools/tile-stage/lamp_eye.py --debug=DIR     # and a look at the regions, DIR/debug.png

Since 2026-12-13 (the user's ask, with their render A-1.250.png: "이 이미지로 바꿔줘. 바닥에
반사되는 부분이 끊기지 않게"). The render: the lamp from the front left, the camera at its table's
height, on a white table in a white studio (the wall a flat 235, every pixel of it), both its
lights on. Its table's top shows only as a strip 15 px tall, the table's front edge cutting the
lamp's reflection off just under its foot. Here the floor goes on past that edge to the bottom of
the frame and the lamp's reflection in it with it, made from the render itself: the lamp mirrored
about its foot, softer and fainter the further from it, as on a satin table top. The A-1.247
three-quarter view (lamp_angle.py, lamp/angle/) the page had the day before.

The page lights the lamp as the app sets it, on the app's head's frame's colors, so this makes:
    body.webp       the whole box as a share of the studio's light, to MULTIPLY the page's ground
                    by: white where the wall is, the lamp unlit (its face's glass and its base's
                    window drawn unlit, from the render's own tones), and below the lamp's foot
                    the floor's part: its shadow at the foot and the lamp's reflection, unlit
                    (the floor's own tone is the page's, lamp.css .floor). Nothing is cut out:
                    the lamp's edge is the render's, so it meets the ground as it met the wall
    key.webp        the lamp unlit as the studio lit it, inside its outline, on black (to ADD a
                    little of, so the chrome reads on a dark ground)
    face.webp       the head's open face lit: the glass and the inside of the tube (RGBA)
    face-refl.webp  that face's reflection in the floor (RGBA)
    glow.webp       where the base's light is in its window, and how strong (a white mask; the
                    page colors it), the render's ribs and waves in it
    core.webp       its white-hot middle (a white mask)
    spill.webp      the base's light on the floor: its pool at the foot and its reflection (a
                    white mask)
    bloom.webp      the glass alone, its round, where its light blooms from (a white mask)
    occl.webp       how much of the page's ground's sun glow the lamp hides (a white mask): all
                    of it inside the lamp, the render's own edge coverage at its edge, and less
                    just inside the edge, the glow wrapping round it as a backlight does
All share one box, BOX below, of the render carried on below its bottom. The page puts them
back together (lamp.css).
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.interpolate import UnivariateSpline

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SRC = os.environ.get("LAMP_STILL", os.path.expanduser(
    "~/Documents/Portfolio/Sejong/light life/Image/A-1.250.png"))
OUT = os.path.join(ROOT, "assets/prototypes/light-life/lamp/eye")
BOX = (720, 300, 1380, 1300)         # x0, y0, x1, y1: the render's x and y, carried on below 1125
WALL = 235.0
GLASS = (990.0, 594.0, 80.0, 131.0)  # the head's round glass: its middle and radii, fitted to the
                                     # left of its round (its right goes behind the tube's side)
TABLE = 874                          # the table top's first row, its back edge: the floor's horizon
# The floor's reflection: how much of the lamp it gives back, at the foot, and how that fades
# (px of the render) and blurs (px, at the foot and for each px from it).
K_BODY, K_FACE, K_LIGHT = 0.42, 0.34, 0.62
FADE = 150.0
BLUR0, BLUR1 = 1.2, 0.07
FLOOR0 = 226 / 255                   # the floor's tone at its back edge (lamp.css .floor)


def lum(a):
    return a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722


def save(a, path, mode):
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    assert im.mode == mode
    im.save(path, "WEBP", quality=90, method=6)


def save_mask(m, path):
    m = np.clip(m, 0, 1)
    save(np.dstack([np.full(m.shape, 255.0)] * 3 + [m * 255]), path, "RGBA")


def biggest(m):
    lab, n = nd.label(m)
    if n == 0:
        return m
    sizes = nd.sum(m, lab, range(1, n + 1))
    return lab == (1 + int(np.argmax(sizes)))


def hull(m):
    from scipy.spatial import ConvexHull
    from PIL import ImageDraw
    ys, xs = np.nonzero(m)
    pts = np.stack([xs, ys], 1).astype(np.float64)
    hv = ConvexHull(pts).vertices
    im = Image.new("L", (m.shape[1], m.shape[0]), 0)
    ImageDraw.Draw(im).polygon([tuple(pts[i]) for i in hv], fill=255)
    return (np.asarray(im) > 127) | m


def main():
    debug = next((x.split("=", 1)[1] for x in sys.argv if x.startswith("--debug=")), None)
    a = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float32)
    H, W, _ = a.shape
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    L = lum(a)
    yel = (a[..., 0] + a[..., 1]) / 2 - a[..., 2]          # the base's light is a yellow

    # The lamp above the table: every pixel that isn't the wall's 235.
    up = biggest((np.abs(a - WALL).max(-1) > 0.5) & (yy < TABLE))

    # Its foot: where it stands on the table, the row under its base's dark bottom edge, in each
    # column along the flat of its bottom, a smooth line through them, carried on to its ends
    # (the round ends of the base curve up off the table; the floor under them is the same).
    cols, feet = [], []
    for x in range(880, 1240):
        dark = np.where(L[866:886, x] < 125)[0]
        if len(dark):
            cols.append(x)
            feet.append(866 + dark[-1] + 1.0)
    cols, feet = np.array(cols, np.float64), np.array(feet, np.float64)
    keep = np.abs(feet - nd.median_filter(feet, 31)) < 1.5
    fit = np.polyfit(cols[keep], feet[keep], 2)
    axis = np.polyval(fit, np.arange(W)).astype(np.float32)          # the mirror's line, per column

    # The lamp below the table's back edge, down to its foot: its dark bottom, in the columns it
    # comes down through.
    through = up[TABLE - 1]
    low = (yy >= TABLE) & (yy < axis[None, :]) & through[None, :] & (L < 200)
    lamp = nd.binary_fill_holes(up | low)

    # How much of each edge pixel is lamp (the rest the wall's 235): its color as a share of the
    # way from the wall's to the lamp's nearest inside color.
    inner = nd.binary_erosion(lamp, iterations=2)
    _, (iy, ix) = nd.distance_transform_edt(~inner, return_indices=True)
    c = a[iy, ix] - WALL
    p = a - WALL
    cc = (c * c).sum(-1)
    est = np.clip((p * c).sum(-1) / np.maximum(cc, 1e-3), 0, 1)
    est = np.where(cc > 3 * 15 ** 2, est, 1.0)
    alpha = np.where(inner, 1.0, np.where(lamp, est, 0.0)).astype(np.float32)

    # The head's open face: what the dark rim round the opening encloses, from its glass.
    rimline = nd.binary_dilation(L < 110, iterations=1)    # (a median took its 1 px stretches)
    disc0 = biggest((L > 252) & lamp & (yy < 760))
    sy, sx = [int(round(v)) for v in nd.center_of_mass(disc0)]
    lab, _ = nd.label(lamp & ~rimline)
    face = lab == lab[sy, sx]
    fx = np.where(face.any(0))[0]
    fy = np.where(face.any(1))[0]
    assert fx[-1] < 1150 and fy[-1] < 790, f"the face's fill leaked, to x {fx[-1]} y {fy[-1]}"
    # (the inside of the tube in its own shadow at the bottom is as dark as the rim, and stays
    # out of the fill: the opening is convex, so its hull)
    face = hull(face)
    face = nd.binary_dilation(face, iterations=2) & lamp

    # The base's window: the whole front of the base, from its left end to the dark rim down its
    # right side, and from the base's top rim, under the face's own rim and the bright gap
    # between head and base, to its foot (its ribs as dark as the rim, a fill can't find it).
    def smooth(xs, vs, s_=2.0):
        xs, vs = np.asarray(xs, np.float64), np.asarray(vs, np.float64)
        ok = np.abs(vs - nd.median_filter(vs, 21)) < 3
        for _ in range(3):
            sp = UnivariateSpline(xs[ok], vs[ok], s=ok.sum() * s_)
            ok &= np.abs(sp(xs) - vs) < 4
        return sp
    fbot = np.array([np.where(face[:, x])[0][-1] if face[:, x].any() else 0 for x in range(W)])
    tx, tv = [], []
    for x in range(840, 1110):
        r0 = fbot[x] + 1
        dark = np.where(L[r0:r0 + 18, x] < 110)[0]
        tx.append(x)
        tv.append(r0 + (dark[-1] + 1 if len(dark) else 0))
    top_sp = smooth(tx, tv)
    ry, rv = [], []
    for y in range(765, int(axis[1100]) - 3):
        hit = np.where(yel[y, 1060:1140] > 10)[0]      # the window's last warm pixel (its ribs
        if len(hit):                                    # dark, the shell past the rim neutral)
            ry.append(y)
            rv.append(1060 + hit[-1] + 1)
    right_sp = smooth(ry, rv)
    topx = np.full(W, 1e9, np.float32)
    topx[820:1130] = top_sp(np.arange(820, 1130))
    rightx = np.full(H, -1.0, np.float32)
    rightx[740:H] = right_sp(np.arange(740, H))
    window = lamp & (yy >= topx[None, :]) & (xx < rightx[:, None]) & ~face

    # The studio's light on the lamp, unlit: the face's glass a frosted gray, the inside of the
    # tube dimmed; the window smoked ribbed glass, darker to its foot, its ribs the render's.
    disc = nd.gaussian_filter(((L > 248) & face).astype(np.float32), 2.0)
    unlit_face = a * 0.6
    unlit_face = unlit_face * (1 - disc[..., None]) + (WALL * 0.68 * (1.04 - 0.1 * np.clip(
        (yy - 480) / 300, 0, 1)))[..., None] * np.array([0.99, 0.995, 1.01]) * disc[..., None]
    top = np.full(W, np.nan)
    bot = np.full(W, np.nan)
    for x in np.where(window.any(0))[0]:
        ys = np.where(window[:, x])[0]
        top[x], bot[x] = ys[0], ys[-1]
    v = np.nan_to_num(np.clip((yy - top[None, :]) / np.maximum(bot - top, 1)[None, :], 0, 1))
    # (the ribs run level across it, so by row: their mean over its left end, the render's
    # light there a glow behind them, not waves)
    hp = L - nd.gaussian_filter1d(L, 4, axis=0)
    wx = np.where(window.any(0))[0]
    band = window[:, wx[0] + 12:wx[0] + 60]
    rib_row = np.where(band.sum(1) > 8,
                       (hp[:, wx[0] + 12:wx[0] + 60] * band).sum(1) / np.maximum(band.sum(1), 1), 0)
    rib = np.broadcast_to(rib_row[:, None], L.shape)
    unlit_win = (50 - 18 * v + 0.9 * np.clip(rib, -30, 30))[..., None] * np.array([1.0, 0.99, 0.97])
    # The render's base light is a yellow; on the chrome near the window it would stay yellow
    # whatever the app's color: taken to gray.
    ws = nd.gaussian_filter(window.astype(np.float32), 1.5)
    warmth = (np.clip(yel / 20, 0, 1) * (1 - ws))[..., None]
    a_n = a * (1 - warmth) + lum(a)[..., None] * warmth

    inside = nd.binary_erosion(lamp, iterations=2)
    wf = nd.gaussian_filter((face & inside).astype(np.float32), 1.0)[..., None]
    ww = nd.gaussian_filter((window & inside).astype(np.float32), 1.0)[..., None]
    unlit = a_n * (1 - wf - ww) + unlit_face * wf + unlit_win * ww
    ratio = np.clip(unlit / WALL, 0, 1)

    # --- The render carried on below its bottom, to the box's: the floor from the table's back
    # edge down, the lamp only above its foot.
    H2 = BOX[3]
    Y2 = np.arange(H2, dtype=np.float32)[:, None]

    def grow(m, fill):
        out = np.full((H2,) + m.shape[1:], fill, np.float32)
        out[:H] = m
        return out
    lamp2 = grow(lamp, 0) > 0.5
    floor = (Y2 >= TABLE) & ~lamp2
    above = ~floor                                         # the wall and the lamp
    r2 = np.where(above[..., None], grow(ratio, 1), 1.0)

    # The floor mirrors what stands on it about the line it stands on: the image extended
    # symmetrically about the foot (above it, the lamp itself, so a blur at the foot mixes lamp
    # and reflection alike), blurred more the further from the foot, faded.
    d = Y2 - axis[None, :]                                  # px below the foot

    def mirrored(img, fill):
        src = np.where(d > 0, 2 * axis[None, :] - Y2, Y2)
        src = np.clip(src, 0, H2 - 1)
        cols_ = np.broadcast_to(np.arange(W, dtype=np.float32)[None, :], src.shape)
        if img.ndim == 2:
            return nd.map_coordinates(img, [src, cols_], order=1, mode="nearest", cval=fill)
        return np.dstack([nd.map_coordinates(img[..., k], [src, cols_], order=1, mode="nearest")
                          for k in range(img.shape[-1])])

    sig = np.clip(BLUR0 + BLUR1 * np.maximum(d, 0), BLUR0, None)
    levels = np.array([1.0, 2.0, 4.0, 8.0, 16.0, 32.0, 64.0])

    def blurred(img):
        t = np.interp(np.log2(sig), np.log2(levels), np.arange(len(levels), dtype=np.float32))
        out = np.zeros_like(img)
        for k, s in enumerate(levels):
            w0 = np.clip(1 - np.abs(t - k), 0, 1)
            if not w0.any():
                continue
            b = nd.gaussian_filter(img, (s, 0.75 * s) + ((0,) if img.ndim == 3 else ()))
            out += b * (w0[..., None] if img.ndim == 3 else w0)
        return out

    fade = np.where(d > 0, np.exp(-np.maximum(d, 0) / FADE), 0).astype(np.float32)
    feather_b = np.clip((H2 - 30 - Y2) / 120, 0, 1)
    fade = fade * feather_b

    refl = blurred(mirrored(r2, 1.0))
    body_floor = 1 - K_BODY * fade[..., None] * (1 - refl)

    # Its shadow at the foot: dark right under its base where it touches, and a little round it.
    touch = lamp[int(axis[1050]) - 2].astype(np.float32)
    touch_n = nd.gaussian_filter1d(touch, 4)
    touch_w = nd.gaussian_filter1d(touch, 28)
    dd = np.abs(d)
    ao = 1 - 0.5 * touch_n[None, :] * np.exp(-dd / 2.5) - 0.16 * touch_w[None, :] * np.exp(-dd / 16)
    body = np.where(floor[..., None], body_floor * ao[..., None], r2)
    # the lamp's foot, below the floor's back edge, is under the page's floor tone too: undone
    body = np.where((lamp2 & (Y2 >= TABLE))[..., None], np.clip(body / FLOOR0, 0, 1), body)

    # The lights.
    sel = window
    glow = np.where(sel, np.clip(yel / np.percentile(yel[sel], 99.5), 0, 1), 0) * ww[..., 0]
    core = np.where(sel, np.clip((L - 205) / 45, 0, 1), 0) * ww[..., 0]
    glow2, core2 = grow(glow, 0), grow(core, 0)
    lit = np.maximum(glow2, core2)
    lit_r = blurred(mirrored(np.where(above, lit, 0), 0.0)) * fade
    # its pool on the floor at the foot, as wide as the window's light, thin as the floor is seen
    # nearly edge on
    across = nd.gaussian_filter1d(glow.max(0), 10)
    across = across / max(across.max(), 1e-3)
    pool = across[None, :] * (0.8 * np.exp(-np.maximum(d, 0) / 4) + 0.22 * np.exp(-np.maximum(d, 0) / 40))
    spill = np.where(floor, np.clip(K_LIGHT * lit_r / 0.6 + pool, 0, 1), 0)

    fa = grow(wf[..., 0], 0)
    face_rgb = grow(a, 0)
    prem = mirrored(np.where(above[..., None], face_rgb * fa[..., None], 0), 0.0)
    am = mirrored(np.where(above, fa, 0), 0.0)
    prem_b, am_b = blurred(prem), blurred(am)
    refl_rgb = prem_b / np.maximum(am_b, 1e-3)[..., None]
    refl_a = np.where(floor, K_FACE * fade * am_b, 0)

    # The glass, where the head's light blooms from: its round, where it is white (the inside of
    # the tube round it is as white in the render, lit by it, but it isn't the light; a bloom from
    # it too washed the rim of the opening out, 2026-12-13).
    gx_, gy_, grx, gry = GLASS
    e = np.sqrt(((xx - gx_) / grx) ** 2 + ((yy - gy_) / gry) ** 2)
    glass = np.clip((1.02 - e) / 0.04, 0, 1) * np.clip((L - 238) / 12, 0, 1) * face

    # The sun's glow hidden by the lamp: its coverage, less just inside its edge.
    wrap = np.clip(nd.gaussian_filter(1 - alpha, 2.5) * 1.6, 0, 1)
    occl = alpha * (1 - 0.5 * wrap)
    occl = grow(occl, 0)

    key = grow(unlit * nd.gaussian_filter(nd.binary_erosion(lamp, iterations=2).astype(np.float32), 1.0)[..., None], 0)

    # The box, its edges feathered to nothing for the body (white) and the lights.
    x0, y0, x1, y1 = BOX
    box = (slice(y0, y1), slice(x0, x1))
    by, bx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    feather = np.clip(np.minimum.reduce([bx - x0, x1 - bx, by - y0, y1 - by]) / 40, 0, 1)
    body_b = 1 - (1 - body[box]) * feather[..., None]

    if debug:
        os.makedirs(debug, exist_ok=True)
        dbg = a.copy()
        dbg[face] = dbg[face] * 0.5 + np.array([60, 120, 255]) * 0.5
        dbg[window] = dbg[window] * 0.5 + np.array([60, 230, 60]) * 0.5
        dbg[lamp & ~face & ~window] = dbg[lamp & ~face & ~window] * 0.6 + np.array([220, 40, 40]) * 0.4
        for x in range(700, 1400):
            yv = int(round(axis[x]))
            if 0 <= yv < H:
                dbg[yv, x] = (255, 0, 255)
        Image.fromarray(np.clip(dbg, 0, 255).astype(np.uint8)).save(os.path.join(debug, "debug.png"))
        # a mock: a mid gray ground, floor .9, both lights on
        g = np.full((H2, W, 3), 120.0)
        g[floor] *= 0.9
        m = g * body
        m = m + 255 * spill[..., None] * 0.5 * np.array([1.0, 0.85, 0.6])
        m = m * (1 - refl_a[..., None]) + refl_rgb * refl_a[..., None]
        Image.fromarray(np.clip(m[box], 0, 255).astype(np.uint8)).save(os.path.join(debug, "mock.png"))

    os.makedirs(OUT, exist_ok=True)
    save(body_b * 255, os.path.join(OUT, "body.webp"), "RGB")
    save(key[box], os.path.join(OUT, "key.webp"), "RGB")
    save(np.dstack([grow(a, 0)[box], fa[box] * 255]), os.path.join(OUT, "face.webp"), "RGBA")
    save(np.dstack([refl_rgb[box], refl_a[box] * feather * 255]), os.path.join(OUT, "face-refl.webp"), "RGBA")
    save_mask(glow2[box], os.path.join(OUT, "glow.webp"))
    save_mask(core2[box], os.path.join(OUT, "core.webp"))
    save_mask(spill[box] * feather, os.path.join(OUT, "spill.webp"))
    save_mask(occl[box], os.path.join(OUT, "occl.webp"))
    save_mask(grow(glass, 0)[box], os.path.join(OUT, "bloom.webp"))
    for f in sorted(os.listdir(OUT)):
        print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, "KB")

    # For lamp.css: where things are in the box.
    bw, bh = x1 - x0, y1 - y0
    lx = np.where(lamp.any(0))[0]
    ly = np.where(lamp.any(1))[0]
    foot = float(axis[int((lx[0] + lx[-1]) / 2)])
    hl = foot - ly[0]
    print("box", bw, bh, "lamp x", lx[0] - x0, lx[-1] - x0, "top", ly[0] - y0, "foot", round(foot - y0, 1),
          "height", round(hl, 1), "width", lx[-1] - lx[0] + 1, "table", TABLE - y0)
    print("glass middle %.4f %.4f" % ((gx_ - x0) / bw, (gy_ - y0) / bh),
          "rx/hl %.3f ry/hl %.3f" % (grx / hl, gry / hl), "head-y from foot %.4f" % ((foot - gy_) / hl))
    gy, gx = nd.center_of_mass(glow)
    print("glow middle %.4f %.4f" % ((gx - x0) / bw, (gy - y0) / bh), "head top..bottom", fy[0] - y0, fy[-1] - y0)
    print("foot line", np.round(np.polyval(fit, [860, 1000, 1150, 1260]), 1))


if __name__ == "__main__":
    main()
