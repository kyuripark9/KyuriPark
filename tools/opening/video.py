"""The opening as a test film (2026-12-13): board 5 in motion, the persimmon orange.

    python3 video.py OUT.mp4 HOME_PNG [--fps 30] [--from S] [--to S] [--stills DIR]
"""
import argparse, math, os, random, shutil, subprocess, sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import spin   # noqa: E402
import solid  # noqa: E402
import flap   # noqa: E402
from spin import W, H, CX, CY, N  # noqa: E402

BODONI = os.path.join(spin.ROOT, "assets/fonts/bodoni-moda-var.woff2")
FONTS = {   # name: (file, variation axes in the file's own order, or None)
    "bodoni": (BODONI, [613, 20]),
    "franklin": (os.path.join(spin.ROOT, "assets/fonts/libre-franklin-500.woff2"), None),
    "switzer": (os.path.join(spin.ROOT, "assets/fonts/switzer-var.woff2"), [500]),
}
FONT = "franklin"
WHITE = (246, 246, 240)
HELLO, LINE, POP = "Hi, I’m Kyuri", "I’ll make your products", "Pop!"
TEXT_Y, LS, POP_SIZE = 800, 26, 26   # subtitles: low in the frame

# the timeline, seconds: one rhythm, the words changing with the figure
BEAT = 0.8           # one wingbeat
LEVEL = 0.3205       # the wingbeat's phase with the wings level, on the way down
LEAD = 0.2           # black before anything
ON = (LEAD, 0.4)     # the magpie's dots light up, each at its own moment
HELLO_IN = 0.65
SPIN0 = (2 + LEVEL) * BEAT       # the spin starts as the wings pass level (1.86 s)
TA, TB = 0.42, 0.42  # speeding up as the magpie, slowing down as the persimmon
A_SWAP = math.radians(540)       # the magpie upside down, side on: thinnest, fastest
A_END = math.radians(810)
LAND = SPIN0 + TA + TB           # the persimmon settles (2.70 s)
LINE_IN = LAND + 0.15             # the line comes on once it has settled
SWELL = (LAND + 0.9, 1.05)
BURST = SWELL[0] + SWELL[1]
BURST_LEN = 0.85
HOME = (BURST + 0.65, 0.65)      # the black breaks into dots onto Home
END = HOME[0] + HOME[1] + 0.8
TURN = 0.11          # the persimmon's slow turn about its upright, turns a second

_fonts = {}


def bodoni(size):
    size = max(1, int(round(size)))
    key = (FONT, size)
    if key not in _fonts:
        path, axes = FONTS[FONT]
        f = ImageFont.truetype(path, size)
        if axes:
            f.set_variation_by_axes(axes)
        _fonts[key] = f
    return _fonts[key]


