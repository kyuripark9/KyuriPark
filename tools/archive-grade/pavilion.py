"""A camera's focus, the light spreading out, its falloff and an old digital camera's look, on
Archive 035 (the pavilion model): the model sharp, the board it stands on and the dark round it as
out of focus as they are far from it; the warm light inside its slatted left wall spreading over
the slats and into the dark, as it would through a lens; the light falling off smoothly into
black round that wall; then all of it soft and milky, as an old digital camera takes it.

    python3 tools/archive-grade/pavilion.py SRC OUT [--overlay]

SRC is the picture graded by grade.py without its grain (--grain=0), 2048 x 2048. --overlay
draws, over SRC, the blur (red, up to MOST px) and the model's outline, to check them.

Focus. How far a thing is, the board tells: seen from above its near corner, the board's points
at one depth lie on lines across the picture, parallel to the line through its left and right
corners. FOCUS is the line of them through the model's middle (its front post's foot is a
little nearer, the lit wall's foot a little farther); the board and the dark floor in front of
it are as out of focus as they are off that line (PER_PX), and the backdrop, past the board's
far edges, as out of focus as it gets (MOST). The model (MODEL, traced round the pavilion and
the figure; inside it, the backdrop seen through its open sides and between its roof slats is
told apart by being near black) stays sharp, all of it, as the user asked of 015's drone. The
blur is a lens's (focus.py's): a disc, in linear light, the lights stretched past white first.

Light. The warm light (orange and lit, as the wall inside the slats and the bench before it) and
the brightest whites spread out, near (halation: red-orange, into the dark beside them) and wide
(bloom: warm, screened, so it lifts the dark and never passes white).

Falloff (SHADE). One pool of light, round the lit wall, and outside it the light easing down
into the dark (in linear light, as light falls off): the board's near corner, its sides, the
figure and the roof's far end to under a tenth of their light, the backdrop to black; the
picture a third of a stop darker, its color quieter (sat .78: the paper's beige near gray, the
wall's orange a peach), its blacks clean, no cloth left in them. After a photo the user gave
(a hand with rings on black, lit from the upper right, the wrist and the far fingers fading
into the black, muted skin and gold). Two strengths were compared: the pool wider and the fall
gentler (end 1.05, depth .88) left the board's corners and the figure lit; this one fades them,
as the photo does, the model still read whole.

Digicam (DIGICAM, in place of the film grain there was). Soft and milky ("뽀얀"), as an
old (2000s) digital camera takes it: its small sensor (down to .6 of the size and back up), a
hazy lens spreading .3 of the light wide (near and far, in linear light: the lit wall glows into
the dark round it, the edges go soft, the contrast drops), a veil of flare over all, a touch
cool, so the black is a dark charcoal (.05 of white, from 0), the noise of a small sensor (fine
in the light, blotchy in the color, mostly in the darks) and its JPEG; no sharpening, so no
halos (digicam.py's, 006's, sharpens: not used here). Three strengths were compared: the haze
at .4 with more veil fogged the model; at .22 it read less milky than asked. Its blurs are in
floats: grade.blur's 8 bits would band the haze in the darks. Then ("좋아! 다만 지금의 전체적인
뿌연 느낌은 아주 조금 줄여줘. 그리고 하이라이트와 빛번짐을 더 추가해줘", 2026-12-05) the haze
a little less (diffuse .3 to .25, veil .004 to .0034: the black .05 to .043 of white), and the
lights on: the lit wall and its bench pushed on toward a creamy white (lights 1.1: the wall's
middle .52 to .65, its brightest .71 to .96, nothing clipped), a glow from the bright parts
alone, each in its own color (glow 1.6), and Light's halation and bloom stronger (.4 to .7,
.75 to 1.35), so the wall's light spills over its slats and the bench. Of four strengths (the
glow .8, 1.2, 1.6 and 1.4 from lower lights) the strongest was taken, the haze as at .25.
Then ("지금 너무 뿌예보여", 2026-12-08) much less haze: the lens's spread .25 to .1, the veil
.0034 to .0014 (the black .043 to .019 of white), the sensor .6 to .7 (a touch crisper, still
no sharpening), the glow 1.6 to 1.2 and Light's halation and bloom .7 to .55 and 1.35 to 1.1;
the lights' push kept (the wall's middle .63, its brightest .93). Of three (the haze .15, .1,
.06) the middle one was taken: at .06 it was near the picture before the digicam look.

Archive 035, 2026-12-04, the user's asks: "아카이브에 더 잘 어울리게 빛번짐이나 그레인 포커스
등의 효과를 줘", then, with that photo, "이 이미지처럼 부드럽게 어두워지는 효과를 넣어줘. 채도
명도도 조절"; 2026-12-05: "빈티지 디지털 카메라로 찍은 거같은 뽀얀 느낌 추가. 지금은 물체
모서리 등에 과하게 선이 생겨있어" (the lines: unfringe.py's unline). The commands are in
unfringe.py's notes. Needs numpy, scipy and Pillow.
"""
import io
import os
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import (binary_closing, binary_dilation, binary_fill_holes, gaussian_filter,
                           grey_opening)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from focus import blur as lens_blur, lin, srgb, stretch, unstretch  # noqa: E402
