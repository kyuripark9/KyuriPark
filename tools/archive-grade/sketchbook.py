"""Archive 007, the blue pencil drawing of the sea: drawn on a single sheet of drawing paper held up
against the sea, the whole sheet in the frame, as an Archive cell (18:25, 1800 x 2500).

(The script keeps its first name: it began as a sketchbook, below.)

After a Pinterest photo the user gave on 2026-12-08 (a landscape pocket sketchbook open on white
cloth, seen from above: the right page whole and a sliver of the left one, a black elastic and a
red ribbon peeking out at its top edge, a pink photo on the page with a sheet of tracing paper over
its lower part, held by two torn strips of masking tape, a black binder clip on the fore-edge, its
silver handles folded out onto the cloth), the user's ask: "이 이미지 [007] 이 예시와 같은
스케치북, 구도로 바꿔줘. 배경은 돌바닥으로, 기름종이 덧댄 연출과 집게 등도 유지". Before, the
photo of the drawing held up against the sea (007.webp, graded by ground.py, 2026-11-30).

First (the same day) that book as in the photo, landscape, the right page whole, the drawing a
piece cut from its old page and taped in, on gray flagstones (Poly Haven's Stone Tiles 02); then
(the user's ask: "그림이 작게 보여. 스케치북의 크기, 모양 등을 조정해줘. 그리고 돌바닥이 바닷가에
있는 자연스러운 돌바닥으로") the book as the drawing's own: a larger sketchbook, its page nearly
square (1 : 1.2), the drawing on its left page as it was drawn, the page's width two thirds of the
frame's (the drawing about 1.7 times as wide as before), the book turned 3 degrees, the clip on
the page's foot, on worn coastal sandstone (Poly Haven's Worn Rock Natural 01); then (the user's
ask, with a Pinterest photo of an open journal held up in front of a misty green hillside under a
pale sky: "이렇게 바다 배경으로 바꿔줘") the book held up against the sea as in that photo, nothing
under it, the clip's handles and the ribbon hanging down; then (the user's ask: "그림 위에
기름종이를 댄 연출이 아니라, 그림종이 위에 그림을 그린 연출로. 그리고 스케치북과 종이도 좀더
자연스럽고 불규칙하게") the tracing paper and its tapes taken off, the drawing only on its drawing
paper, and the book less true: tilted as a hand holds it, the pages bowing into the gutter and
waving a little along their edges, their leaves uneven, the cover worn, the paper's tone and tooth
uneven; the black elastic at its top (a stub, it read as a knob) taken off too; then (the user's
ask, of the clip and the ribbon: "이런 장식적인 요소를 없애주고, 스캐치북이 한쪽 화면에서 잘리지
않고, 이런식으로 스캐치북이 화면에 다 보이게 해줘", with the journal photo again, and of the
cover: "검은색 커버가 안예뻐. 색상 변경") the clip and the ribbon taken off, the whole book in the
frame (both pages, the sea round it, as in that photo; so the drawing about 0.66 of its size just
before, a little bigger than the first time), the cover sand-colored canvas, after the canvas cover
in that photo (terracotta, sage and oat were tried beside it); then (the user's ask: "스케치북 말고
종이 한장으로 바꿔줘") a single sheet instead of the book: the page the drawing is on, out of it,
its outer corners rounded as the book's, the two that were at the gutter nearly square, the sea
round it, the sheet larger in the frame than the book was (the drawing about 1.8 times as wide as
just before).

The drawing is the user's own, its real pixels: from the photo (~/Documents/Portfolio/Archive/New
archive/Sketch/007.webp, kept as it was) the drawn page is flattened (its left edge and the gutter
found in the photo, PAGE below, each row stretched between them, rows spaced as the row's width
so nothing is squashed) and the pencil taken off the paper as what it lets through of the light
(pencil(), below), so the overcast light, the page's shading and an orange glint at its foot go and
only the strokes stay. They are laid on the sheet edge to edge, the old page's outer edge on its
left edge, the gutter on its right, as pencil lies on paper (multiplied, in linear light); the
page's foot, out of the photo, is left bare. Nothing redrawn; the strokes follow the sheet as it
bends, as they would in a photo of it. (The sea in 007.webp shows only in a strip beside the page,
too little to fill the frame without making the rest up, so it is not used.)

The sea is a real photo: a backplate of Poly Haven's "White Cliff Top" (IMG_0317, the open sea
off Cape Point, South Africa, under an overcast sky, waves breaking below; photographed by Rico
Cilliers), CC0 (no credit needed). `--bake` (below) cuts its piece to the frame's shape and keeps
it next to this script (shore-sea.jpg); sea() puts it out of focus as a phone focused on the page
would (a round lens blur, in linear light), a little quieter in color, a little haze.

The rest is made here, in linear light, under the same overcast sky, brighter to the upper left:
- the sheet (SHEET), made in its own units and shown at `fit` frame px to a unit, the whole of it
  in the frame: tilted as a hand holds it a little below the eye, its left side and foot a little
  nearer (tilt_x, tilt_y: a perspective); curving back a little toward its sides, so they look a
  little shorter (curl), more at its top right corner (twist), facing the sky more on its left
  (curl_shade), its top and foot edges waving a little (wave) (bend()); its cut edges not quite
  true, a hair darker.
- the paper: ivory drawing paper, its grain lit from the sky (tooth, tooth_relief), its tone a
  little uneven (mottle), a little darker and warmer toward its edges, where hands hold it
  (handled), gentle rises over it catching more or less of the light.
Then the photo as the Archive's are (the user's ask: "아카이브에 어울리게 필터, 빛번짐 등등을
조정해줘"): a gentle curve; the light of the bright paper and sky spreading into the darker sea round
them (bloom), only where it is darker, so the drawing keeps its blue; the light falling off round
the sheet into the frame's edges, the picture a little darker, its color a touch quieter, clean
blacks (pavilion.py's shade(), 035's); then pavilion.py's digicam(), an old digital camera's look,
gentler than 035's: a small sensor (.8), a little haze, a faint glow from the brightest, a small
sensor's noise, its JPEG; the sea a little darker behind the sheet (sea_exp .8). Of three
strengths (bloom .5, .8, 1.2; the falloff .45, .55, .65) the middle one was taken; a first try
with digicam's own glow and lights lit the whole sheet like a lightbox and paled the pencil.
Then (the user's ask, the same afternoon: "이 이미지의 필터를 조금 줄여줘. 그리고 다른 이미지들과
톤이 달라"; it was the one pale, milky, blue-gray cell, nothing in it darker than a mid gray, beside
034's and 032's blacks) the filter lighter and the tone as the Archive's: the bloom .8 -> .25, the
glow .3 -> .08, the haze (diffuse .05 -> .015, the sea's haze .10 -> 0), the sensor's softness
(res .8 -> .92, soft .3 -> .12); the sea darker and grayer (sea_exp .8 -> .38, sea_sat .85 -> .5),
a firmer curve (.05 -> .18), deeper blacks (black .02 -> .06), the falloff a little deeper (.55 ->
.65), the exposure .95. Of three tries (the sea at .65, .45, .38 with the rest in step) the darkest
was taken, seen in its row between 034 and 032.
Then (the user's ask of 2026-12-11: "다른 이미지들에 비해 살짝 너무 노란끼가 있는 거 같애 살짝
줄여줘") the paper a little less yellow: paper_g .91 -> .915, paper_b .85 -> .88, the light's
warmth .025 -> .012 (the bare paper, blue minus red in the JPEG, -24 -> -16; still ivory); then
(the user's ask, a little later: "아주 아주 살짝만 노란끼를 다시 더해줘") a touch of it back: paper_g
.913, paper_b .868, warmth .017 (-16 -> -18.6, a quarter of the way back).
Then (the user's ask of 2026-12-13, of the sheet bent and wavy, its corners unlike, its edges rough,
its tone blotchy, a glow round it: "이 이미지 좀 지저분해 보여. 종이 모양도 깔끔하게 하고 색상 등도
조정해줘") a clean sheet: square to us (no turn, tilt, curl, twist or wave), its edges true (rough 0),
its four corners alike (r 12), its tone even (no swell, curl shade or handling, mottle .005, the
light's fall .08); no bloom or glow round it; the gray cloud by its top left corner (the shade of
the page's curled top edge in the photo, taken for pencil) cleared from the drawing; the paper a
cleaner warm white (paper .94 .93 .905, warmth .006: blue minus red -18.7 -> -10.4), the sea a
little lighter and grayer (sea_exp .42, sea_sat .35).

    python3 tools/archive-grade/sketchbook.py OUT [--name=value ...] [--seed=N]
    python3 tools/archive-grade/sketchbook.py --bake PHOTO X0 Y0 HEIGHT   # the sea's piece of PHOTO

Archive 007 (2026-12-08), with the defaults:

    python3 tools/archive-grade/sketchbook.py --bake IMG_0317.jpg 1406 0 3606
        # IMG_0317.jpg: dl.polyhaven.org/file/ph-assets/HDRIs/extra/Backplates/white_cliff_top/jpg_pretty/IMG_0317.jpg
    python3 tools/archive-grade/sketchbook.py assets/images/archive/007.jpg
    sips -Z 800 assets/images/archive/007.jpg --out assets/images/archive/007-small.jpg

Needs numpy, scipy and Pillow, and grade.py and pavilion.py next to it.
"""
import math
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.signal import fftconvolve

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import grade  # noqa: E402  (parse)
from pavilion import digicam, shade  # noqa: E402  (the Archive's look, as 035's)

