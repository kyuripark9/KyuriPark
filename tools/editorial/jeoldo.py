"""The 節度 poster (the Editorial page's editorial-1) played as its two movements: the T and the J
(the front copies) each built back, copy after copy, into the letters they become (2026-12-11,
the user's asks: "이 포스터도 같은 원리로 에니메이션화 해줘. 다만 이 포스터는 [the T] 와 [the J]
부분이 두 시작점이야"; then, the first version spreading out instead, "그 제이에서 케익까지 변환이
되면서 마디마디 하나 하나가 추가가 되잖아 ... 하나하나 추가 되듯이 다다다닥 빠르게 나오게", and
"중앙에 있는 한자는 그냥 계속 처음부터 끝까지 그대로 있어도 될 거 같고 대신에 불빛이 번쩍번쩍
하는 효과만 조금 추가해줘").

    python3 tools/editorial/jeoldo.py SOURCE.jpg assets/images/pieces/editorial-1.webp \\
        assets/images/pieces/editorial-1.mp4 [--preview=DIR [--frames=N,...]] [--base=R,G,B]

SOURCE is the poster's print file (Sejong/poster/bcd_poster2.jpg, 4962 x 7016); STILL the
poster the page shows (1448 x 2048). As in jerk.py:
  - the base: every copy of every letter there from the start as one flat color (BASE, with
    the poster's grain), the blue paper round it;
  - the T and the J come first, then the copies behind them: each copy's strip (the part of it
    the copies in front leave seen, between two outlines) comes whole, the same number of
    strips every frame, at FPS, over BUILD frames;
  - the words, JUST JERK and the thin lines are not there at first: each comes when the
    copies reach it (a line shoots out from where they first touch it), and goes under the
    copies that come after;
  - 節 and 度 are there all the time, their light now and then flickering out or flaring
    (FLICKER);
  - what has come shows as STILL itself, so the loop ends on it exactly.
Then, on the page, the poster on black (stills.py's editorial-1-still.jpg) with only its light
flickering ("이 네 번째 이미지에 한자가 반짝이는 효과를 첫 번째 이미지에도 적용을 해 줘. 다른
애니메이션은 적용 할 필요 없어"): --flicker-only, --onblack (onblack.py):

    python3 tools/editorial/jeoldo.py SOURCE.jpg assets/images/pieces/editorial-1.webp \\
        assets/images/pieces/editorial-1-still.mp4 --flicker-only \\
        --onblack=assets/images/pieces/editorial-1-still.jpg,0

The order of the copies: from the two letters through the copies, each outline crossed is one
copy back; along a strip, almost nothing. The copies are see-through, so the far ones' outlines
are faint: they are found against the grain round them. Where an outline has a gap the strips
either side are one piece; a piece that so spans more than SPLIT copies comes a copy at a time.
Needs numpy, scipy, Pillow and ffmpeg with libx264 (see jerk.py).
"""
import os
import subprocess
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from jerk import find_ffmpeg  # noqa: E402

Image.MAX_IMAGE_PIXELS = None
np.seterr(divide="ignore", over="ignore", invalid="ignore")   # (Accelerate's matmul warns for nothing)

OUT = (1448, 2048)
WORK = 2
FPS = 24
CRF = 20
# in units of a thousandth of the poster's width (1000 x 1414)
PAPER = (46, 86, 174)        # the blue
BASE = (112, 82, 128)        # the far copies' purple
STARTS = [(800, 650), (760, 850), (150, 700), (120, 900)]   # in the T, in the J
START_BOXES = [(640, 580, 995, 945), (15, 590, 300, 960)]   # round the T, round the J (x0 y0 x1 y1)
STEP = 10                    # one copy back, where no outline can be seen (units)
CROSS = 0.6                  # an outline crossed: about one copy (a pixel of it, at half size)
ALONG = 0.03                 # along a strip: a little of a copy each STEP
EDGE = 3                     # the copies' edge, where the outlines stop short (pixels, half size)
SPLIT = 3                    # a piece spanning more copies than this comes a copy at a time
MIN_STRIP = 200              # strips smaller than this (pixels) do not count in the pace
LINE_SPEED = 900             # units a move
JOIN = 40                    # a character's strokes this close are one character (units)
WORDS = 30                   # letters this close are one word, one line of words (units)
HOLE = 40                    # gaps in the copies smaller than this square are filled (units)
NAME_GAP = 12                # JUST JERK's letters this close are one word (units)
# the timing, at FPS: the whole poster, the base alone, the T and the J, the copies coming
WHOLE = 24
BARE = 6
START_HOLD = 5
BUILD = 48
MOVES = 6                    # (the copies' time runs 0 to MOVES over BUILD; LINE_SPEED is in it)
# 節 and 度's light: (character, first frame, [(brightness, flare), ...]) - 1, 0 is as printed.
# First flickering out and flaring; then ("한자의 반짝임을 좀 더 섬세하고 미세하게") only a little:
# a dip to some 80 %, a faint flare rising and falling, and between them a slight shimmer
# (SHIMMER, whole waves over the loop, so it closes; nothing at its first frame, the still).


