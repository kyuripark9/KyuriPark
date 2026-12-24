"""About's film: its times, grid and light. The picture is shot.py's since 2026-12-22: run that to make
the film, and this with --plan for the subtitles' times. What follows tells of the first film.

About's film (since 2026-12-13, the user's ask: "About 페이지를 오프닝 에니메이션처럼 영화처럼
에니메이션을 보여주는 방식으로 바꿔줘", and their pick: it plays by itself, as a film): Home's
opening (tools/opening/), shot the same way, told slowly with About's story.

    Black. The magpie's dots light up out of focus, the focus pulls in, and it beats its wings
    while the first step's words go by. As its wings pass level it spins into the orange
    persimmon, which turns slowly while the second step's go by. With the last step's line it
    swells, trembles, ripens redder and bursts ("Pop!"), and the burst's light burns the frame
    out to the page's white. The film stops there, as Home's does; the page develops out of it
    (assets/js/about-film.js).

The words are not in the picture: the page sets them over the film as subtitles, in its own
text (build.py's about_film), so they stay sharp at any size, read by screen readers, and the
film is cut to fill any window. This writes their times beside the film:

    assets/images/about/film.mp4   the film, 3600x2250 (a 1440x900 frame drawn as pixels at
                                   2.5x: frame() below), 24 fps, a keyframe a second
    assets/about/film.json         {"duration", "burst", "burn", "scenes": [{"figure", "at"}],
                                    "lines": [{"text", "at", "to"}], "place": {...}, "story"}

The words are site.json's about "story", cut into subtitles (subtitles()): each step's lead and
text a sentence at a time, the time each is on by its length; a text with no sentence's end in
it ("Kkachiul, Korea") a place's name, set small in the frame's corner while its step plays; a
link ("See my work") left to the page. Each step's figure is on for as long as its words take,
so the film is cut to the story: change the story and run this again (build.py says so).

    python3 tools/about/film.py [--crf 20] [--frames DIR] [--jobs N]
    python3 tools/about/film.py --stills DIR --at 1.0,6.5,16.6     # single frames
    python3 tools/about/film.py --plan                             # the times only

It needs what tools/opening/cine.py needs (Pillow, numpy, scipy, ffmpeg). About 3 minutes with
its frames drawn in 10 jobs side by side (--jobs, the cores but two; each job about 1 GB).
"""
import argparse, json, math, os, re, shutil, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "tools/opening"))
import video as V  # noqa: E402
import cine as C   # noqa: E402
import flap        # noqa: E402
import spin        # noqa: E402
import numpy as np                                 # noqa: E402
from PIL import Image, ImageDraw                   # noqa: E402
from scipy.ndimage import gaussian_filter          # noqa: E402

FILM = os.path.join(ROOT, "assets/images/about/film.mp4")
CUES = os.path.join(ROOT, "assets/about/film.json")
SITE = os.path.join(ROOT, "content/site.json")

FIRST = V.HELLO_IN   # the first line comes on (0.65 s, as the opening's "Hi, I'm Kyuri")
GAP = 0.12           # between one line and the next: off, then on, the film's way
PLACE = False        # the place's name ("Kkachiul, Korea") small in the frame's corner while the
                     # first step plays; off since later on 2026-12-13 (the user's ask: "이 글자
                     # 없애줘"); the steps' page still says it
SWELLS = 1.35        # s the persimmon swells before it bursts
WHITE = (0.86, 0.22) # s after the burst: the star's last gaps start to close, and how long they take
POP = (1.15, 0.30)   # s after the burst: "Pop!" starts to go, and how long it takes. It is up whole
                     # while the star opens, holds and fills the frame, and a while on the white
                     # (the user's ask of 2026-12-24: the page comes soon after the
                     # pop, so a visitor stays; it was 2.65 s, and 0.8 before that, too short)
HOLD = -0.25         # the last line of a step may be cut this much short to meet the wings: it
                     # stays on till the spin, so it is up at least its time less this


# The film was timed by these two lines as first worded, and keeps those times: their old lengths.
TIMED_AS = {"I grew up in a village full of magpies.": 49, "Back home, they bring good luck.": 41}


def read_time(text):
    """How long a line stays on: long enough to read it, by its length (about 21 letters a
    second, at least 1.5 s, at most 4.2)."""
    return min(4.2, max(1.5, 0.8 + 0.048 * TIMED_AS.get(text, len(text))))


SENTENCE = re.compile(r"(?<=[.!?])\s+(?=[A-Z\"'‘“])")
LINK = re.compile(r"^\s*\[[^\]]+\]\([^)]+\)\s*$")


