"""The Just Jerk poster (the Editorial page's editorial-3) played as its letters' one movement:
J, U, S, T, J, E, R, K, each running into the next, as the poster draws it, step by step,
from the J (2026-12-11, the user's ask, with the poster: "justjerk의 J 부터 K 까지의 글자가
절도 있고 빠른 움직임으로 자연스럽게 연결되 보이게 포스터를 디자인한거야. J 에서 그 움직임이
보이게 GIF 처럼 이 이미지로 에니메이션을 보여줘").

    python3 tools/editorial/jerk.py SOURCE.jpg assets/images/pieces/editorial-3.webp \\
        assets/images/pieces/editorial-3.mp4 [--preview=DIR [--frames=N,...]] [--base=R,G,B]

Then (the user, of a first version where the trail ran out over bare paper, 24 frames a
second, with the words and lines left in pieces on it: "움직임이 절도있고 깔끔하게 움직이는
것처럼 느껴지지 않아. 그리고 배경에 남아있는 검은 선과 글자들이 끊겨 있어 어색해. 차라리 이미
저스트 절크가 쓰여있는 부분을 다른 색으로 채워져 있고, 그 위에 디테일한 파랑 레드가 움직이는
연출은 어때"): every letter and trail is there from the start as one flat color (BASE), the
words and lines whole on it, and the detail comes over it, in steps, like a GIF. Then ("훨씬
빠르게 움직였음 좋겠어. 그리고 흰색이 아니라 [the gray trail] 이런 이미 사용된 색인 회색으로
배경을 깔아줘. 그리고 검은 글자와 선들이 처음에는 잘려보이지 않고 다 보이다가, 저스트 절크가
나타나면서 뒤로 가려지는 연출로"): faster, the base in the gray trails' gray, and the lines and
the small outlined names whole on the base, going under each part as it comes. Then ("검은 선과
글자도 저스트절크의 움직임에 따라 나타나게"): the base starts bare, and the lines, words and
names come with the movement (LINE_SPEED, WORD_GAP). Then, on the page, the poster on black
instead of edge to edge (stills.py's editorial-3-still.jpg, through onblack.py, --onblack), and
("애니메이션을 훨씬 더 빠르게 진행 시켜 주고 완성된 부분은 좀 더 오랫동안 유지 되게"): at 24
frames a second, each move in two frames with no hold, and the whole poster held 2.5 s.

    python3 tools/editorial/jerk.py SOURCE.jpg assets/images/pieces/editorial-3.webp \\
        assets/images/pieces/editorial-3-still.mp4 \\
        --onblack=assets/images/pieces/editorial-3-still.jpg,2

SOURCE is the poster's print file (Sejong/poster/bcd_poster3.jpg, 4961 x 7016), the poster
the page shows at 1448 x 2048 (STILL). It is one flat image, so the movement is taken out of it:
  - each move's trail is a stack of copies of a letter, each one's outline (orange on the gray
    trails, red on the blue) drawn over the one before. Cut at those outlines, the trail falls
    into slivers, the part of each copy still in sight;
  - which move a sliver is in comes from its color (gray or blue trail) and the poster's rows
    (MOVES: a region and a direction each, from the letter it leaves to the one it lands on);
    its place in its move is how far along that direction it lies;
  - the base: all that is not the paper, the words, the thin black lines or the small outlined
    names, in BASE, its edge as soft as the poster's; on it, as each comes, the words as dark
    as the poster has them against what is round them, "JU ST" whole and black, the lines and
    the names whole (whole_lines, whole_names: see LINE_MIN and NAME_GROUPS);
  - the loop: the whole poster (WHOLE frames: the still, the loop's seam), the base alone
    (BARE), the J's own detail (J_HOLD), then each move in STEPS, a frame each, and a HOLD as
    it lands. A sliver shows once the
    move has got to it, so each step's front is the copies' own outlines; the solid letters
    (U, T, E) land whole. What has come shows as STILL itself, so the loop ends on it exactly.
Encoded as H.264 like flicker.py, at FPS; the size of the page's poster.
Needs numpy, scipy, Pillow and ffmpeg with libx264 (FFMPEG, imageio-ffmpeg, or one on the PATH).
"""
import os
import shutil
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

Image.MAX_IMAGE_PIXELS = None

OUT = (1448, 2048)    # the page's poster
WORK = 2              # worked on at twice that, each frame then halved
FPS = 24
CRF = 20

