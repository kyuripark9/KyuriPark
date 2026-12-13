"""Light Life's lamp at three-quarters, as layers, for the lamp beside the app on its project page.

    python3 tools/tile-stage/lamp_angle.py           # assets/prototypes/light-life/lamp/angle/*
    python3 tools/tile-stage/lamp_angle.py --debug=DIR   # and a look at the regions, DIR/debug.png

Since 2026-12-12 (the user's ask, of the front view the page had: "이 제품이 실제 제품처럼
안느껴져"; shown the front view beside their own three-quarter renders, they picked A-1.247.png).
The front view (lamp_layers.py, the 2024 video's frames) hid the shell's depth and read as a flat
panel; this still of the same lamp, from the left and a little below, shows the chrome tube, the
open face with its glass, and the base's ribbed window, at 2000 px.

The render has both lights on, in a light gray studio (wall 235, floor about 200 to 225). The page
needs the lamp lit as the app sets it, on the app's head's frame's colors, so this cuts it into:
    body.webp    the whole box, lamp and studio, as a share of the studio's light, to MULTIPLY
                 the page's ground by: white where the studio is (wall and floor both, so no
                 horizon shows), the lamp's shadow, and the lamp unlit (its face's glass and its
                 base's window drawn here unlit, from the render's own tones). Nothing is cut
                 out: the lamp's edge is the render's, so it meets the ground as it met the
                 studio (a cutout's hard, light-fringed edge read as pasted on, 2026-12-12)
    key.webp     the lamp unlit as the studio lit it, inside its outline, on black (to ADD a
                 little of, as a product shot's key light, so the chrome reads on a dark ground)
    face.webp    the head's open face lit: the glass and the inside of the tube in its light (RGBA)
    glow.webp    where the base's light is in its window, and how strong (a white mask; the page
                 colors it), the ribs and the waves of the render's light kept
    core.webp    its white-hot middle (a white mask)
    spill.webp   the base's light on the floor (a white mask)
All share one box of the render, BOX below. The page puts them back together (lamp.css).
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SRC = os.environ.get("LAMP_STILL", os.path.expanduser(
    "~/Documents/Portfolio/Sejong/light life/Image/A-1.247.png"))
OUT = os.path.join(ROOT, "assets/prototypes/light-life/lamp/angle")
BOX = (300, 40, 1500, 1125)          # x0, y0, x1, y1 in the render
WALL = 235.0


def lum(a):
    return a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722


def save(a, path, mode):
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    assert im.mode == mode
    im.save(path, "WEBP", quality=90, method=6)


def save_mask(m, path):
    m = np.clip(m, 0, 1)
    save(np.dstack([np.full(m.shape, 255.0)] * 3 + [m * 255]), path, "RGBA")


def main():
    debug = next((x.split("=", 1)[1] for x in sys.argv if x.startswith("--debug=")), None)
    a = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float32)
    H, W, _ = a.shape
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    L = lum(a)
    Lm = nd.median_filter(L, 5)
    yel = (a[..., 0] + a[..., 1]) / 2 - a[..., 2]          # the base's light is a yellow

    # The studio's horizon, where the wall (flat 235) meets the floor: a line, fitted where the
    # lamp isn't.
    pts = []
    for x in list(range(20, 380, 20)) + list(range(1220, 1980, 20)):
        col = nd.median_filter(L[:, x], 9)
        ys = np.where(col[500:900] < WALL - 3.5)[0]
        if len(ys):
            pts.append((x, 500 + ys[0]))
    px, py = np.array(pts, np.float32).T
    k, b = np.polyfit(px, py, 1)
    horizon = k * xx + b

    # The lamp: darker than its studio by a margin, or its lights; then each row and each column
    # filled from its first lamp pixel to its last (the lamp's outline is convex both ways), so
    # the glass, as white as the wall, is inside it.
    wall = yy < horizon
    rough = ((Lm < np.where(wall, WALL - 40, 172)) | (yel > 40) | (Lm < 120) | (wall & (Lm > WALL + 5)))
    rough[:, :400] = False
    rough[:, 1190:] = False
    rough[:90] = False
    rough[1040:] = False
    rough = nd.binary_opening(rough, iterations=2)
    lab, n = nd.label(rough)
    sizes = nd.sum(rough, lab, range(1, n + 1))
    rough = lab == (1 + np.argmax(sizes))
    # and its thin edges against the wall, a highlight or a shade of a pixel or two that the
    # opening took: the wall is a flat 235, so anything off it, next to the lamp, is the lamp.
    near = nd.binary_dilation(rough, iterations=16)
    rough |= near & wall & (np.abs(L - WALL) > 3)
    rows = np.zeros_like(rough)
    cols = np.zeros_like(rough)
    for y in range(H):
        xs = np.where(rough[y])[0]
        if len(xs):
            rows[y, xs[0]:xs[-1] + 1] = True
    for x in range(W):
        ys = np.where(rough[:, x])[0]
        if len(ys):
            cols[ys[0]:ys[-1] + 1, x] = True
    lamp = rows & cols
    # Its foot, where the lamp's dark gives way to the floor in a sharp step (the floor's shadow
    # under it is soft): in each column the strongest such step near the lowest lamp pixel, then
    # a smooth curve through them, the outliers left out.
    has = lamp.any(0)
    low = np.where(has, H - 1 - np.argmax(lamp[::-1], 0), 0)
    Ls = nd.gaussian_filter(L, 1.2)
    step = np.zeros_like(Ls)
    step[3:-3] = Ls[6:] - Ls[:-6]
    xs = np.where(has)[0]
    xs = xs[(xs > xs[0] + 4) & (xs < xs[-1] - 4)]
    foot = np.array([low[x] - 30 + np.argmax(step[low[x] - 30:low[x] + 6, x]) for x in xs], np.float32)
    from scipy.interpolate import UnivariateSpline
    keep = np.ones(len(xs), bool)
    for _ in range(3):
        sp = UnivariateSpline(xs[keep], foot[keep], s=len(xs[keep]) * 2.0)
        keep = np.abs(foot - sp(xs)) < 3
    edge = np.full(W, float(H))                  # its round ends as they were
    mid = xs[(xs > xs[0] + 20) & (xs < xs[-1] - 60)]
    edge[mid] = sp(mid) + 1
    lamp &= yy <= edge[None, :]
    alpha = nd.gaussian_filter(lamp.astype(np.float32), 0.8)

    # The seam between head and base. Under the tube's side, the darkest row of the gap between
    # them; under the open face, where the face's cool light ends and the dark (or the base's warm
    # light) begins. A gentle curve through each.
    Lx = nd.gaussian_filter(L, (0.8, 3))
    lx = np.where(lamp.any(0))[0]
    XC = 690                                     # the face's left edge, about, at the seam
    left = lx[(lx > lx[0] + 8) & (lx < XC - 8)]
    sl = 600 + np.argmin(np.where(lamp[600:800, left], Lx[600:800, left], 999), 0)
    right = lx[(lx > XC + 8) & (lx < lx[-1] - 8)]
    cool = (a[..., 2] - a[..., 0] > 6) & (L > 120)
    sr = []
    for x in right:
        c = np.where(cool[690:780, x])[0]
        sr.append(690 + (c[-1] + 1 if len(c) else 30))
    seam = np.full(W, 760.0)
    for xs_, ys_ in ((left, sl), (right, np.array(sr, np.float32))):
        keep = np.ones(len(xs_), bool)
        for _ in range(3):
            fit = np.polyfit(xs_[keep], ys_[keep], 2)
            keep = np.abs(np.polyval(fit, xs_) - ys_) < 4
        lo, hi = (0, XC) if xs_ is left else (XC, W)
        xr = np.arange(lo, hi)
        seam[xr] = np.polyval(fit, xr)
    head = lamp & (yy < seam[None, :])
    base = lamp & (yy >= seam[None, :])

    # The head's open face: what the dark rim round the opening encloses, found from its glass
    # (a straight edge cut its round corners, 2026-12-12), taken 2 px into the rim. The base's
    # window: right of the dark rim along its left edge, and any of its warm light left of that.
    rimline = nd.binary_dilation(nd.median_filter(L, 3) < 90, iterations=1)
    lab, _ = nd.label(lamp & ~rimline)
    face = lab == lab[445, 829]
    fxs = np.where(face.any(0))[0]
    assert fxs[0] > 640, f"the face's fill leaked, to x {fxs[0]}"
    face = nd.binary_fill_holes(face)              # the tube's darker inside, round the glass
    face = nd.binary_dilation(face, iterations=2) & lamp

    # The window's left end, a smooth round: in each row its leftmost warm pixel (the glass is lit
    # to its rim), a smooth curve through them.
    from scipy.interpolate import UnivariateSpline
    rows_, xs0 = [], []
    for y in range(690, 1020):
        hit = np.where((yel[y, 640:900] > 15) & base[y, 640:900])[0]
        if len(hit):
            rows_.append(y)
            xs0.append(640 + hit[0])
    rows_, xs0 = np.array(rows_, np.float32), np.array(xs0, np.float32)
    # (a row whose glass at the rim is a dark rib finds its first warm pixel further in: the
    # curve keeps to the rows that agree with their neighbours' median)
    keep = np.abs(xs0 - nd.median_filter(xs0, 25)) < 3
    for _ in range(3):
        sp = UnivariateSpline(rows_[keep], xs0[keep], s=keep.sum() * 2.0)
        keep &= np.abs(sp(rows_) - xs0) < 4
    wx = np.full(H, float(W))
    wx[int(rows_[0]):int(rows_[-1]) + 1] = sp(np.arange(int(rows_[0]), int(rows_[-1]) + 1))
    window = base & (xx >= wx[:, None] - 1) & ~face
    head = lamp & ~window & (yy < seam[None, :] + 10)

    # The studio without the lamp: the wall a flat 235; the floor a smooth surface fitted where
    # neither the lamp, its shadow (to its right, the light being from the left) nor the base's
    # warm light on it are; the two met softly at the horizon.
    floor_ok = (yy > horizon + 6) & ~nd.binary_dilation(lamp, iterations=60) & (yel < 3)
    floor_ok &= ~((xx > 1080) & (xx < 1850) & (yy < 1000))
    floor_ok &= ~((xx > 380) & (xx < 1300) & (yy > 900))
    fy, fxp = np.nonzero(floor_ok[::4, ::4])
    fy, fxp = fy * 4.0, fxp * 4.0
    v = nd.median_filter(L, 7)[fy.astype(int), fxp.astype(int)]
    def terms(x, y):
        x, y = x / 1000, y / 1000
        return np.stack([np.ones_like(x), x, y, x * x, x * y, y * y], -1)
    coef, *_ = np.linalg.lstsq(terms(fxp, fy), v, rcond=None)
    floor = (terms(xx.astype(np.float64), yy.astype(np.float64)) * coef).sum(-1)
    t = np.clip((yy - horizon + 3) / 6, 0, 1)
    studio = WALL * (1 - t) + floor * t

    # The head's face unlit: the inside of the tube as the room would show it with the glass off,
    # its shading the render's (the glass's light on it dimmed), the glass a frosted gray.
    disc = nd.gaussian_filter(((L > 248) & face).astype(np.float32), 2.0)
    unlit_face = a * 0.6
    unlit_face = unlit_face * (1 - disc[..., None]) + (WALL * 0.68 * (1.04 - 0.1 * np.clip(
        (yy - 200) / 500, 0, 1)))[..., None] * np.array([0.99, 0.995, 1.01]) * disc[..., None]
    # The base's window unlit: smoked ribbed glass, darker at its foot, its ribs the render's own
    # where its light doesn't reach (the window's right end), carried across it from top to foot
    # (v, 0 at the window's top edge, 1 at its foot, in each column), so no ghost of the light's
    # waves stays in it (2026-12-12).
    wcols = np.where(window.any(0))[0]
    top = np.full(W, np.nan)
    bot = np.full(W, np.nan)
    for x in wcols:
        ys = np.where(window[:, x])[0]
        top[x], bot[x] = ys[0], ys[-1]
    v = np.clip((yy - top[None, :]) / np.maximum(bot - top, 1)[None, :], 0, 1)
    v = np.nan_to_num(v)
    hp = L - nd.gaussian_filter1d(L, 4, axis=0)
    bins = np.linspace(0, 1, 161)
    samp = [[] for _ in bins]
    for x in range(1030, 1110):
        if not window[:, x].any():
            continue
        ys = np.where(window[:, x])[0]
        for y in ys[3:-3]:
            samp[int(round(v[y, x] * 160))].append(hp[y, x])
    prof = np.array([np.median(q) if q else 0.0 for q in samp])
    prof = nd.gaussian_filter1d(prof, 0.6)
    rib = np.interp(v, bins, prof)
    unlit_win = (50 - 18 * v + 0.9 * np.clip(rib, -30, 30))[..., None] * np.array([1.0, 0.99, 0.97])
    # The render's base light is a yellow; on the floor and on the chrome near it, it would stay
    # yellow whatever the app's color: taken to gray there (its light on the floor is the page's,
    # spill below, in the app's color).
    ws = nd.gaussian_filter(window.astype(np.float32), 1.5)
    warm = (np.clip(yel / 20, 0, 1) * (1 - ws))[..., None]
    a_n = a * (1 - warm) + lum(a)[..., None] * warm

    # Nothing is cut out where the lamp meets its studio: the render's own edge pixels, a blend of
    # the two, stay, and the page multiplies the whole of it into its ground, so the lamp's edge
    # blends into the ground as it blended into the studio. Only inside, away from the outline
    # (the outline's last 2 px stay the render's), the face's glass and the base's window are
    # drawn unlit, and the lights laid over them, the same inside part.
    inner = nd.binary_erosion(lamp, iterations=2)
    wf = nd.gaussian_filter((face & inner).astype(np.float32), 1.0)[..., None]
    ww = nd.gaussian_filter((window & inner).astype(np.float32), 1.0)[..., None]
    unlit = a_n * (1 - wf - ww) + unlit_face * wf + unlit_win * ww
    # body: the room's light on it all, as a share of the studio's (to multiply the ground by),
    # the floor's grain smoothed away from the lamp (the same light on average, so no ring shows).
    ratio = np.clip(unlit / studio[..., None], 0, 1)
    near = nd.gaussian_filter(nd.binary_dilation(lamp, iterations=3).astype(np.float32), 1.5)[..., None]
    ratio = ratio * near + nd.gaussian_filter(ratio, (3, 3, 0)) * (1 - near)
    x0, y0, x1, y1 = BOX
    feather = np.clip(np.minimum.reduce([xx - x0, x1 - xx, yy - y0, y1 - yy]) / 40, 0, 1)
    ratio = 1 - (1 - ratio) * feather[..., None]
    # key: the lamp unlit as the studio lit it, inside its outline, to add a little of
    # (plus-lighter), so the chrome reads on the dark; nothing at its edge, which is the body's.
    kin = nd.gaussian_filter(nd.binary_erosion(lamp, iterations=2).astype(np.float32), 1.0)[..., None]
    key = unlit * kin
    # The lights.
    sel = window
    glow = np.where(sel, np.clip(yel / np.percentile(yel[sel], 99.5), 0, 1), 0) * ww[..., 0]
    core = np.where(sel, np.clip((L - 205) / 45, 0, 1), 0) * ww[..., 0]
    spill = nd.gaussian_filter(np.clip(yel - 2, 0, None), 6) * (1 - nd.gaussian_filter(lamp.astype(np.float32), 1.0))
    spill = spill / np.percentile(spill[spill > 0], 99.8)
    spill *= np.clip(feather, 0, 1)
    fa = wf[..., 0]

    # The glass's middle and size, for the page's light spreading from it (box shares).
    ys_, xs_ = np.nonzero(L * face > 248)
    print("disc middle", (xs_.mean() - x0) / (x1 - x0), (ys_.mean() - y0) / (y1 - y0),
          "radius x", 2 * xs_.std() / (x1 - x0), "y", 2 * ys_.std() / (y1 - y0))
    ly = np.where(lamp.any(1))[0]
    lxx = np.where(lamp.any(0))[0]
    print("lamp in box: x", (lxx[0] - x0, lxx[-1] - x0), "y", (ly[0] - y0, ly[-1] - y0), "box", (x1 - x0, y1 - y0))

    if not debug:
        os.makedirs(OUT, exist_ok=True)
        box = (slice(y0, y1), slice(x0, x1))
        save(ratio[box] * 255, os.path.join(OUT, "body.webp"), "RGB")
        save(key[box], os.path.join(OUT, "key.webp"), "RGB")
        save(np.dstack([a, fa * 255])[box], os.path.join(OUT, "face.webp"), "RGBA")
        save_mask(glow[box], os.path.join(OUT, "glow.webp"))
        save_mask(core[box], os.path.join(OUT, "core.webp"))
        save_mask(spill[box], os.path.join(OUT, "spill.webp"))
        for f in sorted(os.listdir(OUT)):
            print(os.path.join(OUT, f), os.path.getsize(os.path.join(OUT, f)) // 1024, "KB")

    if debug:
        dbg = a.copy()
        dbg[lamp] = dbg[lamp] * 0.5 + np.array([255, 0, 0]) * 0.5
        dbg[face] = a[face] * 0.5 + np.array([0, 80, 255]) * 0.5
        dbg[window] = a[window] * 0.5 + np.array([0, 200, 60]) * 0.5
        hz = np.abs(yy - horizon) < 1.5
        dbg[hz] = [0, 120, 255]
        Image.fromarray(dbg.astype(np.uint8)).save(os.path.join(debug, "debug.png"))
        print("horizon", k, b)


if __name__ == "__main__":
    main()