def ease(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def ease_out(t, k=3.0):
    t = min(1.0, max(0.0, t))
    return 1 - (1 - t) ** k


def spring(t):
    """0..1 with an overshoot, settling at 1."""
    t = max(0.0, t)
    return 1 - math.exp(-7 * t) * math.cos(11 * t)


SUB = (238, 238, 232)


def words(img, items):
    """items: (text, size, y, alpha 0..1, dy px): subtitles, each over a soft dark shadow so it
    reads over the light."""
    from PIL import ImageFilter
    over = Image.new("RGBA", img.size, (0, 0, 0, 0))
    shade = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d, ds = ImageDraw.Draw(over), ImageDraw.Draw(shade)
    for text, size, y, a, dy in items:
        if a <= 0.01:
            continue
        f = bodoni(size)
        bb = d.textbbox((0, 0), text, font=f, anchor="ls")
        x0, y0 = W / 2 - (bb[2] - bb[0]) / 2 - bb[0], y + dy + size * 0.34
        ds.text((x0 + 1, y0 + 2), text, font=f, fill=(0, 0, 0, int(230 * a)), anchor="ls")
        d.text((x0, y0), text, font=f, fill=SUB + (int(255 * a),), anchor="ls")
    out = img.convert("RGBA")
    out.alpha_composite(shade.filter(ImageFilter.GaussianBlur(2.2)))
    out.alpha_composite(over)
    return out.convert("RGB")


# -- the figures ------------------------------------------------------------------------------------

_rnd = np.random.default_rng(11).random((N, N))


def light_up(cells, t):
    """The dots coming on one by one over ON: each cell at its own moment, quickly."""
    lv, rgb = cells
    if t >= ON[0] + ON[1] + 0.2:
        return lv, rgb
    start = ON[0] + _rnd * ON[1]
    k = np.clip((t - start) / 0.12, 0, 1)
    return lv * k, rgb


def bird(t, roll=0.0):
    phase = (t / BEAT) % 1.0 if t < SPIN0 else LEVEL
    cov, rgb = spin.bird_cells(phase, roll)
    return np.vectorize(flap.level)(cov), rgb


def back_out(x, s=1.5):
    x = min(1.0, max(0.0, x))
    c3 = s + 1
    return 1 + c3 * (x - 1) ** 3 + s * (x - 1) ** 2


def spin_at(t):
    """The spin at time t: (\"bird\", roll) speeding up to the swap, then (\"kam\", roll)
    slowing down past its rest a little and back."""
    tau = t - SPIN0
    if tau < TA:
        return "bird", A_SWAP * max(0.0, tau / TA) ** 2.2
    x = (tau - TA) / TB
    return "kam", A_SWAP + (A_END - A_SWAP) * back_out(x)


def kam_cells(t_rest, scale=1.0, shift=(0.0, 0.0), roll=None, squash=0.0, jolt=(0.0, 0.0), heat=0.0):
    """The orange persimmon: rolling in from the spin, then turning slowly about its upright,
    the turn growing from nothing."""
    tr = max(0.0, t_rest)
    yaw = 2 * math.pi * TURN * tr * tr / (tr + 0.5)
    rl = (spin.KAM_REST if roll is None else roll) + jolt[0]
    yaw += jolt[1]
    parts = solid.persimmon(fruit_c=spin.ORANGE)
    sq = np.array((1 + squash, 1 - squash, 1 + squash), np.float32)

    def fn(V):
        V = solid.yaw_about_y(V * scale * sq, yaw)
        V = solid.roll_about_x(V, rl, 0.0)
        return solid.camera(V + spin.PIVOT + np.array((shift[0], shift[1], 0.0), np.float32))
    cov, rgb = solid.cells(solid.place(parts, fn), spin.CENTER, spin.UNIT, n=N)
    if heat > 0:     # the flesh ripens redder and brighter as it fills; the cap stays as it is
        flesh = (rgb[..., 0] > rgb[..., 1] * 1.3)[..., None]
        hot = np.clip(rgb * (1 + 0.35 * heat), 0, 255) * (1 - 0.45 * heat) \
            + np.array((255, 78, 34), np.float32) * 0.45 * heat
        rgb = np.where(flesh, hot, rgb)
    return np.vectorize(flap.level)(cov), rgb


def swell_state(v, t):
    """The build before the burst, v 0..1: the fruit filling up, throbs coming faster and
    harder, a shake that grows violent, the flesh ripening redder; the last moment held still
    and drawn in sideways, a breath before it goes."""
    base = 1 + 0.38 * v ** 2.4
    if v > 0.9:
        k = (v - 0.9) / 0.1
        return dict(scale=base + 0.06 - 0.05 * ease(k), squash=0.16 * ease(k), heat=1.0)
    ph = 2 * math.pi * (1.0 + 1.5 * v + 3.5 * v ** 3)
    pulse = max(0.0, math.sin(ph)) ** 3 * (0.05 + 0.16 * v)
    rr = random.Random(int(t * 1000))
    amp = 0.3 + 4.6 * v ** 2.2                     # bird units (a dot is 0.85)
    rot = math.radians(3 + 22 * v * v)
    return dict(scale=base + pulse, shift=(rr.uniform(-amp, amp), rr.uniform(-amp, amp)),
                jolt=(rr.uniform(-rot, rot), rr.uniform(-rot, rot)), heat=v ** 1.6,
                squash=-0.6 * pulse)


def bloom(img, k):
    """A wide warm glow round the fruit as it fills."""
    if k <= 0:
        return img
    from scipy.ndimage import gaussian_filter
    a = np.asarray(img, np.float32) / 255
    g = np.stack([gaussian_filter(a[..., i], spin.P * 5) for i in range(3)], -1) * k
    a = 1 - (1 - a) * (1 - np.clip(g, 0, 1))
    return Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))


def spin_cells(t):
    who, a = spin_at(t)
    if who == "bird":
        return bird(t, a)
    return kam_cells(0.0, roll=a - A_END + spin.KAM_REST)


def blurred(fn, t, dt, k=3):
    """Average k moments over the frame (a half shutter): a little motion blur, so the fast
    spin does not strobe."""
    acc_l, acc_c = None, None
    for i in range(k):
        lv, rgb = fn(t - 0.5 * dt * (i / k))
        if acc_l is None:
            acc_l = lv / k
            acc_c = rgb * (lv / k)[..., None]
        else:
            acc_l += lv / k
            acc_c += rgb * (lv / k)[..., None]
    return acc_l, acc_c / np.maximum(acc_l, 1e-6)[..., None]