# The poster in units of a thousandth of its width (1000 x 1414). Each move: its region (a
# polygon, or None for the whole poster), the trail color it is in (gray or blue), and the line
# it runs along, from the letter it leaves to the one it lands on.
MOVES = [
    ("J-U", "gray", [(0, 0), (1000, 0), (1000, 400), (0, 400)], (90, 180), (955, 180)),
    ("U-S", "blue", [(0, 0), (1000, 0), (1000, 395), (690, 395), (690, 430), (300, 450),
                     (300, 705), (0, 705)],
     (900, 90), (90, 560)),
    ("S-T", "blue", [(300, 450), (690, 430), (690, 395), (1000, 395), (1000, 640), (870, 640), (760, 600),
                     (560, 640), (300, 705)], (300, 540), (950, 540)),
    ("T-J", "blue", [(0, 705), (250, 705), (560, 640), (760, 600), (870, 640), (1000, 640),
                     (1000, 726), (705, 726), (705, 742), (0, 742)], (860, 620), (90, 760)),
    ("J-E", "blue", [(0, 742), (705, 742), (705, 726), (1000, 726), (1000, 1414), (0, 1414)],
     (85, 880), (950, 880)),
    ("E-R", "gray", [(0, 400), (1000, 400), (1000, 1085), (0, 1085)], (950, 1000), (60, 1100)),
    ("R-K", "gray", [(0, 1085), (1000, 1085), (1000, 1414), (0, 1414)], (60, 1230), (945, 1230)),
]
# the E: the blue in it lands with it
E_BOX = [(712, 726), (950, 726), (950, 1022), (712, 1022)]
# the S: all of it is the end of U to S
S_REGION = [(0, 380), (480, 380), (480, 440), (300, 470), (300, 705), (0, 705)]
# the base: every letter and trail of JUST JERK there from the start as one flat color, the
# words and lines on it; the detail (the copies, blue and red, gray and orange) comes over it
BASE = (103, 109, 99)   # the gray trails' own gray (the user's pick, 2026-12-11)
INK = (8, 8, 10)
# The thin black lines run over the poster's earlier parts and under its later ones (the T, the
# E, the last copies), so the poster shows them in pieces. On the base they are whole: through
# what will cover them to where they come out again (the long diagonal and the long
# anti-diagonal do), or, where they never come out, on to the shape's far edge. As each part
# comes over them, they go under it.
LINE_MIN = 30           # a piece seen on its own is one of the lines if this long (units)
# Then ("검은 선과 글자도 저스트절크의 움직임에 따라 나타나게"): none of them is there at first.
# Each letter and word comes when the movement reaches it; each line shoots out from where the
# movement first touches it (the long diagonal from the J's corner), LINE_SPEED units a move,
# and then goes under the parts that come after.
LINE_SPEED = 900
WORD_GAP = 30           # letters this close side by side are one word, and come together (units)
# The small outlined names, JUST and JERK in a column each, are one drawing twice: bottom right
# (whole, but dimmed under the gray trail and crossed by its outlines), and at the left (half of
# it under the blue). On the base each is drawn whole from the two together.
NAME_GROUPS = [(18, 800, 200, 1012), (808, 1160, 995, 1390)]   # left, right: x0, y0, x1, y1
NAME_APART = (368, 790)  # the right group lies this far below and right of the left (y, x)
J_COLUMN = 88            # the JERK column lies this far right of the JUST column
J_BOX = (898, 1328, 995, 1388)   # the JERK column's J, in the right group
# the timing, at FPS frames a second, in steps (a GIF's): the whole poster (the loop's seam,
# the still), the base alone, the J, then each move in STEPS (how far along it each frame
# is) and the hold it lands in
WHOLE = 60              # (15 at 15 fps, then: "완성된 부분은 좀 더 오랫동안 유지 되게")
BARE = 4
J_AT = 0.22             # how far along J to U the J itself reaches
J_HOLD = 3
STEPS = (0.5, 1.0)
HOLD = 0                # (1, then: "훨씬 더 빠르게")
SPLIT = 0.06          # a sliver longer than this part of its move shows in pieces of PIECE
PIECE = 0.03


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
    sys.exit("Needs ffmpeg with libx264: python3 -m pip install --user imageio-ffmpeg, "
             "or set FFMPEG to one.")


def polygon(points, size, u):
    img = Image.new("L", size, 0)
    ImageDraw.Draw(img).polygon([(x * u, y * u) for x, y in points], fill=1)
    return np.asarray(img).astype(bool)


