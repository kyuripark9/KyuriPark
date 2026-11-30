"""Turn a render of an object on a pale studio ground into a backlit silhouette against an overcast
sky: the object a flat near-black shape, its outline exact, the ground a soft cool gray that
darkens toward the top and the right as an overcast sky does, a little of the sky's light
wrapping round the shape's edges, and a fine grain.

    python3 tools/archive-grade/silhouette.py SRC MASK OUT [--name=value ...] [--seed=N]

MASK is the object, white on black, the source's size, made by macOS Vision's subject lifting
(the same as Photos' "Lift subject", so a clear glass part or a white head on a white ground is
still the object's):

    swift tools/archive-grade/mask.swift SRC MASK.png [x0,y0,x1,y1]

(the box round the object, so Vision looks at it closely and the outline is smooth). Gaps Vision
sees the ground through (between a glass arm and the body) stay as light, as in a real backlit
shape. The sky is the render's own ground, its light kept (bright behind the object, falling off to the
edges), carried in under the object, turned gray and darkened toward the top right; --clouds adds
a faint, slow mottle, as in an overcast sky. --detail shows the object's own shading in gray
over the black, up to that brightness (0, the default: a pure silhouette), as a backlit object
seen against the sky; --chroma_dark makes colored parts a darker gray than white ones, so parts
that differ only in color (cyan, gold, the white ground through clear glass) stay apart;
--color brings some of the object's own color back over its grays; --contrast (and --pivot)
an S-curve on them, darks to black and shine popping. --scale makes the source bigger first,
the steps sized in pixels with it; --crop_x0, _y0, _x1, _y1 keep a box (in the source's pixels).
--noblue leaves blues and cyans gray when --color is on; --shape_cool is the grays' faint cool
cast (.03, 0 for none); --backlight (and --backlight_r) lights the ground from behind, its glow
screened in over the object's edges. --gold (and --gold_lift, --gold_glow, --gold_glow_r,
--gold_r, _g, _b) turns the gold parts, picked by color, amber and glowing; --glass (and
--glass_r, --glass_warm, --glass_tone, --glass_level) lays the clear parts' own fine lines and
gray back over the object's bright parts.

Archive 022 (the robot meerkat), since 2026-11-30, the user's ask ("이 이미지를 이런 효과로
만들어줘", with the graded 022 and a photo of a monkey on power lines, black against a pale gray
overcast sky), from its render, ~/Documents/Portfolio/Archive/New archive/3D/pd_robot04.jpg (the
cell shows its middle, the robot; this replaced grade.py's vintage grade of it, the same day).
Then (the user: "색감과 필터는 좋아. 다만 기계 내부의 디테일이 다 보이게 해줘") the robot's
inside shown, its gears, links, bars and tail joints in grays, still darker than the sky. Then
("기계에는 어느정도의 색감을 넣어줘") some of its own color back over the grays (--color .6):
muted teal bars, khaki gold, the blue eye, the ear's rust. Then ("이 이미지처럼 대비감 있게",
with a slide-film portrait: blown white ground, crushed black, warm mids) the contrast pushed:
the sky near white, still a little cool, the robot's darks crushed and its shine popping through
an S-curve (--contrast), its colors a little stronger. Then ("발판 부분과 머리 윗부분이 짤리게
크롭해줘") cut close, as a portrait: the frame through the top of the head (the eye kept) and
through the stand, in the cell's 18:25; then ("좀 더") closer still: through the eye's top, the
stand gone, the legs cut. Then ("파란색을 빼주고, 배경에 조명판을 깐 것처럼 역광효과을 줘") the blues
taken out (--noblue: the cyan bars, the eye, the bluish glass a plain gray; no cool cast in the
sky or the grays), the ground an even white light panel, and its light spilling in over the
robot's outline and thin parts (--backlight), the robot a little dimmer, as lit from behind.
Then ("이 이미지 느낌이 나게 노란 부분들 강조해주고 투명한 부분의 디테일을 살려줘", with the
slide-film portrait again: a face lit warm amber through a fine mesh veil) the gold parts a rich
amber with a soft glow (--gold, --gold_glow), and the clear glass's own fine lines and some of its
gray laid back over what the backlight had washed out, its dark lines a warm brown (--glass).
Then ("노란색을 강조한 부분은 좋은데 다른 건 다시 한단계 이전으로 되돌려줘") the glass detail
taken off again (no --glass: the backlight step as it was), the amber gold and its glow kept.
--glass is still in the script, unused for 022. Then ("노란색 부분 빛번짐 추가") the gold's light
bleeding out over the dark body round it (--gold_bloom 2.4, over 12 source pixels), little of it
on the gold itself (--gold_glow_self .2), so the gold stays amber and keeps its shape (bloom 5
lost the cross's shape at the cell's size). The render is only 853 pixels high and there is no larger one, so it is made twice as big first (--scale=2, the mask from the doubled render too), so the
grain stays fine at the cell's size:

    python3 -c "from PIL import Image; Image.open('.../pd_robot04.jpg').convert('RGB')\\
        .resize((3032, 1706), Image.LANCZOS).save('/tmp/022-2x.png')"
    swift tools/archive-grade/mask.swift /tmp/022-2x.png /tmp/022-mask.png 940,10,2540,1680 2
    python3 tools/archive-grade/silhouette.py ".../pd_robot04.jpg" /tmp/022-mask.png \\
        assets/images/archive/022.jpg --detail=0.82 --detail_gamma=1.1 --clarity=0.4 \\
        --clarity_r=6 --chroma_dark=0.75 --color=0.7 --noblue=1 --contrast=9 --pivot=0.45 \\
        --black=0.01 --sky_lo=0.98 --sky_hi=1.0 --sky_fall=0.01 --clouds=0 --sky_cool=0 \\
        --shape_cool=0 --wrap=0.9 --wrap_r=6 --backlight=1.1 --backlight_r=6 \\
        --gold=1 --gold_lift=1.1 --gold_glow=0.6 --gold_glow_r=4 --gold_g=0.66 --gold_b=0.28 \\
        --gold_bloom=2.4 --gold_bloom_r=12 --gold_glow_self=0.2 \\
        --scale=2 --crop_x0=500 --crop_y0=62 --crop_x1=996.8 --crop_y1=752
    sips -Z 800 assets/images/archive/022.jpg --out assets/images/archive/022-small.jpg

Needs numpy and Pillow, as grade.py.
"""
import os
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grade  # noqa: E402
from grade import blur, lum  # noqa: E402

