"""A print slid into the clear sleeve of a ring-binder album, the album lying open on a light gray
table, seen from above, as an Archive cell (18:25, 1800 x 2500). After the user's reference of
2026-12-12 (a binder of clear pocket pages, silver rings down the middle, prints in the pockets,
all on light gray).

What is in the frame, from the bottom up, all worked out in linear light:
  the table (light gray, the light coming from the upper left);
  the album's cover, a little larger than its pages, with its spine down the left;
  under each open page the pages below it, each a little off, so the page block's edges show as
  thin lines at the right and at the foot;
  the top page on the right: a light gray card in a clear sleeve, the print on the card; the sleeve's
  binding strip at its left (clear, the cover showing through it, its holes punched);
  the left page, only its edge, its strip;
  the rings: chrome loops from the left page's holes to the right page's, their lower halves seen
  through the clear strips, each with its shadow;
  the sleeve's sheen (a soft band of the window's light, crumpled a little), its haze over the
  print, its cut edges; a fine grain.

    python3 tools/archive-grade/album.py SRC OUT [--name=value ...] [--seed=N]

Archive 015 (Delivery, in rotation), 2026-12-12, the user's ask ("이 이미지를 이렇게 앨범 안에
넣어줘", a screenshot of 015's cell and the reference): the cell as it was (015-cell.jpg, both drones
and the RO·I·A logo, crop.py's chain) as the print, at first a photo print on a white card
(--vellum=0 --card=0.935). Then ("사진이 좀 더 트레이싱지 느낌이 나게") printed on tracing paper,
three sheets of it in the pocket as 002's and 018's piles lie, on a light gray card (on white the
paper hardly shows):

    python3 tools/archive-grade/album.py assets/images/archive/015-cell.jpg assets/images/archive/015-album.jpg
    sips -Z 800 assets/images/archive/015-album.jpg --out assets/images/archive/015-album-small.jpg

Then, the same night, the user's own Midjourney image of ROTA Copter (its form kept, the light and
colors its own: dark blue metal, orange rings, a coral-pink floor; ~/Downloads/kaylapark_--chaos_20_
--ar_43_..._2.png, saved as 015-mj.jpg) in its place ("이 이미지로 바꿔줘"), whole, lying, as wide
as the card holds, a little above the middle:

    python3 tools/archive-grade/album.py assets/images/archive/015-mj.jpg assets/images/archive/015-album.jpg --print_w=1270 --print_rise=0.03
    sips -Z 800 assets/images/archive/015-album.jpg --out assets/images/archive/015-album-small.jpg

Then ("앨범 말고, 그냥 회색 배경에 이미지를 붙여논 걸로 바꿔줘") no album (--album=0): the print alone
on the light gray, pasted flat, one sheet of tracing paper, a little whiter than in the album's pile
(on gray the paper otherwise dims the print):

    python3 tools/archive-grade/album.py assets/images/archive/015-mj.jpg assets/images/archive/015-paste.jpg --album=0 --print_w=1480 --print_rise=0.02 --v_sheets=1 --v_lift=2.5 --v_cast=0.10 --v_wave=0.008 --v_R=0.5 --v_T=0.66
    sips -Z 800 assets/images/archive/015-paste.jpg --out assets/images/archive/015-paste-small.jpg

Then, the same night, neither kept: the Midjourney image filling the cell (crop.py), then on
tracing paper on black (vellum.py). Then ("원래 다시 이전 회색끼 있던 이미지로 되돌려줘. 배경은
흰색으로") the render again, the cell as it was (015-cell.jpg), on one sheet of tracing paper lying
on white, no album; the lightbox the render again (015.jpg):

    python3 tools/archive-grade/album.py assets/images/archive/015-cell.jpg assets/images/archive/015-print.jpg --album=0 --v_sheets=1 --v_lift=2.5 --v_cast=0.10 --v_wave=0.008 --print_rise=0.0 --table=0.99 --warm=0 --print_w=1450
    sips -Z 800 assets/images/archive/015-print.jpg --out assets/images/archive/015-print-small.jpg

Needs numpy, scipy and Pillow, and grade.py and vellum.py next to it.
"""
import os
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, shift as nd_shift

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grade  # noqa: E402  (grain, parse)
import vellum  # noqa: E402  (to_lin, to_srgb)

