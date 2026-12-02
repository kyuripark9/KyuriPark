"""Make a phone snapshot of an exhibition booth into one quiet, lit photograph, so it sits with
Archive's: cut to the cell's 18:25 round the booth, the gallery's warm light taken off the white
wall, the prints' lavender brought back to the one they were printed in, the moss's green calmed
so the lavender is the one color, the white wall blown toward white and the black cloth to a
near-black, the foot of the frame falling into the dark and the light pooled on the site model,
as under one gallery light, a little film halation where the wall meets the black, and a fine
grain.

    python3 tools/archive-grade/exhibit.py SRC OUT [--name=value ...] [--seed=N]

Archive 032 (Palette at its exhibition), since 2026-12-01, the user's ask ("여기 있는 이미지들을
활용해 하나의 감각적인 이미지를 제작해 아카이브에 어울리게 올려줘", pointing at ~/Documents/
Portfolio/Sejong/palette/palette, Palette's slides, phone mockups, screens and two photos of its
booth): made from the angled photo of the booth, taken on an iPhone 13 on 2024-10-22, kept as it
came, ~/Documents/Portfolio/Sejong/palette/palette/KakaoTalk_20241110_130853989.jpg (1956 x 3205;
the real thing rather than a mockup, and the app small in it, as the user found its screens dated).
The cut, 1456 x 2022 from x 500, y 980: the hall plan's blocks a, b and c on the lavender print,
the Exhibition stand, the phone on its stand over the site model, and the tablet whole. Gentle
first, as the user asks: three strengths were compared at the cell's size (black .03 to .07,
white .97 to .91, contrast 3 to 5, foot .25 to .5), the middle used; a pool of light (--spot)
rather than an even falloff. The defaults are the values used and reproduced that 032.jpg.
Not on Archive since the same evening: the user wasn't sure it sat with Archive as a sensory
image, and of four shown side by side picked the phone on the leather sofa (grade.py's notes);
the commands below make the booth image again:

    python3 tools/archive-grade/exhibit.py ".../palette/palette/KakaoTalk_20241110_130853989.jpg" \\
        assets/images/archive/032.jpg
    sips -Z 800 assets/images/archive/032.jpg --out assets/images/archive/032-small.jpg

Measured in the source: the lit wall .977 / .952 / .897 (warm), the lavender print .77 / .76 /
.92 (paler and bluer than the brand's 208 / 196 / 252, from the slides), the black cloth .11,
the moss .45 / .48 / .31.

Steps: (1) the cut (--x0, --y0, --x1, in the source's pixels; its height is 25/18 of its width);
(2) white balance (--wb): the wall's near-white measured and made neutral, fully in the lights,
half in the darks; (3) lavender (--lav): where blue stands well above red and green and is lit,
green taken down toward the brand lavender's ratio (--lav_g, green over red), its brightness kept;
(4) green calmed (--green: how much of the moss's yellow-green taken out); (5) grade.py's tone, with
--split=0, so the whites and the blacks stay neutral; (5b) the lavender put back after the curve
(--lav_keep), the brand's at each pixel's brightness; (6) the foot (--foot: how much the bottom
of the frame darkens, from --foot_from of the height down); (6b) a pool of light (--spot); (7) grade.py's grain.

Needs numpy and Pillow, and grade.py next to it (lum, blur, tone, grain, parse).
"""
import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grade  # noqa: E402

DEFAULTS = dict(
    x0=500, y0=980, x1=1956,         # (1)
    wb=1.0,                          # (2)
    lav=1.0, lav_g=0.94,             # (3) brand lavender about 208 / 196 / 252
    lav_keep=0.7, lav_r=0.816, lav_gg=0.769, lav_b=0.988,   # (5b) that lavender, 0 to 1
    green=0.45,                      # (4)
    # (5) grade.py's tone
    black=0.05, white=0.94, contrast=4.0, pivot=0.45, sat=1.0, split=0, cool=1,
    halation=0.18, vignette=0.0, fringe=0.6, soften=0.4,
    foot=0.3, foot_from=0.72,        # (6)
    spot=0.6, spot_x=0.6, spot_y=0.42,   # (6b)
    grain=0.04,                      # (7)
)


