"""Move a light mark (a logo printed white on a render's plain floor): lift it off, fill where
it was with the floor round it, and lay it down again elsewhere, on the floor there.

    python3 tools/archive-grade/mark.py SRC OUT X0 Y0 X1 Y1 DX DY          # move it DX, DY
    python3 tools/archive-grade/mark.py SRC OUT X0 Y0 X1 Y1 --lift MARK    # lift it off only
    python3 tools/archive-grade/mark.py SRC OUT --lay MARK X Y [SCALE] [--glow S] [--opacity O]
                                                                           # lay a lifted one
    python3 tools/archive-grade/mark.py SRC OUT X0 Y0 X1 Y1 --clear        # the whole box cleared

X0 Y0 X1 Y1: a box round the mark in SRC's pixels, with only the floor round it (no other
thing). The mark is told from the floor by being lighter than it; its letters' edges keep
their soft steps (alpha, from how far each pixel is from the floor to the mark's white). Where
it was, the floor is filled in from round it (normalized convolution: its soft shading carried
across), with a fresh grain (grade.py's) as strong as the floor's. Where it goes, it lies over
the floor there, the floor's own grain over its white, as grade.py's grain lies over the mark
it lays back on a render (mark, --mark_*), as thin over its white as it was. --lift saves the
mark (MARK, a .npz) and --lay lays it on another image: X, Y its top left corner there, SCALE
its size against the image it was lifted from (for a mark that has to leave the picture before
it's cropped, and go back into the crop, scaled with it). --glow S lights it: its light
bleeding out over the floor round it (glow), S the bleed's strength. --opacity O lays it fainter,
O of the way from the floor to its white (its glow fainter with it).

Archive 015 (RO+A), since 2026-12-01, the user's asks, with the cell: "이 로고를 좀 더 하단으로
옮겨줘", the logo moved down into the cell's corner, as far up from its foot as in from its left
(43 px), as it sits in the render's corner; then "물체들이 좀 더 화면에 꽉차게", the cell cropped
to the two drones (crop.py), which cuts through the logo's place in the render: so the logo is
lifted off the render first and laid in the new cell's corner, scaled as the render is in it.
Since 2026-12-04 ("로고 부분에 빛 번짐 효과를 추가해줘", the user, with the logo in the cell) it is laid
with --glow 0.9: .6 was faint on the light floor; at 1.2 the bleed filled the gaps between
RO+A's bars and dots, the plus one solid shape. Then the same day "로고가 너무 눈에 띄지 않게
자연스럽게 해줘": at .9 its letters went pure white, a near halo round them, and it stood out of
the picture. Now --glow 0.4 --opacity 0.65: the bleed wide and faint (GLOW), its letters not
lit past their own white, the logo laid at 65%; at 80% it was as bright as before the glow, at
50% its ·copter all but gone.
The cell only: the lightbox's 015.jpg keeps the logo where it was. The commands are in
crop.py's docstring.

--clear fills the whole box with the floor round it, as a lifted mark's place is filled, for a
mark too faint or too near the floor's own shading to be told from it: Archive 015's Midjourney
image (2026-12-12), whose RO·I·A, redrawn by Midjourney faint on a pink floor that falls off from
left to right, --lift caught only in part.

Needs numpy, scipy and Pillow.
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, binary_erosion, gaussian_filter, label

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from grade import grain  # noqa: E402

PAD = 48  # floor read round the box, to carry its shading across
MIN_PART = 4  # px: a part of the mark at least (·copter's dot is 11 in 015.jpg; grain specks 1, 2)


def floor_under(a, hole, sigma=14):
    """The floor's soft shading, carried over the hole from round it (normalized convolution);
    deep in a wide hole, where that blur doesn't reach, from wider ones."""
    w = (~hole).astype(np.float32)
    out, reach = None, None
    for s in (sigma * 16, sigma * 4, sigma):
        num = gaussian_filter(a * w[..., None], (s, s, 0), mode='nearest')
        den = gaussian_filter(w, s, mode='nearest')[..., None]
        f = num / np.maximum(den, 1e-6)
        if out is None:
            out = f
        else:
            reach = np.clip(den / 0.25, 0, 1)
            out = f * reach + out * (1 - reach)
    return out


