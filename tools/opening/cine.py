"""The opening as film (2026-12-13): video.py's cut, shot like a film.

    python3 cine.py OUT.mp4 HOME_PNG [--stills DIR --at 1.0,2.0]

The whole frame, with no bars (2026-12-13, the user's ask: "위아래 검은 띠 잘리는 건
없애줘"; it was shot in scope, 2.39:1, the bars opening onto Home at the end, till then);
24 fps with a half shutter; the camera
pushing in slowly all the way to the burst, a small kick as it bursts; the focus pulled in at
the start, the dots lighting up out of focus first; the burst's nearer dots flying past the
focus into bokeh; fine grain, a faint halation round the lights, a cool lift in the
blacks, a soft vignette; subtitles set clean over it all, a little tracked.

    python3 cine.py OUT.mp4 --web [--paper ffffff]

The site's cut (assets/images/opening/opening.mp4): it stops once the burst has burned the
frame out to the page's white (DEVELOP's start), with no Home in it; the site's opening.js
develops the page itself out of that white. Since 2026-12-14 it is drawn as pixels by
pixels.py (3600 x 2250, a clean black, the dots on whole pixels, no push-in, no half shutter;
About's film's fix, the user's ask), its frames in --jobs processes side by side, and with no
words in it: the page sets the subtitles over it as About's are (the user's ask, the same day:
"오프닝 페이지의 자막을 about 페이지의 자막과 사이즈를 맞춰줘"), at the times this writes beside the
film, assets/images/opening/opening.json: {"duration", "burst", "burn", "lines": [{"text", "at",
"to", "pop"}]} (build.py's opening reads it).
"""
import argparse, math, os, random, shutil, subprocess, sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, zoom
from scipy.signal import fftconvolve

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import video as V  # noqa: E402
import spin  # noqa: E402
import flap  # noqa: E402

W, H, CX, CY = V.W, V.H, V.CX, V.CY
FPS = 24
OY = 22                                        # the figure a little lower
V.TEXT_Y = 701                                 # the subtitles where they were in scope, 50 px above
                                               # the picture's foot: a window wider than 16:10
                                               # (most, with a browser's bars) cuts the frame's
                                               # foot off on the site
TRACK = 0.6                                    # px between letters
FOCUS = (0.1, 0.95, 12.0)                      # pull: start, length, first blur radius px
# the end: the burst's light floods the picture and it burns out to white, like film over-
# exposed; out of the white Home develops, out of focus and a little close at first, coming
# into focus as it settles; the grain and the vignette go as it does, so it ends on the page
# itself (the site's cut stops at the white, and opening.js develops the page)
BURN = (V.BURST + 0.28, 0.5)                   # the burn to white
HOLD = 0.05                                    # all white
DEVELOP = (BURN[0] + BURN[1] + HOLD, 1.0)      # Home out of the white
OPEN = (DEVELOP[0] + 0.3, 0.85)                # the film's look goes
END = OPEN[0] + OPEN[1] + 0.6
PAPER = np.ones(3, np.float32)                 # Home's own white, read from the picture in main()


def camera(t):
    z = 1 + 0.07 * V.ease(t / V.BURST)          # the slow push-in
    if t >= V.BURST:
        z += 0.035 * math.exp(-9 * (t - V.BURST))   # the kick
    return z


# -- the burst, its nearer dots flying out of focus -------------------------------------------------

def burst(src, u, seed=5):
    rnd = random.Random(seed)
    out = []
    for x, y, r, c, a in src:
        vx, vy = x - CX, y - CY
        d = math.hypot(vx, vy) or 1
        ang = math.atan2(vy, vx) + rnd.uniform(-0.3, 0.3)
        speed = (0.7 + 1.8 * rnd.random() ** 0.8) * (0.6 + d / 90)
        near = rnd.random() < 0.26
        soft = 8 + 26 * rnd.random()
        far = 230 * speed * (1 - (1 - u) ** 3.2) * (1.55 if near else 1.0)
        gy = 80 * u * u
        fade = (1 - u ** 1.6)
        hot = (1 - u) ** 6
        cc = np.clip(np.asarray(c, np.float32) * (1 + 0.5 * hot), 0, 255)
        if near:
            out.append((x + math.cos(ang) * far, y + math.sin(ang) * far + gy,
                        r * (1.15 - 0.3 * u), cc, a * fade, soft * u ** 1.1))
            continue
        for k, f in ((0, 1.0), (1, 0.3)):
            back = 1 - 0.12 * k * (1 - u)
            out.append((x + math.cos(ang) * far * back, y + math.sin(ang) * far * back + gy * back,
                        r * (1.0 - 0.2 * k) * (1.15 - 0.5 * u), cc, a * f * fade))
    return out