def exhibit(img, P, seed=7):
    img = img.convert('RGB')
    x0, y0, x1 = int(P['x0']), int(P['y0']), int(P['x1'])
    y1 = y0 + round((x1 - x0) * 25 / 18)
    if y1 > img.height:
        raise SystemExit(f'the cut runs past the foot: {y1} > {img.height}')
    a = np.asarray(img.crop((x0, y0, x1, y1))).astype(np.float32) / 255      # (1)
    L = grade.lum(a)

    # (2) the wall: lit and near-gray pixels; its mean made neutral
    chroma = a.max(-1) - a.min(-1)
    wall = (L > np.percentile(L, 90)) & (chroma < 0.12)
    ref = a[wall].mean(0)
    gain = ref.max() / ref
    k = P['wb'] * (0.5 + 0.5 * np.clip(L, 0, 1))[..., None]
    a = a * (1 + (gain - 1) * k)

    # (3) lavender: blue well above red and green, and lit
    m = (np.clip((a[..., 2] - a[..., :2].max(-1) - 0.05) / 0.08, 0, 1)
         * np.clip((L - 0.45) / 0.15, 0, 1) * P['lav'])
    L0 = grade.lum(a)
    g = a[..., 1] * (1 - m) + np.minimum(a[..., 1], a[..., 0] * P['lav_g']) * m
    a = np.stack([a[..., 0], g, a[..., 2]], -1)
    a = a * (L0 / np.maximum(grade.lum(a), 1e-4))[..., None]

    # (4) the moss, yellow-green: red and green well above blue, green at least near red
    gm = (np.clip(((a[..., 0] + a[..., 1]) / 2 - a[..., 2] - 0.1) / 0.12, 0, 1)
          * np.clip((a[..., 1] - a[..., 0] + 0.06) / 0.06, 0, 1))
    L1 = grade.lum(a)[..., None]
    a = a - (a - L1) * (gm * P['green'])[..., None]

    # (5)
    a = grade.tone(grade.to_image(a), P)

    # (5b) the lavender after the curve, which pales it as its blue clips: the brand lavender's
    # color at each pixel's own brightness, by the mask of (3) (--lav_keep: how much)
    if P['lav_keep'] > 0:
        brand = np.array([P['lav_r'], P['lav_gg'], P['lav_b']], np.float32)
        L2 = grade.lum(a)[..., None]
        t = brand * (L2 / grade.lum(brand))
        over = np.maximum(t.max(-1, keepdims=True), 1)  # past white: scaled back, hue kept
        t = t / over
        k = (m * P['lav_keep'])[..., None]
        a = a * (1 - k) + t * k

    # (6) the foot falls into the dark
    h = a.shape[0]
    t = np.clip((np.arange(h, dtype=np.float32) / h - P['foot_from']) / (1 - P['foot_from']), 0, 1)
    a = a * (1 - P['foot'] * t * t * (3 - 2 * t))[:, None, None]

    # (6b) a pool of light (--spot: how dark it falls away round --spot_x, --spot_y, fractions
    # of the width and height), as one gallery light on the thing at its center
    if P['spot'] > 0:
        w = a.shape[1]
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        d = np.sqrt(((xx - P['spot_x'] * w) / (w * 0.7)) ** 2 + ((yy - P['spot_y'] * h) / (h * 0.6)) ** 2)
        a = a * (1 - P['spot'] * np.clip(d - 0.35, 0, None) ** 1.5)[..., None]

    return grade.to_image(grade.grain(a, P, seed))                          # (7)


if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    P, seed = grade.parse(sys.argv[3:], DEFAULTS)
    exhibit(Image.open(src), P, seed).save(
        out, quality=90, subsampling=0, optimize=True, progressive=True)
    print(out)