DEFAULTS = dict(
    # the sky: its light at the ground's darkest and brightest (as percentiles of the ground),
    # how much darker its top right is, a faint cool cast, and a slow cloud mottle
    sky_lo=0.72, sky_hi=0.90, sky_fall=0.16, sky_cool=0.015, clouds=0.06,
    # the shape: its black, a trace of its own shading, the sky's light round its edges
    black=0.035, detail=0.0, wrap=0.35, wrap_r=3.0, edge=0.6,
    # the whole: a little softness, a fine grain
    soften=0.45, grain=0.035, grain_ends=0.7,
)


def fill_under(L, ground, r):
    """The ground's light carried in under the object: a normalized blur, so each hidden pixel
    takes the light of the ground round it. Done small, for speed; r in full-size pixels."""
    h, w = L.shape
    f = 8
    sm = (w // f, h // f)
    Ls = np.asarray(Image.fromarray(L * ground).resize(sm, Image.BILINEAR), np.float32)
    gs = np.asarray(Image.fromarray(ground).resize(sm, Image.BILINEAR), np.float32)
    filled = np.zeros_like(Ls)
    done = np.zeros_like(Ls, bool)
    for k in (1, 2, 4, 8):  # wider each time, so the middle of a big object fills too
        den = grade_fblur(gs, r / f * k)
        est = grade_fblur(Ls, r / f * k) / np.maximum(den, 1e-6)
        take = ~done & (den > 0.15)
        filled[take] = est[take]
        done |= take
    filled[~done] = est[~done]
    big = np.asarray(Image.fromarray(filled).resize((w, h), Image.BILINEAR), np.float32)
    return L * ground + big * (1 - ground)


def grade_fblur(x, sigma):
    """A float Gaussian blur, separable (Pillow's is 8-bit)."""
    r = max(1, int(sigma * 3))
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / max(sigma, 1e-3)) ** 2).astype(np.float32)
    k /= k.sum()
    for axis in (0, 1):
        pad = [(0, 0), (0, 0)]
        pad[axis] = (r, r)
        xp = np.pad(x, pad, mode='edge')
        out = np.zeros_like(x)
        n = x.shape[axis]
        for i, wt in enumerate(k):
            out += wt * (xp[i:i + n] if axis == 0 else xp[:, i:i + n])
        x = out
    return x


