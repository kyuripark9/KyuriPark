"""Grade one image as a hard, contrasty, vintage print (after gougoucore.com/13/'s images):
blown warm whites, crushed cool blacks, punchy color, film halation at bright edges, soft
lens falloff, a touch of color fringing, and clumped film grain.

    python3 tools/archive-grade/grade.py SRC OUT [--name=value ...] [--seed=N]

Archive 022 (the robot meerkat), since 2026-11-30, the user's ask ("archive에 있는 이 이미지도
이 예시 처럼 강렬하고 대비감 있으면서 빈티지한 느낌을 주도록 바꿔줘", with gougoucore.com/13/),
made from its render, ~/Documents/Portfolio/Archive/New archive/3D/pd_robot04.jpg:

    python3 tools/archive-grade/grade.py ".../pd_robot04.jpg" assets/images/archive/022.jpg \\
        --sat=1.55 --white=0.88 --black=0.06 --contrast=8 --vignette=0.3 --halation=0.38
    sips -Z 800 assets/images/archive/022.jpg --out assets/images/archive/022-small.jpg

Archive 015 (RO+A, the delivery drone), since 2026-11-30, the user's ask ("Archive 이 이미지를 이런
느낌이 나도록 수정해줘", with gougoucore.com/13/), made from its full-size render,
~/Documents/Portfolio/Sejong/rota-copter/최종3-logo-01.jpg (4267 x 3200; 015.webp was it at 2048,
kept), scaled to 2048 first so the grain is the file's own. A first, hard, blue grade (the floor
pushed to a strong blue) was "too much" for the user, who asked for no blue and a warm look: so
the blues taken out (--blue, the navy body now a warm near-black, the lavender floor cream-gray),
the shadows warm (--cool=0), amber in the mids, a gentle curve (contrast 5), little halation; the
white RO+A logo kept white over the light floor (--mark_*). Then ("이 이미지의 조명에도 효과
적용", after 021's light spreading out) the gold rings round the propellers given 021's light
bleeding and bloom, picked by their color (--lamp, step 0a), so the white ground doesn't bloom.
Then ("이 이미지 너무 누런 느낌이야. 그런 느낌을 없애줘") the yellow cast taken out: no amber, no
split tone (--split=0: the cream floor a neutral light gray, the body a neutral near-black, the
logo plain white), the bloom a near-white (--bloom_g, --bloom_b); the gold rings and their light,
and the brown parcel, keep their own color:

    sips -Z 2048 ".../최종3-logo-01.jpg" --out /tmp/rota-2048.jpg
    # since 2026-12-01 the propellers spun first (rotor.py), and this grade run on its output
    python3 tools/archive-grade/grade.py /tmp/rota-2048.jpg assets/images/archive/015.jpg \\
        --blue=1 --cool=0 --amber=0 --split=0 --sat=1.0 --contrast=5 --pivot=0.5 --black=0.06 \\
        --white=0.99 --vignette=0.2 --grain=0.05 --lamp=2 --halation=1.0 --bloom=5 \\
        --bloom_g=0.95 --bloom_b=0.9 \\
        --mark_x0=0.055 --mark_y0=0.85 --mark_x1=0.22 --mark_y1=0.955
    sips -Z 800 assets/images/archive/015.jpg --out assets/images/archive/015-small.jpg

Archive 021 (Slind, light panels in a dark room), the same day, the user's ask ("이 이미지도 그렇게
해줘", after 015), the same warm look from its render, ~/Documents/Portfolio/Archive/New archive/
3D/slind7.jpg (2048 x 1536): the room lit blue turned a dark warm room, its panels cream-white;
the curve set lower (pivot .4, black .02, white .95), as the render is mostly dark (half of it
under 0.05), so the sofa and the floor stay in it. Then (the user's ask: "조명에 빛이 나오는
부분에 색감을 좀 더 살려줘") the panels' light given a warm amber color, as are the sill, the glass
and the floor it falls on (--glow, step 4c). Then ("너무 노래. 그리고 빛이 퍼져나오는 듯한
빛번짐을 추가") a paler, less yellow warm white (glow .35, its color 1 / .82 / .66), and the light
spreading out round the panels: more halation and a strong bloom (step 5b; 3.5, as the panels are
thin and the wide blur thins their light out):

    python3 tools/archive-grade/grade.py ".../slind7.jpg" assets/images/archive/021.jpg \\
        --blue=1 --cool=0 --amber=0.06 --sat=1.0 --contrast=5 --pivot=0.4 --black=0.02 \\
        --white=0.95 --halation=0.9 --bloom=3.5 --vignette=0.2 --grain=0.05 \\
        --glow=0.35 --glow_spill=3 --glow_g=0.82 --glow_b=0.66
    sips -Z 800 assets/images/archive/021.jpg --out assets/images/archive/021-small.jpg

Archive 030 (the self-checkout screen on a black chrome ring), since 2026-12-01, the user's ask
("이 이미지를 아카이브에 어울리게 수정해서 올려줘"), from their mockup, ~/Documents/Portfolio/
Self Checkout/11677015.png (4608 x 3456), scaled to 2048 first so the grain is the file's own.
Gently, so the design stays readable: no levels (lifting the whites washed out the screen's
light gray panels), a soft curve, a little less color, the whites near neutral (--split=0.3: the
user found warm whites yellow on 015 and 021), a little halation (warm where the screen meets
the black bezel; more tinted the text), lens falloff, a fine grain. The red Pay Now button is
the one color. The cell's 18:25 cut of the 4:3 file, from its middle, holds the whole tablet
and the ring's arch; the lightbox shows the whole frame:

    sips -Z 2048 ".../Self Checkout/11677015.png" --out /tmp/checkout-2048.png
    python3 tools/archive-grade/grade.py /tmp/checkout-2048.png assets/images/archive/030.jpg \\
        --black=0 --white=1 --contrast=3.6 --pivot=0.45 --sat=0.9 --split=0.3 --halation=0.15 \\
        --vignette=0.24 --fringe=0.8 --soften=0.45 --grain=0.04
    sips -Z 800 assets/images/archive/030.jpg --out assets/images/archive/030-small.jpg

Archive 032 (Palette's calendar on a phone lying on a tufted leather sofa), since 2026-12-01, the
user's ask ("여기 있는 이미지들을 활용해 하나의 감각적인 이미지를 제작해 아카이브에 어울리게
올려줘", pointing at ~/Documents/Portfolio/Sejong/palette/palette). First the real photo of
Palette's booth at its exhibition was used (exhibit.py); the user wasn't sure it was a sensory
image that sat with Archive ("내 아카이브에 잘 어울리는 감각적인 이미지인지 잘 모르겠어"): beside
Archive's cells, each one subject under one light, it was the one picture of a whole place under
flat gallery light. Of four shown side by side (the booth, a hand holding the app, a closer cut of
the booth, this), the user picked this: one object, one hard light from the upper right, deep
blacks, the leather's grain, and the app small and at an angle (the user found its screens
dated). From the mockup ~/Documents/Portfolio/Sejong/palette/palette/11772826.jpg (7000 x 4667,
the app's What's On? screen on a phone on the sofa): the cell's 18:25 cut round the phone, the
file's whole height, scaled to 1600 x 2222 first, so the grain is the file's own; then 030's
gentle grade, a little less color (--sat=0.85), so the leather stays warm without going orange:

    python3 -c "from PIL import Image; Image.open('.../palette/palette/11772826.jpg').crop(
        (1600, 0, 4960, 4667)).resize((1600, 2222), Image.LANCZOS).save('/tmp/sofa.png')"
    python3 tools/archive-grade/grade.py /tmp/sofa.png assets/images/archive/032.jpg \\
        --black=0 --white=1 --contrast=3.6 --pivot=0.45 --sat=0.85 --split=0.3 --halation=0.15 \\
        --vignette=0.24 --fringe=0.8 --soften=0.45 --grain=0.04
    sips -Z 800 assets/images/archive/032.jpg --out assets/images/archive/032-small.jpg

The steps are functions (tone, mark, grain, dust) so motion.py can grade a loop's frames with the same
look, its grain moving. Needs numpy and Pillow (`python3 -m pip install --user numpy pillow`).
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

DEFAULTS = dict(black=0.05, white=0.90, contrast=7.0, pivot=0.42, sat=1.35,
                halation=0.32, vignette=0.22, fringe=1.4, soften=0.55, grain=0.055)


def parse(args, P=None, seed=7):
    """--name=value arguments over P (DEFAULTS if not given); --seed=N apart. Returns (P, seed)."""
    P = dict(DEFAULTS if P is None else P)
    for arg in args:
        k, v = arg.lstrip('-').split('=')
        if k == 'seed':
            seed = int(v)
        else:
            P[k] = float(v)
    return P, seed


def lum(x):
    return x[..., 0] * 0.2126 + x[..., 1] * 0.7152 + x[..., 2] * 0.0722


def blur(x, r):
    im = Image.fromarray(np.clip(x * 255, 0, 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255


def s_curve(x, k, p):
    """A hard S-curve (a sigmoid, renormalised so 0 and 1 stay put)."""
    f = lambda t: 1 / (1 + np.exp(-k * (t - p)))
    return (f(x) - f(0)) / (f(1) - f(0))


def tone(img, P):
    """Steps 1 to 7, everything but the grain: an RGB image in, a float array (0 to 1) out."""
    if P['soften'] > 0:
        img = img.filter(ImageFilter.GaussianBlur(P['soften']))
    a = np.asarray(img).astype(np.float32) / 255
    h, w, _ = a.shape

    # 0a. Lamps by their color (--lamp, 0 by default; a gain, 1 or more): where the lights are
    # picked by being yellow-gold (red and green well above blue, and lit), not by being bright,
    # for a render whose lights sit in front of a white ground, as 015's gold rings round its
    # propellers: by brightness alone the white ground would bloom over everything. The glow,
    # the halation and the bloom then come from these alone.
    lamp = None
    if P.get('lamp', 0) > 0:
        yel = np.clip((a[..., :2].min(-1) - a[..., 2] - 0.1) / 0.2, 0, 1)
        lamp = np.clip(yel * np.clip((lum(a) - 0.3) / 0.2, 0, 1) * P['lamp'], 0, 1)

    # 0. Blue out (--blue, 0 by default, up to 1): blues and lavenders (blue above red and green)
    # turned that much toward gray before the curve, which would push them stronger; reds,
    # oranges and yellows kept. For a warm grade of a render lit cool (015's lavender floor).
    if P.get('blue', 0) > 0:
        L = lum(a)[..., None]
        bl = np.clip((a[..., 2] - a[..., :2].max(-1)) / 0.06, 0, 1)[..., None] * P['blue']
        a = L + (a - L) * (1 - bl)

    # 1. Levels: the studio gray blows out to paper white, the darks drop to black.
    a = np.clip((a - P['black']) / (P['white'] - P['black']), 0, 1)

    # 2. A hard S-curve.
    a = s_curve(a, P['contrast'], P['pivot'])

    # 3. Saturation, more in the mids than at the ends (the whites stay paper, the blacks ink).
    L = lum(a)
    mid = np.clip(4 * L * (1 - L), 0, 1)[..., None]
    sat = 1 + (P['sat'] - 1) * (0.4 + 0.6 * mid)
    a = np.clip(L[..., None] + (a - L[..., None]) * sat, 0, 1)

    # 4. Split tone: warm cream highlights, cool blue-green shadows, blacks a hair off black.
    # --split (1 by default, down to 0): how much of this split tone; at 0 the whites, the
    # shadows and the blacks stay neutral gray (for 015, whose cream floor read as yellow).
    split = P.get('split', 1)
    L = lum(a)
    hi = np.clip((L - 0.55) / 0.45, 0, 1)[..., None] ** 1.5
    lo = np.clip((0.45 - L) / 0.45, 0, 1)[..., None] ** 1.2
    a = a + split * hi * np.array([0.012, -0.004, -0.045], np.float32)
    # --cool (1 by default): how much of the shadows' blue-green; at 0 the shadows and the
    # blacks are warm brown-black instead.
    cool = P.get('cool', 1)
    if cool == 1:
        tint = np.array([-0.008, 0.012, 0.035], np.float32)
        floor = np.array([0.025, 0.03, 0.04], np.float32)
    else:
        tint = (cool * np.array([-0.008, 0.012, 0.035], np.float32)
                + (1 - cool) * np.array([0.012, 0.004, -0.012], np.float32))
        floor = (cool * np.array([0.025, 0.03, 0.04], np.float32)
                 + (1 - cool) * np.array([0.04, 0.032, 0.025], np.float32))
    a = a + split * lo * tint
    a = np.maximum(a, split * floor + (1 - split) * floor.mean())

    # 4b. Amber (--amber, 0 by default): the mids and lit parts pushed to a warm slide-film
    # amber, the whites and the blacks left as they are.
    if P.get('amber', 0) > 0:
        L = lum(a)
        warm = (np.clip(4 * L * (1 - L), 0, 1) ** 0.8)[..., None]
        a = a + P['amber'] * warm * np.array([0.9, 0.3, -0.8], np.float32)

    # 4c. Glow (--glow, 0 by default, up to 1): a lamp's own color (amber) on the parts that give
    # light and on the light they throw round them, their brightness kept; the white cores a
    # little paler, as a lit panel is. For 021, whose panels were blown to a colorless white.
    if P.get('glow', 0) > 0:
        L = lum(a)
        band = np.clip((L - 0.55) / 0.3, 0, 1) * (1 - 0.5 * np.clip((L - 0.92) / 0.08, 0, 1))
        lit = np.clip((L - 0.75) / 0.25, 0, 1)
        if lamp is not None:
            band = lit = lamp
        # the light thrown round them: near and wider (--glow_spill, 0.8 by default)
        near = blur(lit, max(w, h) * 0.012) * 0.5 + blur(lit, max(w, h) * 0.04) * 0.5
        k = (np.clip(band + P.get('glow_spill', 0.8) * near, 0, 1) * P['glow'])[..., None]
        c = np.array([P.get('glow_r', 1.0), P.get('glow_g', 0.74), P.get('glow_b', 0.45)],
                     np.float32)
        t = a * c
        t = t * (L / np.maximum(lum(t), 1e-4))[..., None]  # same brightness, the color only
        a = a * (1 - k) + t * k

    # 5. Halation: bright light bleeding red-orange into the dark beside it, as on film.
    L = lum(a)
    bright = np.clip((L - 0.75) / 0.25, 0, 1)
    if lamp is not None:  # the lamps alone, or the white ground's edge would bleed orange too
        bright = lamp
    glow = blur(bright, max(w, h) * 0.006) * 0.6 + blur(bright, max(w, h) * 0.016) * 0.4
    dark = (1 - L) ** 1.5
    # --guard (0 by default, up to 1): strong colors keep that much of their own against the
    # halation and the bloom (by how far apart their channels are), so a small accent in the
    # light, as 005's blue dots between its white shapes, isn't washed pale or turned violet.
    guard = 1 - P.get('guard', 0) * (a.max(-1) - a.min(-1)) if P.get('guard', 0) > 0 else 1
    a = a + (P['halation'] * glow * dark * guard)[..., None] \
        * np.array([1.0, 0.36, 0.14], np.float32)

    # 5b. Bloom (--bloom, 0 by default): the same bright light spreading wide into the dark round
    # it, warm white, near and far, as through a hazy lens; laid on as a screen, so it lifts the
    # dark and never pushes past white.
    if P.get('bloom', 0) > 0:
        m = max(w, h)
        src = lamp if lamp is not None else bright
        wide = blur(src, m * 0.012) * 0.45 + blur(src, m * 0.035) * 0.35 \
            + blur(src, m * 0.08) * 0.2
        c = np.clip(a, 0, 1)
        # its color: --bloom_g, --bloom_b (0.88, 0.7 by default, a warm white; 1, 1 is white)
        add = np.clip(P['bloom'] * (wide * guard)[..., None]
                      * np.array([1.0, P.get('bloom_g', 0.88), P.get('bloom_b', 0.7)],
                                 np.float32), 0, 1)
        a = 1 - (1 - c) * (1 - add)

    # 6. Lens falloff round the subject (a flash's light, not a frame).
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    cx, cy = w * 0.5, h * 0.48
    r = np.sqrt(((xx - cx) / (w * 0.62)) ** 2 + ((yy - cy) / (h * 0.75)) ** 2)
    fall = 1 - P['vignette'] * np.clip(r - 0.35, 0, None) ** 1.6
    a = a * fall[..., None]

    # 7. Color fringing toward the corners: red out, blue in.
    if P['fringe'] > 0:
        def radial_shift(ch, px):
            # sample each pixel px further from (or nearer to) the center at the corners
            k = px / (max(w, h) * 0.5)
            sx = np.clip(cx + (xx - cx) / (1 + k), 0, w - 1)
            sy = np.clip(cy + (yy - cy) / (1 + k), 0, h - 1)
            x0, y0 = np.floor(sx).astype(int), np.floor(sy).astype(int)
            x1, y1 = np.minimum(x0 + 1, w - 1), np.minimum(y0 + 1, h - 1)
            fx, fy = sx - x0, sy - y0
            top = ch[y0, x0] * (1 - fx) + ch[y0, x1] * fx
            bot = ch[y1, x0] * (1 - fx) + ch[y1, x1] * fx
            return top * (1 - fy) + bot * fy
        r_ch = radial_shift(np.clip(a[..., 0], 0, 1), P['fringe'])
        b_ch = radial_shift(np.clip(a[..., 2], 0, 1), -P['fringe'] * 0.5)
        a = np.stack([r_ch, a[..., 1], b_ch], -1)
    return a


def mark(a, img, P):
    """7b. A white mark kept white (--mark_x0, --mark_y0, --mark_x1, --mark_y1: its box, as
    fractions of the width and height; off unless given): the source's white in that box, as a
    logo printed on the render, laid back over the grade in paper white, before the grain, so it
    reads as it did in the source instead of melting into a light floor blown out round it."""
    if 'mark_x1' not in P:
        return a
    h, w, _ = a.shape
    x0, y0 = int(P['mark_x0'] * w), int(P['mark_y0'] * h)
    x1, y1 = int(P['mark_x1'] * w), int(P['mark_y1'] * h)
    s = np.asarray(img.convert('RGB')).astype(np.float32)[y0:y1, x0:x1] / 255
    m = np.clip((s[..., :2].min(-1) - 0.955) / 0.03, 0, 1)[..., None]  # white, not a light floor
    a = a.copy()
    split = P.get('split', 1)  # a warm paper white, or (--split=0) a plain white
    white = split * np.array([0.97, 0.96, 0.92], np.float32) + (1 - split) * 0.97
    a[y0:y1, x0:x1] = a[y0:y1, x0:x1] * (1 - m) + white * m
    return a


def grain(a, P, seed):
    """8. Film grain: clumped, strongest in the mids, a little color in it.
    --grain_size (1 by default): bigger clumps, each as strong as the default's, so the grain
    still shows when the image is shown small. --grain_ends (0.35 by default): how much of the
    grain the blacks and whites get, against the mids' 1; --grain_lights: the whites' alone."""
    h, w, _ = a.shape
    size = P.get('grain_size', 1)
    rng = np.random.default_rng(seed)
    n = rng.standard_normal((h, w)).astype(np.float32)
    n = (blur(n * 0.18 + 0.5, 0.7 * size) - 0.5) / 0.18 * 0.9
    nc = rng.standard_normal((h, w, 3)).astype(np.float32)
    nc = np.stack([(blur(nc[..., i] * 0.18 + 0.5, 1.0 * size) - 0.5) / 0.18 for i in range(3)], -1)
    if size != 1:  # a wider blur evens the noise out: bring it back to the default's strength
        n *= 0.40 / max(float(n.std()), 1e-6)  # the default's spreads, as measured
        nc *= 0.28 / max(float(nc.std()), 1e-6)
    L = np.clip(lum(a), 0, 1)
    ends = P.get('grain_ends', 0.35)
    lights = P.get('grain_lights', ends)  # the whites' share, if not the blacks'
    if lights != ends:
        ends = np.where(L < 0.5, ends, lights).astype(np.float32)
    amt = P['grain'] * (ends + (1 - ends) * np.clip(4 * L * (1 - L), 0, 1))
    return a + amt[..., None] * (n[..., None] + 0.25 * nc)


def dust(a, P, seed):
    """9. Scan dust and hairline scratches (--dust, a count, 0 by default): dark specks and faint
    lines, as on a slide that was scanned without being cleaned. Their own random numbers, so the
    grain is the same with or without them."""
    if not P.get('dust', 0) > 0:
        return a
    from PIL import ImageDraw
    h, w, _ = a.shape
    dr = np.random.default_rng(seed + 1)
    marks = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(marks)
    for _ in range(int(P['dust'])):
        x, y = dr.uniform(0, w), dr.uniform(0, h)
        rad = dr.choice([0.6, 0.9, 1.3, 2.0], p=[0.45, 0.3, 0.17, 0.08])
        d.ellipse((x - rad, y - rad * dr.uniform(0.6, 1.4), x + rad, y + rad), fill=int(dr.uniform(120, 255)))
    for _ in range(max(1, int(P['dust']) // 25)):
        x, y = dr.uniform(0, w), dr.uniform(0, h)
        ln, ang = dr.uniform(h * 0.05, h * 0.25), dr.uniform(-0.5, 0.5) + np.pi / 2
        pts = [(x + np.cos(ang) * t * ln + dr.normal(0, 0.4), y + np.sin(ang) * t * ln) for t in np.linspace(0, 1, 12)]
        d.line(pts, fill=int(dr.uniform(50, 110)), width=1)
    m = np.asarray(marks.filter(ImageFilter.GaussianBlur(0.4))).astype(np.float32) / 255
    return a * (1 - 0.75 * m[..., None])


def to_image(a):
    return Image.fromarray(np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8))


def grade(img, P, seed=7):
    """The whole grade, an RGB image in, an RGB image out."""
    a = mark(tone(img, P), img, P)
    return to_image(dust(grain(a, P, seed), P, seed))


if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    P, seed = parse(sys.argv[3:])
    grade(Image.open(src).convert('RGB'), P, seed).save(
        out, quality=90, subsampling=0, optimize=True, progressive=True)
    print(out)
