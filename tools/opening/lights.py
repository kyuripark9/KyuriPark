"""The opening's prints with their lights as layers of their own, so the lights can twinkle, some
brighter, some dimmer, each on its own, the grain in the night glinting like stars, and the
brightest flash now and then (2026-12-11, the user's asks: the city at night "번쩍번쩍
반짝반짝"; the Bean's small lights "조금씩 개별적으로 약간 반짝이는 ... 빛이 줄어드는 부분";
the grain in the night "별빛이 약간 반짝이는 것 같은 느낌"; the light and highlights on the
Bean "번쩍번쩍").

From city-wide.png and bean-wide.png (extend.py), for each:
    <name>-base.png    the print with part of each light's light taken out (up to LIFT of it,
                       more the brighter it is than round it) and the grain's specks in the
                       dark taken out
    <name>-lights.png  what was taken out, on black, GAIN times as bright: intro.js lays it back
                       over the base in light, through a moving pattern of soft spots, so each
                       light comes and goes at its own time, on average as it was
    <name>-flare.png   the brightest lights blurred into glows, on black, quarter size, a few
    <name>-flare2.png  in each (which, at random), to flash at different times

    python3 tools/opening/lights.py <folder>
"""
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, grey_opening, zoom

S = sys.argv[1]
RNG = np.random.default_rng(8)
LIFT = 0.4      # how much of a light's light goes into the layer
GAIN = 2.5      # how much brighter the layer is: the spots it shows through average 1 / GAIN


def smooth(a, lo, hi):
    t = np.clip((a - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def split(name, src, bright=(0.72, 1.0)):
    img = np.asarray(Image.open(f"{S}/{src}").convert("RGB"), np.float32) / 255
    L = img.mean(2)
    # the grain's specks, where it's dark round them: what an opening (5 px) takes away
    opened = np.stack([grey_opening(img[..., c], size=(5, 5)) for c in range(3)], -1)
    dark = gaussian_filter(L, 12) < 0.14
    specks = np.where(dark[..., None], np.clip(img - opened, 0, None), 0)
    rest = img - specks
    # the lights: what's brighter than round it (a window, a dot; not a lit road), the more so
    # the more of it
    lr = rest.mean(2)
    lc = lr - gaussian_filter(lr, (6, 18))
    w = (smooth(lc, 0.03, 0.2) * smooth(lr, 0.16, 0.45))[..., None] * LIFT
    light = rest * w
    base = rest - light
    layer = np.clip((light + specks * 0.8) * GAIN, 0, 1)
    save(base, f"{name}-base")
    save(layer, f"{name}-lights")
    # the brightest (from bright[0] up, full at bright[1]), as glows, a few of them in each of
    # two sets at random (by patches about a light's size), the rest not flashing
    big = img * (smooth(L, *bright) * smooth(lc, 0.08, 0.3))[..., None]
    h4, w4 = big.shape[0] // 4 * 4, big.shape[1] // 4 * 4  # quarter size, each light kept (the
    q = big[:h4, :w4].reshape(h4 // 4, 4, w4 // 4, 4, 3).max((1, 3))  # brightest of each 4 x 4)
    glow = gaussian_filter(q, (4, 7, 0)) * 2.4 + gaussian_filter(q, (12, 20, 0)) * 1.6
    pick = RNG.random((q.shape[0] // 12 + 1, q.shape[1] // 12 + 1))
    def part(lo, hi):
        cells = ((pick >= lo) & (pick < hi)).astype(np.float32)
        m = zoom(cells, 12, order=0)[:q.shape[0], :q.shape[1]]
        return gaussian_filter(m, 3)[..., None]
    save(np.clip(glow * part(0, 0.3), 0, 1), f"{name}-flare")
    save(np.clip(glow * part(0.3, 0.6), 0, 1), f"{name}-flare2")
    print(name, "lights mean", round(float(layer.mean()), 4))


def save(a, name):
    Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8)).save(f"{S}/{name}.png")


split("city", "city-wide.png", bright=(0.4, 0.8))  # its lights are small and dim
split("bean", "bean-wide.png")
