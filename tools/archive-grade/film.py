"""Make a generated fashion still, a figure on a flat studio-blue sky over a felt-green ground,
look like a photo taken outdoors on film, so it sits with Archive's photos: the frame made 18:25
(Archive's cell) by more of the same sky above and the same ground below, so the whole figure
fits its cell instead of the hem's tips being cut; the sky deeper at the top and paler, a little
hazy, toward the horizon, as a real sky is, and less saturated; the ground's green less loud; a
soft contact shadow where the dress lies on the ground, so the figure stands on it instead of
looking pasted on; then grade.py's tone, gently (a soft curve, warm lights, a little halation,
lens falloff and fringing) and a fine grain.

    python3 tools/archive-grade/film.py SRC OUT [--name=value ...] [--seed=N]

Archive 028 (a hanbok with a gat), since 2026-12-01, the user's ask ("이 사진 아카이브에
올리려고 하는데 아카이브 페이지에 잘 어울리게 하는 방법"): the user's Midjourney image, kept as it
came, ~/Documents/Portfolio/Archive/New archive/Hanbok/028.png (the same file as ~/Documents/
Portfolio/Ai projects/Midjourney/kaylapark_Fashion_magazine_traditional_hanbok_with_GotKorean__
9a8b7bdf-...-cc27_0.png, 1968 x 2464):

    python3 tools/archive-grade/film.py ".../Hanbok/028.png" assets/images/archive/028.jpg
    sips -Z 800 assets/images/archive/028.jpg --out assets/images/archive/028-small.jpg

The defaults are the values used. Measured in the source: the sky an even cornflower blue
(about .39 / .55 / .74 at the top, .44 / .58 / .76 at the horizon: nearly flat, as no real sky
is), the ground a flat felt green (.28 / .36 / .18), no shadow at all where the dress meets it,
and the frame 4:5, so a cell's 18:25 cut the dress's hem off at both sides.

Steps: (1) the frame made 18:25: --top of the rows it lacks added above, the sky's top rows
mirrored, the rest below, the ground's foot rows mirrored (both plain in the source: the hat's
top is ~180 px down, the hem ~190 px up); (2) the sky, found by its color (blue well above red,
darker than the dress's pale blue), deeper at the top (--sky_top, a gain), paler toward the
horizon with a little haze (--sky_haze), its color at --sky_sat; (3) the ground, found as the
green joined to the frame's foot (the leaves on the dress aren't), its color at --grass_sat; its
top line, a shallow arc, fitted from the frame's sides; what lies on it below that line is the
dress, and the ground round it darkened by --ao, near and wide, a few pixels down; (4) grade.py's
tone with the gentle values below; (5) its grain.

Needs numpy, Pillow and SciPy, and grade.py next to it (lum, tone, grain, parse).
"""
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grade  # noqa: E402

DEFAULTS = dict(
    ratio=18 / 25,   # (1) the frame's width over its height
    top=0.5,         # (1) of the rows added, this share above, the rest below
    sky_top=0.84,    # (2) the sky's top brought to this of its brightness, easing to 1 at the horizon
    sky_haze=0.07,   # (2) a pale haze laid over the sky toward the horizon
    sky_sat=0.92,    # (2) the sky's color
    grass_sat=0.75,  # (3) the ground's green
    ao=0.65,         # (3) the contact shadow's strength
    # (4) grade.py's tone, gently: no levels, a soft curve, a little less color, warm lights
    black=0.0, white=1.0, contrast=3.2, pivot=0.45, sat=0.86, split=0.7, cool=1,
    halation=0.07, vignette=0.22, fringe=0.8, soften=0.6,
    grain=0.035,     # (5)
)


def extend(a, P):
    """(1) The frame made --ratio by mirroring its top rows above it and its foot rows below."""
    h, w, _ = a.shape
    H = int(round(w / P['ratio']))
    add = max(H - h, 0)
    up = int(round(add * P['top']))
    down = add - up
    parts = []
    if up:
        parts.append(a[1:up + 1][::-1])
    parts.append(a)
    if down:
        parts.append(a[h - down - 1:h - 1][::-1])
    return np.concatenate(parts, 0)


def film(img, P, seed=7):
    a = extend(np.asarray(img.convert('RGB')).astype(np.float32) / 255, P)
    h, w, _ = a.shape
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    L = grade.lum(a)
    yy = np.mgrid[0:h, 0:w][0].astype(np.float32)

    # (2) The sky: blue well above red, and darker than the dress's pale blue.
    sky = np.clip((b - r - 0.22) / 0.08, 0, 1) * np.clip((0.68 - L) / 0.08, 0, 1)
    side = sky[:, :60].mean(1)
    hz = int(np.where(side > 0.5)[0].max())  # the horizon: the sky's foot at the frame's side
    t = np.clip(yy / hz, 0, 1)[..., None]  # 0 at the top, 1 at the horizon
    Ls = grade.lum(a)[..., None]
    s = (Ls + (a - Ls) * P['sky_sat']) * (P['sky_top'] + (1 - P['sky_top']) * t)
    haze = P['sky_haze'] * t ** 2.2
    s = s * (1 - haze) + np.array([0.80, 0.84, 0.88], np.float32) * haze
    k = sky[..., None]
    a = a * (1 - k) + s * k

    # (3) The ground: the green joined to the frame's foot.
    green = (g > r + 0.03) & (g > b + 0.08)
    lab, _ = ndimage.label(green)
    foot = [i for i in np.unique(lab[-3:, :]) if i]
    grass = ndimage.gaussian_filter(np.isin(lab, foot).astype(np.float32), 1.0)
    Lg = grade.lum(a)[..., None]
    a = a * (1 - grass[..., None]) + (Lg + (a - Lg) * P['grass_sat']) * grass[..., None]
    # its top line, from the frame's sides, where nothing stands on it
    xs, ys = [], []
    for x in list(range(0, 160, 8)) + list(range(w - 160, w, 8)):
        c = grass[hz:, x] > 0.5
        if c.any():
            xs.append(x)
            ys.append(hz + int(np.argmax(c)))
    line = np.polyval(np.polyfit(xs, ys, 2), np.arange(w))
    dress = ((1 - grass) * (yy > line[None, :] + 3)).astype(np.float32)
    ao = ndimage.gaussian_filter(dress, 6) * 0.55 + ndimage.gaussian_filter(dress, 28) * 0.45
    ao = np.roll(ao, 5, axis=0)  # falling a little below the hem
    a = a * (1 - P['ao'] * ao * grass)[..., None]

    # (4), (5) grade.py's tone and grain
    toned = grade.tone(grade.to_image(a), P)
    return grade.to_image(grade.grain(toned, P, seed))


if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    P, seed = grade.parse(sys.argv[3:], DEFAULTS)
    film(Image.open(src), P, seed).save(out, quality=90, subsampling=0, optimize=True,
                                        progressive=True)
    print(out)
