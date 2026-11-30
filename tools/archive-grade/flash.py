"""Grade a photo of a pale object on a dark backdrop as if shot with a direct on-camera flash: the
object pushed until its whites blow out and its shaded wood and paper go warm orange, the
backdrop dropped to near black with a soft pool of the flash's light behind the object, a glow
round the blown parts, and fine grain. The object's own fine shading is laid back over the push,
so its details still read through the blown whites.

    python3 tools/archive-grade/flash.py SRC OUT [--name=value ...] [--seed=N] [--mask=MASK.png]

The object and its backdrop are told apart by a mask (bright or warm pixels, closed and filled,
so the gaps between a model's slats count as the model); the backdrop's own uneven light is
evened out and replaced by the flash's falloff, its texture (the paper's creases) kept. --mask
saves the mask, to check it.

Archive 003 (the pavilion model), since 2026-11-30, the user's ask ("이런 느낌이 나도록 이 이미지를
수정해줘", with a flash portrait: face blown white, popcorn box glowing orange, black ground with a
pool of light behind the head), from its photo, the same file as
~/Documents/Portfolio/Archive/New archive/Architecture/003.webp. Then (the user: "조형물의 디테일한
부분들이 잘 안보여") the model's own shading laid back over the push (detail()), so the roof slats,
the wall's strips, the benches and the base's folded edges show through the blown whites:

    python3 tools/archive-grade/flash.py ".../New archive/Architecture/003.webp" \\
        assets/images/archive/003.webp
    sips -s format jpeg -Z 800 assets/images/archive/003.webp --out assets/images/archive/003-small.jpg

Needs numpy and Pillow, as grade.py.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grade  # noqa: E402
from grade import blur, lum  # noqa: E402

DEFAULTS = dict(
    soften=0.5,
    # the object: exposure push (each channel's own: the flash a little warm), its black point
    # (low: an on-camera flash lights the shadows the camera sees), where highlights roll off
    black=0.07, gain=2.0, warm_g=0.9, warm_b=0.84, knee=0.72, sat=1.3,
    # the backdrop: its darkest (the corners) and the flash's pool behind the object, how far up
    # the pool's center sits (of the height) and how much of the paper's own texture is kept
    floor=0.025, pool=0.34, pool_y=0.1, texture=0.6,
    # the flash's own shadow: the object's outline cast on the backdrop, offset up and right (of
    # the width) as the flash sits a little below-left of the lens, its softness, its depth
    # only the parts above --shadow_top (of the height) cast it: the roof and walls stand off the
    # backdrop, the base lies flat on it
    shadow=0.75, shadow_dx=0.022, shadow_dy=-0.018, shadow_soft=0.004, shadow_top=0.5,
    # the object's own fine shading laid back over the push (the gaps between slats, the edges of
    # strips and steps, which the blown whites would flatten): how much of it, fine and wider;
    # lighter-than-around detail only at --detail_up of that, as it would only clip
    detail_fine=0.35, detail_mid=0.55, detail_up=0.3, detail_warm=0.45,
    # the glow round the blown whites, its warm bleed at their edges, color fringing, grain
    bloom=0.42, halation=0.28, fringe=1.2, grain=0.05)


def fblur(x, sigma):
    """A Gaussian blur in float (Pillow's is 8-bit, too coarse for faint shading), separable."""
    r = max(1, int(sigma * 3))
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2).astype(np.float32)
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


def detail(a, P):
    """The object's own shading at two scales, as a factor (1 where flat, below 1 in a crease or
    a gap, a little over 1 on a lit edge), from the photo's luminance before the push."""
    m = max(a.shape[:2])
    L = lum(a) + 0.03
    d = np.zeros_like(L)
    for sigma, k in ((m * 0.0015, P['detail_fine']), (m * 0.006, P['detail_mid'])):
        if k > 0:
            d += k * np.log(L / fblur(L, sigma))
    d = np.where(d > 0, d * P['detail_up'], d)
    return np.exp(d)