def plain(text):
    """site.json's inline markup out: *words* and [label](url) as their words."""
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    return text.replace("*", "").strip()


def signature(story):
    """The story's words as plain text, each step's lead and texts, " / " between: build.py
    reads it the same way and asks for the film again when site.json's no longer match."""
    parts = []
    for step in story:
        texts = step.get("text") or []
        parts += [step["lead"]] + ([texts] if isinstance(texts, str) else texts)
    return " / ".join(plain(p) for p in parts if p.strip())


def subtitles(story):
    """site.json's about "story" as the film's words: [{"figure", "lines", "place"}]."""
    steps = []
    for step in story:
        texts = step.get("text") or []
        if isinstance(texts, str):
            texts = [texts]
        lines = [s for s in SENTENCE.split(plain(step["lead"])) if s]
        place = None
        for t in texts:
            if not t.strip() or LINK.match(t):
                continue                         # a link: the page's, not the film's
            t = plain(t)
            if not re.search(r"[.!?]$", t):      # no sentence: a place's name
                place = t
                continue
            lines += [s for s in SENTENCE.split(t) if s]
        steps.append({"figure": step["figure"], "lines": lines, "place": place})
    return steps


def plan(story):
    """The film's times from its words, and the opening's timeline set to them (video.py's and
    cine.py's globals, which their drawing reads)."""
    steps = subtitles(story)
    figures = [s["figure"] for s in steps]
    if figures != ["magpie", "persimmon", "pop"]:
        sys.exit(f"the film tells magpie, persimmon, pop in that order; the story has {figures}")
    lines, t = [], FIRST

    def say(text, at=None):
        nonlocal t
        at = t if at is None else at
        lines.append({"text": text, "at": round(at, 3), "to": round(at + read_time(text), 3)})
        t = at + read_time(text) + GAP

    # the magpie, beating its wings while its words go by; it spins as its wings next pass level
    for text in steps[0]["lines"]:
        say(text)
    end = lines[-1]["to"] + HOLD
    beats = math.ceil(end / V.BEAT - V.LEVEL)
    V.SPIN0 = (beats + V.LEVEL) * V.BEAT
    lines[-1]["to"] = round(V.SPIN0, 3)       # its last line goes as it starts to spin
    V.LAND = V.SPIN0 + V.TA + V.TB
    # the persimmon, turning slowly while the second step's words go by
    t = V.LAND + 0.15
    for text in steps[1]["lines"]:
        say(text)
    # the last step's line: the persimmon swells (as in the opening, 0.75 s after the line comes
    # on), bursts, and "Pop!" on the cut
    pop_in = t
    for text in steps[2]["lines"]:
        say(text)
    V.SWELL = (pop_in + 0.75, SWELLS)
    V.BURST = V.SWELL[0] + V.SWELL[1]
    V.LINE_IN = pop_in
    for line in lines[len(lines) - len(steps[2]["lines"]):]:
        line["to"] = round(min(line["to"], V.BURST), 3)
    lines[-1]["to"] = round(V.BURST, 3)
    C.BURN = (V.BURST + WHITE[0], WHITE[1])
    gone = (V.BURST + POP[0], V.BURST + POP[0] + POP[1])       # "Pop!", off the white
    C.DEVELOP = (gone[1] + C.HOLD, 1.0)
    C.OPEN = (C.DEVELOP[0] + 0.3, 0.85)
    C.END = C.OPEN[0] + C.OPEN[1] + 0.6
    V.HOME = (V.BURST + 0.65, 0.65)
    lines.append({"text": V.POP, "at": round(V.BURST, 3), "to": round(gone[1], 3),
                  "pop": True})
    place = None
    if PLACE and steps[0]["place"]:
        place = {"text": steps[0]["place"], "at": round(FIRST + 0.5, 3), "to": round(V.SPIN0 - 0.15, 3)}
    frames = int(math.ceil(C.DEVELOP[0] * C.FPS))
    return {
        "duration": round(frames / C.FPS, 3),
        "burst": round(V.BURST, 3),
        "burn": [round(gone[0], 3), round(gone[1], 3)],
        "scenes": [{"figure": "magpie", "at": 0}, {"figure": "persimmon", "at": round(V.SPIN0, 3)},
                   {"figure": "pop", "at": round(pop_in, 3)}],
        "lines": lines,
        "place": place,
        "story": signature(story),
    }, frames


