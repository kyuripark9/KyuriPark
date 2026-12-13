"""A magpie flying, as a dot-matrix loop: white dots on black, one wingbeat, in place (the
user's ask of 2026-12-12, after two pins of a horse galloping in dots: Pinterest 966022188845181385,
an LED grid with a soft glow, and 1097752477956061176, halftone dots smaller at the edges).

The bird is drawn in side view facing right, as the site's magpie mark: head and bill, the body,
the long graduated tail. Its wings are modeled in a little 3D so the beat reads as it does in a
film of a bird: each wing is an arm (shoulder to wrist, the secondaries its trailing edge) and a
hand (wrist on, its primaries fanned as separate feathers, the outer ones parting into fingers).
Through the cycle the arm turns about the body's axis (up 70 deg, down 46) in a stroke plane
tilted TILT (back at the top, forward at the bottom), the hand lags it, and on the upstroke the
hand sweeps back and the primaries close, as a magpie's do. The camera looks a little down on
the bird and a little from behind, so the far wing stays tucked behind the near one.

Every frame's shapes are filled at SUPER pixels a dot, each dot's cell is read for how much of
it the bird covers, and the dot is drawn that big (full past FULL, none under CUT), so the
edges, the bill and the fingers come out in smaller dots, as in the halftone pin.

With --pied the magpie's own black and white: the white belly and flanks, the white bar of the
scapulars, the primaries white two thirds out with black tips, in whole dots; the black (head,
back, tail, the arm of the wing) in dots at DIM of their light.

    python3 tools/magpie-flight/flap.py OUT_DIR [--frames 12] [--fps 15] [--size 1080]
            [--unit 0.85] [--pied] [--name magpie-flight] [--sheet] [--shapes]

writes OUT_DIR/NAME.mp4 (the beat looped 8 times), NAME.gif (540 px, looping), with --data PATH
the dots as JSON for the site (assets/logo/magpie-flight.json, drawn by assets/js/flight.js:
the waiting screen while a locked page opens, and the 404), and with --sheet a contact sheet of
the frames; --shapes writes the frames' plain silhouettes too. Needs numpy,
scipy, Pillow and ffmpeg (python3 -m pip install --user imageio-ffmpeg, or FFMPEG=...).
"""
import argparse, math, os, shutil, subprocess, sys

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

SUPER = 8          # shape pixels a dot, each way
CUT = 0.14         # a cell covered less than this has no dot
FULL = 0.62        # a cell covered this much or more has a whole dot
DOT = 0.74         # a whole dot's width, of the cell
GLOW = 0.32        # the soft light round the dots (0 none)
ELEV = math.radians(13)   # the camera's look down on the bird
YAW = math.radians(-6)    # and round a little from behind (the far wing tucked behind)
TILT = math.radians(18)   # the stroke plane: the wing back at the top, forward at the bottom
INK = (246, 246, 240)
DIM = 0.36         # with --pied: the black feathers' dots, of a white dot's light
BLACK, WHITE = "k", "w"   # the magpie's two colors


# -- the bird ------------------------------------------------------------------------------

def ellipse(cx, cy, a, b, rot=0.0, n=64):
    c, s = math.cos(rot), math.sin(rot)
    return [(cx + a * math.cos(t) * c - b * math.sin(t) * s,
             cy + a * math.cos(t) * s + b * math.sin(t) * c)
            for t in (2 * math.pi * i / n for i in range(n))]


def bez(p0, p1, p2, p3, n=24):
    return [((1 - t) ** 3 * p0[0] + 3 * (1 - t) ** 2 * t * p1[0] + 3 * (1 - t) * t * t * p2[0] + t ** 3 * p3[0],
             (1 - t) ** 3 * p0[1] + 3 * (1 - t) ** 2 * t * p1[1] + 3 * (1 - t) * t * t * p2[1] + t ** 3 * p3[1])
            for t in (i / n for i in range(n + 1))]


def body_parts():
    """Side view, y up, bill to the right; units about a centimetre. Flat pieces at z = 0."""
    head = ellipse(18.7, 3.1, 3.1, 2.95)
    bill = bez((20.6, 4.9), (22.6, 4.5), (24.0, 3.4), (25.4, 2.3)) + \
        bez((25.4, 2.3), (23.8, 1.9), (22.4, 1.5), (20.8, 1.3))
    body = ellipse(9.6, 1.3, 8.6, 3.7, rot=math.radians(4))
    neck = [(15.2, 4.4), (18.0, 4.6), (20.2, 0.4), (14.0, -2.4)]
    return [(head, BLACK), (bill, BLACK), (body, BLACK), (neck, BLACK)]