SRC = os.path.expanduser("~/Documents/Portfolio/Archive/New archive/Sketch/007.webp")
SEA = os.path.join(HERE, "shore-sea.jpg")      # the sea behind the book, cut to the frame (bake())

W, H = 1800, 2500

# the drawn page in the photo (2048 x 1247): x of its left edge and of the gutter at row y (both
# found in the photo, straight lines), and the rows used (its top edge to the photo's foot)
PAGE = dict(left=(408.0, 0.152, 240.0), gutter=(1326.0, 0.270, 100.0), top=185.0, bottom=1247.0,
            width=1000)

# the sheet, in its own units: its left edge (the page's outer edge in the photo), its right edge
# (where the gutter was), its top and foot (1 : 1.2, the drawing filling most of it); its corners'
# radius, the outer ones as the sketchbook's page, the ones that were at the gutter nearly square;
# where the drawing's top is below the sheet's. Shown at `fit` frame px to a unit, its middle at
# `at` in the frame, turned by `turn` degrees, the sea round it.
SHEET = dict(x0=300, x1=1500, y0=470, y1=1910, draw_top=12, fit=1.18, at=(900.0, 1250.0))

DEFAULTS = dict(
    # paper and light
    paper_r=0.94, paper_g=0.93, paper_b=0.905,    # a warm white, as shown (sRGB)
    tooth=0.012,
    light=1.0, amb=0.55, warm=0.006,
    fall=0.08,                                     # the light falling off away from the bright sky
    # the sea behind
    bokeh=7.0, sea_sat=0.35, haze=0.0, sea_exp=0.42,
    # the sheet held up: tilted (its left side and foot nearer), curving back a little toward its
    # sides (curl) and more at its top right corner (twist), its edges waving a little; all off
    # since 2026-12-13 (a clean sheet, square to us), kept to turn back on
    tilt_x=0.0, tilt_y=0.0, curl=0.0, twist=0.0, curl_shade=0.0, wave=0.0,
    turn=0.0,                                      # degrees (1.5 before)
    corner=12.0, corner_in=12.0,                   # its corners' radii (outer, ex-gutter), units (44, 10 before)
    rough=0.0, edge_dark=0.04,                     # its cut edges: not quite true (.5), a hair darker (.12)
    swell=0.0,                                     # gentle rises over it catching the light (4 before)
    # the drawing paper: its tone a little uneven, its edges handled, its tooth
    mottle=0.005, handled=0.0, tooth_relief=0.05,
    # the photo, as the Archive's are (pavilion.py's shade and digicam, 035's): a gentle curve;
    # the light of the bright paper and sky spreading into the darker sea round them (bloom, from
    # bloom_from; only where it is darker, so the drawing keeps its blue); the light falling off
    # round the sheet into the frame's edges (fall_*: where it starts and where it is down to
    # 1 - fall_depth of itself, in radii of an ellipse round the sheet), the picture's exposure,
    # its color, its blacks; then an old digital camera's: its small sensor (res), a little haze
    # (diffuse, veil), a faint glow from the brightest (glow, from glow_from), the noise of a
    # small sensor, its JPEG
    curve=0.18, soft=0.12, bloom=0.0, bloom_from=0.6,
    fall_start=0.6, fall_end=1.3, fall_depth=0.65, exposure=0.95, sat=0.95, black=0.06,
    res=0.92, diffuse=0.015, veil=0.001, lights=0.0, lights_from=0.6, glow=0.0, glow_from=0.8,
    noise=0.012, chroma=0.5, jpeg=88,
)