def clouds(h, w, seed):
    """A slow, soft mottle, -1 to 1: noise at a few broad scales, as an overcast sky's."""
    rng = np.random.default_rng(seed + 101)
    out = np.zeros((h, w), np.float32)
    for cell, wt in ((260, 0.6), (120, 0.3), (55, 0.1)):
        g = rng.standard_normal((h // cell + 3, w // cell + 3)).astype(np.float32)
        up = np.asarray(Image.fromarray(g).resize((w + 2 * cell, h + 2 * cell), Image.BICUBIC),
                        np.float32)[cell:cell + h, cell:cell + w]
        out += wt * up
    return out / max(float(np.abs(out).max()), 1e-6)


def silhouette(img, mask, P, seed=7):
    # --scale: the source made bigger first (Lanczos), so a tight crop of a small render keeps
    # a fine, pixel-sized grain; the steps sized in pixels grow with it, so the look is the same
    P = dict(P)
    sc = P.get('scale', 1)
    if sc != 1:
        img = img.convert('RGB').resize((round(img.width * sc), round(img.height * sc)),
                                        Image.LANCZOS)
        for k in ('edge', 'wrap_r', 'soften'):
            P[k] *= sc
        P['clarity_r'] = P.get('clarity_r', 8) * sc
    a = np.asarray(img.convert('RGB'), np.float32) / 255
    m = np.asarray(mask.convert('L').resize(img.size, Image.BILINEAR), np.float32) / 255
    h, w = m.shape
    L = lum(a)

    # 1. The sky: the ground's own light, filled in under the object, set between sky_lo and
    # sky_hi, darker toward the top right, a faint mottle, a faint cool cast.
    ground = (m < 0.02).astype(np.float32)
    bg = fill_under(L, ground, 40 * sc)
    lo, hi = np.percentile(L[ground > 0], [2, 98])
    s = np.clip((bg - lo) / max(hi - lo, 1e-4), 0, 1)
    sky = P['sky_lo'] + (P['sky_hi'] - P['sky_lo']) * s
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    toward = np.clip(0.55 * (1 - yy / h) + 0.45 * (xx / w), 0, 1)  # 0 bottom left, 1 top right
    sky = sky - P['sky_fall'] * toward ** 1.5
    if P['clouds']:
        sky = sky + P['clouds'] * clouds(h, w, seed)
    c = P['sky_cool']
    sky3 = np.stack([sky * (1 - c), sky * (1 - c * 0.4), sky * (1 + c * 0.3)], -1)

    # 2. The shape: flat black, or (--detail, its brightest) its own shading in gray, through a
    # curve (--detail_gamma over 1 keeps it dark, backlit) with its local contrast lifted
    # (--clarity, over --clarity_r pixels) so small parts read; then the sky's light wrapping
    # round its edges (strongest right at the edge, gone a few pixels in).
    me = np.clip(grade_fblur(m, P['edge']), 0, 1) if P['edge'] else m
    d = L
    # gold parts, picked by color (red and green over blue), for --gold below; kept out of
    # chroma_dark's darkening, so they stay bright
    gold = (np.clip((np.minimum(a[..., 0], a[..., 1]) - a[..., 2]) / 0.25, 0, 1)
            * np.clip(L / 0.25, 0, 1)) if P.get('gold') else 0
    if P.get('chroma_dark'):  # colored parts a darker gray than white, by how colored they
        d = d - P['chroma_dark'] * (d - a.min(-1)) * (1 - gold)  # are: cyan, gold, white apart
    if P.get('clarity'):
        d = d + P['clarity'] * (d - grade_fblur(d, P.get('clarity_r', 8)))
    d = np.clip(d, 0, 1) ** P.get('detail_gamma', 1)
    if P.get('contrast'):  # an S-curve (--contrast, its steepness, round --pivot): darks to
        d = grade.s_curve(d, P['contrast'], P.get('pivot', 0.45))  # black, shine popping
    shape = P['black'] + P['detail'] * d
    near = np.clip(grade_fblur(1 - m, P['wrap_r']), 0, 1)  # how much sky is round each pixel
    shape = shape + P['wrap'] * near * sky
    sc_ = P.get('shape_cool', 0.03)  # a faint cool cast in the grays (0: none)
    shape3 = np.stack([shape, shape, shape * (1 + sc_)], -1)
    if P.get('color'):  # some of the object's own color back over its grays (--color, 0 to 1):
        # each pixel's color over its own gray, at the gray's brightness; near-black pixels,
        # whose color is mostly noise, kept gray
        tint = np.clip(a / np.maximum(L, 0.02)[..., None], 0, 2.5)
        k = P['color'] * np.clip(L / 0.08, 0, 1)[..., None]
        if P.get('noblue'):  # --noblue: blues and cyans (blue over red) left gray
            k = k * (1 - P['noblue'] * np.clip((a[..., 2] - a[..., 0]) / 0.15, 0, 1))[..., None]
        shape3 = shape3 * (1 + k * (tint - 1))
    amber = np.array([P.get('gold_r', 1.0), P.get('gold_g', 0.72), P.get('gold_b', 0.36)],
                     np.float32)
    if P.get('gold'):  # --gold: the gold parts a rich amber at their own brightness (lifted by
        # --gold_lift), as warm as the light through a veil; amber's color is --gold_r, _g, _b
        wg = np.clip(P['gold'] * gold, 0, 1)[..., None]
        tone_ = lum(shape3)[..., None] * P.get('gold_lift', 1.0)
        shape3 = shape3 * (1 - wg) + tone_ * (amber / float(amber @ [0.2126, 0.7152, 0.0722])) * wg

    out = sky3 * (1 - me[..., None]) + shape3 * me[..., None]

    # 2b. Backlight (--backlight, its strength): the ground lit as a light panel behind the
    # object, its light spilling in over the object's edges and thin parts (a near and a wide
    # glow, --backlight_r in source pixels), screened over the object only
    if P.get('backlight'):
        light = sky3 * (1 - me[..., None])
        r = P.get('backlight_r', 4) * sc
        g = np.stack([0.65 * grade_fblur(light[..., i], r) + 0.35 * grade_fblur(light[..., i], r * 5)
                      for i in range(3)], -1)
        out = 1 - (1 - out) * (1 - np.clip(P['backlight'] * g, 0, 1) * me[..., None])

    # 2c. The gold glowing (--gold_glow, over --gold_glow_r source pixels): its amber light
    # spreading a little round it, screened on
    # --gold_bloom (over --gold_bloom_r source pixels) adds a wide spread of it, out over the dark
    # body round the gold, as light bleeding; --gold_glow_self (1 by default) is how much of all
    # this lands on the gold itself (under 1 keeps the gold amber, not washed pale)
    if P.get('gold') and (P.get('gold_glow') or P.get('gold_bloom')):
        src_ = gold * me * lum(out)
        r = P.get('gold_glow_r', 3) * sc
        gl = 0.6 * grade_fblur(src_, r) + 0.4 * grade_fblur(src_, r * 4)
        g3 = P.get('gold_glow', 0) * gl[..., None]
        if P.get('gold_bloom'):
            g3 = g3 + P['gold_bloom'] * grade_fblur(src_, P.get('gold_bloom_r', 18) * sc)[..., None]
        if P.get('gold_glow_self', 1) != 1:
            g3 = g3 * (1 - (1 - P['gold_glow_self']) * (gold * me))[..., None]
        out = 1 - (1 - out) * (1 - np.clip(g3 * amber, 0, 1))

    # 2d. The clear parts' detail (--glass): the render's own fine lines (its luminance less a
    # blur of it, over --glass_r source pixels) laid back over the object's bright parts, where
    # the curve and the backlight had washed them out; the dark lines a warm brown (--glass_warm),
    # as a veil's mesh against the light
    if P.get('glass'):
        hp = L - grade_fblur(L, P.get('glass_r', 2) * sc)
        wgl = me * np.clip((L - 0.35) / 0.3, 0, 1)
        if P.get('glass_tone'):  # --glass_tone: also some of the clear parts' own soft gray (the
            # render's light there, not curved), so clear glass dims the light behind it
            t = (P['glass_tone'] * wgl * (1 - gold))[..., None]  # the gold kept amber
            out = out * (1 - t) + np.clip(L * P.get('glass_level', 0.97), 0, 1)[..., None] * t
        gw = P.get('glass_warm', 0)
        dark = np.minimum(hp, 0)[..., None] * np.array([1, 1 + 0.2 * gw, 1 + 0.7 * gw], np.float32)
        out = out + P['glass'] * (np.maximum(hp, 0)[..., None] + dark) * wgl[..., None]

    # 3. A little softness (a phone lens against bright sky), then a fine grain.
    if P['soften']:
        out = np.stack([grade_fblur(out[..., i], P['soften']) for i in range(3)], -1)
    out = grade.grain(out, P, seed)
    if P.get('crop_x1'):  # --crop_x0, _y0, _x1, _y1: a box to keep, in the source's pixels
        x0, y0, x1, y1 = (round(P['crop_' + k] * sc) for k in ('x0', 'y0', 'x1', 'y1'))
        out = out[y0:y1, x0:x1]
    return grade.to_image(out)


def main(argv):
    if len(argv) < 3:
        sys.exit(__doc__)
    src, msk, dst = argv[:3]
    P, seed = grade.parse(argv[3:], DEFAULTS)
    img = silhouette(Image.open(src), Image.open(msk), P, seed)
    img.save(dst, quality=92, optimize=True, progressive=True)
    print(dst, img.size)


if __name__ == '__main__':
    main(sys.argv[1:])
