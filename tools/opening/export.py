"""The opening's files for the site, from the folder plates.py, extend.py and lights.py wrote into:

    assets/images/opening/city.webp   the city, 16:9, 3016 x 1696 (two thirds of the canvas), part
                                      of each light's light and the specks in its night taken out
    assets/images/opening/bean.webp   the Bean the same way
    assets/images/opening/city-lights.webp, bean-lights.webp
                                      what was taken out, brighter, on black (intro.js lays it back
                                      over the print through moving soft spots: the lights
                                      twinkle), two thirds of that size
    assets/images/opening/city-flare.webp, -flare2, bean-flare.webp, -flare2
                                      the brightest lights as glows, in two halves, to flash
    assets/images/opening/city-k.webp, city-r.webp
                                      the city print's own K and R, their light on black, each
                                      in its own shape (plates.py), as the print has them
    assets/images/opening/city-whip.webp, bean-whip.webp
                                      each as a fast pan blurs it, sideways only, in light (so the
                                      lights streak brighter than they'd average), carried out 30%
                                      past both sides so it can slide without an edge showing;
                                      half size, it's a blur

    python3 tools/opening/export.py <folder>
"""
import sys
import numpy as np
from PIL import Image

S = sys.argv[1]
OUT = "assets/images/opening"
W, H = 3016, 1696


def whip(img):
    im = img.resize((W // 2, H // 2), Image.LANCZOS)
    a = (np.asarray(im, np.float32) / 255) ** 2.2
    pad = int(a.shape[1] * 0.3)
    a = np.pad(a, ((0, 0), (pad, pad), (0, 0)), mode="edge")
    n = 211  # the pan's length, px at half size (about a seventh of the window)
    c = np.cumsum(np.pad(a, ((0, 0), (n // 2 + 1, n // 2), (0, 0)), mode="edge"), axis=1)
    b = (c[:, n:] - c[:, :-n]) / n
    b = np.clip(b * 1.7, 0, 1) ** (1 / 2.2)
    return Image.fromarray((b * 255).round().astype(np.uint8))


city = Image.open(f"{S}/city-wide.png").convert("RGB")      # whole, for its whip
whole = Image.open(f"{S}/bean-wide.png").convert("RGB")     # whole, for its whip
for name in ("city", "bean"):
    Image.open(f"{S}/{name}-base.png").convert("RGB").resize((W, H), Image.LANCZOS).save(
        f"{OUT}/{name}.webp", quality=72, method=6)
    Image.open(f"{S}/{name}-lights.png").convert("RGB").resize(
        (W * 2 // 3, H * 2 // 3), Image.LANCZOS).save(f"{OUT}/{name}-lights.webp", quality=60, method=6)
    for f in ("flare", "flare2"):
        Image.open(f"{S}/{name}-{f}.png").convert("RGB").save(f"{OUT}/{name}-{f}.webp", quality=60, method=6)
for name in ("k", "r"):
    Image.open(f"{S}/city-{name}.png").convert("RGB").save(f"{OUT}/city-{name}.webp", quality=78, method=6)
whip(city).save(f"{OUT}/city-whip.webp", quality=60, method=6)
whip(whole).save(f"{OUT}/bean-whip.webp", quality=60, method=6)