import grade  # noqa: E402

# The board's left and right corners (at one depth).
LEFT, RIGHT = (184, 1232), (1812, 1315)
FOCUS_Y = 1450  # where the line in focus crosses the picture's middle (x 998)
PER_PX = 0.0058  # px of blur a px off it
MOST = 6.0  # the backdrop's
# The pavilion and the figure, traced a little outside them.
MODEL = [(312, 622), (505, 428), (890, 388), (1578, 588), (1505, 720), (1440, 770),
         (1440, 935), (1530, 945), (1598, 955), (1622, 1060), (1615, 1250), (1565, 1335),
         (1525, 1392), (1405, 1450), (1000, 1712), (890, 1712), (860, 1640), (640, 1555),
         (430, 1300), (375, 1000), (372, 660)]
LIGHT = dict(halation=0.55, bloom=1.1, warm=(1.0, 0.58, 0.34))
# The light's pool: its middle, its size (x, y) in px, where it starts to fall off and where it
# is down to (1 - depth) of itself (in the pool's radii, eased between), and then the picture's
# exposure (linear light), its color and its blacks.
SHADE = dict(center=(860, 1000), radius=(900, 900), start=0.2, end=0.95, depth=0.93,
             exposure=0.8, sat=0.78, black=0.025)
# An old digital camera's look, soft and milky: the sensor's size (a share of the picture's),
# the light spread wide through a hazy lens (its share), the veil of flare over all (linear
# light) and its tint, the lights pushed on toward white (how far, and from what light, linear),
# the glow round the bright parts (how strong, and from what light, sRGB), the color, a little
# warmth in the lights, the noise (light, and its color against it), the camera's JPEG quality.
DIGICAM = dict(res=0.7, diffuse=0.1, veil=0.0014, tint=(0.95, 0.99, 1.05), lights=1.1,
               lights_from=0.15, glow=1.2, glow_from=0.45, sat=0.95, warm=0.01,
               noise=0.014, chroma=0.5, jpeg=86)


def board(a):
    """The board and the model on it: everything light, filled."""
    L = gaussian_filter(grade.lum(a), 2)
    return binary_fill_holes(binary_dilation(L > 0.2, iterations=4))


def depth_blur(a):
    """How out of focus each point is, as the board under it or the backdrop."""
    H, W, _ = a.shape
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    slope = (RIGHT[1] - LEFT[1]) / (RIGHT[0] - LEFT[0])
    off = yy - (FOCUS_Y + slope * (xx - 998))
    coc = PER_PX * np.abs(off)
    # off the board and beyond the line through its left and right corners: the backdrop (the
    # dark below the board's near edges is the floor in front of it, as out of focus as it is
    # off the line); eased over 30 px, so no seam shows in the dark
    far_line = LEFT[1] + slope * (xx - LEFT[0])
    coc = np.where((yy < far_line) & ~board(a), MOST, coc)
    return gaussian_filter(np.minimum(coc, MOST), 30)