V.burst = burst

# one shake a frame: the shutter's three moments share it, so the tremble stays crisp
_swell = V.swell_state
V.swell_state = lambda v, t: _swell(v, math.floor(t * FPS) / FPS)


# -- the light, under the camera --------------------------------------------------------------------

def lit(dots, z):
    SS = spin.SS
    lamp = Image.new("RGB", (W * SS, H * SS))
    flat = Image.new("RGB", (W * SS, H * SS))
    dl, df = ImageDraw.Draw(lamp), ImageDraw.Draw(flat)
    bok = np.zeros((H, W, 3), np.float32)
    for dot in dots:
        x, y, r, rgb, a = dot[:5]
        blur = dot[5] if len(dot) > 5 else 0.0
        if r <= 0.05 or a <= 0.01:
            continue
        x, y = CX + (x - CX) * z, CY + (y - CY) * z + OY
        r, blur = r * z, blur * z
        c = np.asarray(rgb, np.float32)
        if blur > 0.8:                              # past the focus: a soft disc, its rim a little bright
            R = r * V.EDGE + blur
            k = min(1.0, 2.4 * (r * V.EDGE / R) ** 2)
            x0, x1 = max(0, int(x - R - 1)), min(W, int(x + R + 2))
            y0, y1 = max(0, int(y - R - 1)), min(H, int(y + R + 2))
            if x0 >= x1 or y0 >= y1:
                continue
            yy, xx = np.mgrid[y0:y1, x0:x1]
            dist = np.hypot(xx + 0.5 - x, yy + 0.5 - y)
            m = np.clip(R + 0.5 - dist, 0, 1) * (1 + 0.35 * np.clip((dist - 0.7 * R) / (0.3 * R), 0, 1))
            bok[y0:y1, x0:x1] += m[..., None] * (c * a * k)
            continue
        mx = max(c.max(), 1.0)
        sat = (mx - c.min()) / mx
        core = c + (255 - c) * 0.8 * (mx / 255) * (1 - 0.72 * sat)
        X, Y = x * SS, y * SS
        df.ellipse([X - r * SS, Y - r * SS, X + r * SS, Y + r * SS], fill=tuple(int(v) for v in c * a))
        R = r * V.EDGE * SS
        for rho, share, al in V.RINGS:
            col = c if share is None else c * (1 - share) + core * share
            q = R * rho
            dl.ellipse([X - q, Y - q, X + q, Y + q], fill=tuple(int(v) for v in np.clip(col * al * a, 0, 255)))
    lamp = lamp.resize((W, H), Image.LANCZOS)
    flat = flat.resize((W, H), Image.LANCZOS)
    P = spin.P * z
    half = flat.resize((W // 2, H // 2), Image.BOX)
    glow = np.zeros((H // 2, W // 2, 3), np.float32)
    for b, k in V.GLOW:
        glow += np.asarray(half.filter(ImageFilter.GaussianBlur(P * b / 4)), np.float32) * k
    light = np.asarray(Image.fromarray(np.clip(glow, 0, 255).astype(np.uint8)).resize((W, H), Image.BILINEAR),
                       np.float32)
    for reach, k in V.STREAK:
        w = max(1, int(round(W / (reach * P))))
        light += np.asarray(lamp.resize((w, H), Image.BOX).resize((W, H), Image.BILINEAR), np.float32) * k
    a = np.clip(light / 255, 0, 1)
    l = np.asarray(lamp, np.float32) / 255
    return np.clip(1 - (1 - a) * (1 - l) + bok / 255, 0, 1)     # 0..1 float


def defocus(img, R):
    if R < 0.4:
        return img
    n = int(math.ceil(R)) + 1
    yy, xx = np.mgrid[-n:n + 1, -n:n + 1]
    k = np.clip(R + 0.5 - np.hypot(xx, yy), 0, 1)
    k /= k.sum()
    return np.stack([fftconvolve(img[..., i], k, mode="same") for i in range(3)], -1).clip(0, 1)


# -- the film's look --------------------------------------------------------------------------------

_yy, _xx = np.mgrid[0:H, 0:W]
_rn = np.hypot((_xx - W / 2) / (W / 2), (_yy - H / 2) / (H / 2) * 0.62)
VIGNETTE = (1 - 0.26 * np.clip(_rn, 0, 1.6) ** 2.2)[..., None]
LIFT = np.array((2.6, 3.4, 5.2), np.float32) / 255          # a cool lift in the blacks


def up2(a):
    return zoom(a, (H / a.shape[0], W / a.shape[1], 1), order=1)[:H, :W]


def look(img, t, n, k=1.0, vig=None):
    on = V.ease(t / 0.3) * k                                  # the projector comes on; k: how much film
    # halation: the lights' warm bleed
    lum = img.max(-1)
    hi = np.clip((lum - 0.5) / 0.5, 0, 1)[..., None] * img
    small = hi[::2, ::2]
    hal = np.stack([gaussian_filter(small[..., i], 5) for i in range(3)], -1)
    hal = up2(hal)
    img = 1 - (1 - img) * (1 - hal.max(-1, keepdims=True) * np.array((0.5, 0.17, 0.08), np.float32) * k)
    # lift, vignette, grain
    img = (img + LIFT * on * (1 - img)) * VIGNETTE ** (k if vig is None else vig)
    rng = np.random.default_rng(1000 + n)
    g = gaussian_filter(rng.standard_normal((H, W)).astype(np.float32), 0.6) * 1.6
    L = img.mean(-1, keepdims=True)
    amp = (0.011 + 0.05 * np.sqrt(np.clip(L, 0, 1)) * (1 - L)) * on
    img = img + g[..., None] * amp
    return np.clip(img, 0, 1)


def subtitles(img, items):
    over = Image.new("RGBA", img.size, (0, 0, 0, 0))
    shade = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d, ds = ImageDraw.Draw(over), ImageDraw.Draw(shade)
    for text, size, y, a, dy in items:
        if a <= 0.01:
            continue
        f = V.bodoni(size)
        width = f.getlength(text) + TRACK * (len(text) - 1)
        x0, y0 = W / 2 - width / 2, y + dy + size * 0.34
        for i, ch in enumerate(text):
            x = x0 + f.getlength(text[:i]) + TRACK * i
            ds.text((x + 1, y0 + 2), ch, font=f, fill=(0, 0, 0, int(220 * a)), anchor="ls")
            d.text((x, y0), ch, font=f, fill=V.SUB + (int(255 * a),), anchor="ls")
    out = img.convert("RGBA")
    out.alpha_composite(shade.filter(ImageFilter.GaussianBlur(2.2)))
    out.alpha_composite(over)
    return out.convert("RGB")


FLOOD_C = (CX, CY + OY)                         # where it burst, on the screen
_fr = np.hypot((_xx - FLOOD_C[0]) / (W / 2), (_yy - FLOOD_C[1]) / (H / 2)).astype(np.float32)[..., None]
AMBER = np.array((0.0, 0.2, 0.46), np.float32)  # what the flood's leading edge takes out: amber


def burn(img, b):
    """Over-exposure, b 0..1: the burst's light floods the picture from where it burst; its
    dots bloom wider and brighter first, then a front of light runs out to the frame's edges,
    amber at its leading edge, Home's white behind it."""
    if b <= 0:
        return img
    small = img[::2, ::2]
    sig = 2 + 22 * b
    bloom = up2(np.stack([gaussian_filter(small[..., i], sig) for i in range(3)], -1))
    x = img + bloom * (2 + 10 * b) * b
    x = 1 - np.exp(-x * (1 + 3 * b))                          # the film's shoulder: bright goes soft
    front = -0.35 + 2.35 * b ** 1.25                          # past the frame's corners (1.41) by 1
    m = np.clip((front - _fr) / 0.55, 0, 1)
    m = m * m * (3 - 2 * m)
    band = 4 * m * (1 - m)
    lit = PAPER * (1 - band * AMBER)
    return np.clip(x * (1 - m) + lit * m + band * 0.25 * (1 - AMBER) * (1 - m), 0, 1)


def develop(home, u):
    """Home out of the white, u 0..1: out of focus and a little close at first; its darks come
    up last, as a print develops."""
    z = 1 + 0.06 * (1 - V.ease_out(u, 2.2))
    R = 16 * (1 - V.ease(u / 0.85))
    im = home
    if z > 1.0005:
        big = home.resize((int(round(W * z)), int(round(H * z))), Image.BICUBIC)
        x0, y0 = (big.width - W) // 2, (big.height - H) // 2
        im = big.crop((x0, y0, x0 + W, y0 + H))
    a = defocus(np.asarray(im, np.float32) / 255, R)
    w = (1 - V.ease(u / 0.9)) ** 1.3                           # the white still on it
    dark = 1 - a.mean(-1, keepdims=True)
    w = np.clip(w * (1 + 0.8 * dark), 0, 1)                   # darks held under the white longer
    return a * (1 - w) + PAPER * w


def frame(t, n, home):
    dt = 1 / FPS
    k_film = 1 - V.ease((t - OPEN[0]) / OPEN[1])
    if t < DEVELOP[0]:
        acc = None
        for s in (-0.25, 0.0, 0.25):                          # a half shutter: three moments a frame
            ts = max(0.0, t + s * dt)
            im = lit(V.figure_dots(ts, dt / 3), camera(ts))
            acc = im if acc is None else acc + im
        img = acc / 3
        R = FOCUS[2] * (1 - V.ease((t - FOCUS[0]) / FOCUS[1]))
        img = defocus(img, R)
        b = V.ease((t - BURN[0]) / BURN[1])
        img = burn(img, b)
        img = look(img, t, n, 1.0, vig=1 - 0.6 * b)       # the white keeps a little of the frame's fall-off
        items = [(tx, sz, y, a * (1 - b) ** 2, dy) for tx, sz, y, a, dy in V.text_items(t)]
    else:
        u = (t - DEVELOP[0]) / DEVELOP[1]
        img = develop(home, u) if u < 1 else np.asarray(home, np.float32) / 255
        if k_film > 0.001:
            img = look(img, t, n, k_film, vig=0.4 * k_film)
        items = []
    film = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
    return subtitles(film, items)


CUES = os.path.join(spin.ROOT, "assets/images/opening/opening.json")


def cues(n):
    """The subtitles' times, as video.py's text_items has them: each on and off in a few frames
    (the page's 80 ms), "Pop!" on the cut as it bursts, fading as the burn takes the frame."""
    r = lambda v: round(float(v), 3)
    return {
        "duration": r(n / FPS),
        "burst": r(V.BURST),
        "burn": [r(BURN[0]), r(BURN[0] + BURN[1])],
        "lines": [{"text": V.HELLO, "at": r(V.HELLO_IN), "to": r(V.SPIN0)},
                  {"text": V.LINE, "at": r(V.LINE_IN), "to": r(V.BURST)},
                  {"text": V.POP, "at": r(V.BURST), "to": r(min(V.HOME[0] + 0.1, BURN[0] + BURN[1])),
                   "pop": True}],
    }


def write_cues(n):
    import json
    os.makedirs(os.path.dirname(CUES), exist_ok=True)
    with open(CUES, "w") as f:
        json.dump(cues(n), f, ensure_ascii=False, indent=1)
        f.write("\n")
    print("wrote", os.path.relpath(CUES, spin.ROOT))


def web(a):
    """The site's cut, drawn as pixels (pixels.py), no words in it: up to the white, a keyframe
    every second (a click jumps to the burst without decoding the whole film up to it), written
    aside and moved in whole, so the site never serves half a film; then the subtitles' times."""
    import pixels as P
    V.text_items = lambda t: []                # the words are the page's
    n = int(math.ceil(DEVELOP[0] * FPS))
    if a.cues_only:
        write_cues(n)
        return
    if a.stills:
        os.makedirs(a.stills, exist_ok=True)
        for s in a.at.split(","):
            t = float(s)
            P.frame(t, int(t * FPS)).save(os.path.join(a.stills, f"t{t:05.2f}.png"))
        return
    tmp = a.frames or a.out + ".frames"
    os.makedirs(tmp, exist_ok=True)
    if a.part:
        i0, k = (int(v) for v in a.part.split("/"))
        for i in range(i0, n, k):
            name = os.path.join(tmp, f"{i:04d}.png")
            if not os.path.exists(name):
                P.frame(i / FPS, i).save(name + ".png")
                os.replace(name + ".png", name)          # whole, or not there
            if (i - i0) % (24 * k) == 0:
                print(f"{i}/{n}", flush=True)
        return
    print(f"{n} frames, {P.WD}x{P.HD}, {a.jobs} jobs")
    jobs = [subprocess.Popen([sys.executable, os.path.abspath(__file__), a.out, "--web",
                              "--paper", a.paper, "--frames", tmp, "--part", f"{i}/{a.jobs}"])
            for i in range(a.jobs)]
    if any(j.wait() for j in jobs):
        sys.exit("a job failed; run again with --frames to keep what was drawn")
    out = a.out + ".part.mp4"
    subprocess.run([flap.find_ffmpeg(), "-v", "error", "-y", "-framerate", str(FPS),
                    "-i", os.path.join(tmp, "%04d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p",
                    "-crf", a.crf, "-preset", "slow", "-g", str(FPS), "-keyint_min", str(FPS),
                    "-an", "-movflags", "+faststart", out], check=True)
    os.replace(out, a.out)
    if not a.frames:
        shutil.rmtree(tmp)
    print("wrote", a.out, f"{os.path.getsize(a.out) / 1e6:.1f} MB")
    write_cues(n)        # last, with the film it times, so the two never disagree for long


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("home", nargs="?")
    ap.add_argument("--web", action="store_true", help="the site's cut: up to the white, no Home")
    ap.add_argument("--paper", default="ffffff", help="--web: the page's white, as hex")
    ap.add_argument("--stills")
    ap.add_argument("--at", default="")
    ap.add_argument("--crf", default="14")
    ap.add_argument("--frames", help="keep the frames in this folder (and reuse them if there)")
    ap.add_argument("--jobs", type=int, default=max(1, (os.cpu_count() or 2) - 2),
                    help="--web: frames drawn side by side, each job a process (about 1 GB each)")
    ap.add_argument("--part", help=argparse.SUPPRESS)   # a job's share: "i/n"
    ap.add_argument("--cues-only", action="store_true", help="--web: write the subtitles' times only")
    a = ap.parse_args()
    V.FONT = "franklin"
    if a.web:
        home = None
        PAPER[:] = np.array([int(a.paper[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255
        web(a)
        return
    elif not a.home:
        ap.error("HOME_PNG is needed, except with --web")
    else:
        home = Image.open(a.home).convert("RGB").resize((W, H))
        px = np.asarray(home)[40:220].reshape(-1, 3)          # the headline's band: the page itself
        vals, counts = np.unique(px, axis=0, return_counts=True)
        PAPER[:] = vals[counts.argmax()].astype(np.float32) / 255     # Home's commonest colour
    print("paper", (PAPER * 255).round())
    if a.stills:
        os.makedirs(a.stills, exist_ok=True)
        for s in a.at.split(","):
            t = float(s)
            frame(t, int(t * FPS), home).save(os.path.join(a.stills, f"t{t:05.2f}.png"))
        return
    tmp = a.frames or a.out + ".frames"
    os.makedirs(tmp, exist_ok=True)
    n = int(math.ceil(DEVELOP[0] * FPS)) if a.web else int(round(END * FPS))
    for i in range(n):
        name = os.path.join(tmp, f"{i:04d}.png")
        if not (a.frames and os.path.exists(name)):
            frame(i / FPS, i, home).save(name)
        if i % 24 == 0:
            print(f"{i}/{n}", flush=True)
    # the site's cut: a keyframe every second, so a click jumps to the burst without decoding
    # the whole film up to it
    gop = ["-g", str(FPS), "-keyint_min", str(FPS)] if a.web else []
    ff = flap.find_ffmpeg()
    subprocess.run([ff, "-v", "error", "-y", "-framerate", str(FPS), "-i", os.path.join(tmp, "%04d.png"),
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", a.crf, "-preset", "slow",
                    "-tune", "grain", *gop, "-an", "-movflags", "+faststart", a.out], check=True)
    if not a.frames:
        shutil.rmtree(tmp)
    print("wrote", a.out)


if __name__ == "__main__":
    main()
