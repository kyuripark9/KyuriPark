"""Grade a photo as Archive 018 is (the sunlit field and the white car, seen from the shade of
dark trees, the user's own edit): the darks crushed to a green-black, the frame round the
subject sunk into shade by a strong falloff so the light falls on the middle as a pool, the lit
greens a bright lime and the whites cream, a slate-blue haze, crisp, and 018's grain, as
strong in the darks as in the mids, a little color in it.

    python3 tools/archive-grade/shade.py SRC OUT [--name=value ...] [--seed=N]

Archive 001 (the waterfall under the stone footbridge), since 2026-11-30, the user's ask
("archive 에 이 이미지에 그래인을 넣어줘. 좀 더 이 이미지 느낌이 나게.", with 001 and 018), made
from its file as it was, kept in ~/Documents/Portfolio/Archive/New archive/Photograph/001.webp
(1536 x 2048, no larger original found). A first, full-strength grade (levels .05 / .87,
contrast 4.5, falloff .8, sharpen .6, grain .075 in clumps of 1.5) was "too much" for the user
("너무 과해"); then one about halfway between the photo and it (contrast 2.5, falloff .45,
grain .065) was "still too much" ("여전히 과해"): now about a quarter of the way, near the photo,
a little quieter, a light falloff and a fine grain:

    python3 tools/archive-grade/shade.py ".../Photograph/001.webp" assets/images/archive/001.jpg
    sips -Z 800 assets/images/archive/001.jpg --out assets/images/archive/001-small.jpg

018's grain, measured on its flat sky at 2048 x 1536: about 9 / 255 (a high-pass std), the
color in it about half the light's, and about as strong in its darks. As shown in Archive (018
two cells wide, ~1600 device px; 001 one cell, ~960), that is about 8 / 255. 001's grain was
first set to match it there (.075, clumps of 1.5, as 001 is shown smaller); since the user's
"too much", well under it and fine (.05, grade.py's own clumps). Uses grade.py's blur, s-curve and grain.
Needs numpy and Pillow.
"""
import os
import sys
import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from grade import parse, lum, blur, s_curve, grain, to_image  # noqa: E402

DEFAULTS = dict(
    black=0.01, white=0.97,      # 1. levels
    contrast=1.5, pivot=0.45,    # 2. S-curve
    gamma=1.0,                   # 2. the mids pulled down into shade
    sat=1.0,                     # 3. saturation in the mids
    slate=0.15,                  # 3. blues (the haze, the rays) that much toward slate gray
    teal=0.3,                    # 4. the blue-teal of the darks taken to 018's green-black
    lime=0.3,                    # 4. the lit greens a lime, the whites cream
    vignette=0.22, vx=0.5, vy=0.6, vw=0.58, vh=0.72,  # 5. the shade round the light
    pool=0.0,                    # 5. the light in the middle a little brighter
    sharpen=0.15,                # 6. crisp
    grain=0.05, grain_ends=0.85, grain_size=1.0,  # 7. 018's grain
)


def tone(img, P):
    a = np.asarray(img).astype(np.float32) / 255
    h, w, _ = a.shape

    # 1. Levels: the darks to black, the lit leaves and the water nearer white.
    a = np.clip((a - P['black']) / (P['white'] - P['black']), 0, 1)

    # 2. The mids down into shade (018's half is under 31 / 255), then an S-curve.
    a = a ** P['gamma']
    a = s_curve(a, P['contrast'], P['pivot'])

    # 3. Saturation, more in the mids.
    L = lum(a)
    mid = np.clip(4 * L * (1 - L), 0, 1)[..., None]
    s = 1 + (P['sat'] - 1) * (0.3 + 0.7 * mid)
    a = np.clip(L[..., None] + (a - L[..., None]) * s, 0, 1)
    # the blues (blue above green and red: the haze and the rays) toward slate, as 018's sky,
    # so the curve doesn't push them to an electric blue
    bl = np.clip((a[..., 2] - a[..., :2].max(-1)) / 0.08, 0, 1)[..., None] * P['slate']
    L = lum(a)[..., None]
    a = L + (a - L) * (1 - bl)

    # 4. Color: the darks' blue-teal cast taken to a neutral green-black (018's darks are
    # [18, 21, 19]), the lit greens to lime and the whites cream ([202, 216, 171]); the slate-blue
    # haze in the light rays left as it is.
    L = lum(a)
    lo = np.clip((0.35 - L) / 0.35, 0, 1)[..., None]
    target = L[..., None] * np.array([0.95, 1.07, 0.93], np.float32)
    a = a + P['teal'] * lo * (target - a)
    hi = np.clip((L - 0.45) / 0.5, 0, 1)[..., None] ** 1.2
    green = np.clip((a[..., 1] - a[..., 2]) / 0.15, 0, 1)[..., None]  # leaves, not the rays
    a = a + P['lime'] * hi * (green * np.array([0.03, 0.02, -0.09], np.float32)
                              + (1 - green) * np.array([0.01, 0.005, -0.03], np.float32))

    # 5. The shade round the light: a strong falloff toward the edges and corners (018's are
    # near black), and the middle a little brighter, so the light falls there as a pool.
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.sqrt(((xx - w * P['vx']) / (w * P['vw'])) ** 2 + ((yy - h * P['vy']) / (h * P['vh'])) ** 2)
    fall = 1 - P['vignette'] * np.clip((r - 0.3) / 0.9, 0, 1) ** 1.4
    pool = 1 + P['pool'] * np.clip(1 - r / 0.55, 0, 1) ** 1.5
    a = np.clip(a * (fall * pool)[..., None], 0, 1)
    # a hair of blue in the deepest shade, as 018's trees against its sky
    a = a + (1 - fall)[..., None] * np.array([-0.004, 0.0, 0.012], np.float32)

    # 6. Crisp: an unsharp mask.
    if P['sharpen'] > 0:
        a = a + P['sharpen'] * (a - blur(np.clip(a, 0, 1), 1.2))
    return np.clip(a, 0, 1)


if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    P, seed = parse(sys.argv[3:], DEFAULTS)
    a = tone(Image.open(src).convert('RGB'), P)
    to_image(grain(a, P, seed)).save(out, quality=92, subsampling=0, optimize=True,
                                     progressive=True)
    print(out)