def classes(F):
    R, G, B = F[..., 0], F[..., 1], F[..., 2]
    yellow = (G > 140) & (B < 110) & (R > 170)
    # the paper is what joins the open paper: specks of yellow inside a trail (the orange
    # lines' lightest pixels) are the trail's
    lab, n = ndi.label(yellow)
    big = np.concatenate([[False], np.bincount(lab.ravel(), minlength=n + 1)[1:] > 4000])
    raw, yellow = yellow, big[lab]
    black = F.max(2) < 50
    # dark olive on the paper or by the black: the small outlined names, the words' and the
    # J's edges
    olive = ~yellow & ~black & (B < 45) & (R - G < 45) & (R >= G - 5)
    olive &= ndi.binary_dilation(yellow | black, iterations=3)
    # the copies' outlines: red against what is round them, faint ones too (by S and T they
    # are thin and dim), and the solid ones
    red = R - (G + B) / 2
    faint = (red - ndi.grey_opening(red, size=(7, 7))) > 16
    stroke = ~yellow & ~black & ~olive & ((red > 35) & (G < 140) | faint)
    # a sliver ends a pixel short of its outline, so none run into the next through a gap
    fill = ~(yellow | black | olive | ndi.binary_dilation(stroke))
    stroke = ~(yellow | black | olive | fill)
    navy = fill & (B <= 125) & (B - R > 45) & (R < 60) & (G >= R - 5)
    blue = fill & ~navy & (B - G > 40)       # the blue trails, and their red outlines' edges
    orange = stroke & (G - B > 10)           # the gray trails' outlines; the blue's are red
    return dict(yellow=yellow, yellow_raw=raw, black=black, olive=olive, stroke=stroke, fill=fill, navy=navy,
                blue=blue, gray=fill & ~blue, orange=orange, red=stroke & ~orange)


def paper(F, yellow, sigma):
    """The bare paper: the yellow, carried smoothly under everything on it (where none is
    near, its overall color)."""
    w = ndi.gaussian_filter(yellow.astype(np.float32), sigma)
    mean = np.median(F[yellow], axis=0)
    out = np.empty_like(F)
    for c in range(3):
        near = ndi.gaussian_filter(F[..., c] * yellow, sigma) / np.maximum(w, 1e-6)
        k = np.clip(w / 0.05, 0, 1)
        out[..., c] = near * k + mean[c] * (1 - k)
    return out


def along(k, x, y):
    """How far along move k a point (in poster units) lies, 0 to 1."""
    a, b = MOVES[k][3], MOVES[k][4]
    dx, dy = b[0] - a[0], b[1] - a[1]
    return np.clip(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1)


def lum(F):
    return F[..., 0] * 0.3 + F[..., 1] * 0.59 + F[..., 2] * 0.11


def box(b, size, u):
    m = np.zeros(size[::-1], bool)
    m[int(b[1] * u):int(b[3] * u), int(b[0] * u):int(b[2] * u)] = True
    return m


def shift(a, dy, dx):
    """a moved by (dy, dx) pixels, nothing coming in."""
    out = np.zeros_like(a)
    H, W = a.shape[:2]
    ys, yd = (slice(0, H - dy), slice(dy, H)) if dy >= 0 else (slice(-dy, H), slice(0, H + dy))
    xs, xd = (slice(0, W - dx), slice(dx, W)) if dx >= 0 else (slice(-dx, W), slice(0, W + dx))
    out[yd, xd] = a[ys, xs]
    return out


def best_shift(a, ka, b, kb, guess, r):
    """The (dy, dx) near guess that lays b (known where kb) best over a (known where ka)."""
    best = None
    for step, rr in ((4, r), (1, 4)):
        cy, cx = guess if best is None else best[1:]
        for dy in range(cy - rr, cy + rr + 1, step):
            for dx in range(cx - rr, cx + rr + 1, step):
                both = ka & shift(kb, dy, dx)
                if both.sum() < 1000:
                    continue
                x, y = a[both], shift(b, dy, dx)[both]
                score = (x * y).sum() / np.sqrt((x * x).sum() * (y * y).sum() + 1e-6)
                if best is None or score > best[0]:
                    best = (score, dy, dx)
    return best[1], best[2]