DEFAULTS = dict(
    W=1800, H=2500,
    album=1,              # 0: no album, the print pasted flat on the gray alone
    # where things are, in px of the 1800 x 2500 frame
    spine=250,            # the middle of the rings
    page_top=236, page_bottom=2236,   # the sleeves' top and foot
    page_right=1740,      # the right sleeve's outer edge
    strip=78,             # a sleeve's binding strip, from the spine's edge out
    gap=8,                # half the spine between the two strips
    card_in=10,           # the card inside the sleeve: this far in from its edges (and the strip)
    card_top=14,          # the card's top under the sleeve's open top
    card_foot=36,         # the sleeve's welded foot under the card
    print_w=1180,         # the print's width (its height from its own shape)
    print_rise=0.012,     # the print above the card's middle, of the frame's height
    print_turn=0.3,       # degrees, counterclockwise
    vellum=1,             # 1: the photo printed on tracing paper; 0: a photo print
    v_margin=44,          # the tracing paper past the photo, px
    v_ink=0.97,           # the ink's density on it (1: the photo's own blacks)
    v_R=0.34, v_T=0.77,   # what the paper sends back and lets through (linear)
    v_tooth=0.010, v_cloud=0.008,   # its fibres, its cloud
    v_wave=0.012,         # its buckle, in the light
    v_lift=6.0,           # px: how far the ink's shadow falls on the card under it
    v_cast=0.16,          # and how dark
    v_cut=0.12,
    v_sheets=3,           # the same print this many times in the pocket, the top one on top
    v_echo=0.16,          # the prints under the top one: this much of their ink
    v_back=0.55,          # a face-down one: this much again, seen through its own paper
    v_diffuse=2.5,        # px: how soft what is under a sheet comes through it
    v_cool=0.012,         # the paper a touch cool
    cover=32,             # the cover past the pages
    block=6,              # pages under the top page, each side
    block_step=1.6,       # how far each is off the one over it, px
    # tones (sRGB)
    table=0.775, cover_tone=0.815, card=0.87, warm=0.006,
    light=0.06,           # the window's falloff across the frame
    # the rings
    rings="0.15,0.30,0.70,0.85",   # where down the page, of its height
    ring_a=72, ring_b=24, wire=8.5,
    ring_shadow=0.30,
    # the sleeve
    haze=0.0025,           # its whiteness over the card and print
    sheen=0.014,          # the window's light off it
    sheen_w=190.0,        # the band's width
    sheen_at=0.56,        # where across the frame the band is (0 upper left - 1 lower right)
    crumple=0.6,          # how much the sheen wanders
    strip_white=0.16,     # the strips stacked at the spine, whiter than one
    soften=0.3,          # the print seen through the sleeve, px
    grain=0.022, grain_ends=0.6, grain_lights=0.4,
)


def box(xx, yy, x0, y0, x1, y1, r=0.0, soft=0.8):
    """An anti-aliased rounded box, 0-1."""
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    qx = np.abs(xx - cx) - ((x1 - x0) / 2 - r)
    qy = np.abs(yy - cy) - ((y1 - y0) / 2 - r)
    d = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
    return np.clip(0.5 - d / soft, 0, 1).astype(np.float32)


def edge(m, w=1.0):
    """The rim of a mask, a thin line."""
    return np.clip(gaussian_filter(m, w) * (1 - m) * 4, 0, 1).astype(np.float32)


def blur3(x, r):
    return np.stack([gaussian_filter(x[..., c], r) for c in range(3)], -1)


def lay(out, col, m):
    """col over out where m is (col an RGB triple or an image)."""
    return out * (1 - m[..., None]) + np.asarray(col, np.float32) * m[..., None]