def _flare(peak, n=7):
    bump = np.sin(np.linspace(0, np.pi, n + 2)[1:-1])
    return [(1 + 0.06 * peak * b, peak * b) for b in bump]


FLICKER = [
    (0, 9, [(0.82, 0), (0.95, 0), (0.86, 0), (0.97, 0)]),
    (0, 37, _flare(0.3)),
    (0, 65, [(0.85, 0), (0.98, 0), (0.8, 0), (0.94, 0)]),
    (1, 16, _flare(0.3)),
    (1, 29, [(0.84, 0), (0.97, 0), (0.88, 0)]),
    (1, 52, _flare(0.25)),
    (1, 74, [(0.86, 0), (0.98, 0), (0.83, 0), (0.96, 0)]),
]
SHIMMER = [((3, 0.018), (7, 0.012)), ((4, 0.016), (9, 0.012))]   # (waves a loop, depth), each character


def lum(F):
    return F[..., 0] * 0.3 + F[..., 1] * 0.59 + F[..., 2] * 0.11


def smooth_fill(F, known, sigma):
    """F where known, carried smoothly over the rest (a normalized blur)."""
    k = known.astype(np.float32)
    w = ndi.gaussian_filter(k, sigma)
    out = np.stack([ndi.gaussian_filter(F[..., i] * k, sigma) for i in range(3)], -1)
    out /= np.maximum(w, 1e-4)[..., None]
    far = w < 1e-3
    if far.any():
        iy, ix = ndi.distance_transform_edt(far, return_distances=False, return_indices=True)
        out = out[iy, ix]
    return out


