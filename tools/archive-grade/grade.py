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

The steps are functions (tone, grain, dust) so motion.py can grade a loop's frames with the same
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
    L = lum(a)
    hi = np.clip((L - 0.55) / 0.45, 0, 1)[..., None] ** 1.5
    lo = np.clip((0.45 - L) / 0.45, 0, 1)[..., None] ** 1.2
    a = a + hi * np.array([0.012, -0.004, -0.045], np.float32)
    a = a + lo * np.array([-0.008, 0.012, 0.035], np.float32)
    a = np.maximum(a, np.array([0.025, 0.03, 0.04], np.float32))

    # 4b. Amber (--amber, 0 by default): the mids and lit parts pushed to a warm slide-film
    # amber, the whites and the blacks left as they are.
    if P.get('amber', 0) > 0:
        L = lum(a)
        warm = (np.clip(4 * L * (1 - L), 0, 1) ** 0.8)[..., None]
        a = a + P['amber'] * warm * np.array([0.9, 0.3, -0.8], np.float32)

    # 5. Halation: bright light bleeding red-orange into the dark beside it, as on film.
    L = lum(a)
    bright = np.clip((L - 0.75) / 0.25, 0, 1)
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
        wide = blur(bright, m * 0.012) * 0.45 + blur(bright, m * 0.035) * 0.35 \
            + blur(bright, m * 0.08) * 0.2
        c = np.clip(a, 0, 1)
        add = np.clip(P['bloom'] * (wide * guard)[..., None]
                      * np.array([1.0, 0.88, 0.7], np.float32), 0, 1)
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
    a = tone(img, P)
    return to_image(dust(grain(a, P, seed), P, seed))


if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    P, seed = parse(sys.argv[3:])
    grade(Image.open(src).convert('RGB'), P, seed).save(
        out, quality=90, subsampling=0, optimize=True, progressive=True)
    print(out)