def whole_lines(F, static, black, paper_L, u, T, reach_):
    """The thin black lines drawn whole (an alpha): each found from its pieces, then walked
    from edge to edge: what is seen of it, and what lies under the letters next to that. And
    when each pixel of them comes (inf off them): drawn out from where the movement first
    touches the line, and never later than the poster shows it over a trail."""
    H, W = static.shape
    L = lum(F)
    dark = L < 70
    thin = dark & ~ndi.binary_opening(dark, np.ones((7, 7)))
    ys, xs = np.nonzero(thin)
    P = np.stack([xs, ys], 1).astype(np.float64)
    np.seterr(divide="ignore", over="ignore", invalid="ignore")   # (Accelerate's matmul warns for nothing)
    lab, _ = ndi.label(thin, np.ones((3, 3)))
    lines = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        qy, qx = np.nonzero(lab[sl] == i)
        if len(qx) < 150:
            continue
        Q = np.stack([qx + sl[1].start, qy + sl[0].start], 1).astype(np.float64)
        c0 = Q.mean(0)
        w_, v = np.linalg.eigh(np.cov((Q - c0).T))
        d = v[:, 1]
        t = (Q - c0) @ d
        ang = np.degrees(np.arctan2(d[1], d[0])) % 180
        if t.max() - t.min() < 40 * u or np.sqrt(w_[0]) > 2.5 or not (25 < ang < 65 or 115 < ang < 155):
            continue
        # refit on every thin pixel near it, anywhere: its other pieces join it
        for tol in (12.0, 8.0, 5.0, 3.0, 1.8):
            nrm = np.array([-d[1], d[0]])
            Q = P[np.abs((P - c0) @ nrm) < tol]
            c0 = Q.mean(0)
            d = np.linalg.eigh(np.cov((Q - c0).T))[1][:, 1]
        nrm = np.array([-d[1], d[0]])
        if not any(abs(abs(nrm @ n2) - 1) < 1e-4 and abs(nrm @ c0 - np.sign(nrm @ n2) * (n2 @ c2)) < 3
                   for n2, c2, _ in lines):
            lines.append((nrm, c0, d))
    # their width, from the darkness across them where they lie on the paper
    ink = np.clip((paper_L - L) / (paper_L - 25), 0, 1)
    widths = []
    for nrm, c0, d in lines:
        for t in np.linspace(-1500, 1500, 61):
            p = c0 + t * d
            if not (10 < p[0] < W - 10 and 10 < p[1] < H - 10):
                continue
            across = [ink[int(round(p[1] + s * nrm[1])), int(round(p[0] + s * nrm[0]))]
                      for s in np.arange(-5, 5.5, 0.5)]
            if static[int(p[1]) - 6:int(p[1]) + 7, int(p[0]) - 6:int(p[0]) + 7].mean() > 0.9 and max(across) > 0.6:
                widths.append(sum(across) * 0.5)
    width = float(np.median(widths))
    seen_ = ndi.binary_dilation(thin, iterations=1)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    alpha = np.zeros((H, W), np.float32)
    comes = np.full((H, W), np.inf, np.float32)
    for nrm, c0, d in lines:
        ts = np.arange(-6000, 6000, 1.0)
        pts = c0[None] + ts[:, None] * d[None]
        ok = (pts[:, 0] >= 0) & (pts[:, 0] < W - 1) & (pts[:, 1] >= 0) & (pts[:, 1] < H - 1)
        ts, pts = ts[ok], pts[ok]
        ix, iy = pts[:, 0].round().astype(int), pts[:, 1].round().astype(int)
        seen, under = seen_[iy, ix], ~static[iy, ix]
        # 2 seen, 1 under the letters, 3 in a black word (neither), 0 open paper
        k = np.where(seen, 2, np.where(under, 1, np.where(black[iy, ix], 3, 0)))

        def runs_of(k):
            cut = np.flatnonzero(np.diff(k)) + 1
            return list(zip(k[np.concatenate([[0], cut])], np.concatenate([[0], cut]),
                            np.concatenate([cut, [len(k)]])))
        # a speck of paper inside the letters is the letters; a glint of "seen" too short to
        # be a line (an outlined name's stroke) is what it lies on
        runs = runs_of(k)
        for j, (kk, a, b) in enumerate(runs):
            inner = 0 < j < len(runs) - 1
            if inner and kk == 0 and b - a < 6 * u and runs[j - 1][0] and runs[j + 1][0]:
                k[a:b] = 1
            if kk == 2 and b - a < LINE_MIN * u:
                k[a:b] = 1 if inner and runs[j - 1][0] in (1, 3) else 0
        runs = runs_of(k)
        draw = k == 2
        for j, (kk, a, b) in enumerate(runs):
            if kk not in (1, 3):
                continue
            jl, jr = j - 1, j + 1
            while jl >= 0 and runs[jl][0] in (1, 3):
                jl -= 1
            while jr < len(runs) and runs[jr][0] in (1, 3):
                jr += 1
            if (jl >= 0 and runs[jl][0] == 2) or (jr < len(runs) and runs[jr][0] == 2):
                draw[a:b] = True
        draw &= k != 0
        if not draw.any():
            continue
        edges = np.flatnonzero(np.diff(np.concatenate([[0], draw.astype(int), [0]])))
        dist = np.abs((xx - c0[0]) * nrm[0] + (yy - c0[1]) * nrm[1])
        along = (xx - c0[0]) * d[0] + (yy - c0[1]) * d[1]
        on = np.zeros((H, W), bool)
        for a, b in zip(edges[::2], edges[1::2]):
            on |= (along >= ts[a]) & (along <= ts[b - 1])
        alpha = np.maximum(alpha, np.clip(width / 2 + 0.5 - dist, 0, 1) * on)
        # when: from the first touch outward at LINE_SPEED; where the poster shows it over a
        # trail, no later than that trail (else the still would show it first)
        first = np.where(draw, reach_[iy, ix], np.inf)
        j0 = int(np.argmin(first))
        grow = first[j0] + np.abs(ts - ts[j0]) / (LINE_SPEED * u)
        shown = np.full(len(ts), np.inf, np.float32)
        for o in (-2, -1, 0, 1, 2):
            jx = np.clip((pts[:, 0] + o * nrm[0]).round().astype(int), 0, W - 1)
            jy = np.clip((pts[:, 1] + o * nrm[1]).round().astype(int), 0, H - 1)
            shown = np.minimum(shown, np.where((k == 2) & ~static[jy, jx], T[jy, jx], np.inf))
        out_ = np.arange(len(ts)) >= j0
        when = np.where(out_, np.minimum(grow, np.minimum.accumulate(shown[::-1])[::-1]),
                        np.minimum(grow, np.minimum.accumulate(shown)))
        band = on & (dist < width / 2 + 2)
        at = np.clip(np.round(along[band] - ts[0]).astype(int), 0, len(ts) - 1)
        comes[band] = np.minimum(comes[band], when[at])
    return alpha, comes


