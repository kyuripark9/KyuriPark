"""Lay a fine grain over an image and nothing else: no tone, color or light change. grade.py's
grain (step 8: clumped, strongest in the mids, a little color in it), lighter, and spread more
evenly over the lights and darks.

    python3 tools/archive-grade/grain.py SRC OUT [--grain=0.03] [--grain_ends=0.6] [--seed=N]

Archive 009 (Lulu Walk's orange phone on the ground by a dog's paws), since 2026-11-30, the
user's ask ("이 이미지에 약간의 그레인 추가", with a screenshot of the cell), from its file,
~/Documents/Portfolio/Archive/New archive/Luluwalk/009.webp (kept as it was):

    python3 tools/archive-grade/grain.py ".../Luluwalk/009.webp" assets/images/archive/009.webp
    sips -s format jpeg -Z 800 assets/images/archive/009.webp --out assets/images/archive/009-small.jpg

Needs numpy and Pillow, as grade.py.
"""
import os
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grade  # noqa: E402

DEFAULTS = dict(grain=0.03, grain_ends=0.6)


if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    P, seed = grade.parse(sys.argv[3:], DEFAULTS)
    a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32) / 255
    im = grade.to_image(grade.grain(a, P, seed))
    if out.lower().endswith('.webp'):
        im.save(out, quality=90, method=6)
    else:
        im.save(out, quality=92, subsampling=0, optimize=True, progressive=True)
    print(out)