def model_mask(a):
    H, W, _ = a.shape
    im = Image.new('L', (W, H), 0)
    ImageDraw.Draw(im).polygon(MODEL, fill=255)
    poly = np.asarray(im) > 0
    L = gaussian_filter(grade.lum(a), 1.5)
    seen_through = L < 0.045  # the backdrop through its open sides and its roof
    m = poly & ~seen_through
    m = binary_closing(m, iterations=2)
    return gaussian_filter(m.astype(np.float32), 1.2)


def light(a):
    H, W, _ = a.shape
    s = max(H, W)
    L = grade.lum(a)
    # the warm light: orange (red well over blue) and its red near full, as the wall inside the
    # slats (red .9) and the bench lit by it; the roof's wood panel and the posts, orange but
    # in the light from above (red .55 to .62), don't give light
    warm = np.clip((a[..., 0] - 0.78) / 0.12, 0, 1) * np.clip((a[..., 0] - a[..., 2] - 0.3) / 0.15, 0, 1)
    # broad lit faces only: the thin lit edges of the roof and the slats (as warm, but a few
    # px wide) opened away, or the roof would glow orange
    warm = grey_opening(warm, size=(17, 17))
    bright = np.clip((L - 0.72) / 0.25, 0, 1)
    # the halation's: the warm light, and the whites a little (at .6 the roof's light slats bled
    # orange into every gap between them, the roof going warm)
    src = np.maximum(warm, 0.3 * bright)
    near = grade.blur(src, s * 0.004) * 0.6 + grade.blur(src, s * 0.012) * 0.4
    dark = (1 - np.clip(L, 0, 1)) ** 1.5
    a = a + (LIGHT['halation'] * near * dark)[..., None] * np.array([1.0, 0.36, 0.14], np.float32)
    # the bloom from the warm light alone: from the whites too, the roof's light gray slats
    # went orange with it
    wide = grade.blur(warm, s * 0.01) * 0.45 + grade.blur(warm, s * 0.03) * 0.35 \
        + grade.blur(warm, s * 0.07) * 0.2
    add = np.clip(LIGHT['bloom'] * wide[..., None] * np.array(LIGHT['warm'], np.float32), 0, 1)
    c = np.clip(a, 0, 1)
    return 1 - (1 - c) * (1 - add)


def shade(a, P=None):
    """The light falling off smoothly into the dark round one pool of it, then the picture
    darker, its color quieter, its blacks clean."""
    P = SHADE if P is None else P
    H, W, _ = a.shape
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    (cx, cy), (rx, ry) = P['center'], P['radius']
    r = np.hypot((xx - cx) / rx, (yy - cy) / ry)
    t = np.clip((r - P['start']) / (P['end'] - P['start']), 0, 1)
    t = t * t * (3 - 2 * t)
    x = lin(np.clip(a, 0, 1)) * ((1 - P['depth'] * t) * P['exposure'])[..., None]
    a = srgb(x).astype(np.float32)
    L = grade.lum(a)[..., None]
    a = L + (a - L) * P['sat']
    return np.clip((a - P['black']) / (1 - P['black']), 0, 1)


def fblur(x, r):
    """A gaussian blur in floats (grade.blur rounds to 8 bits and clips at 0 and 1)."""
    return gaussian_filter(x, (r, r, 0)[:x.ndim])