def whole_names(F, static, black, paper_L, u):
    """The small outlined names drawn whole, both groups (an alpha), and where they are."""
    size = static.shape[::-1]
    BL, BR = box(NAME_GROUPS[0], size, u), box(NAME_GROUPS[1], size, u)
    # their ink, where they lie on the paper (not the trails' orange and red)
    na = np.clip((paper_L - lum(F) - 8) / (paper_L - 70), 0, 1)
    na[np.abs(F[..., 0] - F[..., 1]) > 45] = 0
    known = static & ~black
    kL, kR = known & BL, known & BR
    dy, dx = best_shift(na * kL, kL, na * kR, kR,
                        (-round(NAME_APART[0] * u), -round(NAME_APART[1] * u)), 24)
    # one drawing, in the left group's place: its own ink where seen, else the right's
    G = np.where(kL, na, shift(na * kR, dy, dx))
    GK = kL | shift(kR, dy, dx)
    # the JUST column's J is the JERK column's, a column to the left, and the other way
    J2 = shift(box(J_BOX, size, u), dy, dx)
    cx = -round(J_COLUMN * u)
    jy, jx = best_shift(G * kL, kL & shift(J2, 0, cx), G * (GK & J2), GK & J2, (0, cx), 20)
    J1 = shift(J2, jy, jx)
    for (my, mx), part in (((jy, jx), J2), ((-jy, -jx), J1)):
        G = np.where(GK, G, shift(G * (GK & part), my, mx))
        GK |= shift(GK & part, my, mx)
    left = G * shift(BR, dy, dx)
    right = shift(left, -dy, -dx)
    return np.maximum(left, right) * ~static, BL | BR, BR


def reach(T, static):
    """When the movement reaches each pixel: its own time on the letters' trails, the nearest
    trail pixel's anywhere else."""
    src = ~static & np.isfinite(T)
    iy, ix = ndi.distance_transform_edt(~src, return_distances=False, return_indices=True)
    return T[iy, ix]


def comes_with(mask, reach_, join=0):
    """Each piece of mask comes when the movement first reaches any of it; pieces less than
    join pixels apart side by side (the letters of a word, however widely spaced) are one."""
    lab, n = ndi.label(ndi.binary_dilation(mask, np.ones((1, 2 * join + 1))) if join else mask,
                       np.ones((3, 3)))
    if not n:
        return np.full(mask.shape, np.inf, np.float32)
    first = ndi.minimum(np.where(mask, reach_, np.inf), lab, np.arange(1, n + 1))
    return np.where(mask, np.concatenate([[np.inf], first]).astype(np.float32)[lab], np.inf)