def body_patches():
    """The white on the body, painted only where the body is: the belly and flanks, and the
    scapulars, a white bar on the shoulder."""
    belly = ellipse(7.6, -1.6, 6.4, 2.9, rot=math.radians(6))
    scap = ellipse(8.6, 3.1, 4.0, 1.15, rot=math.radians(-6))
    return [(belly, WHITE), (scap, WHITE)]


def tail_shape():
    """The long graduated tail, as a blade from the rump, tip rounded; its root at (0, 0)."""
    top = bez((2.0, 1.9), (-6, 1.8), (-15, 1.4), (-24.0, 1.0))
    bottom = bez((-24.0, -1.5), (-15, -1.7), (-6, -2.0), (2.0, -2.3))
    tip = [(-24.0 - 1.3 * math.sin(t), -0.25 + 1.25 * math.cos(t))
           for t in (math.pi * i / 10 for i in range(1, 10))]
    return top + tip + bottom


TAIL_ROOT = (1.6, 1.2)
SHOULDER = (11.6, 2.9, 1.9)     # x, y, z (near side)
ARM = 9.0                       # shoulder to wrist


def arm_shape():
    """In the wing's plane: (u, v), u out along the span, v forward along the chord."""
    lead = [(0.0, 2.0), (3.0, 2.8), (6.0, 3.1), (ARM, 3.0)]
    # the secondaries' tips, a soft scallop
    trail = []
    for i in range(7):
        u = ARM - i * ARM / 6
        trail.append((u, -8.0 - 0.35 * (i % 2)))
    trail += [(0.0, -7.0)]
    return lead + trail


def hand_shapes(spread):
    """In the hand's frame, (a, b): a out from the wrist, b forward. The coverts and nine
    primaries, inner (pointing back, as the secondaries) to outer (out along the span), the
    fan opened by spread (1 open)."""
    shapes = [([(-1.0, 0.0), (2.5, 0.2), (5.2, -0.4), (6.0, -2.4), (4.0, -5.0), (0.0, -6.0),
                (-1.0, -5.0)], BLACK)]
    whites = []
    lengths = [11.0, 11.6, 12.2, 12.8, 13.4, 13.7, 13.4, 12.3, 10.2]
    n = len(lengths)
    for i, ln in enumerate(lengths):
        k = i / (n - 1)
        ang = math.radians(-76 + 86 * k ** 1.35)   # wider apart outward: the fingers
        mid = math.radians(-34)
        ang = mid + (ang - mid) * spread
        root = (0.2 + 4.6 * k, -2.0 + 0.6 * k)
        w0 = 2.7 - 0.6 * k              # width at the root
        w1 = (2.1 if k < 0.45 else 1.05) # nearer the tip (outer ones emarginated, fingers)
        ca, sa = math.cos(ang), math.sin(ang)
        # along (ca, sa), across (-sa, ca)
        pts = []
        for t, w in ((0.0, w0), (0.55, w1 + 0.3), (0.88, w1)):
            pts.append((root[0] + ca * ln * t - sa * w / 2, root[1] + sa * ln * t + ca * w / 2))
        tipc = (root[0] + ca * ln * 0.88, root[1] + sa * ln * 0.88)
        cap = [(tipc[0] + ca * (ln * 0.12) * math.sin(q) - sa * (w1 / 2) * math.cos(q),
                tipc[1] + sa * (ln * 0.12) * math.sin(q) + ca * (w1 / 2) * math.cos(q))
               for q in (math.pi * j / 8 for j in range(9))]
        back = []
        for t, w in ((0.88, w1), (0.55, w1 + 0.3), (0.0, w0)):
            back.append((root[0] + ca * ln * t + sa * w / 2, root[1] + sa * ln * t - ca * w / 2))
        shapes.append((pts + cap + back, BLACK))
        # the white of the primaries, from the root two thirds out; the tips black
        t1 = 0.66
        wt = w0 + (w1 + 0.3 - w0) * t1 / 0.55 if t1 < 0.55 else w1 + 0.3 - 0.3 * (t1 - 0.55) / 0.33
        white = [(root[0] - sa * w0 / 2, root[1] + ca * w0 / 2),
                 (root[0] + ca * ln * 0.55 - sa * (w1 + 0.3) / 2, root[1] + sa * ln * 0.55 + ca * (w1 + 0.3) / 2),
                 (root[0] + ca * ln * t1 - sa * wt / 2, root[1] + sa * ln * t1 + ca * wt / 2),
                 (root[0] + ca * ln * t1 + sa * wt / 2, root[1] + sa * ln * t1 - ca * wt / 2),
                 (root[0] + ca * ln * 0.55 + sa * (w1 + 0.3) / 2, root[1] + sa * ln * 0.55 - ca * (w1 + 0.3) / 2),
                 (root[0] + sa * w0 / 2, root[1] - ca * w0 / 2)]
        whites.append((white, WHITE))
    return shapes + whites


