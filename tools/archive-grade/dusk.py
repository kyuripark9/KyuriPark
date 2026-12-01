"""Make a generated still of a dark figure with glowing parts, on a dusk sky, sit with Archive's
graded images, backlit as gougoucore.com/13/'s photos are: the near-blacks' green cast taken out,
so the body is a neutral near-black as Archive's blacks are; the sky's color calmed (the peach
left at the top edge, the warm gray), so the glow is the one color; the sky lit from behind the
body, near white; the coral light bleeding into the black round it; then grade.py's tone: a soft
curve, the glow's color kept, film halation (the light bleeding warm into the dark beside it),
a little lens falloff; then the backlight wrapping round the body, its outline melting into
the light while the blacks inside stay deep; and a fine grain. No fringing or softening added:
the image has its own.

    python3 tools/archive-grade/dusk.py SRC OUT [--name=value ...] [--seed=N]

Archive 029 (a robot meerkat, its insides glowing coral), since 2026-12-01, the user's ask ("이렇게
확대한 버전으로 올려주고, 내 포폴에 어울리게 수정해줘"): the user's Midjourney image, an edit of
Archive's earlier render of the same meerkat, zoomed in the Midjourney editor, kept as it came,
~/Documents/Portfolio/Archive/New archive/3D/029-zoom.png (1617 x 1996, 4:5; the whole image
before the zoom beside it, 029.png):

    python3 tools/archive-grade/dusk.py ".../3D/029-zoom.png" assets/images/archive/029.jpg
    sips -Z 800 assets/images/archive/029.jpg --out assets/images/archive/029-small.jpg

Then the same day ("역광의 빛번짐을 추가해줘. https://gougoucore.com/13/ 이 웹사이트 느낌이나게,
통일감을 줘"), the backlight: after /13/'s backlit portraits (the veiled face, the woman in the
purple scarf: a ground blown near white, the dark outline eaten by the light, a warm rim where
white meets black, the blacks inside still deep), steps (2b) and (4b), halation .5, the coral's
bleed .5, less falloff (.08). The sky is now near white (about .99) behind the body.

The defaults are the values used. Measured in the source: the near-blacks green (about .04 /
.09 / .03), the ground a flat warm mid-gray (.78 / .77 / .74, darker than the page's paper and
Archive's other light grounds), a peach band at the top edge (.88 / .73 / .57), the glow coral
(about .98 / .45 / .40) with strong red and blue fringes. The cell's 18:25 cuts its 4:5 at the
sides, round "focus" in archive.json, so the belly's curve stays in.

Steps: (1) dark, low-color pixels (not the glow's fringes, far stronger in color) turned gray
at their own brightness (--neutral); (2) the light, low-color pixels (the sky) brought to
--sky_sat of their color; (2b) the sky brought toward white round a point behind the body
(--hot, --hot_x, --hot_y, --hot_r), easing off toward the frame's edges; (3) the glow, found by
its coral (red well above green and blue, and lit), spread near and wide over the dark round it
(--bleed), laid on as a screen; (4) grade.py's
tone with the values below (split 0: no cream or blue-green cast; halation, the warm rim); (4b)
the lit sky's light spread over the dark outline, strong at the edge and gone a little way in
(--wrap, its color --wrap_g, --wrap_b), laid on as a screen; (5) its grain.

Needs numpy and Pillow, and grade.py next to it (lum, blur, tone, grain, parse, to_image).
"""
import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grade  # noqa: E402

DEFAULTS = dict(
    neutral=1.0,     # (1) how much of the near-blacks' cast is taken out
    sky_sat=0.55,    # (2) the sky's color
    hot=0.75, hot_x=0.62, hot_y=0.4, hot_r=0.8,  # (2b) the light behind the body
    bleed=0.5,       # (3) the coral light over the black round it
    # (4) grade.py's tone: the ground lifted (white), a soft curve, no split tone, a warm rim
    black=0.03, white=0.87, contrast=3.6, pivot=0.45, sat=1.12, split=0, cool=1,
    halation=0.5, vignette=0.08, fringe=0.0, soften=0.0,
    wrap=1.0, wrap_g=0.95, wrap_b=0.88,  # (4b) the backlight over the outline
    grain=0.025,     # (5)
)


