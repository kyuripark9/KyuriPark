"""Darken everything round an object (the ground it stands on, what grows behind it), give the
whole more contrast, and a fine grain: the object keeps its own colors and light, the ground
sinks into a quiet dark, so the object reads as lit against it.

    python3 tools/archive-grade/ground.py SRC MASK OUT [--name=value ...] [--seed=N]

MASK is the object, white on black, the source's size, by macOS Vision's subject lifting:

    swift tools/archive-grade/mask.swift SRC MASK.png [x0,y0,x1,y1 [scale]]

Archive 004 (the two cardboard models on a slatted bench), since 2026-11-30, the user's ask
("그레인을 넣어주고 배경을 어둡게, 대비감을 줘"), from its photo, the same file as
~/Documents/Portfolio/Archive/New archive/Architecture/004.webp (kept as it was):

    swift tools/archive-grade/mask.swift ".../Architecture/004.webp" /tmp/004-mask.png \\
        160,280,1800,1400 2
    python3 tools/archive-grade/ground.py ".../Architecture/004.webp" /tmp/004-mask.png \\
        assets/images/archive/004.webp
    sips -s format jpeg -Z 800 assets/images/archive/004.webp --out assets/images/archive/004-small.jpg

A first grade (ground .45 with gamma 1.25, contrast 4, sat 1.12, vignette .2, grain .05) was a
little much: then ("약간 덜 해줘. 그리고 다른 이미지들처럼 빛 번짐 효과를 넣어줘") each a little
less (the values below), and light bleeding and spreading from the white paper and the kraft's
lit faces out over the dark bench, as on 005, 015 and 021 (halation .7, bloom .8), only half
of the bloom over the models themselves, so their pieces stay clear.

Archive 007 (the blue pencil sea drawing held up against the sea), since 2026-11-30, the
user's ask ("아카이브의 이 이미지를 이 웹사이트와 어울리게 하는 방법"): the overcast sky and the sea
sunk into the dark round the notebook, as 004's bench, with the same values; Vision lifts only
the drawn page, so --fill_right=1 adds the blank right page. Its cell is framed to the left
("focus": "30% 50%" in archive.json) so the dark sea and the page's rounded corner show:

    swift tools/archive-grade/mask.swift ".../Sketch/007.webp" /tmp/007-mask.png
    python3 tools/archive-grade/ground.py ".../Sketch/007.webp" /tmp/007-mask.png \\
        assets/images/archive/007.webp --fill_right=1
    sips -s format jpeg -Z 800 assets/images/archive/007.webp --out assets/images/archive/007-small.jpg

Uses grade.py's blur, s-curve and grain. Needs numpy and Pillow.
"""
import os
import sys
import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from grade import parse, lum, blur, s_curve, grain, to_image  # noqa: E402

DEFAULTS = dict(
    ground=0.58, ground_gamma=1.15,  # 1. the ground: its light kept, and its darks deepened
    ground_sat=0.85,                 # 1. its color a little quieter
    edge=1.5,                        # 1. the mask's edge softened (px)
    fill_right=0,                    # 1. 1: the mask carried to the right edge (007's right page)
    black=0.02, white=0.98,          # 2. levels
    contrast=3.0, pivot=0.58,        # 2. an S-curve (pivot high, for the kraft's shading)
    sat=1.08,                        # 3. the kraft's color, kept rich over the curve
    halation=0.7, bloom=0.8,         # 4. light bleeding and spreading from the brightest
    bloom_object=0.5,                # 4. the share of the bloom laid over the object itself
    vignette=0.15,                   # 5. a light falloff toward the corners
    grain=0.045, grain_ends=0.85, grain_size=1.0,  # 6. fine, in the darks as in the mids
)


def tone(img, mask, P):
    a = np.asarray(img).astype(np.float32) / 255
    h, w, _ = a.shape
    m = mask.convert('L').resize((w, h), Image.BILINEAR)
    if P['fill_right'] > 0:
        # The mask carried from its right edge to the image's on every row (a notebook's blank
        # right page, which Vision leaves out), the rows over its top from its top row's edge.
        mb = np.asarray(m) > 127
        rows = mb.any(1)
        right = np.where(rows, w - 1 - np.argmax(mb[:, ::-1], 1), w)
        top = int(np.argmax(rows))
        right[:top] = right[top]
        arr = np.asarray(m).copy()
        arr[np.arange(w)[None, :] >= right[:, None]] = 255
        m = Image.fromarray(arr)
    if P['edge'] > 0:
        m = m.filter(ImageFilter.GaussianBlur(P['edge']))
    m = (np.asarray(m).astype(np.float32) / 255)[..., None]

    # 1. The ground sunk into the dark, its color a little quieter.
    L = lum(a)[..., None]
    g = L + (a - L) * P['ground_sat']
    g = np.clip(g, 0, 1) ** P['ground_gamma'] * P['ground']
    a = a * m + g * (1 - m)

    # 2. Levels and an S-curve over the whole.
    a = np.clip((a - P['black']) / (P['white'] - P['black']), 0, 1)
    a = s_curve(a, P['contrast'], P['pivot'])

    # 3. Saturation in the mids.
    L = lum(a)[..., None]
    mid = np.clip(4 * L * (1 - L), 0, 1)
    a = np.clip(L + (a - L) * (1 + (P['sat'] - 1) * mid), 0, 1)

    # 4. Light bleeding (halation, warm, at the bright edges into the dark beside them) and
    # spreading (bloom, warm white, near and far, laid on as a screen), as grade.py's 5 and 5b,
    # from the brightest parts: the white paper and the kraft's lit faces.
    m_ = max(w, h)
    L = lum(a)
    bright = np.clip((L - 0.75) / 0.25, 0, 1)
    if P['halation'] > 0:
        near = blur(bright, m_ * 0.006) * 0.6 + blur(bright, m_ * 0.016) * 0.4
        a = a + (P['halation'] * near * (1 - L) ** 1.5)[..., None] \
            * np.array([1.0, 0.36, 0.14], np.float32)
    if P['bloom'] > 0:
        wide = blur(bright, m_ * 0.012) * 0.45 + blur(bright, m_ * 0.035) * 0.35 \
            + blur(bright, m_ * 0.08) * 0.2
        add = np.clip(P['bloom'] * wide[..., None] * np.array([1.0, 0.88, 0.7], np.float32), 0, 1)
        add = add * (1 - (1 - P['bloom_object']) * m)  # the object's own detail kept clear
        a = 1 - (1 - np.clip(a, 0, 1)) * (1 - add)

    # 5. Falloff toward the corners.
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.sqrt(((xx - w * 0.5) / (w * 0.6)) ** 2 + ((yy - h * 0.52) / (h * 0.7)) ** 2)
    a = a * (1 - P['vignette'] * np.clip(r - 0.4, 0, None) ** 1.5)[..., None]
    return a


if __name__ == '__main__':
    src, mask_path, out = sys.argv[1:4]
    P, seed = parse(sys.argv[4:], DEFAULTS)
    img = Image.open(src).convert('RGB')
    res = to_image(grain(tone(img, Image.open(mask_path), P), P, seed))
    if out.lower().endswith('.webp'):
        res.save(out, quality=88, method=6)
    else:
        res.save(out, quality=90, subsampling=0, optimize=True, progressive=True)
    print(out)