# -- the beat ------------------------------------------------------------------------------

DOWN = 0.55        # the downstroke's share of the cycle


def warp(p):
    p %= 1.0
    return p / DOWN * 0.5 if p < DOWN else 0.5 + (p - DOWN) / (1 - DOWN) * 0.5


def pose(p):
    w = warp(p)
    c, s = math.cos(2 * math.pi * w), math.sin(2 * math.pi * w)
    tri = 1 - 4 * w if w < 0.5 else -3 + 4 * w      # 1 at the top, -1 at the bottom
    c = 0.45 * c + 0.55 * tri
    up = max(0.0, -s)                        # 0 through the downstroke, 1 mid upstroke
    return {
        "theta": math.radians(12 + 58 * c),   # the arm: 70 up at the top, -46 at the bottom
        "delta": math.radians(18 * s),        # the hand lagging the arm
        "sweep_arm": math.radians(14 * up),
        "sweep_hand": math.radians(44 * up),
        "spread": 1.0 - 0.5 * up,
        "bob": -0.8 * c,                      # the body lifted by the downstroke
        "tail": math.radians(-3 * c),
    }


def rot2(x, y, a):
    ca, sa = math.cos(a), math.sin(a)
    return x * ca - y * sa, x * sa + y * ca


def camera(x, y, z):
    # round toward the near side (yaw, about y), then looked down on (about x)
    x, z = x * math.cos(YAW) - z * math.sin(YAW), x * math.sin(YAW) + z * math.cos(YAW)
    y = y * math.cos(ELEV) - z * math.sin(ELEV)
    return x, y


def wing(P, side):
    """side +1 near, -1 far: the projected arm and hand pieces."""
    th, de = P["theta"], P["delta"]
    sa, sh = P["sweep_arm"], P["sweep_hand"]
    sx, sy, sz = SHOULDER

    def place(u, v):
        # (u, v) in the arm's plane, swept back by sa round the shoulder
        u, v = u * math.cos(sa) + v * math.sin(sa), -u * math.sin(sa) + v * math.cos(sa)
        return u, v

    wrist_u, wrist_v = place(ARM, 3.0)

    def to3d(u, v, hand):
        if hand:
            uh = u - wrist_u
            y = wrist_u * math.sin(th) + uh * math.sin(th + de)
            z = wrist_u * math.cos(th) + uh * math.cos(th + de)
        else:
            y, z = u * math.sin(th), u * math.cos(th)
        # the stroke plane tilted: up leans back, down leans forward
        v, y = v * math.cos(TILT) - y * math.sin(TILT), v * math.sin(TILT) + y * math.cos(TILT)
        return camera(sx + v, sy + P["bob"] + y, side * (sz + z))

    pieces = [([to3d(*place(u, v), False) for u, v in arm_shape()], BLACK, "solid")]
    for shp, tone in hand_shapes(P["spread"]):
        pts = []
        for a, b in shp:
            # the hand swept back round the wrist, in the arm's swept plane
            u = a * math.cos(sa + sh) + b * math.sin(sa + sh)
            v = -a * math.sin(sa + sh) + b * math.cos(sa + sh)
            pts.append(to3d(wrist_u + u, wrist_v + v, True))
        pieces.append((pts, tone, "solid"))
    return pieces