# ----------------------------------------------------------------------------------- helpers

def lin(x):
    x = np.asarray(x, np.float32)
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4).astype(np.float32)


def srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055).astype(np.float32)


def blur(x, s):
    if s <= 0:
        return x
    if x.ndim == 3:
        return np.stack([nd.gaussian_filter(x[..., c], s) for c in range(x.shape[2])], -1)
    return nd.gaussian_filter(x, s)


def shift(x, dx, dy):
    return nd.shift(x, (dy, dx), order=1, mode="constant", cval=0.0)


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def local(xx, yy, cx, cy, turn):
    """The frame's (xx, yy) in the coordinates of a thing turned by turn degrees round (cx, cy)."""
    a = math.radians(turn)
    dx, dy = xx - cx, yy - cy
    return math.cos(a) * dx + math.sin(a) * dy, -math.sin(a) * dx + math.cos(a) * dy


def rrect(u, v, hw, hh, r):
    """Signed distance to a rounded rectangle round the origin (negative inside)."""
    qx, qy = np.abs(u) - (hw - r), np.abs(v) - (hh - r)
    return (np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r)


def cover(d, aa=0.75):
    return np.clip(0.5 - d / aa, 0, 1).astype(np.float32)


def noise(shape, s, rng):
    n = nd.gaussian_filter(rng.standard_normal(shape).astype(np.float32), s)
    return n / max(float(n.std()), 1e-6)


