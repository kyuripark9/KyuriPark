"""Not the site's film since 2026-12-24: that is machine/about.py's and machine/film.py's, and running this would write over it.

About's film from 2026-12-22 to then: one calm shot, the glow only where something gives light (glows()).
Its times, grid and light are film.py's; flock.py and clover.py hold the birds and the clover.
One thing in the middle all through, magpie, clover, persimmon, each turning into the next by the film's
own spin (tools/opening/video.py's), and nothing else changing but what is quietly round it:

    2.3   other magpies fly in beside it, and on ahead
    5.9   it spins into the clover (clover.py: a solid, half the gray of the persimmon's calyx, half a lighter one)
    8.3   the clover spins into the persimmon, which stays, turning slowly; magpies pass behind it and before it
    16.1  a cursor draws its selection
    17.7  four signs, each the look of one work and its colour, come beside it in a row; it swells
    19.4  the four are drawn into it along the grid, and it closes to a point, held a breath
    19.9  and pops: a four-pointed star of white dots, out at once, then held while "Pop!" is read
    20.3  it fills in, dot by dot, to the page's white; "Pop!" stays on the white a moment, and goes from 21.1

Two cuts: wide, and tall for phones, where the works stand two over two (assets/images/about/film.mp4
and film-tall.mp4, and the still the page opens on, film-first.jpg).

    python3 -W ignore tools/about/shot.py make FRAMES_DIR             both films; frames already there are kept
    python3 -W ignore tools/about/shot.py wide|tall DIR at 2.9,4.1    some frames
Then encode them for the site: site/scripts/encode-video.mjs."""
import json, math, os, shutil, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as N
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + "/../..")
sys.path.insert(0, HERE)
import flock as M
from clover import clover
V, F, spin, solid, R, WHITE, ORANGE, II, JJ = M.V, M.F, M.spin, M.solid, M.R, M.WHITE, M.ORANGE, M.II, M.JJ
ramp = M.ramp
TALL = False


# -- the one in the middle -------------------------------------------------------------------------------------

TURN = (7 + V.LEVEL) * V.BEAT                                                # as its wings pass level
REST = math.radians(66)                                                      # the clover's face, a little up from us
LEAF = clover(solid, reach=15., look="calyx")                                # half the gray of the persimmon's calyx, half a lighter one


def clover_cells(roll, yaw):
    def fn(v): return solid.camera(solid.roll_about_x(solid.yaw_about_y(v, yaw), roll, 0.) + spin.PIVOT)
    cov, rgb = solid.cells(solid.place(LEAF, fn), spin.CENTER, spin.UNIT, n=spin.N)
    return M.level(cov), rgb


def yaw(t):
    """It keeps turning a little, as the persimmon does."""
    x = max(0., t - TURN - .5); return -.10 + .22 * x * x / (x + .5)


def away(tau): return V.A_SWAP * max(0., tau / V.TA) ** 2.2
def home(tau): return (V.A_END - V.A_SWAP) * (V.back_out((tau - V.TA) / V.TB) - 1)


def middle_cells(t):
    if t < TURN: return V.light_up(V.bird(t), t)
    if t < TURN + V.TA:
        cov, rgb = spin.bird_cells(V.LEVEL, away(t - TURN)); return M.level(cov), rgb
    if t < V.SPIN0: return clover_cells(REST + home(t - TURN), yaw(t))
    if t < V.SPIN0 + V.TA: return clover_cells(REST + away(t - V.SPIN0), yaw(t))
    return V.kam_cells(0., roll=spin.KAM_REST + home(t - V.SPIN0))


def middle(t, dt):
    if t >= V.LAND: return M.own(t, dt)
    for a in (TURN, V.SPIN0):
        if .12 < t - a < V.TA + .3: return V.dots_of(V.blurred(middle_cells, t, dt, k=4))
    return V.dots_of(middle_cells(t))


# -- the magpies passing, behind it and before it ----------------------------------------------------------------------