def classes(F, u):
    R, G, B = F[..., 0], F[..., 1], F[..., 2]
    L = lum(F)
    s3 = ndi.gaussian_filter(F, (3, 3, 0))
    s1 = ndi.gaussian_filter(F, (1, 1, 0))
    grain = np.sqrt(np.maximum(ndi.uniform_filter(L * L, 9) - ndi.uniform_filter(L, 9) ** 2, 0))
    # the neon characters' yellow; the words' gold; JUST JERK's grained blue
    neon = ndi.binary_opening((R > 190) & (G > 185) & (B < 150), np.ones((2, 2)))
    # (the words are one gold, about 240 165 20; the copies' light outlines on the red are
    # orange too, but with blue in them)
    core = ((s1[..., 0] > 200) & (s1[..., 1] > 125) & (s1[..., 1] < 200) & (s1[..., 2] < 75)
            & (s1[..., 0] - s1[..., 1] > 40))
    # (all of each letter: its thin strokes, blurred into the blue, grown from that core)
    text = ((s1[..., 0] > 150) & (s1[..., 1] > 95) & (s1[..., 1] < 205) & (s1[..., 2] < 135)
            & (s1[..., 0] - s1[..., 2] > 60)) & ~ndi.binary_dilation(neon, iterations=3)
    lab, n = ndi.label(text, np.ones((3, 3)))
    has = np.zeros(n + 1, bool)
    has[np.unique(lab[core & text])] = True
    has[0] = False
    area = np.bincount(lab.ravel(), minlength=n + 1)
    text = (has & (area >= 40))[lab]
    jj = (s3[..., 2] > s3[..., 0] + 55) & (ndi.uniform_filter(grain, 9) > 12)
    jj = ndi.binary_opening(jj, np.ones((5, 5)))
    lab, n = ndi.label(jj)
    area = np.bincount(lab.ravel(), minlength=n + 1)
    big = area > (15 * u) ** 2          # (the letters are large; not the specks by the words' edges)
    big[0] = False
    jj = big[lab]
    # the copies: off the blue, and grained (the blue is smooth; so is the glow at its edge)
    off = np.abs(s3 - np.array(PAPER, np.float32)).sum(2) > 45
    trail = off & (ndi.uniform_filter(grain, 21) > 3)
    trail &= ~ndi.binary_dilation(jj, iterations=4) & ~ndi.binary_dilation(text, iterations=3)
    trail = ndi.binary_opening(trail, np.ones((5, 5)))
    # the thin lines: brown, thin, by the blue, straight, with the blue on both sides (not the
    # copies' edges)
    thin = ((s1[..., 0] - s1[..., 2] > 50) & (s1[..., 0] > 80) & (s1[..., 1] < 130)
            & (s1[..., 1] > 35) & (s1[..., 2] < 90))
    blue = np.abs(ndi.gaussian_filter(F, (6, 6, 0)) - np.array(PAPER, np.float32)).sum(2) < 70
    thin &= ndi.binary_dilation(blue, iterations=6)
    thin &= ~ndi.binary_opening(thin, np.ones((9, 9)))
    found, lines = straight(thin, trail, u)
    trail &= ~ndi.binary_dilation(lines, iterations=3)
    trail = ndi.binary_opening(trail, np.ones((5, 5)))
    # the whole shape of the copies: with what lies over them where the copies are round it
    marks = (ndi.binary_dilation(neon, iterations=5) | ndi.binary_dilation(text, iterations=3)
             | ndi.binary_dilation(jj, iterations=4) | ndi.binary_dilation(lines, iterations=3))
    iy, ix = ndi.distance_transform_edt(marks, return_distances=False, return_indices=True)
    shape = trail | marks & trail[iy, ix] & ~jj
    # (smoothed: where the far copies are faint the test is ragged; and no small holes)
    shape = ndi.uniform_filter(shape.astype(np.float32), int(9 * u) | 1) > 0.5
    lab, n = ndi.label(~shape)
    area = np.bincount(lab.ravel())
    small = area < (HOLE * u) ** 2
    small[0] = False
    shape |= small[lab]
    lab, n = ndi.label(shape)
    area = np.bincount(lab.ravel(), minlength=n + 1)
    shape &= (area > (12 * u) ** 2)[lab]
    # (not the bits round JUST JERK's letters)
    zone = ndi.binary_dilation(ndi.binary_closing(jj, np.ones((15, 15))), iterations=int(8 * u))
    lab, n = ndi.label(shape)
    inside = ndi.sum(zone, lab, np.arange(1, n + 1)) / np.maximum(ndi.sum(shape, lab, np.arange(1, n + 1)), 1)
    shape &= ~np.concatenate([[False], inside > 0.5])[lab]
    trail &= shape | ~zone
    # their outlines: thin, light, bluish; the clear ones on the red, and the faint ones on the
    # far copies, found against the grain round them
    Bg = ndi.gaussian_filter(B, 0.8)
    th = Bg - ndi.grey_opening(Bg, (9, 9))
    outline = hysteresis(th, 22, 45)
    Bs = ndi.gaussian_filter(B, 1.5)
    th = Bs - ndi.grey_opening(Bs, (9, 9))
    hp = Bs - ndi.gaussian_filter(Bs, 4)
    noise = np.sqrt(ndi.uniform_filter(np.minimum(hp, np.percentile(hp, 95)) ** 2, 41).clip(0)) + 0.5
    outline = (outline | hysteresis(th / noise, 2.0, 3.5, 60)) & trail
    return dict(neon=neon, text=text, jj=jj, trail=trail, shape=shape, outline=outline, lines=lines,
                found=found)


def hysteresis(x, lo, hi, least=0):
    lab, n = ndi.label(x > lo, np.ones((3, 3)))
    keep = np.zeros(n + 1, bool)
    keep[np.unique(lab[x > hi])] = True
    if least:
        keep &= np.bincount(lab.ravel(), minlength=n + 1) >= least
    keep[0] = False
    return keep[lab]


def straight(thin, trail, u):
    """The straight lines among the thin brown pieces: (normal, point, direction) each, and
    their pixels. A piece's line is refit to all the thin pixels near it, and kept if, where
    it can be seen, the blue is on both its sides."""
    H, W = thin.shape
    ys, xs = np.nonzero(thin)
    P = np.stack([xs, ys], 1).astype(np.float64)
    lab, _ = ndi.label(thin, np.ones((3, 3)))
    found = []
    pix = np.zeros((H, W), bool)
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        qy, qx = np.nonzero(lab[sl] == i)
        if len(qx) < 120:
            continue
        Q = np.stack([qx + sl[1].start, qy + sl[0].start], 1).astype(np.float64)
        c0 = Q.mean(0)
        w_, v = np.linalg.eigh(np.cov((Q - c0).T))
        d = v[:, 1]
        t = (Q - c0) @ d
        if t.max() - t.min() < 25 * u or np.sqrt(w_[0]) > 2.5:
            continue
        for tol in (8.0, 5.0, 3.0):
            nrm = np.array([-d[1], d[0]])
            Q = P[np.abs((P - c0) @ nrm) < tol]
            c0 = Q.mean(0)
            d = np.linalg.eigh(np.cov((Q - c0).T))[1][:, 1]
        nrm = np.array([-d[1], d[0]])
        Q = P[np.abs((P - c0) @ nrm) < 3]
        sides = []
        for sgn in (-1, 1):
            q = np.round(Q + sgn * 8 * nrm).astype(int)
            ok = (q[:, 0] >= 0) & (q[:, 0] < W) & (q[:, 1] >= 0) & (q[:, 1] < H)
            side = np.ones(len(Q), bool)
            side[ok] = ~trail[q[ok, 1], q[ok, 0]]
            sides.append(side)
        both = (sides[0] & sides[1]).mean()
        if both < 0.5:
            continue
        if any(abs(abs(nrm @ n2) - 1) < 1e-4 and abs(nrm @ c0 - np.sign(nrm @ n2) * (n2 @ c2)) < 3
               for n2, c2, _ in found):
            continue
        found.append((nrm, c0, d))
        qi = Q.astype(int)
        pix[qi[:, 1], qi[:, 0]] = True
    return found, ndi.binary_dilation(pix) & thin