def digicam(a, P=None, seed=11):
    """As an old digital camera would take it: soft, milky, the noise of a small sensor."""
    P = DIGICAM if P is None else P
    H, W, _ = a.shape
    s = max(H, W)
    # a small sensor: fewer pixels, scaled back up
    im = grade.to_image(a)
    im = im.resize((round(W * P['res']), round(H * P['res'])), Image.LANCZOS)
    a = np.asarray(im.resize((W, H), Image.BICUBIC)).astype(np.float32) / 255
    # a hazy lens: part of the light spread wide, near and far, so the lit wall glows into
    # the dark round it and every edge goes soft; then the flare's veil over all
    x = lin(np.clip(a, 0, 1))
    wide = fblur(x, s * 0.012) * 0.4 + fblur(x, s * 0.035) * 0.35 + fblur(x, s * 0.09) * 0.25
    x = x * (1 - P['diffuse']) + wide * P['diffuse'] + P['veil'] * np.array(P['tint'], np.float32)
    # the lights: pushed on toward white, the same on all three channels (their color kept)
    L = lin(np.clip(grade.lum(srgb(x)), 0, 1))
    k = np.clip((L - P['lights_from']) / (1 - P['lights_from']), 0, 1)
    x = x * (1 + P['lights'] * k * k * (3 - 2 * k))[..., None]
    # the glow: the bright parts alone, each in its own color, spread round them (screened)
    Ls = grade.lum(srgb(np.clip(x, 0, 1)))
    key = np.clip((Ls - P['glow_from']) / (1 - P['glow_from']), 0, 1) ** 1.5
    src = np.clip(x, 0, 1) * key[..., None]
    g = fblur(src, s * 0.008) * 0.35 + fblur(src, s * 0.025) * 0.4 + fblur(src, s * 0.06) * 0.25
    g = np.clip(P['glow'] * g, 0, 1)
    x = 1 - (1 - np.clip(x, 0, 1)) * (1 - g)
    a = srgb(x).astype(np.float32)
    L = grade.lum(a)[..., None]
    a = L + (a - L) * P['sat']
    a = a + P['warm'] * np.clip((L - 0.5) / 0.5, 0, 1) * np.array([0.5, 0.2, -0.4], np.float32)
    # the sensor's noise: fine in the light, blotchy in the color, mostly in the darks
    rng = np.random.default_rng(seed)
    amt = P['noise'] * (0.4 + 0.6 * (1 - np.clip(grade.lum(a), 0, 1)) ** 1.5)
    n = fblur(rng.standard_normal((H, W)).astype(np.float32), 0.5)
    n /= n.std()
    nc = fblur(rng.standard_normal((H, W, 3)).astype(np.float32), 1.6)
    nc -= nc.mean(-1, keepdims=True)
    nc /= nc.std()
    a = a + amt[..., None] * (n[..., None] + P['chroma'] * nc)
    # the camera's JPEG
    buf = io.BytesIO()
    grade.to_image(a).save(buf, 'JPEG', quality=P['jpeg'], subsampling=2)
    buf.seek(0)
    return np.asarray(Image.open(buf).convert('RGB')).astype(np.float32) / 255


def run(a):
    M = model_mask(a)
    coc = depth_blur(a) * (1 - M)
    hdr = stretch(lin(a))
    w = 1 - M
    rest, rw = lens_blur(hdr * w[..., None], w, coc)
    out = rest / np.maximum(rw, 1e-4)[..., None]
    out = out * (1 - M)[..., None] + hdr * M[..., None]
    a = srgb(unstretch(out)).astype(np.float32)
    return digicam(shade(light(a)))


def overlay(a):
    M = model_mask(a)
    coc = depth_blur(a) * (1 - M)
    o = a * 0.55
    o[..., 0] += (coc / MOST) * 0.6
    edge = np.abs(M - gaussian_filter(M, 2)) > 0.08
    o[edge] = (0, 1, 0)
    return o


if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32) / 255
    res = overlay(a) if '--overlay' in sys.argv else run(a)
    grade.to_image(res).save(out, quality=92, subsampling=0, optimize=True, progressive=True)
    print(out)