def frame_pieces(p):
    P = pose(p)
    out = wing(P, -1)
    tx, ty = TAIL_ROOT
    out.append(([camera(tx + q[0], ty + P["bob"] + q[1], 0.0)
                 for q in (rot2(x, y, P["tail"]) for x, y in tail_shape())], BLACK, "body"))
    for part, tone in body_parts():
        out.append(([camera(x, y + P["bob"], 0.0) for x, y in part], tone, "body"))
    for part, tone in body_patches():
        out.append(([camera(x, y + P["bob"], 0.0) for x, y in part], tone, "paint"))
    out += wing(P, +1)
    return out


# -- dots ----------------------------------------------------------------------------------

def bounds(frames):
    xs = [x for f in frames for piece, _, kind in f if kind != "paint" for x, _ in piece]
    ys = [y for f in frames for piece, _, kind in f if kind != "paint" for _, y in piece]
    return min(xs), min(ys), max(xs), max(ys)


def coverage(pieces, cols, rows, unit, origin):
    """Each cell's share covered by the bird, and how white what covers it is (painted in
    order, so the near wing lies over the body and the body over the far wing)."""
    W, H = cols * SUPER, rows * SUPER
    mask = Image.new("L", (W, H), 0)
    body = Image.new("L", (W, H), 0)
    tone = np.zeros((H, W), np.float32)
    ox, oy = origin
    k = SUPER / unit
    for piece, t, kind in pieces:
        m = Image.new("L", (W, H), 0)
        ImageDraw.Draw(m).polygon([((x - ox) * k, (oy - y) * k) for x, y in piece], fill=255)
        ma = np.asarray(m) > 127
        if kind == "paint":
            ma &= np.asarray(body) > 127
        else:
            mask.paste(255, mask=m)
            if kind == "body":
                body.paste(255, mask=m)
        tone[ma] = 1.0 if t == WHITE else 0.0
    a = np.asarray(mask, np.float32) / 255
    cov = a.reshape(rows, SUPER, cols, SUPER).mean(axis=(1, 3))
    tw = (tone * a).reshape(rows, SUPER, cols, SUPER).mean(axis=(1, 3))
    white = np.where(cov > 0, tw / np.maximum(cov, 1e-6), 0)
    return cov, white, mask


def level(v):
    """A cell's dot, 0 (none) to 1 (whole), from how much of it the bird covers."""
    if v < CUT:
        return 0.0
    return min(1.0, math.sqrt((v - CUT * 0.5) / (FULL - CUT * 0.5)))


def write_data(path, covs, whites, fps, pied):
    """The dots for the site (assets/js/flight.js draws them on a canvas): the frames cut to
    the box every frame's dots fit in, each a string of one digit a cell, row by row, 0 none, 1
    to 9 the dot's size in ninths of a whole one; with pied, a second string per frame, 1 where
    the dot is white, 0 where black."""
    import json
    lv = [np.vectorize(level)(c) for c in covs]
    lit = np.any([l > 0 for l in lv], axis=0)
    rs, cs = np.where(lit)
    r0, r1, c0, c1 = rs.min(), rs.max() + 1, cs.min(), cs.max() + 1
    out = {"fps": fps, "cols": int(c1 - c0), "rows": int(r1 - r0), "dot": DOT,
           "frames": ["".join(str(int(round(v * 9))) for v in l[r0:r1, c0:c1].ravel()) for l in lv]}
    if pied:
        out["white"] = ["".join("1" if v >= 0.5 else "0" for v in w[r0:r1, c0:c1].ravel())
                        for w in whites]
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "w") as f:
        json.dump(out, f, separators=(",", ":"))
    print(f"wrote {path}: {out['cols']} x {out['rows']} dots, {len(lv)} frames")


def dots(cov, white, pitch, size, pied):
    S = 4    # drawn 4x, then brought down: round dots
    W, H = size
    img = Image.new("L", (W * S, H * S), 0)
    d = ImageDraw.Draw(img)
    rows, cols = cov.shape
    x0 = (W - cols * pitch) / 2
    y0 = (H - rows * pitch) / 2
    for r in range(rows):
        for c in range(cols):
            v = cov[r, c]
            f = level(v)
            if not f:
                continue
            rad = pitch * DOT / 2 * f
            cx, cy = x0 + (c + 0.5) * pitch, y0 + (r + 0.5) * pitch
            lit = 255 if not pied or white[r, c] >= 0.5 else int(255 * DIM)
            d.ellipse([(cx - rad) * S, (cy - rad) * S, (cx + rad) * S, (cy + rad) * S], fill=lit)
    a = np.asarray(img.resize((W, H), Image.LANCZOS), np.float32) / 255
    if GLOW:
        g = gaussian_filter(a, pitch * 0.35) * 0.8 + gaussian_filter(a, pitch * 1.4) * 0.45
        a = 1 - (1 - a) * (1 - np.clip(g * GLOW, 0, 1))
    rgb = np.clip(a[..., None] * np.array(INK, np.float32), 0, 255).astype(np.uint8)
    return Image.fromarray(rgb)