def pieces_of(c):
    marks = (ndi.binary_dilation(c["neon"], iterations=5) | ndi.binary_dilation(c["text"], iterations=3)
             | ndi.binary_dilation(c["lines"], iterations=2))
    return c["trail"] & ~ndi.binary_dilation(c["outline"]) & ~marks


def start_letters(c, u):
    """The T and the J, the front copies: the pieces round STARTS, with the thin bridges a
    gap in an outline leaves cut (an opening), within START_BOXES."""
    pieces = pieces_of(c)
    lab, _ = ndi.label(ndi.binary_opening(pieces, np.ones((9, 9))))
    H, W = pieces.shape
    m = np.zeros((H, W), bool)
    for x0, y0, x1, y1 in START_BOXES:
        inbox = np.zeros((H, W), bool)
        inbox[int(y0 * u):int(y1 * u), int(x0 * u):int(x1 * u)] = True
        ids = {lab[int(y * u), int(x * u)] for x, y in STARTS
               if x0 <= x <= x1 and y0 <= y <= y1} - {0}
        m |= np.isin(lab, list(ids)) & inbox
    return ndi.binary_dilation(m, iterations=4) & pieces


def order(c, start, u):
    """How many copies back each pixel of the copies is from the T or the J (0 at them): the
    least cost through the copies, an outline crossed CROSS, along a strip ALONG a STEP, where
    no outlines are seen a copy a STEP. At half size, 4-connected (so no step slips through a
    one-pixel outline)."""
    H, W = c["trail"].shape
    k = 2
    h, w = H // k, W // k

    def pool(m):
        return m[:h * k, :w * k].reshape(h, k, w, k).max((1, 3))
    marks = (ndi.binary_dilation(c["neon"], iterations=5) | ndi.binary_dilation(c["text"], iterations=3)
             | ndi.binary_dilation(c["lines"], iterations=3))
    tr = pool(c["trail"] | (marks & ndi.binary_dilation(c["trail"], iterations=8)))
    ol = pool(c["outline"]) & tr
    seen = ndi.uniform_filter(ol.astype(np.float32), 15) > 0.05
    sp = STEP * u / k
    cost = np.where(ol, CROSS, np.where(seen, ALONG / sp, 1.0 / sp)).astype(np.float32)
    cost = np.where(pool(marks) & ~ol, 1.0 / sp, cost)
    # (the outlines stop short of the copies' edge: no slipping past them along it)
    edge = tr & ~ndi.binary_erosion(tr, iterations=EDGE)
    cost = np.where(edge & ~ol, np.maximum(cost, 1.0 / sp), cost)
    first = pool(start) & tr
    cost = np.where(first, 1e-5, cost)
    idx = -np.ones((h, w), np.int64)
    idx[tr] = np.arange(tr.sum())
    rows, cols, ws = [], [], []
    ys, xs = np.nonzero(tr)
    for dy, dx in ((0, 1), (1, 0)):
        y2, x2 = ys + dy, xs + dx
        ok = (y2 < h) & (x2 < w)
        a, b, y2, x2 = ys[ok], xs[ok], y2[ok], x2[ok]
        ok = tr[y2, x2]
        a, b, y2, x2 = a[ok], b[ok], y2[ok], x2[ok]
        cc = (cost[a, b] + cost[y2, x2]) / 2
        rows += [idx[a, b], idx[y2, x2]]
        cols += [idx[y2, x2], idx[a, b]]
        ws += [cc, cc]
    N = int(tr.sum())
    graph = coo_matrix((np.concatenate(ws), (np.concatenate(rows), np.concatenate(cols))),
                       shape=(N, N)).tocsr()
    d = np.full((h, w), np.inf, np.float32)
    d[tr] = dijkstra(graph, indices=idx[first], min_only=True)
    print(f"  copies back: up to {d[np.isfinite(d)].max():.0f}")
    # back to the working size: carried over what the grid missed
    fin = np.isfinite(d)
    iy, ix = ndi.distance_transform_edt(~fin, return_distances=False, return_indices=True)
    full = np.repeat(np.repeat(d[iy, ix], k, 0), k, 1)
    out = np.empty((H, W), np.float32)
    out[:full.shape[0], :full.shape[1]] = full
    out[full.shape[0]:] = out[full.shape[0] - 1:full.shape[0]]
    out[:, full.shape[1]:] = out[:, full.shape[1] - 1:full.shape[1]]
    return out