def timing(F, c, u):
    """When each pixel shows (T, in moves: move k runs from k to k + 1); what stays as it is
    (static); and the paper's edge pixels round the letters (rim)."""
    H, W = F.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32) / u
    # in the bottom right names' corner there is no blue trail: the names seen through the
    # gray are bluish there, and where its outlines cross them reddish; all of it is the gray's
    nb = box(NAME_GROUPS[1], (W, H), u)
    c = dict(c, gray=c["gray"] | (c["blue"] & nb), blue=c["blue"] & ~nb,
             orange=c["orange"] | (c["red"] & nb), red=c["red"] & ~nb)
    fam = {"gray": c["gray"], "blue": c["blue"]}
    # each pixel's move by its region; then each sliver's, by most of its pixels
    pix = np.full((H, W), -1, np.int8)
    for k, (name, family, poly, a, b) in enumerate(MOVES):
        m = polygon(poly, (W, H), u) & fam[family] & (pix < 0)
        pix[m] = k
    move = np.full((H, W), -1, np.int8)
    for family, m in fam.items():
        lab, n = ndi.label(m)
        idx = np.arange(1, n + 1)
        ks = [k for k, mv in enumerate(MOVES) if mv[1] == family]
        votes = np.stack([ndi.sum(pix == k, lab, idx) for k in ks])
        best = np.zeros(n + 1, np.int8) - 1
        best[1:] = np.array(ks)[votes.argmax(0)]
        move[m] = best[lab][m]
    # the S, the end of U to S, whole (S to T starts at its right)
    sreg = polygon(S_REGION, (W, H), u) & c["blue"]
    move[sreg] = 1

    # the words "JU ST" where the J lies over them (navy): words, not trail
    words = c["navy"] & polygon([(55, 185), (320, 185), (320, 375), (55, 375)], (W, H), u)
    # and the small outlined names, olive and gray-olive lines on the paper
    R, G, B = F[..., 0], F[..., 1], F[..., 2]
    zones = (polygon([(22, 805), (186, 805), (186, 1008), (22, 1008)], (W, H), u)
             | polygon([(812, 1165), (988, 1165), (988, 1382), (812, 1382)], (W, H), u))
    # (their thin lines: what is left of the paper's ink once everything wide is taken away)
    wide = ndi.binary_dilation(ndi.binary_opening(~c["yellow_raw"], np.ones((9, 9))),
                               iterations=3)
    names = zones & ~c["yellow_raw"] & ~wide & (np.abs(R - G) < 45)   # (not the trails' outlines)
    move[names] = -1
    names |= zones & c["yellow_raw"]        # and the paper inside their letters
    # the paper's own edge pixels, where it meets the trail, go with the trail (left on the
    # paper they would draw the trail's outline before it comes)
    trail0 = (c["fill"] | c["stroke"]) & ~(words | names)
    rim = c["yellow"] & ndi.binary_dilation(trail0, iterations=6)
    static = (c["yellow"] & ~rim) | c["black"] | c["olive"] | names

    T = np.full((H, W), np.inf, np.float32)
    T[static] = -np.inf
    # the solid letters land whole, at the end of the move into them
    tcol = np.abs(F - np.array([31, 71, 156], np.float32)).max(2) < 9
    lab, _ = ndi.label(c["blue"])
    letters = [
        (1.0, c["navy"] & (xx > 640) & (yy < 400)),                                          # U
        (3.0, tcol & polygon([(670, 390), (960, 390), (960, 700), (670, 700)], (W, H), u)),  # T
        (5.0, c["blue"] & polygon(E_BOX, (W, H), u)),                                         # E
    ]
    solid = np.zeros((H, W), bool)
    for _, lm in letters:
        solid |= lm
    for k in range(len(MOVES)):
        m = (move == k) & ~solid
        lab, n = ndi.label(m)
        if not n:
            continue
        idx = np.arange(1, n + 1)
        p = np.zeros((H, W), np.float32)
        p[m] = along(k, xx[m], yy[m])
        lo, hi, mean = ndi.minimum(p, lab, idx), ndi.maximum(p, lab, idx), ndi.mean(p, lab, idx)
        t = np.concatenate([[np.inf], mean]).astype(np.float32)[lab]
        long_ = np.concatenate([[False], (hi - lo) > SPLIT])[lab] & m
        t[long_] = (np.floor(p[long_] / PIECE) + 0.5) * PIECE
        T[m] = k + t[m]
    for v, lm in letters:
        T[lm] = v
        move[lm] = int(v) - 1

    # outlines: with the earliest sliver of their own trail color beside them
    for family, sm in (("gray", c["orange"]), ("blue", c["red"])):
        own = np.where(fam[family] & np.isfinite(T), T, np.inf).astype(np.float32)
        left = sm.copy()
        for _ in range(8):
            own = ndi.grey_erosion(own, size=(3, 3))
            hit = left & np.isfinite(own)
            T[hit] = own[hit]
            left &= ~hit
            if not left.any():
                break
        T[left] = np.inf
    # what is left of them, and the edges of the words and lines where they lie on the
    # trail: with the trail nearest them
    trail = ~static & (c["fill"] | c["stroke"] | rim)
    edge = trail & ndi.binary_dilation(c["black"] | words, iterations=3)
    edge |= rim
    # and the bits of trail shut in by a word's letters (the inside of an O): the same
    lab, n = ndi.label(c["fill"] & ~static)
    idx = np.arange(1, n + 1)
    small = ndi.sum(np.ones_like(lab, np.float32), lab, idx) < 200 * u * u
    shut = ndi.maximum(ndi.binary_dilation(c["black"], iterations=3), lab, idx) > 0
    edge |= np.concatenate([[False], small & shut])[lab]
    edge |= trail & ~np.isfinite(T)
    src = trail & ~edge & np.isfinite(T)
    iy, ix = ndi.distance_transform_edt(~src, return_distances=False, return_indices=True)
    T[edge] = T[iy[edge], ix[edge]]
    move[c["stroke"]] = np.clip(np.floor(T[c["stroke"]]), 0, len(MOVES) - 1)

    return T, static, rim, words