def over(img, col, m):
    return img * (1 - m[..., None]) + col * m[..., None]


# ----------------------------------------------------------------------------------- light

def light_way():
    l = np.array([-0.42, -0.62, 0.66], np.float32)    # toward the bright sky: up and to the left
    return l / np.linalg.norm(l)


# ----------------------------------------------------------------------------------- the drawing

def flatten(a):
    """The drawn page out of the photo, flat: (rows, PAGE["width"], 3) sRGB."""
    l0, lk, ly = PAGE["left"]
    g0, gk, gy = PAGE["gutter"]
    xl = lambda y: l0 + lk * (y - ly)
    xg = lambda y: g0 + gk * (y - gy)
    wr = PAGE["width"]
    ys = np.linspace(PAGE["top"], PAGE["bottom"], 20001)
    w = xg(ys) - xl(ys)
    v = np.concatenate([[0], np.cumsum(wr / w[:-1] * np.diff(ys))])  # rows as far apart as wide
    hr = int(v[-1])
    ysrc = np.interp(np.arange(hr) + 0.5, v, ys)
    u = (np.arange(wr) + 0.5) / wr
    Y = np.repeat(ysrc[:, None], wr, 1)
    X = xl(Y) + u[None, :] * (xg(Y) - xl(Y))
    return np.stack([nd.map_coordinates(a[..., c], [Y, X], order=3, mode="nearest")
                     for c in range(3)], -1).astype(np.float32)