#        y,  size, in the middle at, before it
PASS = [(-9, .46, 11.0, False), (-28, .34, 11.5, False), (8, .54, 12.05, True), (-17, .42, 12.9, False), (27, .34, 13.2, False), (-1, .50, 13.75, True)]
def passing(t, out, front):
    for n, (y, size, at, before) in enumerate(PASS):
        x = (t - at) * (46 + 40 * size)
        if before == front and abs(x) < 195: M.flying(out, x, y - 2 * math.sin(x / 60 + n), size, t / 1.6 + n * .23, .74 + .2 * size)


# -- their work: the look of each, as its cover has it ------------------------------------------------------------------------

W0, H0 = 34, 34                                                              # as tall as the persimmon
YELLOW, BLUE, RED, PINK, WARM = (np.array(c, float) for c in ((250, 244, 110), (58, 98, 235), (250, 40, 62), (255, 70, 170), (255, 226, 150)))
yy, xx = np.mgrid[0:H0, 0:W0] + .5


def shape(paint, S=16):
    """Its coverage, a dot a cell: paint(draw, S) in dots."""
    im = Image.new("L", (W0 * S, H0 * S)); paint(ImageDraw.Draw(im), S)
    return cover(np.asarray(im, np.float32) / 255, S)


def cover(a, S=16): return a.reshape(H0, S, W0, S).mean((1, 3))


def typelab():
    """The R of its cover, open in Points: a quiet letter, its outline, its points at the corners."""
    S = 16; im = Image.new("L", (W0 * S, H0 * S)); f = ImageFont.truetype(ROOT + "/assets/fonts/dm-serif-display-400.woff2", 100)
    f = ImageFont.truetype(ROOT + "/assets/fonts/dm-serif-display-400.woff2", int(100 * 31 * S / np.ptp(f.getbbox("R")[1::2])))
    x0, y0, x1, y1 = f.getbbox("R"); ImageDraw.Draw(im).text(((W0 * S - x1 - x0) / 2, (H0 * S - y1 - y0) / 2), "R", font=f, fill=255)
    m = np.asarray(im) > 127; body = cover(m.astype(np.float32))
    rim = np.clip(cover((m ^ N.binary_erosion(m, iterations=S - 1)).astype(np.float32)) * 1.35, 0, 1)
    v = np.maximum(body * .30, rim ** 1.3 * .80); col = np.where((rim > .45)[..., None], WHITE * .95, WHITE * .6)
    ds = 30; disc = np.hypot(*np.mgrid[-ds:ds + 1, -ds:ds + 1]) <= ds
    part = N.convolve(m[::4, ::4].astype(np.float32), disc[::4, ::4] / disc[::4, ::4].sum(), mode="constant")
    line = m[::4, ::4] ^ N.binary_erosion(m[::4, ::4]); turn = abs(part - .5) * line; kept = []
    for q in np.argsort(-turn.ravel()):
        j, i = np.unravel_index(q, turn.shape)
        if turn[j, i] < .12: break
        if all(math.hypot(i - c[0], j - c[1]) > 4.6 * 4 for c in kept): kept.append((i, j))
    for i, j in kept:
        i, j = min(W0 - 2, max(0, round(i / 4 - 1))), min(H0 - 2, max(0, round(j / 4 - 1))); v[j:j + 2, i:i + 2] = 1.08; col[j:j + 2, i:i + 2] = YELLOW
    return v, col


def clack():
    """Its Cyanotype: white halftone where the cursor passed, on cobalt."""
    tile = (abs(xx - 17) < 13).astype(float); u = np.clip((xx - 4) / 26, 0, 1)
    mid = 21 - 9 * u + 4.2 * np.sin(u * 2 * math.pi * 1.05 + .4); w = 3.6 + 2.4 * np.sin(u * math.pi)
    d = abs(yy - mid) - w; odd = (np.floor(xx) + np.floor(yy)) % 2 == 0; sparse = odd & (np.floor(xx) % 2 == 0)
    lit = (d < 0) | (d < 1.7) & odd | (d < 3.4) & sparse                      # whole, then every other dot, then every fourth
    return tile * np.where(lit, .98 - .12 * np.clip(d, 0, 3), .66), np.where(lit[..., None], WHITE, BLUE)