def fine(L):
    """A picture's grain: its finest detail's spread."""
    return L - gaussian_filter(L, 1.5)


def lift(a, box, seed=15):
    """a without the mark in box, and the mark: its alpha (cut to its own size), its white, how
    much of the floor's grain its white has, and where it was (x, y of its top left)."""
    x0, y0, x1, y1 = box
    H, W, _ = a.shape
    rx0, ry0 = max(0, x0 - PAD), max(0, y0 - PAD)
    rx1, ry1 = min(W, x1 + PAD), min(H, y1 + PAD)
    reg = a[ry0:ry1, rx0:rx1]
    inbox = np.zeros(reg.shape[:2], bool)
    inbox[y0 - ry0:y1 - ry0, x0 - rx0:x1 - rx0] = True

    # 1. the mark: lighter than the floor round it
    L = reg.mean(-1)
    Ls = gaussian_filter(L, 0.7)
    floor = floor_under(reg, inbox)  # a first floor, the whole box left out
    over = (Ls - floor.mean(-1)) * inbox
    # half way from the floor to its white, and no speck of grain (in a file whose grain is
    # coarse against the mark, 015.jpg's, clumps of it stand as far over the floor as a thin
    # stroke does): a part as big as a stroke's dot, at least
    core = over > 0.45 * np.percentile(over[inbox], 99.5)
    parts, n = label(core)
    if n:
        sizes = np.bincount(parts.ravel())
        core = (sizes >= MIN_PART)[parts] & core
    hole = binary_dilation(core, iterations=3)
    floor = floor_under(reg, hole)   # the floor again, only the mark left out
    Lf = floor.mean(-1)
    white = np.percentile(Ls[core], 90)
    wrgb = np.median(reg[core & (Ls > white - 0.01)], axis=0)
    # its soft edges from the letters' own steps, thin strokes (·copter) as faint as they are;
    # the grain round it kept out (a speckled rim): only where a wider look finds the mark too
    # (.8: solid inside its letters, so the grain there doesn't flicker the white in and out)
    span = max(white - Lf[core].mean(), 1e-3)
    raw = np.clip((gaussian_filter(L, 1.0) - Lf) / (0.8 * span), 0, 1)
    near = np.clip(((gaussian_filter(L, 1.5) - Lf) / span - 0.06) / 0.14, 0, 1)
    alpha = raw * near * hole
    alpha[~binary_dilation(core, iterations=2)] = 0
    alpha[binary_erosion(core, iterations=2)] = 1  # its letters solid inside
    # the grain on its white, against the floor's (grade.py lays it on whites thinner)
    hp = fine(L)
    solid = binary_erosion(alpha > 0.99, iterations=2)
    ring = binary_dilation(hole, iterations=16) & ~hole
    keep = float(hp[solid].std() / hp[ring].std()) if solid.sum() > 50 else 1.0

    # 2. lift it off: the floor where it was, with a fresh grain as strong as the floor's
    g = grain(floor, {'grain': 0.05, 'grain_size': 1.1}, seed) - floor
    g *= hp[ring].std() / max(float(fine(g.mean(-1))[hole].std()), 1e-6)
    feather = gaussian_filter(hole.astype(np.float32), 1.2)[..., None]
    out = a.copy()
    out[ry0:ry1, rx0:rx1] = reg * (1 - feather) + (floor + g) * feather

    ys, xs = np.nonzero(alpha)
    cut = alpha[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    return out, dict(alpha=cut, wrgb=wrgb, keep=keep, x=xs.min() + rx0, y=ys.min() + ry0)


def clear(a, box, seed=15):
    """a with the whole box filled with the floor round it, a fresh grain as strong as the
    floor's there."""
    x0, y0, x1, y1 = box
    H, W, _ = a.shape
    rx0, ry0 = max(0, x0 - PAD), max(0, y0 - PAD)
    rx1, ry1 = min(W, x1 + PAD), min(H, y1 + PAD)
    reg = a[ry0:ry1, rx0:rx1]
    hole = np.zeros(reg.shape[:2], bool)
    hole[y0 - ry0:y1 - ry0, x0 - rx0:x1 - rx0] = True
    floor = floor_under(reg, hole)
    hp = fine(reg.mean(-1))
    ring = binary_dilation(hole, iterations=16) & ~hole
    g = grain(floor, {'grain': 0.05, 'grain_size': 1.1}, seed) - floor
    g *= hp[ring].std() / max(float(fine(g.mean(-1))[hole].std()), 1e-6)
    feather = gaussian_filter(hole.astype(np.float32), 6)[..., None]
    out = a.copy()
    out[ry0:ry1, rx0:rx1] = reg * (1 - feather) + (floor + g) * feather
    return out


GLOW = ((10, .35), (32, .45), (70, .35))  # the bleed: blurs of the mark (radius px, weight)


def glow(a, alpha, x, y, strength):
    """a with the light of a mark (its alpha, top left at x, y) bleeding out round it: blurs of
    it, near and far, screened over the floor. The letters' own edges stay as they were, so the
    gaps between its parts stay (a strong near bleed fills them)."""
    h, w = alpha.shape
    A = np.zeros(a.shape[:2], np.float32)
    A[y:y + h, x:x + w] = alpha
    g = np.clip(sum(k * gaussian_filter(A, r) for r, k in GLOW) * strength, 0, 1)[..., None]
    return 1 - (1 - a) * (1 - g)


def lay(a, mark, x, y, scale=1.0, lit=0.0, opacity=1.0):
    """a with mark laid on it, its top left at x, y: its white over the floor there, with the
    floor's grain there, as thin over the white as it was where it was lifted; lit > 0, glowing
    that strong (glow); opacity < 1, fainter."""
    alpha = np.asarray(mark['alpha'], np.float32)
    if scale != 1:
        h, w = alpha.shape
        alpha = np.asarray(Image.fromarray(alpha).resize(
            (max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS))
    alpha = np.clip(alpha, 0, 1) * opacity
    h, w = alpha.shape
    H, W, _ = a.shape
    if not (0 <= x and x + w <= W and 0 <= y and y + h <= H):
        sys.exit(f'The mark ({w} x {h}) would leave the image at {x}, {y}.')
    out = a.copy()
    under = out[y:y + h, x:x + w]
    base = gaussian_filter(under, (3, 3, 0))
    k = alpha[..., None]
    out[y:y + h, x:x + w] = (under + k * (np.asarray(mark['wrgb']) - base)
                             + k * (float(mark['keep']) - 1) * (under - base))
    return glow(out, alpha, x, y, lit) if lit > 0 else out


def move(a, box, dx, dy):
    out, mark = lift(a, box)
    return lay(out, mark, int(mark['x']) + dx, int(mark['y']) + dy)


def load(path):
    return np.asarray(Image.open(path).convert('RGB'), np.float32) / 255


def save(a, path):
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(
        path, quality=92, subsampling=0, optimize=True, progressive=True)
    print(path)


if __name__ == '__main__':
    args = sys.argv[1:]
    if len(args) < 3:
        sys.exit(__doc__)
    src, dst = args[0], args[1]
    if args[2] == '--lay':
        opts = {'--glow': 0.0, '--opacity': 1.0}
        for flag in opts:
            if flag in args:
                i = args.index(flag)
                opts[flag] = float(args[i + 1])
                del args[i:i + 2]
        lit, opacity = opts['--glow'], opts['--opacity']
        path, x, y = args[3], int(args[4]), int(args[5])
        scale = float(args[6]) if len(args) > 6 else 1.0
        mark = dict(np.load(path))
        save(lay(load(src), mark, x, y, scale, lit, opacity), dst)
    elif len(args) == 7 and args[6] == '--clear':
        save(clear(load(src), tuple(int(v) for v in args[2:6])), dst)
    elif len(args) == 8 and args[6] == '--lift':
        out, mark = lift(load(src), tuple(int(v) for v in args[2:6]))
        np.savez(args[7], **mark)
        h, w = mark['alpha'].shape
        print(f'the mark: {w} x {h}, its top left at {mark["x"]}, {mark["y"]}')
        save(out, dst)
    elif len(args) == 8:
        x0, y0, x1, y1, dx, dy = (int(v) for v in args[2:8])
        save(move(load(src), (x0, y0, x1, y1), dx, dy), dst)
    else:
        sys.exit(__doc__)
