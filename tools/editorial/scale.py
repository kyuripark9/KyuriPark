"""The Editorial page's "Two posters, museum of scale" (pieces/editorial-scale.jpg), sharp: the two
posters on the concrete wall drawn again at 3000 x 2000 (2048 x 1364 before), their shapes'
edges crisp, their small words set again in type.

    python3 tools/editorial/scale.py           # the picture and its small copy
    python3 tools/editorial/scale.py --crops   # and close crops to check, in the scratch dir

Since 2026-12-14, the user's ask, with a screenshot of the picture: "이 이미지 화질을 높여줘.
글자부분은 너가 좀 변형해도 돼".

The source: ~/Documents/Portfolio/Archive/bcd_jpg-02.jpg (the same file as in Archive/New
archive/Editorial), 5845 x 3895, is itself a smaller picture blown up: every edge is spread over
three of its pixels and the posters' Korean words are blocks of gray. There is no larger
original, and no file of the posters themselves. So:

- The picture is brought to 2048 wide (all it holds), then enlarged to twice the size it's made
  at (6000 x 4000).
- On the two posters (POSTERS, and a few pixels round them, so their edges on the wall are
  sharp too), every edge is redrawn as dots.py's are: per channel, each pixel's value taken
  between the darkest and lightest round it and pushed toward the nearer, so an edge between two
  flat colors falls within about a pixel; only where the colors round a pixel differ by more
  than the faint grain of the wall seen through the gray poster (GATE), so that grain stays as
  it was. The rings, ellipses, blue dots and fine lines come out crisp, their shapes unchanged.
- Off the posters (the wall, the strings and clips), only a light unsharp mask: redrawn the
  same way, the clips' metal went flat as a drawing.
- The words, set again (the user said they could change): the right poster's two blocks of
  four lines, read as well as the blocks allow (each line's width, at one size, matches the
  original's: a word count and lengths that fit), in Apple SD Gothic Neo Medium, light gray as
  before, each line where its line was; its third block, eight lines of smaller words at its
  lower left, could not be read at all and is left out (the user can give its words). The left
  poster's "museum of / scale" in Open Sans, its size, weight and place fitted to the old
  letters. The old letters are taken out first (filled from what's round them).
- Brought down to 3000 x 2000 (a 2 x 2 mean), so every edge is anti-aliased at that size.

Needs numpy, scipy and Pillow; the fonts are macOS's Apple SD Gothic Neo and Open Sans (in
~/Library/Fonts).
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SRC = os.path.expanduser("~/Documents/Portfolio/Archive/bcd_jpg-02.jpg")
OUT = os.path.join(ROOT, "assets", "images", "pieces", "editorial-scale.jpg")
SMALL = os.path.join(ROOT, "assets", "images", "pieces", "editorial-scale-small.jpg")
SCRATCH = os.environ.get("SCRATCH", "/tmp")

W, H = 3000, 2000          # the file's size
BASE = 2048                # the width the source holds
SUPER = 2                  # drawn at twice the size, then halved
F = SUPER * W / BASE       # base px to drawn px
EVEN, REACH = 0.7, 2.0     # the redraw's blur and the reach of its darkest / lightest, base px
GATE = (0.05, 0.14)        # local spread under which nothing is redrawn, over which all is
UNSHARP = (1.2, 0.35)      # off the posters: radius (base px) and amount

# The posters' faces, in the file's px (x0, y0, x1, y1), measured on the picture
POSTERS = [(378, 358, 1391, 1780), (1607, 358, 2620, 1780)]
MARGIN = 5                 # file px round them also redrawn (their edges on the wall)

# The right poster's words, each block: its lines' left edge, each line's top and bottom (file
# px, where the old lines' ink is), and the words, read from the blurred blocks.
KO_FONT = ("/System/Library/Fonts/AppleSDGothicNeo.ttc", 2)   # Medium
KO_EM = 10.2               # the old lines' size: each line's width over its characters
KO_GRAY = 0.86
KO_BLOCKS = [
    (2033, [(687, 699), (702, 712), (716, 727), (730, 741)],
     ["연못에 돌을 던지면", "중앙에서부터", "다양한 크기의", "물결이 퍼져나간다."]),
    (1833, [(953, 963), (968, 977), (981, 990), (996, 1004)],
     ["규칙적으로 넓게", "퍼지기도 하고,", "서로 다른 파장이 만나", "뒤섞여 겹치기도 한다."]),
]
# the old blocks' boxes, to take their ink out (the third block included)
KO_OLD = [(2026, 680, 2130, 746), (1826, 948, 1996, 1009), (1630, 1186, 1740, 1280)]

# The left poster's label, two lines, fitted (label) to the old letters in this box
LABEL_BOX = (795, 1676, 985, 1742)
LABEL_LINES = ["museum of", "scale"]
LABEL_FONT = os.path.expanduser("~/Library/Fonts/OpenSans[wdth,wght].ttf")


def base():
    src = Image.open(SRC).convert("RGB")
    bh = round(BASE * src.height / src.width)
    return np.asarray(src.resize((BASE, bh), Image.LANCZOS)).astype(np.float32) / 255


def enlarge(c, how):
    return np.asarray(Image.fromarray(np.ascontiguousarray(c)).resize((SUPER * W, SUPER * H), how))


def redrawn(c):
    """A channel at the drawn size with its edges redrawn sharp, where the spread round a pixel
    passes GATE (dots.py's sharp)."""
    up = ndimage.gaussian_filter(enlarge(c, Image.BICUBIC), EVEN * F)
    size = 2 * int(np.ceil(REACH * F)) + 1
    lo = ndimage.minimum_filter(up, size=size)
    hi = ndimage.maximum_filter(up, size=size)
    span = hi - lo
    t = np.where(span > 1e-3, (up - lo) / np.maximum(span, 1e-3), 0.0)
    t = np.clip((t - 0.5) * max(1.0, 0.75 * F) + 0.5, 0, 1)
    t = t * t * (3 - 2 * t)
    w = np.clip((span - GATE[0]) / (GATE[1] - GATE[0]), 0, 1)
    w = w * w * (3 - 2 * w)
    return (lo + t * span) * w + up * (1 - w)


def unsharp(c):
    up = enlarge(c, Image.LANCZOS)
    r, amount = UNSHARP
    return up + amount * (up - ndimage.gaussian_filter(up, r * F))


def poster_mask():
    m = np.zeros((SUPER * H, SUPER * W), np.float32)
    for x0, y0, x1, y1 in POSTERS:
        m[SUPER * (y0 - MARGIN):SUPER * (y1 + MARGIN), SUPER * (x0 - MARGIN):SUPER * (x1 + MARGIN)] = 1
    return ndimage.gaussian_filter(m, 2 * SUPER)


def fill(img, hole, sigma, keep=None):
    """img with the pixels in hole (bool) filled from what's round them, those in keep (bool,
    all but the hole if not given; a normalized blur, widened until every hole pixel has
    neighbours)."""
    keep = (~hole if keep is None else keep & ~hole).astype(np.float32)
    out = img.copy()
    for s in (sigma, 2 * sigma, 4 * sigma):
        num = ndimage.gaussian_filter(img * keep[..., None], (s, s, 0))
        den = ndimage.gaussian_filter(keep, s)[..., None]
        ok = den[..., 0] > 1e-3
        sel = hole & ok
        out[sel] = (num / np.maximum(den, 1e-6))[sel]
    return out


def text_mask(lines, font, xy, size, pitch):
    """The words drawn white on black at the drawn size, as a float mask."""
    im = Image.new("L", size, 0)
    d = ImageDraw.Draw(im)
    x, y = xy
    for k, line in enumerate(lines):
        d.text((x, y + k * pitch), line, font=font, fill=255)
    return np.asarray(im).astype(np.float32) / 255


def specks(ink):
    """The small marks in a box's ink that don't touch its edge: its words, not the rings or
    lines passing through it."""
    lab, n = ndimage.label(ndimage.binary_dilation(ink, iterations=2))
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    return np.isin(lab, [i for i in range(1, n + 1) if i not in edge]) & ink


def korean(img):
    """The right poster's words: the old ink taken out, the lines set again."""
    S = SUPER
    for x0, y0, x1, y1 in KO_OLD:
        # the whole box taken out but for the rings passing through it (marks touching its
        # edge), filled from the poster's black round it, so it keeps the black's own shading
        pad = 16 * S
        cy0, cx0 = S * y0 - pad, S * x0 - pad
        crop = img[cy0:S * y1 + pad, cx0:S * x1 + pad]
        lum = crop.mean(2)
        black = np.median(lum)
        inner = lum[pad:-pad, pad:-pad]
        rings = (inner > black + 0.03) & ~specks(inner > black + 0.03)
        hole = np.zeros(lum.shape, bool)
        hole[pad:-pad, pad:-pad] = ~ndimage.binary_dilation(rings, iterations=2 * S)
        img[cy0:S * y1 + pad, cx0:S * x1 + pad] = fill(crop, hole, 4 * S, keep=lum < black + 0.03)
    font = ImageFont.truetype(KO_FONT[0], round(KO_EM * S), index=KO_FONT[1])
    for left, rows, lines in KO_BLOCKS:
        pitch = S * (rows[-1][1] - rows[0][1]) / (len(rows) - 1)
        top = font.getbbox(lines[0])[1]  # the first line's ink top where the old one's was
        m = text_mask(lines, font, (S * left, S * rows[0][0] - top), (S * W, S * H), pitch)
        img[:] = img * (1 - m[..., None]) + KO_GRAY * m[..., None]
    return img


def label_font(px, wght):
    """Open Sans at px (at the drawn size) and a weight."""
    f = ImageFont.truetype(LABEL_FONT, max(1, round(px)))
    f.set_variation_by_axes([wght, 100])
    return f


def ink_box(text, font):
    """A line's ink, drawn alone: its mask and its ink's (top, bottom, left, right)."""
    size = font.size
    a = Image.new("L", (size * (len(text) + 2), size * 2), 0)
    ImageDraw.Draw(a).text((size, size // 2), text, font=font, fill=255)
    m = np.asarray(a).astype(np.float32) / 255
    ys, xs = np.nonzero(m > 0.5)
    return m, (ys.min(), ys.max(), xs.min(), xs.max())


def old_lines(lum):
    """The old letters' ink in the label's box (darker than halfway from its darkest to its
    poster's gray) and each of its lines' rows and ends, (top, bottom, left, right): rows with a
    good share of ink, columns with ink in a good share of the line's rows, so the fine lines
    crossing the box don't count."""
    bg, dark = np.percentile(lum, 60), np.percentile(lum, 5)
    old = lum < 0.5 * (bg + dark)
    rows = old.sum(1) > 0.25 * old.sum(1).max()
    lines, start = [], None
    for i, r in enumerate(list(rows) + [False]):
        if r and start is None:
            start = i
        if not r and start is not None:
            if i - start > 4:
                lines.append((start, i - 1))
            start = None
    out = []
    for r0, r1 in lines:
        cols = np.nonzero(old[r0:r1 + 1].sum(0) > 0.3 * (r1 - r0 + 1))[0]
        out.append((r0, r1, cols.min(), cols.max()))
    return old, out, bg


def label(img):
    """The left poster's "museum of / scale" set again over the old letters, taken out: each
    line as wide as the old one and on its baseline, at the weight that covers the old letters
    best."""
    S = SUPER
    x0, y0, x1, y1 = LABEL_BOX
    pad = 20 * S  # the crop worked in: the box and some poster round it, to fill from
    cy0, cy1, cx0, cx1 = S * y0 - pad, S * y1 + pad, S * x0 - pad, S * x1 + pad
    crop = img[cy0:cy1, cx0:cx1]
    lum = crop[pad:-pad, pad:-pad].mean(2)
    old, lines, bg = old_lines(lum)
    assert len(lines) == len(LABEL_LINES), lines
    best = None
    for wght in (500, 600, 700):
        m = np.zeros(crop.shape[:2], np.float32)
        sizes = []
        for text, (r0, r1, c0, c1) in zip(LABEL_LINES, lines):
            ref = 200
            _, (t, b, l, r) = ink_box(text, label_font(ref, wght))
            px = ref * (c1 - c0 + 1) / (r - l + 1)
            line, (t, b, l, r) = ink_box(text, label_font(px, wght))
            py, pxl = pad + r1 - b, pad + c0 - l
            h, w = line.shape
            ys0, xs0 = max(py, 0), max(pxl, 0)
            ys1, xs1 = min(py + h, m.shape[0]), min(pxl + w, m.shape[1])
            m[ys0:ys1, xs0:xs1] = np.maximum(m[ys0:ys1, xs0:xs1],
                                             line[ys0 - py:ys1 - py, xs0 - pxl:xs1 - pxl])
            sizes.append(px / S)
        inside = m[pad:-pad, pad:-pad] > 0.5
        iou = (inside & old).sum() / max((inside | old).sum(), 1)
        if best is None or iou > best[0]:
            best = (iou, wght, sizes, m)
    iou, wght, sizes, m = best
    print(f"label: Open Sans {wght}, {sizes[0]:.1f} / {sizes[1]:.1f} px (at 3000 wide), fit {iou:.2f}")
    # the old letters out: anything darker than the poster's gray close round the new letters
    # (the old ones, redrawn from a blur, run a little past them), filled from the poster's own
    # gray round them, not from the old letters' darker rims, which left a cloud; the fine line
    # behind the words kept but where it runs into them
    span = bg - np.percentile(lum, 5)
    full = crop.mean(2)
    loose = full < bg - 0.3 * span
    near = ndimage.binary_dilation(m > 0.05, iterations=3 * S)
    hole = ndimage.binary_dilation(loose & near, iterations=S)
    ink = np.percentile(crop[pad:-pad, pad:-pad][old], 20, axis=0)
    crop = fill(crop, hole, 3 * S, keep=full > bg - 0.15 * span)
    img[cy0:cy1, cx0:cx1] = crop * (1 - m[..., None]) + ink * m[..., None]
    return img


def main():
    crops = "--crops" in sys.argv
    a = base()
    mask = poster_mask()
    out = np.empty((SUPER * H, SUPER * W, 3), np.float32)
    for k in range(3):
        c = np.ascontiguousarray(a[..., k])
        out[..., k] = redrawn(c) * mask + unsharp(c) * (1 - mask)
    out = np.clip(out, 0, 1)
    out = korean(out)
    out = label(out)
    out = out.reshape(H, SUPER, W, SUPER, 3).mean((1, 3))
    img = Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8))
    img.save(OUT, quality=90, progressive=True, optimize=True)
    print(f"{os.path.relpath(OUT, ROOT)}: {img.width} x {img.height}, {os.path.getsize(OUT) / 1e6:.2f} MB")
    # its smaller copy as `python3 build.py images` makes a piece's: 1200 wide, JPEG at 82
    small = img.resize((1200, round(1200 * H / W)), Image.LANCZOS)
    small.save(SMALL, quality=82, progressive=True, optimize=True)
    print(f"{os.path.relpath(SMALL, ROOT)}: {small.width} x {small.height}")
    if crops:
        for name, box in (("right-words", (1780, 640, 2180, 1040)), ("left-label", (700, 1600, 1100, 1780)),
                          ("clip", (950, 140, 1300, 420)), ("rings", (2000, 800, 2620, 1300))):
            img.crop(box).resize(((box[2] - box[0]) * 2, (box[3] - box[1]) * 2), Image.NEAREST) \
               .save(os.path.join(SCRATCH, f"scale-{name}.png"))


if __name__ == "__main__":
    main()