def find_ffmpeg():
    if os.environ.get("FFMPEG"):
        return os.environ["FFMPEG"]
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        pass
    if shutil.which("ffmpeg"):
        return shutil.which("ffmpeg")
    sys.exit("Needs ffmpeg: python3 -m pip install --user imageio-ffmpeg, or set FFMPEG to one.")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--frames", type=int, default=12)
    ap.add_argument("--fps", type=float, default=15)
    ap.add_argument("--size", type=int, default=1080)
    ap.add_argument("--unit", type=float, default=0.85, help="bird units a dot")
    ap.add_argument("--fill", type=float, default=0.62, help="the bird's share of the width")
    ap.add_argument("--sheet", action="store_true")
    ap.add_argument("--shapes", action="store_true")
    ap.add_argument("--pied", action="store_true",
                    help="the magpie's black and white: black feathers in dimmer dots")
    ap.add_argument("--name", default="magpie-flight")
    ap.add_argument("--data", help="also write the dots as JSON for the site, to this path")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)

    frames = [frame_pieces(i / a.frames) for i in range(a.frames)]
    x0, y0, x1, y1 = bounds(frames)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    span = max(x1 - x0, y1 - y0)
    cols = int(math.ceil(span / a.unit / a.fill)) | 1
    rows = cols
    pitch = a.size / cols
    origin = (cx - cols * a.unit / 2, cy + rows * a.unit / 2)
    print(f"bird {x1 - x0:.1f} x {y1 - y0:.1f} units; grid {cols} x {rows} dots, "
          f"pitch {pitch:.1f}px; bird about {(x1 - x0) / a.unit:.0f} dots long")

    imgs, shapes, covs, whites = [], [], [], []
    for f in frames:
        cov, white, sil = coverage(f, cols, rows, a.unit, origin)
        imgs.append(dots(cov, white, pitch, (a.size, a.size), a.pied))
        shapes.append(sil)
        covs.append(cov)
        whites.append(white)
    if a.data:
        write_data(a.data, covs, whites, a.fps, a.pied)

    ff = find_ffmpeg()
    tmp = os.path.join(a.out, "_frames")
    os.makedirs(tmp, exist_ok=True)
    for i, im in enumerate(imgs):
        im.save(os.path.join(tmp, f"{i:03d}.png"))
    mp4 = os.path.join(a.out, a.name + ".mp4")
    subprocess.run([ff, "-v", "error", "-y", "-stream_loop", "7", "-framerate", str(a.fps),
                    "-i", os.path.join(tmp, "%03d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p",
                    "-crf", "16", "-movflags", "+faststart", "-r", str(a.fps), mp4], check=True)
    gif = os.path.join(a.out, a.name + ".gif")
    small = [im.resize((540, 540), Image.LANCZOS) for im in imgs]
    small[0].save(gif, save_all=True, append_images=small[1:], loop=0,
                  duration=int(round(1000 / a.fps)), disposal=1)
    if a.sheet:
        n = len(imgs)
        per = 6
        rws = (n + per - 1) // per
        t = 360
        sheet = Image.new("RGB", (per * t, rws * t), (0, 0, 0))
        for i, im in enumerate(imgs):
            sheet.paste(im.resize((t, t), Image.LANCZOS), ((i % per) * t, (i // per) * t))
        sheet.save(os.path.join(a.out, a.name + "-sheet.png"))
    if a.shapes:
        n = len(shapes)
        per = 6
        t = 300
        sheet = Image.new("L", (per * t, ((n + per - 1) // per) * t), 0)
        for i, im in enumerate(shapes):
            sheet.paste(im.resize((t, t), Image.LANCZOS), ((i % per) * t, (i // per) * t))
        sheet.save(os.path.join(a.out, a.name + "-shapes.png"))
    shutil.rmtree(tmp)
    print("wrote", mp4, gif)


if __name__ == "__main__":
    main()