def pencil(page):
    """What the pencil lets through of the light (linear, 1 = bare paper). The photo's paper, lit by
    an overcast sky and a little curved, is fitted as a smooth surface (a cubic in x and y, each
    color) to its bare pixels, the pencil's pixels left out over and over until the fit settles;
    then divided out. (A local average of the bare pixels failed in the dense hatching under the
    seals: too few bare pixels there, a pale patch.)"""
    L = lin(np.clip(page, 0, 1))
    hr, wr = L.shape[:2]
    yy, xx = np.mgrid[0:hr, 0:wr].astype(np.float32)
    X, Y = xx / wr * 2 - 1, yy / hr * 2 - 1
    A = np.stack([(X ** (d - i) * Y ** i).ravel() for d in range(4) for i in range(d + 1)], 1)
    lum = L[..., 0] * 0.2126 + L[..., 1] * 0.7152 + L[..., 2] * 0.0722
    blue = L[..., 2] / np.maximum(L[..., 0], 1e-3)
    some = np.zeros((hr, wr), bool)
    some[2:-2:3, 2:-2:3] = True
    some &= (xx > 40) & (yy > 40) & (xx < wr - 25) & (yy < hr - 25)
    keep = some
    for _ in range(14):
        i = keep.ravel()
        fit = np.stack([np.sum(A * np.linalg.lstsq(A[i], L[..., c].ravel()[i], rcond=None)[0], 1)
                        .reshape(hr, wr) for c in range(3)], -1).astype(np.float32)
        fl = fit[..., 0] * 0.2126 + fit[..., 1] * 0.7152 + fit[..., 2] * 0.0722
        res = lum / fl - 1
        keep = some & (res > -0.03) & (res < 0.08) & (np.abs(blue - fit[..., 2] / fit[..., 0]) < 0.05)
    k = np.clip(1 - L / fit, 0, 1)
    k = k * smooth(0.035, 0.10, k.max(-1, keepdims=True))   # the paper's speckle, the photo's noise
    k *= (smooth(3, 10, xx) * smooth(3, 8, wr - 1 - xx) * smooth(2, 6, yy))[..., None]  # its edges' lines
    k *= smooth(60, 110, np.hypot(xx, yy * 2.2))[..., None]   # the sky by its rounded corner
    # the shade where the page's top edge curls in the photo, a gray cloud by its top left corner
    # (no stroke there; the first strokes at the top are further right)
    k *= (1 - (1 - smooth(22, 42, yy)) * (1 - smooth(260, 360, xx)))[..., None]
    return (1 - k).astype(np.float32)


def lay_drawing(t, bx, by):
    """The pencil (t, from pencil()) on the sheet, the old page's edges on its edges: (H, W, 3), 1 off
    it. (bx, by): the frame's pixels on the sheet, in its units."""
    hr, wr = t.shape[:2]
    b = SHEET
    s = (b["x1"] - b["x0"]) / wr
    lx, ly = (bx - b["x0"]) / s, (by - (b["y0"] + b["draw_top"])) / s
    return np.stack([nd.map_coordinates(t[..., c], [ly, lx], order=1, mode="constant", cval=1.0)
                     for c in range(3)], -1).astype(np.float32)


# ----------------------------------------------------------------------------------- the sea

def bake(src, x0, y0, h):
    """shore-sea.jpg (W x H) from a photo: its piece from (x0, y0), h tall, as wide as the frame's
    shape gives."""
    w = round(h * W / H)
    im = Image.open(src).convert("RGB").crop((x0, y0, x0 + w, y0 + h)).resize((W, H), Image.LANCZOS)
    im.save(SEA, quality=95, subsampling=0)
    print("wrote", SEA)


def disk(r):
    """A lens's blur: a round kernel of radius r (px), its edge soft."""
    n = int(math.ceil(r)) + 1
    y, x = np.mgrid[-n:n + 1, -n:n + 1].astype(np.float32)
    k = np.clip(r + 0.5 - np.hypot(x, y), 0, 1)
    return k / k.sum()


def sea(P):
    """The sea behind the book, far off: out of focus, as the phone focused on the page."""
    a = lin(np.asarray(Image.open(SEA).convert("RGB"), np.float32) / 255)
    if P["bokeh"] > 0:
        k = disk(P["bokeh"])
        n = k.shape[0] // 2
        a = np.pad(a, ((n, n), (n, n), (0, 0)), mode="reflect")      # no dark rim at the frame's edges
        a = np.stack([fftconvolve(a[..., c], k, mode="same") for c in range(3)], -1)[n:-n, n:-n]
    lum = a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722
    a = lum[..., None] + P["sea_sat"] * (a - lum[..., None])
    haze = lin(np.float32([0.80, 0.83, 0.86]))
    a = a * (1 - P["haze"]) + haze * P["haze"]
    return np.clip(a * P["sea_exp"], 0, None).astype(np.float32)


