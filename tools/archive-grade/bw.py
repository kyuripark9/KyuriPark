"""Make an Archive image a black-and-white print that sits with Archive: each pixel's gray a mix
of its red, green and blue (its own grade, light bleeding and grain kept, the grain made gray);
then the print's tone: levels and a soft S-curve, so the whites are paper white and the ground a
deep black; the brightest light spreading softly into the dark round it, gray, as through a lens;
a light falloff toward the corners; and the blacks lifted off digital zero to Archive's near-black.

    python3 tools/archive-grade/bw.py SRC OUT [--name=value ...]

Archive 004 (the two cardboard models on a slatted bench), since 2026-12-01: from 004 as ground.py
graded it in color (aa31d49), then its cell cut again from the gray file with the same box:

    A=assets/images/archive
    git show aa31d49:$A/004.webp > /tmp/004-color.webp
    python3 tools/archive-grade/bw.py /tmp/004-color.webp $A/004.webp
    sips -s format jpeg -Z 800 $A/004.webp --out $A/004-small.jpg
    python3 tools/archive-grade/crop.py $A/004.webp $A/004-cell.jpg 343 200 962 1336
    sips -s format jpeg -s formatOptions 82 -Z 800 $A/004-cell.jpg --out $A/004-cell-small.jpg

The defaults are the values used.

The mix (the user's ask, "이 이미지를 흑백으로 만들어줘", with the cell) leans on blue, as a
black-and-white film under a blue filter: the kraft's lit faces (.963 / .905 / .728 in the cell)
and the white paper (.973 / .928 / .864) differ mostly in blue, so a plain luminance (.2126 /
.7152 / .0722) made both near white (.90 and .93) and the models one flat white; with the mix
below the kraft is a light gray (.82) against the paper (.90), so the pieces still read apart. A
stronger lean (.05 / .30 / .65) grayed the whole. The mix alone was 004 for an hour:
--black=0 --white=1 --contrast=0 --glow=0 --vignette=0 --floor=0.

The tone (then, "대비와 빛 등을 조정해서 이 웹사이트에 어울리게 만들어줘"): the mix alone was a muddy print beside
Archive's others: its blacks at digital zero (Archive's are about .027), its white paper only
.90, 44% of the cell in the mid-tones (.2 to .8), against 28% in 003 and 031 (031 since taken
off). Now, in the cell: paper .96, the kraft's lit faces .91, their shade .50, the bench .07,
the mid-tones 26%, the darkest percent .031. Three strengths were compared at the cell's size
and in full; the stronger two (contrast 4.5 and 5.5, white .92 and .90, glow .25 and .35) ran
the white paper pieces into each other (the square block on its white plane), so the gentlest, a
little lifted, is used.

Needs numpy and Pillow, and grade.py next to it (parse, s_curve, blur, to_image).
"""
import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grade  # noqa: E402

DEFAULTS = dict(
    red=0.10, green=0.40, blue=0.50,  # 1. the mix
    black=0.035, white=0.94,          # 2. levels
    contrast=4.0, pivot=0.5,          # 3. a soft S-curve (0: none)
    glow=0.18,                        # 4. the brightest light spreading into the dark, gray
    vignette=0.2,                     # 5. a light falloff toward the corners
    floor=0.03,                       # 6. the blacks lifted to this near-black
)


def bw(img, P):
    a = np.asarray(img.convert('RGB')).astype(np.float32) / 255
    h, w, _ = a.shape
    mix = np.array([P['red'], P['green'], P['blue']], np.float32)
    g = (a * (mix / mix.sum())).sum(-1)                                   # 1
    g = np.clip((g - P['black']) / (P['white'] - P['black']), 0, 1)       # 2
    if P['contrast'] > 0:
        g = grade.s_curve(g, P['contrast'], P['pivot'])                   # 3
    if P['glow'] > 0:                                                     # 4, as a screen
        bright = np.clip((g - 0.8) / 0.2, 0, 1)
        m = max(w, h)
        wide = grade.blur(bright, m * 0.006) * 0.5 + grade.blur(bright, m * 0.02) * 0.3 \
            + grade.blur(bright, m * 0.05) * 0.2
        g = 1 - (1 - g) * (1 - np.clip(P['glow'] * wide, 0, 1))
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)                        # 5, as grade.py's
    r = np.sqrt(((xx - w * 0.5) / (w * 0.62)) ** 2 + ((yy - h * 0.48) / (h * 0.75)) ** 2)
    g = g * (1 - P['vignette'] * np.clip(r - 0.35, 0, None) ** 1.6)
    g = P['floor'] + (1 - P['floor']) * g                                 # 6
    return grade.to_image(np.repeat(g[..., None], 3, -1))


if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    P, _ = grade.parse(sys.argv[3:], DEFAULTS)
    res = bw(Image.open(src), P)
    if out.lower().endswith('.webp'):
        res.save(out, quality=88, method=6)
    else:
        res.save(out, quality=90, subsampling=0, optimize=True, progressive=True)
    print(out)