def timing(c, d, start, u):
    """When each pixel of the copies shows (T, 0 to MOVES): each strip whole, at its middle
    count of copies back, a piece spanning more than SPLIT copies a copy at a time; the strips
    in that order, an even number of them in each step of time."""
    H, W = d.shape
    pieces = pieces_of(c) & ~start
    lab, n = ndi.label(pieces)
    idx = np.arange(1, n + 1)
    area = np.bincount(lab.ravel(), minlength=n + 1)
    mid = np.concatenate([[np.inf], ndi.median(d, lab, idx)]).astype(np.float32)
    # (the span within each piece, its edge left out: there the half-size count may be the
    # next strip's)
    inner = lab * ndi.binary_erosion(pieces, iterations=2)
    has = np.bincount(inner.ravel(), minlength=n + 1) > 0
    span = np.zeros(n + 1, np.float32)
    span[1:] = np.where(has[1:], ndi.maximum(d, inner, idx) - ndi.minimum(d, inner, idx), 0)
    split = span > SPLIT
    t = mid[lab]
    cut = pieces & split[lab]
    t[cut] = np.floor(d[cut]) + 0.5
    # the pieces of time: each whole strip, and each copy of a split one
    whole = ~split & (area > 0)
    whole[0] = False
    keys = lab[cut].astype(np.int64) * 4096 + np.floor(d[cut]).astype(np.int64)
    uk, ui, uc = np.unique(keys, return_index=True, return_counts=True)
    times = np.concatenate([mid[whole], t[cut][ui]])
    sizes = np.concatenate([area[whole], uc])
    print(f"  {whole.sum()} strips whole, {split.sum()} split into {len(uk)} copies")
    # an even number in each step of time (the specks not counted)
    o = np.argsort(times, kind="stable")
    times, weight = times[o], (sizes[o] >= MIN_STRIP).astype(np.float64)
    cum = np.cumsum(weight) / weight.sum()
    ut, last = np.unique(times[::-1], return_index=True)
    upto = cum[::-1][last]
    T = np.full((H, W), np.inf, np.float32)
    T[pieces] = MOVES * np.interp(t[pieces], ut, upto)
    T[pieces] = np.maximum(T[pieces], MOVES / BUILD / 2)
    T[start] = 0
    pieces = pieces | start
    # the rest of the copies (outlines, under the marks, specks): the nearest piece's; and a
    # little round them, their edge on the blue
    near = ndi.binary_dilation(c["shape"], iterations=3)
    src = pieces & np.isfinite(T)
    iy, ix = ndi.distance_transform_edt(~src, return_distances=False, return_indices=True)
    T[near & ~src] = T[iy, ix][near & ~src]
    T[~near] = -np.inf
    return T, near


def joined(mask, r):
    lab, n = ndi.label(ndi.binary_dilation(mask, iterations=r) if r else mask)
    return lab * mask, n


def comes(mask, reach_, r):
    lab, n = joined(mask, r)
    if not n:
        return np.full(mask.shape, np.inf, np.float32)
    first = ndi.minimum(np.where(mask, reach_, np.inf), lab, np.arange(1, n + 1))
    return np.where(mask, np.concatenate([[np.inf], first]).astype(np.float32)[lab], np.inf)