# ----------------------------------------------------------------------------------- the sheet

def sheet(P, sx, sy):
    """Signed distance (frame px) to the sheet, at a point in its units."""
    b = SHEET
    hw, hh = (b["x1"] - b["x0"]) / 2, (b["y1"] - b["y0"]) / 2
    cx, cy = b["x0"] + hw, b["y0"] + hh
    d = np.where(sx < cx, rrect(sx - cx, sy - cy, hw, hh, P["corner"]),
                 rrect(sx - cx, sy - cy, hw, hh, P["corner_in"]))
    return d * b["fit"]


def bend(P, sx, sy, seed):
    """Where a point (in the sheet's units, as if it were flat) falls on the sheet as it is held:
    curving back a little toward its sides, so they look a little shorter and narrower, more at its
    top right corner, and its top and foot edges waving a little. Also how much each part faces the
    sky (its shade from the curl)."""
    b = SHEET
    r = np.random.default_rng(seed)
    hw, hh = (b["x1"] - b["x0"]) / 2, (b["y1"] - b["y0"]) / 2
    cx, cy = b["x0"] + hw, b["y0"] + hh
    u, v = (sx - cx) / hw, (sy - cy) / hh
    corner = P["twist"] * np.clip(u, 0, 1) ** 2 * np.clip(-v, 0, 1) ** 2
    X = cx + (sx - cx) * (1 + P["curl"] * 0.35 * u * u + 0.5 * corner)
    Y = cy + (sy - cy) * (1 + P["curl"] * u * u + corner)
    def wave():
        return sum(r.uniform(0.6, 1.0) / k * np.sin(sx * 2 * math.pi * k / 1700 + r.uniform(0, 2 * math.pi))
                   for k in (1, 2, 3))
    top, foot = wave(), wave()
    Y = Y + P["wave"] * np.where(v < 0, top, foot) * np.clip(np.abs(v), 0, 1.3) ** 2
    l = light_way()
    faces = 1 + P["curl_shade"] * (np.clip(u, -1.3, 1.3) * l[0] / l[2] - 2.0 * corner)
    return X.astype(np.float32), Y.astype(np.float32), faces.astype(np.float32)


def soft_noise(s, rng):
    """Smooth noise of about s px, made small and enlarged (fast for large s)."""
    h, w = H // s + 4, W // s + 4
    n = nd.gaussian_filter(rng.standard_normal((h, w)).astype(np.float32), 0.8)
    n = nd.zoom(n, (H / (h - 3), W / (w - 3)), order=3)[:H, :W]
    n = n - n.mean()
    return (n / max(float(n.std()), 1e-6)).astype(np.float32)


# ----------------------------------------------------------------------------------- the scene