# -- the film as pixels -----------------------------------------------------------------------------
# Since 2026-12-14 (the user's asks: "검은 배경에 지글지글한 효과를 없애줘", and of the magpie: "애니메이션의
# 화질을 높아보이게. 픽셀에니메이션으로. 다만 빛번짐과 빈티지한 느낌은 유지"), the film is drawn here and
# not by cine.py's frame(), which Home's opening keeps: the same figures, light and burn, but
#   - at 2.5 times the frame's size, 3600 x 2250, so a Retina window shows the dots in its own
#     pixels, not a 1440-wide film blown up (and the page's cover crop of a wide window less so);
#   - each dot on a whole pixel, 11 px apart (spin.P 4.4 x 2.5), its middle a pixel's middle, all
#     drawn alike: no beat across the rows (the 4.4 px grid's moire);
#   - the grid held still: no camera push-in (the burst's kick stays, once the dots fly free),
#     and one moment a frame, not a half shutter's three blended, so the dots change from frame
#     to frame as pixels do (the spin's fast part keeps video.py's blend of the dots' sizes);
#   - the black clean: no grain in it (it boiled in the encode), the cool lift even over the
#     whole frame, under the vignette's fall-off; the grain only in the light, finer, and a
#     still dither of a fraction of a level against banding in the glow's falloff;
#   - the light as it was: each dot a lamp, the near and wide glow, the rows' streaks, the warm
#     halation, the focus pull at the start, the burn to white; the glow a little stronger.
S = 2.5                 # device px a frame px
SS = 2                  # the lamps drawn at twice that, then averaged down: round, clean-edged
WD, HD = int(C.W * S), int(C.H * S)
GLOW = 1.3              # the glow round the dots, of the opening's: crisp dots show their black
                        # between them, which the old film's softness filled with light
GRAIN = 0.6             # of the opening's grain, in the light only
GRAIN_GATE = (0.03, 0.12)   # the light's level where the grain starts and is whole


def _shrink(a, k):
    """A (h, w, 3) float image's k x k blocks averaged."""
    h, w = a.shape[0] // k, a.shape[1] // k
    return a[:h * k, :w * k].reshape(h, k, w, k, -1).mean(axis=(1, 3))


def _grow(a, size=(WD, HD)):
    """A float image brought up to size, bilinear, channel by channel (PIL's "F": float32)."""
    return np.stack([np.asarray(Image.fromarray(np.ascontiguousarray(a[..., i], np.float32), "F")
                                .resize(size, Image.BILINEAR)) for i in range(a.shape[-1])], -1)


def _blur(a, sig):
    return np.stack([gaussian_filter(a[..., i], sig) for i in range(a.shape[-1])], -1)