def dots_of(cells, alpha=1.0):
    lv, rgb = cells
    out = []
    for r, c in zip(*np.nonzero(lv > 0.02)):
        out.append((CX + (c - N // 2) * spin.P, CY + (r - N // 2) * spin.P,
                    spin.P * flap.DOT / 2 * min(1.0, lv[r, c]), rgb[r, c], alpha))
    return out


def burst(src, u, seed=5):
    rnd = random.Random(seed)
    out = []
    for x, y, r, c, a in src:
        vx, vy = x - CX, y - CY
        d = math.hypot(vx, vy) or 1
        ang = math.atan2(vy, vx) + rnd.uniform(-0.3, 0.3)
        speed = (0.7 + 1.8 * rnd.random() ** 0.8) * (0.6 + d / 90)
        far = 230 * speed * (1 - (1 - u) ** 3.2)
        gy = 80 * u * u
        fade = (1 - u ** 1.6)
        for k, f in ((0, 1.0), (1, 0.35)):
            back = 1 - 0.12 * k * (1 - u)
            hot = (1 - u) ** 6
            cc = np.clip(np.asarray(c, np.float32) * (1 + 0.5 * hot), 0, 255)
            out.append((x + math.cos(ang) * far * back, y + math.sin(ang) * far * back + gy * back,
                        r * (1.0 - 0.2 * k) * (1.15 - 0.5 * u), cc, a * f * fade))
    return out


def dissolve(frame_black, home, t, pitch=18):
    S = 2
    mask = Image.new("L", (W * S, H * S), 0)
    d = ImageDraw.Draw(mask)
    front, band = t * 1250, 380
    for j in range(int(H / pitch) + 2):
        for i in range(int(W / pitch) + 2):
            x, y = i * pitch, j * pitch
            f = min(1.0, max(0.0, (math.hypot(x - CX, y - CY) - front + band) / band))
            if f > 0:
                r = pitch * 0.74 * f ** 0.8
                d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=255)
    m = np.asarray(mask.resize((W, H), Image.LANCZOS), np.float32)[..., None] / 255
    hb = np.asarray(home, np.float32)
    return Image.fromarray((hb * (1 - m) + np.asarray(frame_black, np.float32) * m).astype(np.uint8))


# -- the light: flight.js's, here for the film ------------------------------------------------------
# each dot a lamp, hot in its middle, its own colour at its rim, soft past it; round the dots a
# near glow and a wide one; each row smeared sideways, short and bright to long and faint; the
# dots sharp in front. A dot's middle is as hot as the dot is bright, so the orange stays orange.
EDGE = 1.2
GLOW = [(0.6, 0.3), (3, 0.14), (8, 0.2)]                # (blur, dots; strength)
STREAK = [(4, 0.12), (8, 0.16), (16, 0.18), (28, 0.12)]  # (reach, dots; strength)
RINGS = [(1.0, None, 0.3), (0.9, None, 0.75), (0.8, None, 1.0),   # (radius, core share, alpha)
         (0.66, 0.4, 1.0), (0.54, 0.7, 1.0), (0.42, 1.0, 1.0)]