def line_marks(c, F, T, reach_, under, u):
    """The thin lines, whole (an alpha), and when each pixel comes: as in jerk.whole_lines,
    walked edge to edge, drawn on under the copies to where they come out or end, shot out
    from where the movement first touches them."""
    thin = c["lines"]
    H, W = thin.shape
    found = c["found"]
    seen_ = ndi.binary_dilation(thin, iterations=1)
    s1 = ndi.gaussian_filter(F, (1, 1, 0))
    ys, xs = np.nonzero(thin)
    P = np.stack([xs, ys], 1).astype(np.float64)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    alpha = np.zeros((H, W), np.float32)
    when_ = np.full((H, W), np.inf, np.float32)
    foot = np.zeros((H, W), bool)
    for nrm, c0, d in found:
        ts = np.arange(-6000, 6000, 1.0)
        pts = c0[None] + ts[:, None] * d[None]
        ok = (pts[:, 0] >= 8) & (pts[:, 0] < W - 9) & (pts[:, 1] >= 8) & (pts[:, 1] < H - 9)
        ts, pts = ts[ok], pts[ok]
        ix, iy = pts[:, 0].round().astype(int), pts[:, 1].round().astype(int)
        # seen: brown by the blue, or a line standing out of what is either side of it
        # (where it crosses the glow, the words)
        mid = s1[iy, ix]
        a_ = s1[(pts[:, 1] + 6 * nrm[1]).round().astype(int), (pts[:, 0] + 6 * nrm[0]).round().astype(int)]
        b_ = s1[(pts[:, 1] - 6 * nrm[1]).round().astype(int), (pts[:, 0] - 6 * nrm[0]).round().astype(int)]
        stands = (np.abs(mid - (a_ + b_) / 2).sum(1) > 30) & (np.abs(a_ - b_).sum(1) < 40)
        stands = ndi.binary_closing(stands, np.ones(9)) & ndi.binary_opening(stands, np.ones(int(4 * u)))
        k = np.where(seen_[iy, ix] | stands & ~under[iy, ix], 2, np.where(under[iy, ix], 1, 0))
        near_ = np.abs((P - c0) @ nrm) < 4
        half = np.clip(np.sqrt(3) * ((P[near_] - c0) @ nrm).std(), 1.0, 4.0) if near_.sum() > 50 else 2.0

        def runs_of(k):
            cut = np.flatnonzero(np.diff(k)) + 1
            return list(zip(k[np.concatenate([[0], cut])], np.concatenate([[0], cut]),
                            np.concatenate([cut, [len(k)]])))
        runs = runs_of(k)
        for j, (kk, a, b) in enumerate(runs):
            inner = 0 < j < len(runs) - 1
            if inner and kk == 0 and b - a < 6 * u and runs[j - 1][0] and runs[j + 1][0]:
                k[a:b] = 1
            if kk == 2 and b - a < 20 * u:
                k[a:b] = 1 if inner and runs[j - 1][0] == 1 else 0
        runs = runs_of(k)
        draw = k == 2
        for j, (kk, a, b) in enumerate(runs):
            if kk != 1:
                continue
            if (j > 0 and runs[j - 1][0] == 2) or (j < len(runs) - 1 and runs[j + 1][0] == 2):
                draw[a:b] = True
        if not draw.any():
            continue
        dist = np.abs((xx - c0[0]) * nrm[0] + (yy - c0[1]) * nrm[1])
        along = (xx - c0[0]) * d[0] + (yy - c0[1]) * d[1]
        edges = np.flatnonzero(np.diff(np.concatenate([[0], draw.astype(int), [0]])))
        on = np.zeros((H, W), bool)
        for a, b in zip(edges[::2], edges[1::2]):
            on |= (along >= ts[a]) & (along <= ts[b - 1])
        first = np.where(draw, reach_[iy, ix], np.inf)
        j0 = int(np.argmin(first))
        grow = first[j0] + np.abs(ts - ts[j0]) / (LINE_SPEED * u)
        shown = np.where((k == 2) & np.isfinite(T[iy, ix]) & (T[iy, ix] > -np.inf), T[iy, ix], np.inf)
        out_ = np.arange(len(ts)) >= j0
        when = np.where(out_, np.minimum(grow, np.minimum.accumulate(shown[::-1])[::-1]),
                        np.minimum(grow, np.minimum.accumulate(shown)))
        band = on & (dist < half + 4)
        at = np.clip(np.round(along[band] - ts[0]).astype(int), 0, len(ts) - 1)
        when_[band] = np.minimum(when_[band], when[at])
        foot |= band
        alpha = np.maximum(alpha, on * np.clip(half + 0.5 - dist, 0, 1))
    return alpha, when_, foot