def tone(v, warm):
    """An sRGB gray, a touch warm, in linear light."""
    return vellum.to_lin(np.array([v + warm, v + warm * 0.4, v - warm], np.float32))


def shadow(m, dx, dy, r, k):
    """What m casts: m moved down and right, softened, this strong."""
    return k * gaussian_filter(nd_shift(m, (dy, dx), order=1, mode="constant"), r)


def sm(e0, e1, v):
    t = np.clip((v - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


LIGHT = np.array([-0.35, -0.45, 0.82]) / np.linalg.norm([-0.35, -0.45, 0.82])   # toward the window


def ring(cx, cy, a, b, r, ss=4, seam=1.0):
    """A binder ring from above, ray-traced: a torus of radius a, its wire r, standing up across
    the spine (its plane through the spine's width and up), half above the pages, half under them,
    seen tilted so that it shows as a loop b tall. Chrome: it mirrors what is round it (the white
    pages below, the room's walls dark, the ceiling, the window up left). The two halves meet at
    its top in a hairline seam. Returns its color (linear, premultiplied), its cover, its part
    under the pages (0-1) and its patch's place."""
    sth = b / a; cth = np.sqrt(1 - sth ** 2)
    D = np.array([0.0, sth, -cth])                       # the eye's ray, into the scene
    e1 = np.array([1.0, 0.0, 0.0]); e2 = np.array([0.0, cth, sth])
    pad = r + 3
    x0, x1 = int(cx - a - pad), int(cx + a + pad) + 1
    y0, y1 = int(cy - b - pad), int(cy + b + pad) + 1
    SX = x0 + (np.arange((x1 - x0) * ss) + 0.5) / ss - cx
    SY = y0 + (np.arange((y1 - y0) * ss) + 0.5) / ss - cy
    SX, SY = np.meshgrid(SX, SY)
    T0 = a + r + 5
    O = SX[..., None] * e1 + SY[..., None] * e2 - D * T0

    def sdf(p):
        q = np.hypot(p[..., 0], p[..., 2]) - a
        d = np.hypot(q, p[..., 1]) - r
        cut = seam / 2 - np.abs(p[..., 0])               # the seam: a hairline at the top
        return np.where(p[..., 2] > 0, np.maximum(d, cut), d)
    t = np.zeros(SX.shape); hit = np.zeros(SX.shape, bool)
    for _ in range(90):
        p = O + D * t[..., None]
        d = sdf(p)
        hit |= d < 0.01
        t = np.where(hit, t, np.minimum(t + np.maximum(d, 0.02), 3 * T0))
    hit &= t < 2 * T0
    p = O + D * t[..., None]
    # the normal: from the core circle out (the seam's faces are too thin to shade)
    k = a / np.maximum(np.hypot(p[..., 0], p[..., 2]), 1e-6)
    core = np.stack([p[..., 0] * k, np.zeros_like(k), p[..., 2] * k], -1)
    N = p - core; N /= np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-6)
    R = D - 2 * (N * D).sum(-1)[..., None] * N
    Rz = R[..., 2]
    # down: the white pages; level: the room's walls, dark; up: the ceiling, then the window
    env = (0.50 * (1 - sm(-0.25, 0.10, Rz))
           + 0.09 * sm(-0.25, 0.10, Rz) * (1 - sm(0.40, 0.80, Rz))
           + 0.55 * sm(0.40, 0.80, Rz))
    env = env + 1.8 * np.clip((R * LIGHT).sum(-1), 0, 1) ** 40
    # the seam: its two ends in their own shade
    env = env * (1 - 0.7 * np.exp(-(p[..., 0] / (seam * 1.2)) ** 2) * (p[..., 2] > 0))
    under = (p[..., 2] < 0).astype(np.float64)           # beneath the pages
    env = np.where(hit, np.nan_to_num(env), 0)
    col = np.stack([env, env * 0.995, env * 0.985], -1)
    h, w = y1 - y0, x1 - x0
    col = col.reshape(h, ss, w, ss, 3).mean((1, 3)).astype(np.float32)
    cov = hit.astype(np.float32).reshape(h, ss, w, ss).mean((1, 3))
    und = (under * hit).reshape(h, ss, w, ss).mean((1, 3)).astype(np.float32)
    return col, cov, und, (y0, y1, x0, x1)


def ring_shadow(W, H, cx, cy, a, b, r, blur):
    """The ring's upper half cast on the pages along the window's light: a loop from one hole to
    the other, farthest off at its top."""
    sth = b / a; cth = np.sqrt(1 - sth ** 2)
    m = np.zeros((H, W), np.float32)
    yy, xx = np.ogrid[0:H, 0:W]
    for ph in np.linspace(0, np.pi, 400):
        x, z = a * np.cos(ph), a * np.sin(ph)
        sx = cx + x - LIGHT[0] / LIGHT[2] * z
        sy = cy + (-LIGHT[1] / LIGHT[2] * z) * cth
        x0, x1 = int(sx - r - 2), int(sx + r + 3); y0, y1 = int(sy - r - 2), int(sy + r + 3)
        d = np.hypot(xx[:, x0:x1] - sx, yy[y0:y1] - sy)
        m[y0:y1, x0:x1] = np.maximum(m[y0:y1, x0:x1], np.clip(r * 0.9 - d + 0.5, 0, 1))
    return gaussian_filter(m, blur)


def make(src, P, seed=7):
    W, H = int(P["W"]), int(P["H"])
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    rng = np.random.default_rng(seed)
    warm = P["warm"]
    sp, gp, st = P["spine"], P["gap"], P["strip"]
    top, foot, right = P["page_top"], P["page_bottom"], P["page_right"]

    # the window's light, from the upper left
    lit = 1 + P["light"] * (0.5 - (0.45 * xx / W + 0.55 * yy / H))

    # the table
    out = np.broadcast_to(tone(P["table"], warm), (H, W, 3)).copy()

    if P["album"]:
        # the cover, its shadow on the table
        cv = P["cover"]
        Mc = box(xx, yy, -400, top - cv, right + cv, foot + cv, r=10)
        out *= (1 - shadow(Mc, 5, 9, 12, 0.22) * (1 - Mc))[..., None]
        out = lay(out, tone(P["cover_tone"], warm), Mc)
        # the spine's fold
        out *= (1 - 0.10 * np.exp(-((xx - sp) / 6.0) ** 2) * Mc)[..., None]

        rs_x0, ls_x1 = sp + gp, sp - gp               # the right strip's inner edge, the left's
        card_c = tone(P["card"], warm * 0.5)

        def page_block(side):
            """The pages under the top one on this side: only their edges show."""
            nonlocal out
            for i in range(int(P["block"]), 0, -1):
                o = i * P["block_step"]
                if side > 0:
                    m = box(xx, yy, rs_x0, top + o * 0.4, right + o, foot + o, r=2)
                else:
                    m = box(xx, yy, -400, top + o * 0.4, ls_x1, foot + o, r=2)
                out *= (1 - shadow(m, 2, 3, 3, 0.10) * (1 - m))[..., None]
                out = lay(out, card_c * (0.97 - 0.01 * i), m)
                out *= (1 - 0.18 * edge(m, 0.6))[..., None]

        page_block(+1)
        page_block(-1)

        # the right page: the sleeve, the card in it, the print on the card
        Ms = box(xx, yy, rs_x0, top, right, foot, r=3)        # the sleeve
        strip_x1 = rs_x0 + st
        ci = P["card_in"]
        Mk = box(xx, yy, strip_x1 + ci * 0.3, top + P["card_top"], right - ci, foot - P["card_foot"], r=2)
        out *= (1 - shadow(Ms, 2, 3, 4, 0.12) * (1 - Ms))[..., None]
        # under the sleeve where there is no card: the page below's strip and the cover, whitened
        strip_col = out * (1 - P["strip_white"]) + P["strip_white"] * card_c
        out = lay(out, strip_col, Ms * (1 - Mk))
        out *= (1 - shadow(Mk, 1, 2, 2.5, 0.10) * (1 - Mk) * Ms)[..., None]
        out = lay(out, card_c, Mk)
        # the page curving up to the rings: a little shade along the card's inner edge
        out *= (1 - 0.05 * np.exp(-np.clip(xx - strip_x1, 0, None) / 90) * Mk)[..., None]

    # the print
    im = Image.open(src).convert("RGB")
    pw = int(P["print_w"]); ph = round(pw * im.height / im.width)
    photo = np.asarray(im.resize((pw, ph), Image.LANCZOS), np.float32) / 255
    photo = vellum.to_lin(photo)
    photo = blur3(photo, P["soften"])
    if P["album"]:     # on the right page's card
        k_x0, k_x1 = strip_x1 + ci * 0.3, right - ci
        k_y0, k_y1 = top + P["card_top"], foot - P["card_foot"]
    else:              # on the frame
        k_x0, k_x1, k_y0, k_y1 = 0, W, 0, H
    px0 = round((k_x0 + k_x1) / 2 - pw / 2)
    py0 = round((k_y0 + k_y1) / 2 - ph / 2 - P["print_rise"] * H)
    # laid in a hair off square, as a print slid into a sleeve lies; turned channel by channel in
    # float so the turn does not band the photo's soft grays
    def turned(img, turn=None, dx=0.0, dy=0.0):
        """img (h x w x c, float) turned (print_turn unless given), its middle on the print's moved
        by dx, dy: on the frame."""
        turn = P["print_turn"] if turn is None else turn
        chans = [Image.fromarray(np.ascontiguousarray(img[..., c])).rotate(
            turn, resample=Image.BICUBIC, expand=True) for c in range(img.shape[-1])]
        t = np.clip(np.stack([np.asarray(c, np.float32) for c in chans], -1), 0, None)
        pcx, pcy = px0 + pw / 2 + dx, py0 + ph / 2 + dy
        tx0, ty0 = round(pcx - t.shape[1] / 2), round(pcy - t.shape[0] / 2)
        full = np.zeros((H, W, img.shape[-1]), np.float32)
        full[ty0:ty0 + t.shape[0], tx0:tx0 + t.shape[1]] = t
        return full

    if not P["vellum"]:   # a photo print: opaque, its own thin shadow
        full = turned(np.concatenate([np.clip(photo, 0, 1), np.ones((ph, pw, 1), np.float32)], -1))
        Mp = np.clip(full[..., 3], 0, 1)
        out *= (1 - shadow(Mp, 1.2, 2.0, 1.8, 0.22) * (1 - Mp))[..., None]
        rgb = full[..., :3] / np.maximum(Mp, 1e-4)[..., None]   # the turn's edge, un-premultiplied
        out = out * (1 - Mp[..., None]) + np.clip(rgb, 0, 1) * Mp[..., None]
        out += (0.04 * edge(Mp, 0.5) * (1 - Mp))[..., None]     # its cut edge catching the light
    else:
        # printed on tracing paper, a sheet a margin larger than the photo, the same print three
        # times in the pocket, the two under the top one a little off and turned, one upside
        # down, one face down (as 002's and 018's piles lie). Each sheet sends some of the light
        # back (milky) and lets the rest through to what is under it and back, softened; the ink
        # sits on it, its lightest bare paper. So the sheets' margins show as pale strips over
        # the card, a step lighter each, their cut edges as fine lines, the prints under the top
        # one as faint soft echoes; the top print's darkest parts, lying a hair off what is under
        # them, cast a soft shadow there, seen through the paper beside them
        m = int(P["v_margin"])
        sh, sw = ph + 2 * m, pw + 2 * m
        white = np.percentile(photo, 99.5, axis=(0, 1))
        t = np.clip(photo / white, 0, 1)
        ink = np.ones((sh, sw, 3), np.float32)
        ink[m:m + ph, m:m + pw] = 1 - P["v_ink"] * (1 - t)
        rng2 = np.random.default_rng(seed + 3)

        def paper_tex():
            fib = gaussian_filter(rng2.standard_normal((sh, sw)).astype(np.float32), 0.9)
            cloud = gaussian_filter(rng2.standard_normal((sh, sw)).astype(np.float32), 22)
            return (1 + P["v_tooth"] * fib / max(float(fib.std()), 1e-6)
                    + P["v_cloud"] * cloud / max(float(cloud.std()), 1e-6))
        wave = gaussian_filter(rng2.standard_normal((sh // 8 + 1, sw // 8 + 1)).astype(np.float32), 9)
        wave = np.array(Image.fromarray(wave / max(float(wave.std()), 1e-6)).resize((sw, sh), Image.BICUBIC),
                        np.float32)
        echo = 1 - P["v_echo"] * (1 - ink)
        back = 1 - P["v_back"] * (1 - blur3(echo, 2.0))
        lies = {"turned": echo[::-1, ::-1], "down": back[:, ::-1], "up": echo,
                "down-turned": back[::-1]}
        tint = np.array([1 - P["v_cool"], 1, 1 + P["v_cool"]], np.float32)
        T2, Rv = P["v_T"] ** 2, P["v_R"]
        under_sheets = [(-14, 10, -1.1, "turned"), (11, -8, 0.9, "down")][:int(P["v_sheets"]) - 1]
        stack = [(dx, dy, P["print_turn"] + tr, lies[lie], False) for dx, dy, tr, lie in under_sheets]
        stack.append((0, 0, P["print_turn"], ink, True))
        for dx, dy, turn, im_, is_top in stack:
            lay_ = turned(np.concatenate([im_, paper_tex()[..., None], wave[..., None],
                                          np.ones((sh, sw, 1), np.float32)], -1), turn, dx, dy)
            Mv = np.clip(lay_[..., 5], 0, 1)
            safe = np.maximum(Mv, 1e-4)
            inkf = np.clip(lay_[..., :3] / safe[..., None], 0, 1)
            paperf = lay_[..., 3] / safe
            wavef = lay_[..., 4] / safe
            under = out * (1 - shadow(Mv, 2, 3, 3, 0.04))[..., None]
            if is_top:   # the top print's darkest parts casting on what is under it
                dark = np.clip((0.45 - grade.lum(inkf)) / 0.45, 0, 1) * Mv
                cast = shadow(dark, P["v_lift"] * 0.6, P["v_lift"], P["v_lift"] * 1.6, P["v_cast"])
                under = under * (1 - cast * (1 + 0.5 * np.clip(wavef, 0, None)))[..., None]
            under = blur3(under, P["v_diffuse"])        # seen through the paper: softened
            seen = inkf * (Rv * tint + T2 * under) * paperf[..., None]
            seen *= (1 + P["v_wave"] * wavef)[..., None]   # the buckle catching the window's light
            out = out * (1 - Mv[..., None]) + seen * Mv[..., None]
            out *= (1 - P["v_cut"] * edge(Mv, 0.6))[..., None]   # its cut edge, a faint line

    if P["album"]:
        # the left page: its sleeve, its card off the frame to the left
        Ls = box(xx, yy, -400, top, ls_x1, foot, r=3)
        Lk = box(xx, yy, -400, top + P["card_top"], ls_x1 - st - ci * 0.3, foot - P["card_foot"], r=2)
        out *= (1 - shadow(Ls, 2, 3, 4, 0.10) * (1 - Ls))[..., None]
        strip_col = out * (1 - P["strip_white"]) + P["strip_white"] * card_c
        out = lay(out, strip_col, Ls * (1 - Lk))
        out *= (1 - shadow(Lk, 1, 2, 2.5, 0.10) * (1 - Lk) * Ls)[..., None]
        out = lay(out, card_c, Lk)
        out *= (1 - 0.05 * np.exp(-np.clip((ls_x1 - st) - xx, 0, None) / 90) * Lk)[..., None]

        # the sleeves: their haze, their sheen, their cut edges
        S = np.clip(Ms + Ls, 0, 1)
        out = out * (1 - P["haze"] * S[..., None]) + (P["haze"] * S)[..., None] * tone(0.97, 0)
        band = (xx / W * 0.55 + yy / H * 0.45) - P["sheen_at"]
        n = gaussian_filter(rng.standard_normal((H // 4, W // 4)).astype(np.float32), 14)
        n = np.array(Image.fromarray(n).resize((W, H), Image.BICUBIC), np.float32)
        n /= max(float(n.std()), 1e-6)
        wander = band * np.hypot(W, H) + P["crumple"] * 120 * n
        sheen = P["sheen"] * np.exp(-(wander / P["sheen_w"]) ** 2) * (1 + 0.35 * n)
        # a second, fainter band, the window's other pane
        sheen += 0.4 * P["sheen"] * np.exp(-((wander + 520) / (P["sheen_w"] * 0.6)) ** 2)
        out += (np.clip(sheen, 0, None) * S)[..., None]
        for m in (Ms, Ls):                    # the sleeve's cut edge: a bright hair, a dark one in
            out += (0.10 * edge(m, 0.5) * (1 - m))[..., None]
            inner = np.clip(m - gaussian_filter(m, 1.2), 0, 1) * 3
            out *= (1 - 0.06 * np.clip(inner, 0, 1))[..., None]
        # the strips' welded line where the card's pocket ends
        for x in (strip_x1, ls_x1 - st):
            line = np.exp(-((xx - x) / 1.1) ** 2) * box(xx, yy, x - 4, top + 4, x + 4, foot - 4)
            out *= (1 - 0.07 * line)[..., None]
            out += (0.03 * np.exp(-((xx - x - 2) / 0.9) ** 2) * box(xx, yy, x - 4, top + 4, x + 4, foot - 4))[..., None]

        # the rings
        a, b, r = P["ring_a"], P["ring_b"], P["wire"]
        ys = [top + float(f) * (foot - top) for f in str(P["rings"]).split(",")] \
            if isinstance(P["rings"], str) else []
        for cy in ys:
            # the holes they go through, in each strip
            for hx in (sp - a, sp + a):
                hole = box(xx, yy, hx - r * 1.5, cy - r * 1.5, hx + r * 1.5, cy + r * 1.5, r=r * 1.5)
                out *= (1 - 0.10 * hole - 0.12 * edge(hole, 0.7))[..., None]
            col, cvr, und, (y0, y1, x0, x1) = ring(sp, cy, a, b, r)
            Mr = np.zeros((H, W), np.float32); Mr[y0:y1, x0:x1] = cvr
            out *= (1 - P["ring_shadow"] * ring_shadow(W, H, sp, cy, a, b, r, 2.5))[..., None]
            # where they go down into the holes, darker
            for hx in (sp - a, sp + a):
                ao = np.exp(-(((xx - hx) / (r * 1.5)) ** 2 + ((yy - cy) / (r * 1.5)) ** 2))
                out *= (1 - 0.3 * ao * (1 - Mr))[..., None]
            reg = out[y0:y1, x0:x1]
            # the half under the pages seen through the clear strips: dimmer, hazed by them
            col = col * (1 - 0.45 * und[..., None]) + (0.25 * und)[..., None] * reg
            out[y0:y1, x0:x1] = reg * (1 - cvr[..., None]) + col

    out *= lit[..., None]
    a8 = vellum.to_srgb(np.clip(out, 0, 1)).astype(np.float32)
    a8 = grade.grain(a8, P, seed)
    return Image.fromarray((np.clip(a8, 0, 1) * 255 + 0.5).astype(np.uint8))


if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]
    args = [x for x in sys.argv[3:] if not x.startswith("--rings=")]
    P, seed = grade.parse(args, DEFAULTS)
    for x in sys.argv[3:]:
        if x.startswith("--rings="):
            P["rings"] = x.split("=", 1)[1]
    img = make(src, P, seed)
    if dst.lower().endswith((".jpg", ".jpeg")):
        img.save(dst, quality=90, subsampling=0, optimize=True, progressive=True)
    else:
        img.save(dst)