def main(src, still, out, preview=None, only=None, onblack=None):
    W, H = OUT[0] * WORK, OUT[1] * WORK
    u = W / 1000
    F = np.asarray(Image.open(src).convert("RGB").resize((W, H), Image.LANCZOS)).astype(np.float32)
    S = np.asarray(Image.open(still).convert("RGB")).astype(np.float32)
    assert S.shape[:2] == (OUT[1], OUT[0]), f"{still} should be {OUT[0]} x {OUT[1]}"
    c = classes(F)
    T, static, rim, words = timing(F, c, u)
    paper_ = paper(F, c["yellow"] & ~ndi.binary_dilation(~c["yellow"], iterations=3), 30 * u)
    # the base: all that is not paper, words or lines, in BASE; its edge on the paper as
    # much of it as the poster's own edge pixel has
    inside = ~static & ~rim
    iy, ix = ndi.distance_transform_edt(~inside, return_distances=False, return_indices=True)
    near = F[iy, ix]
    d = near - paper_
    cover = np.clip(((F - paper_) * d).sum(2) / np.maximum((d * d).sum(2), 1), 0, 1)
    cover = np.where(inside, 1.0, np.where(rim, cover, 0.0))[..., None]
    plate = paper_ * (1 - cover) + np.array(BASE, np.float32) * cover
    L = lum(F)
    paper_L = float(np.median(L[c["yellow"]]))
    reach_ = reach(T, static)
    # the black lines and letters, and the small outlined names: each comes with the movement
    lines, line_at = whole_lines(F, static, c["black"], paper_L, u, T, reach_)
    names, name_boxes, under_gray = whole_names(F, static, c["black"], paper_L, u)
    zone = polygon([(55, 185), (320, 185), (320, 375), (55, 375)], (W, H), u)
    glyphs = ndi.binary_closing(c["black"] & zone | words, np.ones((11, 11))) & zone & ~c["black"]
    letters = ndi.binary_dilation((c["black"] & ~np.isfinite(line_at)) | words | glyphs,
                                  iterations=2)
    on_paper = name_boxes & static & (L < paper_L - 10) & ~c["black"]   # (their faintest copies too)
    name_marks = ndi.binary_dilation((names > 0.03) | on_paper, iterations=2) & name_boxes
    comes = np.minimum(line_at, np.minimum(comes_with(letters, reach_, round(WORD_GAP * u)),
                                           comes_with(name_marks, reach_)))
    marks = np.isfinite(comes)
    comes = np.where(static, comes, np.minimum(comes, T))   # (never after the poster shows them)
    # before they come: the base, or the paper, as round them
    hidden = marks & static
    iy, ix = ndi.distance_transform_edt(hidden, return_distances=False, return_indices=True)
    fill = plate[iy, ix]
    # (the names lie on the paper: under them, only paper)
    iy, ix = ndi.distance_transform_edt(hidden | ~static, return_distances=False,
                                        return_indices=True)
    plate = np.where((hidden & name_marks)[..., None], plate[iy, ix], fill)
    # once come, on the base: the words and lines as dark as the poster has them against what
    # is round them; the names as the poster has them under its gray (their own darkest
    # there); "JU ST" whole and black, where the J lies over them (navy) and the copies'
    # outlines cross them
    round_ = ndi.grey_closing(L, size=(9, 9))
    ink = np.clip((round_ - L - 20) / np.maximum(round_ - 30, 1), 0, 1) * ~static
    ink[name_boxes] = 0
    ink = np.maximum(ink, lines) * marks
    drawn = plate * (1 - ink[..., None]) + np.array(INK, np.float32) * ink[..., None]
    strong = (names > 0.8) & under_gray & (np.abs(F[..., 0] - F[..., 1]) < 45)
    name_ink = np.median(F[strong], 0) if strong.sum() > 200 else np.array(INK, np.float32)
    drawn = drawn * (1 - names[..., None]) + name_ink * names[..., None]
    drawn[glyphs] = INK
    extra = (drawn - plate) * marks[..., None]
    # what is on the paper, or black over a trail, shows as the still once it has come
    T = np.where(hidden, comes, T)
    comes = np.where(marks, comes, -np.inf)

    def half(x):
        return x.reshape(OUT[1], WORK, OUT[0], WORK, *x.shape[2:]).mean((1, 3))

    def frame(t):
        """At the page's size: what has come shows as the page's own still (so the loop's
        last frames are that still exactly); the rest is the base, with what has come of the
        lines, letters and names drawn on it."""
        shown = T <= t
        a = half(shown.astype(np.float32))[..., None]
        rest = (plate + extra * (comes <= t)[..., None]) * ~shown[..., None]
        return half(rest) + S * a

    def parts(t):
        """The same, apart: what is not yet come (weighted) and how much of each pixel has."""
        shown = T <= t
        rest = (plate + extra * (comes <= t)[..., None]) * ~shown[..., None]
        return half(rest), half(shown.astype(np.float32))

    times = [99] * WHOLE + [-1] * BARE + [J_AT] * J_HOLD
    for k in range(len(MOVES)):
        start = J_AT if k == 0 else k
        times += [start + (k + 1 - start) * e for e in STEPS]
        if k < len(MOVES) - 1:
            times += [k + 1] * HOLD
    print(f"{len(times)} frames at {FPS} fps, {len(times) / FPS:.2f} s")
    size = OUT
    if onblack:  # inside the poster's still on black
        import onblack as ob
        path, shot = onblack.rsplit(",", 1)
        place, size = ob.placer(path, int(shot))

        def frame(t):
            rest, a = parts(t)
            return place(rest=rest, shown=a)

    if only:  # just these frames, as PNGs in preview
        os.makedirs(preview, exist_ok=True)
        for f in only:
            img = frame(times[f])
            Image.fromarray(np.clip(img, 0, 255).round().astype(np.uint8)).save(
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
    for f, t in enumerate(times):
        img = frame(t)
        img = np.clip(img, 0, 255).round().astype(np.uint8)
        ff.stdin.write(img.tobytes())
        if preview:
            Image.fromarray(img).save(os.path.join(preview, f"{f:03d}.png"))
    ff.stdin.close()
    if ff.wait():
        sys.exit("ffmpeg failed.")
    print(out)


if __name__ == "__main__":
    args = [x for x in sys.argv[1:] if not x.startswith("--")]
    opts = dict(x[2:].split("=", 1) for x in sys.argv[1:] if x.startswith("--"))
    if len(args) != 3:
        sys.exit("usage: jerk.py SOURCE.jpg STILL.webp OUT.mp4 [--preview=DIR [--frames=N,...]] "
                 "[--base=R,G,B] [--onblack=STILL_ON_BLACK.jpg,SHOT]")
    only = [int(x) for x in opts["frames"].split(",")] if opts.get("frames") else None
    if opts.get("base"):  # try another base color: --base=R,G,B
        BASE = tuple(int(x) for x in opts["base"].split(","))
    main(*args, preview=opts.get("preview"), only=only, onblack=opts.get("onblack"))