def poster():
    """The Regine Schumann poster: neon on red, its sun."""
    tile = (abs(xx - 17) < 12).astype(float)
    def neon(d, S):
        for i in range(12):
            t = 2 * math.pi * i / 12; c, q = math.cos(t), math.sin(t)
            d.line(((17 + 3.6 * c) * S, (12 + 3.6 * q) * S, (17 + 9 * c) * S, (12 + 9 * q) * S), fill=255, width=int(1.3 * S))
        for x in (8, 12, 16, 21, 25): d.rectangle((x * S, 25 * S, (x + 1) * S - 1, 31 * S - 1), fill=255)
    n = np.clip(shape(neon) * 1.5, 0, 1); g = np.clip((xx + yy - 14) / 46, 0, 1)[..., None]
    return tile * np.maximum(.72, n), np.where((n > .4)[..., None], WHITE, PINK * (1 - g) + RED * g)


def lamp():
    """The lamp, lit: a globe in a clear square head, on its ribbed base."""
    x = xx - 17
    def rr(cy, a, b, q):
        u, v = abs(x) - (a - q), abs(yy - cy) - (b - q)
        return np.hypot(np.maximum(u, 0), np.maximum(v, 0)) + np.minimum(np.maximum(u, v), 0) - q
    head, foot, ball = rr(12, 12, 12, 5), rr(29.5, 12, 4.5, 4.4), np.hypot(x, yy - 12) - 9.6
    v = np.where(head < 0, .26, 0); col = np.tile(WHITE * .72, (H0, W0, 1))
    rim = (head < 0) & (head > -1.05); v[rim] = .66
    on = np.clip(.5 - ball, 0, 1); v = np.maximum(v, on); col[on > .35] = WHITE * .35 + WARM * .65
    f = foot < 0; row = np.floor(yy).astype(int) % 2 == 0
    v[f] = np.where(row, .98, .34)[f]; col[f] = np.where(row[..., None], YELLOW * np.clip(1.12 - abs(x) / 16, .45, 1)[..., None], WHITE * .5)[f]
    return v, col