def lit_image(dots):
    from PIL import ImageFilter
    SS = spin.SS
    lamp = Image.new("RGB", (W * SS, H * SS))
    flat = Image.new("RGB", (W * SS, H * SS))
    dl, df = ImageDraw.Draw(lamp), ImageDraw.Draw(flat)
    for x, y, r, rgb, a in dots:
        if r <= 0.05 or a <= 0.01:
            continue
        c = np.asarray(rgb, np.float32)
        mx = max(c.max(), 1.0)
        sat = (mx - c.min()) / mx
        core = c + (255 - c) * 0.8 * (mx / 255) * (1 - 0.72 * sat)   # white-hot greys, hot orange
        X, Y = x * SS, y * SS
        df.ellipse([X - r * SS, Y - r * SS, X + r * SS, Y + r * SS], fill=tuple(int(v) for v in c * a))
        R = r * EDGE * SS
        for rho, share, al in RINGS:
            col = c if share is None else c * (1 - share) + core * share
            q = R * rho
            dl.ellipse([X - q, Y - q, X + q, Y + q], fill=tuple(int(v) for v in np.clip(col * al * a, 0, 255)))
    lamp = lamp.resize((W, H), Image.LANCZOS)
    flat = flat.resize((W, H), Image.LANCZOS)
    P = spin.P
    half = flat.resize((W // 2, H // 2), Image.BOX)
    glow = np.zeros((H // 2, W // 2, 3), np.float32)
    for b, k in GLOW:
        glow += np.asarray(half.filter(ImageFilter.GaussianBlur(P * b / 4)), np.float32) * k
    light = np.asarray(Image.fromarray(np.clip(glow, 0, 255).astype(np.uint8)).resize((W, H), Image.BILINEAR),
                       np.float32)
    for reach, k in STREAK:
        w = max(1, int(round(W / (reach * P))))
        light += np.asarray(lamp.resize((w, H), Image.BOX).resize((W, H), Image.BILINEAR), np.float32) * k
    a = np.clip(light / 255, 0, 1)
    l = np.asarray(lamp, np.float32) / 255
    out = 1 - (1 - a) * (1 - l)
    return Image.fromarray(np.clip(out * 255, 0, 255).astype(np.uint8))


# -- one frame ----------------------------------------------------------------------------------------

_swell_end = {}


def sub(t, t_in, t_out, fade=0.08):
    """A subtitle's alpha: on and off in a few frames, the film's way."""
    return min(ease((t - t_in) / fade), 1 - ease((t - t_out) / fade))


def text_items(t):
    items = []
    a = sub(t, HELLO_IN, SPIN0)                    # off as the magpie starts to spin
    if a > 0:
        items.append((HELLO, LS, TEXT_Y, a, 0))
    a = sub(t, LINE_IN, BURST, fade=0.0001) if t < BURST else 0
    if a > 0:
        items.append((LINE, LS, TEXT_Y, a, 0))
    a = sub(t, BURST, HOME[0] + 0.1, fade=0.0001) if t >= BURST else 0
    if a > 0:                                      # the same line, on the cut, as it bursts
        items.append((POP, POP_SIZE, TEXT_Y, a, 0))
    return items


def figure_dots(t, dt):
    if t < SPIN0:
        return dots_of(light_up(bird(t), t))
    if t < LAND:
        tau = t - SPIN0
        if 0.12 < tau < TA + 0.3:          # the fast part: a little motion blur
            return dots_of(blurred(spin_cells, t, dt, k=4))
        return dots_of(spin_cells(t))
    rest = t - LAND
    if t < SWELL[0]:
        return dots_of(kam_cells(rest))
    if t < BURST:
        v = (t - SWELL[0]) / SWELL[1]
        return dots_of(kam_cells(rest, **swell_state(v, t)))
    if "src" not in _swell_end:
        _swell_end["src"] = dots_of(kam_cells(BURST - LAND, **swell_state(0.999, BURST)))
    u = min(1.0, (t - BURST) / BURST_LEN)
    if u >= 1:
        return []
    return burst(_swell_end["src"], u)


def frame(t, dt, home):
    img = lit_image(figure_dots(t, dt))
    if SWELL[0] <= t < BURST + 0.25:
        v = min(1.0, (t - SWELL[0]) / SWELL[1])
        img = bloom(img, 0.9 * v ** 2 if t < BURST else 0.9 * (1 - (t - BURST) / 0.25) ** 2)
    img = words(img, text_items(t))
    if t >= HOME[0]:
        u = ease((t - HOME[0]) / HOME[1])
        img = dissolve(img, home, u) if u < 1 else home.copy()
    return img


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("home")
    ap.add_argument("--fps", type=float, default=30)
    ap.add_argument("--from", dest="t0", type=float, default=0.0)
    ap.add_argument("--to", dest="t1", type=float, default=END)
    ap.add_argument("--stills", help="write these times as PNGs here instead (comma list via --at)")
    ap.add_argument("--at", default="")
    ap.add_argument("--font", default=FONT, choices=sorted(FONTS))
    a = ap.parse_args()
    globals()["FONT"] = a.font
    home = Image.open(a.home).convert("RGB").resize((W, H))
    dt = 1 / a.fps
    if a.stills:
        os.makedirs(a.stills, exist_ok=True)
        for s in a.at.split(","):
            frame(float(s), dt, home).save(os.path.join(a.stills, f"t{float(s):05.2f}.png"))
        return
    tmp = a.out + ".frames"
    os.makedirs(tmp, exist_ok=True)
    n = int(round((a.t1 - a.t0) * a.fps))
    for i in range(n):
        t = a.t0 + i * dt
        frame(t, dt, home).save(os.path.join(tmp, f"{i:04d}.png"))
        if i % 30 == 0:
            print(f"{i}/{n}", flush=True)
    ff = flap.find_ffmpeg()
    subprocess.run([ff, "-v", "error", "-y", "-framerate", str(a.fps), "-i", os.path.join(tmp, "%04d.png"),
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-movflags", "+faststart",
                    a.out], check=True)
    shutil.rmtree(tmp)
    print("wrote", a.out)


if __name__ == "__main__":
    main()