def model_mask(img):
    """1 on the object, 0 on the backdrop, worked out at 512 px: bright or warm pixels, specks
    dropped, closed across slits, holes filled (the backdrop seen between slats counts as object,
    the curve darkens it anyway), then smoothed back up to full size."""
    W, H = img.size
    s = 512 / max(W, H)
    small = img.resize((max(1, round(W * s)), max(1, round(H * s))), Image.LANCZOS)
    a = np.asarray(small).astype(np.float32) / 255
    L = lum(a)
    warm = a[..., 0] - a[..., 2]
    m = (L > 0.5) | ((warm > 0.12) & (L > 0.22))
    mi = Image.fromarray((m * 255).astype(np.uint8))
    for _ in range(3):
        mi = mi.filter(ImageFilter.MaxFilter(5))                                  # close slits
    for _ in range(3):
        mi = mi.filter(ImageFilter.MinFilter(5))
    # fill holes: flood the backdrop in from the frame's edge; whatever it can't reach is object
    w, h = mi.size
    pad = Image.new('L', (w + 2, h + 2), 0)
    pad.paste(mi, (1, 1))
    ImageDraw.floodfill(pad, (0, 0), 128)
    filled = (np.asarray(pad)[1:-1, 1:-1] != 128).astype(np.float32)
    # keep only the piece at the object's middle, so a bright crease in the backdrop doesn't count
    fi = Image.fromarray((filled * 255).astype(np.uint8)).copy()  # a copy: floodfill on an image
    # still sharing its array is lost
    ys, xs = np.nonzero(filled)
    if len(ys):
        cy, cx = np.median(ys), np.median(xs)
        i = np.argmin((ys - cy) ** 2 + (xs - cx) ** 2)
        ImageDraw.floodfill(fi, (int(xs[i]), int(ys[i])), 128)
        filled = (np.asarray(fi) == 128).astype(np.float32)
    up = Image.fromarray((filled * 255).astype(np.uint8)).resize((W, H), Image.BILINEAR)
    return np.asarray(up.filter(ImageFilter.GaussianBlur(max(W, H) * 0.0012))).astype(np.float32) / 255


def push(a, P):
    """The object under the flash: each channel pushed on its own and rolled off into white, so
    the warm wood clips red first and goes cream to orange as it falls off, the paper blows out,
    and the darks drop."""
    x = np.clip((a - P['black']) / (1 - P['black']), 0, None) * P['gain'] \
        * np.array([1.0, P['warm_g'], P['warm_b']], np.float32)
    k = P['knee']
    over = x > k
    x = np.where(over, k + (1 - k) * (1 - np.exp(-(x - k) / (1 - k))), x)
    L = lum(x)
    mid = np.clip(4 * L * (1 - L), 0, 1)[..., None]
    x = L[..., None] + (x - L[..., None]) * (1 + (P['sat'] - 1) * mid)
    # flash whites: the blown parts a hair warm-green, as on the reference's skin
    hi = np.clip((L - 0.8) / 0.2, 0, 1)[..., None]
    x = x * (1 - hi) + hi * np.minimum(x, 1) * np.array([1.0, 1.0, 0.955], np.float32)
    return np.clip(x, 0, 1)


def backdrop(a, M, P):
    """The backdrop relit by the flash: its own light evened out (its luminance over a wide,
    masked blur of itself), its texture kept at --texture, laid on a falloff from a pool of
    light behind the object's top to near black at the corners, a little cool."""
    h, w, _ = a.shape
    L = lum(a)
    bgw = 1 - M
    r = max(w, h) * 0.05
    num = blur(np.clip(L * bgw, 0, 1), r)
    den = blur(bgw, r)
    illum = np.clip(num / np.maximum(den, 1e-3), 0.02, 1)
    tex = np.clip(L / illum, 0, 3) ** P['texture']
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    rr = ((xx - w * 0.52) / (w * 0.5)) ** 2 + ((yy - h * P['pool_y']) / (h * 0.42)) ** 2
    light = P['floor'] + P['pool'] * np.exp(-rr * 1.1)
    # and the far corners darker still
    rc = np.sqrt(((xx - w * 0.5) / (w * 0.5)) ** 2 + ((yy - h * 0.5) / (h * 0.5)) ** 2)
    light *= 1 - 0.45 * np.clip(rc - 0.8, 0, None)
    v = light * tex
    return np.clip(v[..., None] * np.array([0.96, 0.985, 1.04], np.float32), 0, 1)