WIDE = [(-112, 0, clack), (-57, 0, typelab), (57, 0, lamp), (112, 0, poster)]
STACK = [(-23, -53, typelab), (23, -53, lamp), (-23, 81, clack), (23, 81, poster)]
_art = {}
def sign(paint):
    if paint not in _art:
        v, col = paint(); _art[paint] = {(x - W0 // 2, y - H0 // 2): (R * math.sqrt(v[y, x]) * .96, col[y, x]) for y, x in zip(*np.nonzero(v > .05))}
    return _art[paint]


def products(out, t):
    """All in one breath, the nearer first: every dot grows in its place."""
    if t < 17.72: return
    if t > V.BURST - DRAW: return drawn_in(t, out)
    if t < 17.95: M.box(-M.A, M.T0, M.A, M.T1, 0, out, 1 - ramp(t, 17.72, 17.92))
    for x, y, paint in (STACK if TALL else WIDE):
        late = 0 if TALL or abs(x) < 100 else .14; k = ramp(t, 17.80 + late, 18.34 + late)
        if k > .06:
            for (i, j), (v, rgb) in sign(paint).items(): out[(x + i, y + j)] = (v * k, rgb)


# -- the pop ---------------------------------------------------------------------------------------------------------------

BJ, BI = np.mgrid[-106:113, -168:169].astype(float)                          # past every edge of the picture
DRAW, CLOSE = .50, .30                                                       # s before the burst: the four set off; the fruit closes
POINT = .09                                                                  # s it is held as a point
STAR, FILL = .42, .48                                                        # s after the burst the star starts to fill the frame; how long it takes
B8 = np.array([[0]])
for _ in range(3): B8 = np.block([[4 * B8, 4 * B8 + 2], [4 * B8 + 3, 4 * B8 + 1]])
DITHER = ((B8 + .5) / 64)[BJ.astype(int) % 8, BI.astype(int) % 8]            # the order the dots of every 8 x 8 come on in


def drawn_in(t, out):
    """The four signs, pulled into the fruit: the nearer dots first, each along the grid, a short trail behind it."""
    u = t - V.BURST + DRAW; far = max(math.hypot(x, y) for x, y, _ in (STACK if TALL else WIDE)) + 17
    for x, y, paint in (STACK if TALL else WIDE):
        for (i, j), (v, rgb) in sign(paint).items():
            a, b = x + i, y + j; go = .10 * math.hypot(a, b) / far
            for n in (3, 2, 1, 0):
                e = min(1, max(0, (u - go - n * .010) / (DRAW - POINT - .10))) ** 2.6
                if e >= 1 or n and e <= 0: continue
                q = (round(a * (1 - e)), round(b * (1 - e))); w = v * (1, .62, .42, .28)[n]
                if q not in out or w > out[q][0]: out[q] = (w, rgb)


def closing(t):
    """The fruit, filling as before, then closed to a point, whiter as it does."""
    e = min(1, max(0, (t - V.BURST + CLOSE) / (CLOSE - POINT))) ** 1.8; st = V.swell_state((t - V.SWELL[0]) / V.SWELL[1], t)
    st["scale"] *= 1 - .90 * e; lv, rgb = V.kam_cells(t - V.LAND, **st)
    return V.dots_of((lv, rgb + (255 - rgb) * e ** 2))


def pop(t, out):
    """A star of whole white dots, on or off: its points reach the frame's ends at once; it is held as a star, opening
    a little all the while; then it fills out, its edge a dither, till every dot is on; last, the dots close up."""
    u = t - V.BURST
    held, f = min(1, u / STAR), min(1, max(0, u - STAR) / FILL)
    reach = 16 + 190 * (1 - (1 - min(1, u / .20)) ** 2.4) + 16 * held + 404 * f ** 2.2
    p = .40 + .05 * held + 1.65 * f ** 1.5
    d = (abs(BI) ** p + abs(BJ) ** p) ** (1 / p); L = (reach - d) / (.50 * reach)
    on = L > DITHER; rr = np.where(on, R + (3.35 - R) * np.clip((L - 1.02) / .5, 0, 1), 0)
    for a, b in zip(*np.nonzero(on)): out[(int(BI[a, b]), int(BJ[a, b]))] = (rr[a, b], WHITE)


def burn(img, b):
    """No blurred light: only the last gaps between the dots close."""
    return img + (1 - img) * b


# -- the film -------------------------------------------------------------------------------------------------------------------

def figure(t, dt):
    ex = {}; fig = [] if t >= V.BURST else closing(t) if t > V.BURST - CLOSE else middle(t, dt)
    if 2.3 < t < 6.7: M.flock(t, ex)
    if 8.5 < t < 16.5: passing(t, ex, False)
    if t > 15.7:
        M.design(t, ex)
        products(ex, t)
    if t >= V.BURST: ex = {}; pop(t, ex); return M.dots(ex)
    at = M.cells(fig)
    top = {q: v for q, v in ex.items() if q in at and v[0] > .3} if 15.7 < t < 17.6 else {}
    if 8.5 < t < 16.5:                                                       # these before it: whole dots, as near things are, over the fruit's
        near = {}; passing(t, near, True)
        top.update({q: (R if q in at else v[0], np.minimum(255, v[1] * 1.12)) for q, v in near.items() if v[0] > .62 or q not in at})
    return M.dots({**ex, **at, **top})


# -- the glow, only where something gives light ---------------------------------------------------------------------------------

def glows(t):
    """How much each dot (i, j) glows, 0..1. The magpie as it lights up; the lamp among the works; the fruit as it closes
    to a point, and the star. All else is crisp dots on black."""
    if t >= V.BURST: return lambda i, j: 1.
    first = 1 - ramp(t, 1.0, 2.1)
    if first > 0: return lambda i, j: first
    close = ramp(t, V.BURST - CLOSE, V.BURST - POINT)
    if close > 0: return lambda i, j: close if math.hypot(i, j) < 26 else 0.
    on = ramp(t, 18.10, 18.60) * (1 - ramp(t, V.BURST - DRAW - .16, V.BURST - DRAW))
    if on > 0:
        x, y = next((x, y) for x, y, p in (STACK if TALL else WIDE) if p is lamp)
        return lambda i, j: on if abs(i - x) <= 17 and abs(j - y) <= 17 else 0.
    return lambda i, j: 0.


_lit, _look, _mask = F.lit, F.look, [None]
def lit(dots, z):
    """tools/about/film.py's light in two: every dot as it is, the glow and the rows' streaks of those that glow."""
    glow, streak = V.GLOW, V.STREAK
    V.GLOW, V.STREAK = [(.55, .62)], []                                      # light between a figure's own dots, as bright as before; none past its edge
    try: crisp = _lit([d[:3] + (np.minimum(255, np.asarray(d[3], float) * 1.14),) + d[4:5] for d in dots], z)
    finally: V.GLOW, V.STREAK = glow, streak
    some = [d[:3] + (np.asarray(d[3], float) * d[6],) + d[4:5] for d in dots if d[6] > .01]
    _mask[0] = None
    if not some: return crisp
    whole = _lit(some, z); _mask[0] = whole                                  # what glows, with its glow, over the crisp
    return np.maximum(crisp, whole)


def look(img, t, n, vig):
    """Its look, the warm halation only round what glows."""
    real = F._shrink; m = _mask[0]
    def shrink(a, k): return real(a if m is None else np.minimum(a, np.clip((m - .5) / .5, 0, 1)), k) * (m is not None)
    F._shrink = shrink
    try: return _look(img, t, n, vig)
    finally: F._shrink = real


def shown(t, dt):
    g = glows(t); return [d[:5] + (0., g(round((d[0] - M.X0) / M.P) - M.I0, round((d[1] - M.Y0) / M.P) - M.J0)) for d in figure(t, dt)]


DIFFER = (17.60, 20.00)                                                      # where the tall film is its own
FRAMES = round(json.load(open(ROOT + "/assets/about/film.json"))["duration"] * 24)


def make(d):
    """Every frame, in jobs side by side, then the two films."""
    jobs = max(1, (os.cpu_count() or 2) - 2)
    for cut in ("wide", "tall"):
        run = [subprocess.Popen([sys.executable, "-W", "ignore", os.path.abspath(__file__), cut, f"{d}/{cut}", f"{i}/{jobs}"]) for i in range(jobs)]
        if any([p.wait() for p in run]): sys.exit("a job failed; run again: the frames drawn are kept")
    for i in range(FRAMES):                                                  # the tall film's other frames are the wide's
        f = f"{d}/tall/{i:04d}.png"
        if not os.path.exists(f): os.symlink(os.path.abspath(f"{d}/wide/{i:04d}.png"), f)
    about = ROOT + "/assets/images/about"
    for cut, name, crop in (("wide", "film", []), ("tall", "film-tall", ["-vf", "crop=1700:2250:950:0"])):
        out = f"{d}/{name}.mp4"
        subprocess.run([M.flap.find_ffmpeg(), "-v", "error", "-y", "-framerate", "24", "-i", f"{d}/{cut}/%04d.png", *crop, "-c:v", "libx264",
                        "-pix_fmt", "yuv420p", "-crf", "19", "-preset", "slow", "-g", "24", "-an", "-movflags", "+faststart", out], check=True)
        shutil.copyfile(out, f"{about}/{name}.mp4")
    Image.open(f"{d}/wide/0014.png").convert("RGB").save(f"{about}/film-first.jpg", quality=90)   # 0.6 s: Film.astro's FIRST


if __name__ == "__main__":
    if sys.argv[1] == "make": make(sys.argv[2]); sys.exit()
    TALL = sys.argv[1] == "tall"; d = sys.argv[2]; os.makedirs(d, exist_ok=True)
    F.plan(json.load(open(M.ROOT + "/content/site.json"))["about"]["story"]); M.C.PAPER[:] = [1, 1, 1]
    assert abs(V.BURST - json.load(open(M.ROOT + "/assets/about/film.json"))["burst"]) < .001
    V.figure_dots, F.lit, F.look = shown, lit, look; F.burn = lambda img, b: burn(img, ramp(b, .80, 1.))
    if sys.argv[3] == "at":
        for s in sys.argv[4].split(","): F.frame(float(s), int(float(s) * 24)).save(f"{d}/t{float(s):05.2f}.png")
    else:
        p, n = (int(v) for v in sys.argv[3].split("/"))
        for i in range(p, FRAMES, n):
            f = f"{d}/{i:04d}.png"
            if not os.path.exists(f) and (not TALL or DIFFER[0] < i / 24 < DIFFER[1]): F.frame(i / 24, i).save(f)