def lit(dots, z):
    """The dots as lamps at S, with the glow and the rows' streaks: cine.lit's light, drawn
    on whole pixels."""
    lamp = Image.new("RGB", (WD * SS, HD * SS))
    flat = Image.new("RGB", (C.W * 2, C.H * 2))     # for the glow only, soft anyway
    dl, df = ImageDraw.Draw(lamp), ImageDraw.Draw(flat)
    bok = np.zeros((HD, WD, 3), np.float32)
    for dot in dots:
        x, y, r, rgb, a = dot[:5]
        blur = dot[5] if len(dot) > 5 else 0.0
        if r <= 0.05 or a <= 0.01:
            continue
        x, y = C.CX + (x - C.CX) * z, C.CY + (y - C.CY) * z + C.OY
        r, blur = r * z, blur * z
        c = np.asarray(rgb, np.float32)
        if blur > 0.8:                              # past the focus: a soft disc (the burst)
            x, y, R = x * S, y * S, (r * V.EDGE + blur) * S
            k = min(1.0, 2.4 * (r * V.EDGE * S / R) ** 2)
            x0, x1 = max(0, int(x - R - 1)), min(WD, int(x + R + 2))
            y0, y1 = max(0, int(y - R - 1)), min(HD, int(y + R + 2))
            if x0 >= x1 or y0 >= y1:
                continue
            yy, xx = np.mgrid[y0:y1, x0:x1]
            dist = np.hypot(xx + 0.5 - x, yy + 0.5 - y)
            m = np.clip(R + 0.5 - dist, 0, 1) * (1 + 0.35 * np.clip((dist - 0.7 * R) / (0.3 * R), 0, 1))
            bok[y0:y1, x0:x1] += m[..., None] * (c * a * k)
            continue
        df.ellipse([(x - r) * 2, (y - r) * 2, (x + r) * 2, (y + r) * 2], fill=tuple(int(v) for v in c * a))
        mx = max(c.max(), 1.0)
        sat = (mx - c.min()) / mx
        core = c + (255 - c) * 0.8 * (mx / 255) * (1 - 0.72 * sat)
        X, Y = (x * S + 0.5) * SS, (y * S + 0.5) * SS   # a pixel's middle
        R = r * V.EDGE * S * SS
        for rho, share, al in V.RINGS:
            col = c if share is None else c * (1 - share) + core * share
            q = R * rho
            dl.ellipse([X - q, Y - q, X + q, Y + q], fill=tuple(int(v) for v in np.clip(col * al * a, 0, 255)))
    lamp = lamp.resize((WD, HD), Image.BOX)
    P = spin.P * z
    half = np.asarray(flat.resize((C.W // 2, C.H // 2), Image.BOX), np.float32) / 255
    glow = sum(_blur(half, P * b / 4) * k for b, k in V.GLOW) * GLOW
    light = _grow(glow)
    for reach, k in V.STREAK:
        w = max(1, int(round(C.W / (reach * P))))
        light += np.asarray(lamp.resize((w, HD), Image.BOX).resize((WD, HD), Image.BILINEAR), np.float32) / 255 * k
    a = np.clip(light, 0, 1)
    l = np.asarray(lamp, np.float32) / 255
    return np.clip(1 - (1 - a) * (1 - l) + bok / 255, 0, 1)


_yy, _xx = np.mgrid[0:HD, 0:WD].astype(np.float32)
_rn = np.hypot((_xx - WD / 2) / (WD / 2), (_yy - HD / 2) / (HD / 2) * 0.62)
VIGNETTE = (1 - 0.26 * np.clip(_rn, 0, 1.6) ** 2.2)[..., None].astype(np.float32)
_fr = np.hypot((_xx - C.FLOOD_C[0] * S) / (WD / 2), (_yy - C.FLOOD_C[1] * S) / (HD / 2))[..., None]
DITHER = (np.random.default_rng(7).random((HD, WD, 1), np.float32) - 0.5) / 255
del _yy, _xx, _rn


def burn(img, b):
    """cine.burn at S."""
    if b <= 0:
        return img
    bloom = _grow(_blur(_shrink(img, int(2 * S)), 2 + 22 * b))
    x = img + bloom * (2 + 10 * b) * b
    x = 1 - np.exp(-x * (1 + 3 * b))
    front = -0.35 + 2.35 * b ** 1.25
    m = np.clip((front - _fr) / 0.55, 0, 1)
    m = m * m * (3 - 2 * m)
    band = 4 * m * (1 - m)
    lit_ = C.PAPER * (1 - band * C.AMBER)
    return np.clip(x * (1 - m) + lit_ * m + band * 0.25 * (1 - C.AMBER) * (1 - m), 0, 1)


def look(img, t, n, vig):
    """The film's look: halation, vignette, the cool lift, and grain in the light only."""
    on = V.ease(t / 0.3)
    lum = img.max(-1)
    hi = np.clip((lum - 0.5) / 0.5, 0, 1)[..., None] * img
    hal = _grow(_blur(_shrink(hi, int(2 * S)), 5))
    img = 1 - (1 - img) * (1 - hal.max(-1, keepdims=True) * np.array((0.5, 0.17, 0.08), np.float32))
    img = img * VIGNETTE ** vig
    img = img + C.LIFT * on * (1 - img)
    L = img.mean(-1)
    gate = np.clip((L - GRAIN_GATE[0]) / (GRAIN_GATE[1] - GRAIN_GATE[0]), 0, 1)
    rows, cols = np.nonzero(gate.any(1))[0], np.nonzero(gate.any(0))[0]
    if len(rows) and GRAIN > 0:
        y0, y1, x0, x1 = rows[0], rows[-1] + 1, cols[0], cols[-1] + 1
        g = gaussian_filter(np.random.default_rng(1000 + n).standard_normal((y1 - y0, x1 - x0))
                            .astype(np.float32), 0.6 * S)
        g *= 0.75 / max(float(g.std()), 1e-6)
        l = L[y0:y1, x0:x1]
        amp = 0.05 * np.sqrt(l) * (1 - l) * gate[y0:y1, x0:x1] * GRAIN * on
        img[y0:y1, x0:x1] += (g * amp)[..., None]
    return np.clip(img, 0, 1)


def frame(t, n):
    """The frame at t: the figures at one moment, as pixels; out of focus at first; burnt to
    white at the end."""
    z = 1.0
    if t >= V.BURST:
        z += 0.035 * math.exp(-9 * (t - V.BURST))  # the kick, as the dots fly free
    img = lit(V.figure_dots(t, 1 / C.FPS), z)
    R = C.FOCUS[2] * (1 - V.ease((t - C.FOCUS[0]) / C.FOCUS[1])) * S
    img = C.defocus(img, R).astype(np.float32)
    b = V.ease((t - C.BURN[0]) / C.BURN[1])
    img = burn(img, b)
    img = look(img, t, n, vig=1 - 0.6 * b)
    return Image.fromarray((np.clip(img + DITHER, 0, 1) * 255 + 0.5).astype(np.uint8))


def write_cues(cues):
    os.makedirs(os.path.dirname(CUES), exist_ok=True)
    with open(CUES, "w") as f:
        json.dump(cues, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print("wrote", os.path.relpath(CUES, ROOT))


def render(frames, tmp, part=None):
    """The frames into tmp as PNGs (those there already kept); part "i/n": every n-th from i."""
    i0, n = (int(v) for v in part.split("/")) if part else (0, 1)
    for i in range(i0, frames, n):
        name = os.path.join(tmp, f"{i:04d}.png")
        if not os.path.exists(name):
            frame(i / C.FPS, i).save(name + ".png")
            os.replace(name + ".png", name)      # whole, or not there
        if (i - i0) % (24 * n) == 0:
            print(f"{i}/{frames}", flush=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--plan", action="store_true", help="write the times only")
    ap.add_argument("--stills")
    ap.add_argument("--at", default="")
    ap.add_argument("--crf", default="20")
    ap.add_argument("--frames", help="keep the frames in this folder (and reuse them if there)")
    ap.add_argument("--jobs", type=int, default=max(1, (os.cpu_count() or 2) - 2),
                    help="frames drawn side by side, each job a process")
    ap.add_argument("--part", help=argparse.SUPPRESS)   # a job's share: "i/n"
    ap.add_argument("--paper", default="ffffff", help="the page's white, as hex")
    a = ap.parse_args()
    story = json.load(open(SITE))["about"]["story"]
    cues, frames = plan(story)
    V.FONT = "franklin"
    V.text_items = lambda t: []               # the words are the page's
    C.PAPER[:] = [int(a.paper[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    if a.part:
        render(frames, a.frames, a.part)
        return
    for line in cues["lines"]:
        print(f'{line["at"]:6.2f} {line["to"]:6.2f}  {line["text"]}')
    print(f'spin {V.SPIN0:.2f}  land {V.LAND:.2f}  swell {V.SWELL[0]:.2f}  burst {V.BURST:.2f}  '
          f'white {C.DEVELOP[0]:.2f}  ({frames} frames)')
    if a.stills:
        os.makedirs(a.stills, exist_ok=True)
        for s in a.at.split(","):
            t = float(s)
            frame(t, int(t * C.FPS)).save(os.path.join(a.stills, f"t{t:05.2f}.png"))
        return
    if a.plan:
        write_cues(cues)
        return
    if not a.frames:
        sys.exit("The film is drawn by tools/about/shot.py now; --plan writes its times, --frames DIR draws the first film")
    tmp = a.frames
    os.makedirs(tmp, exist_ok=True)
    jobs = [subprocess.Popen([sys.executable, os.path.abspath(__file__), "--frames", tmp,
                              "--paper", a.paper, "--part", f"{i}/{a.jobs}"])
            for i in range(a.jobs)]
    if any(j.wait() for j in jobs):
        sys.exit("a job failed; run again with --frames to keep what was drawn")
    os.makedirs(os.path.dirname(FILM), exist_ok=True)
    # a keyframe every second, so the replay and the still are found at once; written aside
    # and moved in whole, so the site never serves half a film
    out = FILM + ".part.mp4"
    subprocess.run([flap.find_ffmpeg(), "-v", "error", "-y", "-framerate", str(C.FPS),
                    "-i", os.path.join(tmp, "%04d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p",
                    "-crf", a.crf, "-preset", "slow", "-g", str(C.FPS),
                    "-keyint_min", str(C.FPS), "-an", "-movflags", "+faststart", out], check=True)
    os.replace(out, FILM)
    if not a.frames:
        shutil.rmtree(tmp)
    print("wrote", os.path.relpath(FILM, ROOT), f"{os.path.getsize(FILM) / 1e6:.1f} MB")
    write_cues(cues)     # last, with the film it times, so the two never disagree for long


if __name__ == "__main__":
    main()
