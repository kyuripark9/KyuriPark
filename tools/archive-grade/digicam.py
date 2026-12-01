"""Grade a photo as if taken on an old (mid-2000s) CCD point-and-shoot: a small sensor's
softness under a hard in-camera sharpening (thin halos at edges), a steep curve whose lights
clip flat as a sensor's do (no film roll-off) and whose darks go deep, punchy in-camera color,
a cool cast in the shadows, digital noise (fine, with blotchy color, mostly in the darks), a
little lens falloff and the camera's JPEG.

    python3 tools/archive-grade/digicam.py SRC OUT [--name=value ...] [--seed=N]

Archive 006 (the pastel sheet on the sidewalk in the fence's shadow), since 2026-11-30, the
user's ask ("이 이미지를 좀 더 빈티지 디지털 카메라로 촬영한 것처럼 대비감을 줘"), made from its
file as it was, kept in ~/Documents/Portfolio/Archive/New archive/Sketch/006.webp (1536 x 2048).
A first grade (res .6, exposure 1.06, black .03, contrast 4, sat 1.18, cool .05, sharpen .9,
noise .022, vignette .12, JPEG 78) was a little strong for the user ("효과를 살짝 줄여줘"): now
each step about a quarter lighter. Then ("채도는 조금 낮추고 하이라이트는 더해줘") saturation
down a little (1.12 to 1.04) and the lights pushed on toward white (--lights, step 2b, the same
lift on all three channels, so the pastels on the lit paper keep their color), the darks left
as they were. Then ("이 이미지 대비감을 준 효과 줄여줘. 대신 좀 더 부드럽게") less contrast and
softer: the curve 3 to 1.6, no black point (.02 to 0), exposure 1.04 to 1.03, the lights' push
.4 to .2 (about 2% of the frame clipped, from 8.5%), the sharpening .65 to .25 (its halos and the
concrete's grit gentler), the noise .017 to .013, falloff .09 to .06, JPEG 82 to 88. The values
used are its DEFAULTS:

    python3 tools/archive-grade/digicam.py ".../Sketch/006.webp" assets/images/archive/006.webp
    sips -s format jpeg -Z 800 assets/images/archive/006.webp --out assets/images/archive/006-small.jpg

Uses grade.py's parse, lum, blur and s-curve. Needs numpy and Pillow.
"""
import io
import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from grade import parse, lum, blur, s_curve, to_image  # noqa: E402

DEFAULTS = dict(
    res=0.7,                      # 1. the sensor: down to this share of the size and back up
    exposure=1.03,                # 2. a touch bright
    black=0.0,                    # 2. levels: the black point
    contrast=1.6, pivot=0.48,     # 2. the S-curve
    lights=0.2,                   # 2b. the lights pushed on toward white (0 = none)
    sat=1.04,                     # 3. in-camera color
    cool=0.035,                   # 3. cyan-blue in the shadows (0 = none)
    warm=0.015,                   # 3. a little warmth in the lights
    sharpen=0.25, sharpen_r=1.4,  # 4. in-camera sharpening, its halos
    noise=0.013,                  # 5. digital noise (luma), strongest in the darks
    chroma=0.5,                   # 5. its color blotches, against the luma's 1
    vignette=0.06,                # 6. lens falloff
    jpeg=88,                      # 7. the camera's JPEG (0 = none)
)


def digicam(img, P, seed=7):
    img = img.convert('RGB')
    w, h = img.size

    # 1. A small sensor: fewer pixels, scaled back up.
    if P['res'] < 1:
        small = img.resize((round(w * P['res']), round(h * P['res'])), Image.LANCZOS)
        img = small.resize((w, h), Image.BICUBIC)
    a = np.asarray(img).astype(np.float32) / 255

    # 2. Tone: exposure, black point, a steep S-curve, the lights clipped hard.
    a = a * P['exposure']
    a = (a - P['black']) / (1 - P['black'])
    a = np.clip(a, 0, 1)
    a = s_curve(a, P['contrast'], P['pivot'])
    # 2b. The lights pushed on toward white (the darks and mids left), then clipped.
    if P['lights'] > 0:
        L = lum(a)[..., None]
        t = np.clip((L - 0.45) / 0.5, 0, 1)
        # the same lift on all three channels, so a pastel on lit paper keeps its color
        a = np.clip(a + P['lights'] * t * t * (3 - 2 * t) * (1 - L) * 1.6, 0, 1)

    # 3. Color: saturation, cool shadows, warm lights.
    L = lum(a)[..., None]
    a = L + (a - L) * P['sat']
    sh = np.clip(1 - L * 2.2, 0, 1)            # the darks
    hi = np.clip((L - 0.55) / 0.45, 0, 1)      # the lights
    a = a + P['cool'] * sh * np.array([-0.6, 0.05, 0.55], np.float32)
    a = a + P['warm'] * hi * np.array([0.5, 0.15, -0.5], np.float32)
    a = np.clip(a, 0, 1)

    # 4. In-camera sharpening: an unsharp mask on the light only, so its halos are gray.
    L = lum(a)
    Lb = blur(np.repeat(L[..., None], 3, -1), P['sharpen_r'])[..., 0]
    a = a + (P['sharpen'] * (L - Lb))[..., None]

    # 5. Digital noise: fine luma, blotchy color, mostly in the darks.
    rng = np.random.default_rng(seed)
    Lc = np.clip(lum(a), 0, 1)
    amt = P['noise'] * (0.35 + 0.65 * (1 - Lc) ** 1.5)
    n = rng.standard_normal((h, w)).astype(np.float32)
    nc = rng.standard_normal((h, w, 3)).astype(np.float32)
    nc = np.stack([(blur(np.repeat((nc[..., i] * 0.12 + 0.5)[..., None], 3, -1), 1.6)[..., 0]
                    - 0.5) / 0.12 for i in range(3)], -1)
    nc -= nc.mean(-1, keepdims=True)            # color only, no light
    nc *= 1 / max(float(nc.std()), 1e-6)
    a = a + amt[..., None] * (n[..., None] + P['chroma'] * nc)

    # 6. Lens falloff.
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2) / np.sqrt(2)
    a = a * (1 - P['vignette'] * r[..., None] ** 2)

    out = to_image(a)

    # 7. The camera's JPEG.
    if P['jpeg'] > 0:
        buf = io.BytesIO()
        out.save(buf, 'JPEG', quality=int(P['jpeg']), subsampling=2)
        buf.seek(0)
        out = Image.open(buf).convert('RGB')
    return out


if __name__ == '__main__':
    src, dst, *rest = sys.argv[1:]
    P, seed = parse(rest, DEFAULTS)
    out = digicam(Image.open(src), P, seed)
    if dst.lower().endswith('.webp'):
        out.save(dst, 'WEBP', quality=90, method=6)
    else:
        out.save(dst, quality=92, subsampling=0)
