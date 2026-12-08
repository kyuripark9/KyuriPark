"""Take the thin colored outlines off the edges of an image that Midjourney has redrawn (its
--edit): every edge of the model traced in a hairline of neon orange, cyan or gold, two to three
pixels wide, that no camera makes and that marks a picture as AI-made at a glance. Only the
color goes: each pixel's color (its chroma, YCbCr's Cb and Cr) is taken from the median of the
pixels round it, which a hairline is too thin to carry, while its brightness (Y) stays its own.
So broad color (a lit orange wall, a wood face) stays, every edge stays where and as sharp as it
was, and a hairline is left as light or shade only, as a paper edge catching the light.

    python3 tools/archive-grade/unfringe.py SRC OUT [SIZE] [LINES]

SIZE, the median's width in pixels (13 by default: lines up to about 6 px wide go, and the edges
where several thin layers of the model meet, each outlined; at 9 those kept some of their color).

Then the lines' light and shade (unline, LINES, 5 by default, 0 for none): after the color went,
every edge was still drawn, a dark line round the figure, a light one along each roof slat and
the lit wall's slats, and the user saw them ("지금은 물체 모서리 등에 과하게 선이 생겨있어",
2026-12-05). A line is lighter or darker than both its sides and thinner than LINES px: a round
opening and closing (both orders, averaged) of the brightness take it away, and where they
differ from the picture by a line's strength (.035 to .09 of white, eased), it takes their
value; the paper's and the veneer's grain, fainter, stays, and so does each edge, as the step
from one face to the next. Square at 5 and round at 7 left the roof's thin slats blocky.

Archive 035 (the pavilion model, as Midjourney redrew the photo of it), since 2026-12-04, the
user's ask, with that image: "이 이미지로 수정하는 건 어때? 대신 아카이브에 어울리게 수정해서".
Its source is kept at ~/Documents/Portfolio/Archive/New archive/Architecture/035.png. The
outlines taken off here, then graded by grade.py gently (as 030 and 032), with the blue of its
backdrop taken out (--blue: a teal-and-orange look, where Archive's dark cells are neutral black),
no fringe added, neutral blacks, the orange light inside the left wall the one color; then
("아카이브에 더 잘 어울리게 빛번짐이나 그레인 포커스 등의 효과를 줘") a camera's focus, that
light spreading out, its falloff and, since 2026-12-05, an old digital camera's soft, milky look
with its noise (pavilion.py, where the noise is laid, so grade.py's grain is 0), the outlines'
light and shade taken off here too (LINES 5, the default);
the cell cut by crop.py, the model whole, its roof's left tip (x 327) 60 px in from the cell's
side as the figure's right (x 1597) is from the other, the board under it off both sides:

    S=~/Documents/Portfolio/Archive/"New archive"/Architecture/035.png
    A=assets/images/archive
    python3 tools/archive-grade/unfringe.py "$S" /tmp/pavilion-clean.png
    python3 tools/archive-grade/grade.py /tmp/pavilion-clean.png /tmp/pavilion-toned.png \\
        --blue=1 --black=0 --white=1 --contrast=3.6 --pivot=0.45 --sat=1.0 --split=0 \\
        --halation=0.1 --vignette=0.24 --fringe=0 --soften=0.3 --grain=0
    python3 tools/archive-grade/pavilion.py /tmp/pavilion-toned.png $A/035.jpg
    python3 tools/archive-grade/crop.py $A/035.jpg $A/035-cell.jpg  267 117 1390 1931
    sips -s format jpeg -s formatOptions 82 -Z 800 $A/035.jpg --out $A/035-small.jpg
    sips -s format jpeg -s formatOptions 82 -Z 800 $A/035-cell.jpg --out $A/035-cell-small.jpg

Needs numpy, scipy and Pillow.
"""
import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter, grey_closing, grey_opening


def unline(y, size=5, lo=0.035, hi=0.09):
    """The thin light and dark lines off a brightness channel (an L image)."""
    Y = np.asarray(y).astype(np.float32) / 255
    r = size // 2
    yy, xx = np.mgrid[-r:r + 1, -r:r + 1]
    fp = xx * xx + yy * yy <= (r + 0.5) ** 2
    oc = grey_closing(grey_opening(Y, footprint=fp), footprint=fp)
    co = grey_opening(grey_closing(Y, footprint=fp), footprint=fp)
    res = Y - (oc + co) / 2
    t = np.clip((gaussian_filter(np.abs(res), 1.0) - lo) / (hi - lo), 0, 1)
    Y = Y - t * t * (3 - 2 * t) * res
    return Image.fromarray(np.clip(Y * 255 + 0.5, 0, 255).astype(np.uint8))


def unfringe(img, size=13, lines=5):
    y, cb, cr = img.convert('YCbCr').split()
    cb = cb.filter(ImageFilter.MedianFilter(size))
    cr = cr.filter(ImageFilter.MedianFilter(size))
    if lines:
        y = unline(y, lines)
    return Image.merge('YCbCr', (y, cb, cr)).convert('RGB')


if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    size = int(sys.argv[3]) if len(sys.argv) > 3 else 13
    lines = int(sys.argv[4]) if len(sys.argv) > 4 else 5
    unfringe(Image.open(src).convert('RGB'), size, lines).save(out)
    print(out)