def make(P, seed=7):
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    l = light_way()
    b = SHEET
    ax, ay = b["at"]
    du, dv = local(xx, yy, ax, ay, P["turn"])           # the sheet's frame, turned
    # and tilted, as a hand holds it a little below the eye: its left side and foot a little nearer
    w = 1 - P["tilt_x"] * du / 1000 - P["tilt_y"] * dv / 1000
    sx = du / w / b["fit"] + (b["x0"] + b["x1"]) / 2
    sy = dv / w / b["fit"] + (b["y0"] + b["y1"]) / 2
    px, py, faces = bend(P, sx, sy, seed + 1)

    # the light: from the bright sky, upper left, falling off toward the lower right
    t = ((xx / W) * 0.45 + (yy / H) * 0.85) / 1.30
    room = (P["light"] * (1 + P["fall"] * (0.5 - t)))[..., None] * \
        np.float32([1 + P["warm"], 1.0, 1 - P["warm"]])

    img = sea(P)

    # --- the sheet held up against it, nothing for it to cast a shadow on: drawing paper, its tone
    # a little uneven, handled toward its edges, its tooth; its cut edges not quite true
    d_sheet = sheet(P, px, py) + P["rough"] * noise((H, W), 6, rng)
    m_sheet = cover(d_sheet)
    paper = lin(np.float32([P["paper_r"], P["paper_g"], P["paper_b"]]))
    tooth = 1 + P["tooth"] * noise((H, W), 0.7, rng) + 0.006 * noise((H, W), 3, rng)
    fib = nd.gaussian_filter(rng.standard_normal((H, W)).astype(np.float32), (0.6, 6))
    tooth += 0.004 * fib / max(float(fib.std()), 1e-6)
    bump = noise((H, W), 1.4, rng) + 0.7 * noise((H, W), 3.5, rng)     # its grain, lit from the sky
    gy_, gx_ = np.gradient(bump)
    tooth *= 1 + P["tooth_relief"] * (-(gx_ * l[0] + gy_ * l[1]))
    tooth *= 1 + P["mottle"] * soft_noise(60, rng)
    inside = np.maximum(-d_sheet, 0)
    hand = P["handled"] * np.exp(-inside / 28) * np.clip(0.6 + 0.4 * soft_noise(30, rng), 0, 1.5)
    pg = paper * tooth[..., None] * (1 - hand[..., None] * np.float32([0.7, 0.85, 1.25]))
    # its shade: as it curls, facing the sky more on its left, less at its top right corner; gentle
    # rises over it catching more or less of the light; its cut edges a hair darker
    hgt = noise((H, W), 120, rng) + 0.3 * noise((H, W), 40, rng)
    gy_, gx_ = np.gradient(hgt)
    swell = 1 + P["swell"] * (-(gx_ * l[0] + gy_ * l[1]))
    edge = 1 - P["edge_dark"] * np.exp(-np.abs(d_sheet + 0.8) / 1.3)
    pg = pg * (faces * swell * edge)[..., None]

    # --- the drawing, on it, as pencil lies on paper
    src = np.asarray(Image.open(SRC).convert("RGB"), np.float32) / 255
    pg = pg * lay_drawing(pencil(flatten(src)), px, py)
    img = over(img, pg * room, m_sheet)

    # --- the photo, as the Archive's are
    a = srgb(img)
    a = blur(a, P["soft"])
    k = P["curve"]
    a = a - k * np.sin(2 * math.pi * a) / (2 * math.pi)
    # the bright paper's and sky's light spreading into the darker sea round them, near and wide,
    # in linear light; where it is light already it adds nothing
    L = a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722
    key = np.clip((L - P["bloom_from"]) / (1 - P["bloom_from"]), 0, 1) ** 1.5
    x = lin(a)
    src = x * key[..., None]
    s_ = max(W, H)
    spread = blur(src, s_ * 0.008) * 0.4 + blur(src, s_ * 0.025) * 0.35 + blur(src, s_ * 0.07) * 0.25
    x = x + P["bloom"] * spread * ((1 - np.clip(L, 0, 1)) ** 1.2)[..., None]
    a = srgb(x)
    ax, ay = b["at"]
    fit = b["fit"]
    a = shade(a, dict(center=(ax, ay), radius=((b["x1"] - b["x0"]) * fit * 0.75, (b["y1"] - b["y0"]) * fit * 0.75),
                      start=P["fall_start"], end=P["fall_end"], depth=P["fall_depth"],
                      exposure=P["exposure"], sat=P["sat"], black=P["black"]))
    a = digicam(a, dict(res=P["res"], diffuse=P["diffuse"], veil=P["veil"], tint=(0.95, 0.99, 1.05),
                        lights=P["lights"], lights_from=P["lights_from"], glow=P["glow"],
                        glow_from=P["glow_from"], sat=1.0, warm=0.01, noise=P["noise"],
                        chroma=P["chroma"], jpeg=int(P["jpeg"])), seed)
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


if __name__ == "__main__":
    if sys.argv[1] == "--bake":
        bake(sys.argv[2], *(int(v) for v in sys.argv[3:6]))
        sys.exit()
    out = sys.argv[1]
    P, seed = grade.parse(sys.argv[2:], DEFAULTS)
    img = make(P, seed)
    img.save(out, quality=90, subsampling=0, optimize=True, progressive=True)
    print("wrote", out)