def dusk(img, P, seed=7):
    """The whole grade, an image in, an RGB image out."""
    a = np.asarray(img.convert('RGB')).astype(np.float32) / 255
    h, w, _ = a.shape
    L = grade.lum(a)
    chroma = a.max(-1) - a.min(-1)

    # (1) the near-blacks' cast
    dark = np.clip((0.3 - L) / 0.2, 0, 1)
    low = np.clip((0.14 - chroma) / 0.06, 0, 1)
    k = (P['neutral'] * dark * low)[..., None]
    a = a * (1 - k) + L[..., None] * k

    # (2) the sky's color
    sky = np.clip((L - 0.5) / 0.15, 0, 1) * np.clip((0.42 - chroma) / 0.1, 0, 1)
    s = (1 - (1 - P['sky_sat']) * grade.blur(sky, 2))[..., None]
    L = grade.lum(a)[..., None]
    a = L + (a - L) * s

    # (2b) the light behind it: the sky brought toward white round a point behind the body
    # (--hot, at --hot_x, --hot_y, as fractions of the width and height, over --hot_r of the
    # height), easing off toward the frame's edges, as a sky lit from behind is
    if P.get('hot', 0) > 0:
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        r = np.hypot(xx - P['hot_x'] * w, yy - P['hot_y'] * h) / (P['hot_r'] * h)
        k = (P['hot'] * np.exp(-r ** 2) * grade.blur(sky, 2))[..., None]
        a = a + (1 - a) * k

    # (3) the coral light bleeding into the dark round it
    L = grade.lum(a)
    coral = (np.clip((a[..., 0] - a[..., 1:].max(-1) - 0.25) / 0.15, 0, 1)
             * np.clip((a[..., 0] - 0.6) / 0.2, 0, 1))
    m = max(w, h)
    spread = (grade.blur(coral, m * 0.006) * 0.5 + grade.blur(coral, m * 0.02) * 0.35
              + grade.blur(coral, m * 0.05) * 0.15)
    darkish = np.clip((0.5 - L) / 0.4, 0, 1)
    add = np.clip(P['bleed'] * (spread * darkish)[..., None]
                  * np.array([1.0, 0.42, 0.36], np.float32), 0, 1)
    a = 1 - (1 - np.clip(a, 0, 1)) * (1 - add)

    # (4) grade.py's tone
    t = grade.tone(grade.to_image(a), P)

    # (4b) the backlight wrapping round the body (--wrap): the lit sky's light spilling over the
    # dark outline, strong right at the edge and gone a little way in, so the edge melts into the
    # light and the blacks inside stay deep; a warm white, laid on as a screen
    if P.get('wrap', 0) > 0:
        L = grade.lum(t)
        c = np.clip(t, 0, 1)
        lit = (np.clip((L - 0.8) / 0.15, 0, 1)
               * np.clip((0.25 - (c.max(-1) - c.min(-1))) / 0.1, 0, 1))
        near = (grade.blur(lit, h * 0.003) * 0.55 + grade.blur(lit, h * 0.01) * 0.3
                + grade.blur(lit, h * 0.03) * 0.15)
        add = np.clip(P['wrap'] * (near * (1 - lit))[..., None]
                      * np.array([1.0, P.get('wrap_g', 0.95), P.get('wrap_b', 0.88)],
                                 np.float32), 0, 1)
        t = 1 - (1 - c) * (1 - add)

    # (5)
    return grade.to_image(grade.grain(t, P, seed))


if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    P, seed = grade.parse(sys.argv[3:], DEFAULTS)
    dusk(Image.open(src), P, seed).save(
        out, quality=90, subsampling=0, optimize=True, progressive=True)
    print(out)