def glow(a, P):
    """Bloom and halation from the blown whites, as grade.py's 5 and 5b."""
    h, w, _ = a.shape
    m = max(w, h)
    L = lum(a)
    bright = np.clip((L - 0.82) / 0.18, 0, 1)
    if P['halation'] > 0:
        near = blur(bright, m * 0.005) * 0.6 + blur(bright, m * 0.014) * 0.4
        a = a + (P['halation'] * near * (1 - L) ** 1.5)[..., None] * np.array([1.0, 0.45, 0.16], np.float32)
    if P['bloom'] > 0:
        wide = blur(bright, m * 0.012) * 0.45 + blur(bright, m * 0.035) * 0.35 + blur(bright, m * 0.08) * 0.2
        add = np.clip(P['bloom'] * wide[..., None] * np.array([1.0, 0.97, 0.9], np.float32), 0, 1)
        a = 1 - (1 - np.clip(a, 0, 1)) * (1 - add)
    return a


def fringe(a, px):
    """grade.py's color fringing toward the corners: red out, blue in."""
    if px <= 0:
        return a
    h, w, _ = a.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    cx, cy = w * 0.5, h * 0.48

    def shift(ch, d):
        k = d / (max(w, h) * 0.5)
        sx = np.clip(cx + (xx - cx) / (1 + k), 0, w - 1)
        sy = np.clip(cy + (yy - cy) / (1 + k), 0, h - 1)
        x0, y0 = np.floor(sx).astype(int), np.floor(sy).astype(int)
        x1, y1 = np.minimum(x0 + 1, w - 1), np.minimum(y0 + 1, h - 1)
        fx, fy = sx - x0, sy - y0
        top = ch[y0, x0] * (1 - fx) + ch[y0, x1] * fx
        bot = ch[y1, x0] * (1 - fx) + ch[y1, x1] * fx
        return top * (1 - fy) + bot * fy
    return np.stack([shift(a[..., 0], px), a[..., 1], shift(a[..., 2], -px * 0.5)], -1)


def flash(img, P, seed=7, mask_out=None):
    M = model_mask(img)
    if mask_out:
        Image.fromarray((M * 255).astype(np.uint8)).save(mask_out)
    if P['soften'] > 0:
        img = img.filter(ImageFilter.GaussianBlur(P['soften']))
    a = np.asarray(img).astype(np.float32) / 255
    L = lum(a)
    M2 = np.maximum(M, np.clip((L - 0.45) / 0.15, 0, 1))
    # inside the mask, dark gray pixels are the backdrop seen through the object (between roof
    # slats, past a post): they take the backdrop's grade; dark warm ones are wood in shade
    chroma = a[..., 0] - a[..., 2]
    seen = (1 - np.clip((L - 0.22) / 0.18, 0, 1)) * (1 - np.clip((chroma - 0.04) / 0.06, 0, 1))
    M2 = (M2 * (1 - seen))[..., None]
    bg = backdrop(a, M, P)
    if P['shadow'] > 0:
        h, w = M.shape
        dx, dy = round(P['shadow_dx'] * w), round(P['shadow_dy'] * w)
        ys = np.arange(h, dtype=np.float32)[:, None] / h
        src = M * np.clip((P['shadow_top'] - ys) / 0.08, 0, 1)
        S = np.zeros_like(M)
        S[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = \
            src[max(0, -dy):h - max(0, dy), max(0, -dx):w - max(0, dx)]
        S = blur(S, w * P['shadow_soft'])
        bg = bg * (1 - P['shadow'] * S)[..., None]
    obj = push(a, P)
    if P['detail_fine'] > 0 or P['detail_mid'] > 0:
        # the darkening warm, as flash light falls off on wood and paper: red least, blue most
        dw = P['detail_warm']
        f = detail(a, P)[..., None] ** np.array([1 - dw, 1.0, 1 + dw], np.float32)
        obj = np.clip(obj * f, 0, 1)
    out = M2 * obj + (1 - M2) * bg
    out = glow(out, P)
    out = fringe(np.clip(out, 0, 1), P['fringe'])
    return grade.to_image(grade.grain(out, P, seed))


if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    rest = [x for x in sys.argv[3:] if not x.startswith('--mask=')]
    mask = next((x.split('=', 1)[1] for x in sys.argv[3:] if x.startswith('--mask=')), None)
    P, seed = grade.parse(rest, DEFAULTS)
    im = flash(Image.open(src).convert('RGB'), P, seed, mask)
    if out.lower().endswith('.webp'):
        im.save(out, quality=90, method=6)
    else:
        im.save(out, quality=90, subsampling=0, optimize=True, progressive=True)
    print(out)