def main(src, still, out, preview=None, only=None, onblack=None, flicker_only=False):
    W, H = OUT[0] * WORK, OUT[1] * WORK
    u = W / 1000
    F = np.asarray(Image.open(src).convert("RGB").resize((W, H), Image.LANCZOS)).astype(np.float32)
    S = np.asarray(Image.open(still).convert("RGB")).astype(np.float32)
    assert S.shape[:2] == (OUT[1], OUT[0]), f"{still} should be {OUT[0]} x {OUT[1]}"
    c = classes(F, u)
    start = start_letters(c, u)
    d = order(c, start, u)
    T, near = timing(c, d, start, u)
    # when the movement reaches each pixel: its own copy's time, else the nearest copy's
    src_ = near & np.isfinite(T)
    iy, ix = ndi.distance_transform_edt(~src_, return_distances=False, return_indices=True)
    reach_ = T[iy, ix]

    # the marks coming with the movement: the words, JUST JERK (its halo too), the lines; and
    # 節 and 度 (their glow too), there all the time
    neon_fp = ndi.binary_dilation(c["neon"], iterations=int(5 * u))
    text_fp = ndi.binary_dilation(c["text"], iterations=int(2 * u))
    jj_fp = ndi.binary_dilation(c["jj"], iterations=int(8 * u))
    lines, line_at, line_fp = line_marks(c, F, T, reach_, near, u)
    line_fp &= np.isfinite(line_at)
    at = np.minimum.reduce([comes(text_fp, reach_, int(WORDS * u)), comes(jj_fp, reach_, int(NAME_GAP * u)),
                            np.where(line_fp, line_at, np.inf)])
    at = np.where(neon_fp, -np.inf, at)
    marks = np.isfinite(at) | neon_fp
    static = ~near
    for name, (x, y) in {"HIPHOP": (42, 150), "10 TEAM": (42, 560), "DANCE FEST": (930, 850),
                         "date": (100, 1328), "FOREST": (520, 1378)}.items():
        win = at[int((y - 25) * u):int((y + 25) * u), int((x - 25) * u):int((x + 25) * u)]
        f = win[np.isfinite(win)]
        print(f"  {name}: comes at {f.min() if f.size else None}")
    at = np.where(static, at, np.minimum(at, T))

    # the bare poster: the blue (without the marks on it), the copies all in BASE with grain
    blue = static & ~marks
    paper_ = smooth_fill(F, blue, 6 * u)
    cover = ndi.gaussian_filter(c["shape"].astype(np.float32), 1.0)[..., None]
    rng = np.random.default_rng(1)
    hp = F - ndi.gaussian_filter(F, (2, 2, 0))
    purple = c["trail"] & ~ndi.binary_dilation(c["outline"], iterations=2) & (np.abs(
        ndi.gaussian_filter(F, (4, 4, 0)) - np.array(BASE, np.float32)).sum(2) < 60)
    gstd = hp[purple].std(0) if purple.sum() > 1000 else np.array([25, 28, 18], np.float32)
    print("base", BASE, "with grain", gstd.round(1))
    grain = rng.normal(0, 1, (H, W, 3)).astype(np.float32) * gstd
    base = np.array(BASE, np.float32) + grain
    plate = paper_ * (1 - cover) + base * cover
    # under the marks on the blue, before they come: the blue
    plate = np.where((static & marks)[..., None], paper_, plate)
    T = np.where(static & neon_fp, -np.inf, T)      # (節 and 度 on the blue: as printed, always)

    # the marks on the base: as much of each color as the poster has over what is round it
    # (the neon's glow, the words' edges), the lines in their brown
    drawn = plate.copy()
    under = smooth_fill(F, c["trail"] & ~neon_fp & ~text_fp & ~jj_fp, 2 * u)
    bare_ = smooth_fill(F, ~neon_fp, 2 * u)          # the poster without 節 and 度
    lights = []
    for fp, m in ((neon_fp, c["neon"]), (text_fp, c["text"]), (jj_fp, c["jj"])):
        col = np.median(F[m], 0) if m.sum() > 100 else np.array([255, 230, 60], np.float32)
        und = bare_ if m is c["neon"] else under
        dv = col - und
        a = np.clip(((F - und) * dv).sum(2) / np.maximum((dv * dv).sum(2), 1), 0, 1)
        # (only the glow close round the mark: further out it is the copies' own lines)
        a = ndi.gaussian_filter(a, 1.0) * fp * np.clip(1.5 - ndi.distance_transform_edt(~m) / (3 * u), 0, 1)
        a = np.where(m, 1.0, a)
        # (the mark's own pixels as the poster has them; its edge and glow in its color)
        ink = np.where(m[..., None], F, col)
        if m is c["neon"]:
            lights = [a, ink, m]
        a = a * near
        drawn = drawn * (1 - a[..., None]) + ink * a[..., None]
    lc = np.median(F[c["lines"]], 0) if c["lines"].sum() > 100 else np.array([170, 80, 30], np.float32)
    drawn = drawn * (1 - lines[..., None]) + lc * lines[..., None]
    extra = (drawn - plate) * (marks & near)[..., None]
    T = np.where(static & marks, at, T)
    at = np.where(marks, at, -np.inf)

    def half(x):
        return x.reshape(OUT[1], WORK, OUT[0], WORK, *x.shape[2:]).mean((1, 3))

    # 節 and 度's light, each: what it adds over the copies' base (not yet come) and over the
    # poster (come), and a flare round it
    na, ink, core = lights
    lab, n = ndi.label(ndi.binary_dilation(core, iterations=int(JOIN * u)))
    tops = ndi.center_of_mass(core, lab * core, np.arange(1, n + 1))
    which = np.concatenate([[-1], [0 if y < H / 2 else 1 for y, x in tops]])[lab]
    glow = []
    for ch in (0, 1):
        on = (which == ch)[..., None]
        lit = (core & (which == ch))[..., None] * ink
        flare = ndi.gaussian_filter(lit, (2.5 * u, 2.5 * u, 0)) + ndi.gaussian_filter(lit, (8 * u, 8 * u, 0))
        glow.append((half(na[..., None] * on * (ink - plate)), half(na[..., None] * on * (ink - bare_)),
                     half(0.6 * flare)))
    del na, ink, core, lab, which, bare_, under
    flick = np.ones((WHOLE + BARE + START_HOLD + BUILD, 2, 2)) * [1.0, 0.0]
    for ch, f0, steps in FLICKER:
        for i, (k_, g_) in enumerate(steps):
            flick[(f0 + i) % len(flick), ch] = (k_, g_)
    turn = np.arange(len(flick)) / len(flick)
    for ch, waves in enumerate(SHIMMER):
        flick[:, ch, 0] += sum(depth * np.sin(2 * np.pi * n * turn) for n, depth in waves)

    if preview and os.environ.get("JEOLDO_DUMP"):
        os.makedirs(preview, exist_ok=True)
        np.savez_compressed(os.path.join(preview, "dump.npz"), T=T, at=at, near=near, marks=marks,
                            text=c["text"], shape=c["shape"], lines=lines, line_fp=line_fp)

    def frame(f, apart=False):
        t = times[f]
        shown = T <= t
        a = half(shown.astype(np.float32))[..., None]
        rest = half((plate + extra * (at <= t)[..., None]) * ~shown[..., None])
        img = np.zeros_like(rest) if apart else rest + S * a
        for ch in (0, 1):
            k_, g_ = flick[f, ch]
            over_base, over_poster, flare = glow[ch]
            if k_ != 1:
                img += (k_ - 1) * (over_base * (1 - a) + over_poster * a)
            if g_:
                img += g_ * flare
        return (img, rest, a[..., 0]) if apart else img

    times = [99] * WHOLE + [-1] * BARE + [0] * START_HOLD + [MOVES * (i + 1) / BUILD for i in range(BUILD)]
    if flicker_only:  # the whole poster all along, only its light flickering
        times = [99] * len(times)
    print(f"{len(times)} frames at {FPS} fps, {len(times) / FPS:.2f} s")
    size = OUT
    if onblack:  # inside the poster's still on black
        import onblack as ob
        path, shot = onblack.rsplit(",", 1)
        place, size = ob.placer(path, int(shot))
        poster_frame = frame

        def frame(f):
            light, rest, a = poster_frame(f, apart=True)
            return place(light=light, rest=rest, shown=a)

    if only:
        os.makedirs(preview, exist_ok=True)
        for f in only:
            Image.fromarray(np.clip(frame(f), 0, 255).round().astype(np.uint8)).save(
                os.path.join(preview, f"{f:03d}.png"))
        return
    ff = subprocess.Popen(
        [find_ffmpeg(), "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
         "-s", f"{size[0]}x{size[1]}", "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264",
         "-preset", "slow", "-crf", str(CRF), "-pix_fmt", "yuv420p",
         "-vf", "scale=out_color_matrix=bt709:out_range=tv",
         "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
         "-color_range", "tv", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    if preview:
        os.makedirs(preview, exist_ok=True)
    for f in range(len(times)):
        img = np.clip(frame(f), 0, 255).round().astype(np.uint8)
        ff.stdin.write(img.tobytes())
        if preview:
            Image.fromarray(img).save(os.path.join(preview, f"{f:03d}.png"))
    ff.stdin.close()
    if ff.wait():
        sys.exit("ffmpeg failed.")
    print(out)


if __name__ == "__main__":
    args = [x for x in sys.argv[1:] if not x.startswith("--")]
    opts = dict((x[2:] + "=1").split("=", 1)[:2] if "=" not in x else x[2:].split("=", 1)
                for x in sys.argv[1:] if x.startswith("--"))
    if len(args) != 3:
        sys.exit("usage: jeoldo.py SOURCE.jpg STILL.webp OUT.mp4 [--preview=DIR [--frames=N,...]] "
                 "[--base=R,G,B] [--flicker-only] [--onblack=STILL_ON_BLACK.jpg,SHOT]")
    only = [int(x) for x in opts["frames"].split(",")] if opts.get("frames") else None
    if opts.get("base"):
        BASE = tuple(int(x) for x in opts["base"].split(","))
    main(*args, preview=opts.get("preview"), only=only, onblack=opts.get("onblack"),
         flicker_only="flicker-only" in opts)
