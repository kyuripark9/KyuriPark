"""Set an image's black point, gently: its brightness taken from BLACK (0 to 1) up to white, each
pixel's color scaled with its own brightness, so its hues and their saturation stay; no curve,
no grain, nothing else.

    python3 tools/archive-grade/levels.py SRC OUT BLACK

Archive 015, 2026-12-12: the user's own Midjourney image of ROTA Copter, soft and hazy, its
darkest parts (its blue frame's shadows) at about .09, where every other cell on the Archive goes
down to .03 or under: BLACK .055 takes them to about .04 (the darkest 1%), its whites as they were.
The analysis that asked for it ("다른 아카이브 이미지들과 안어울리는 이유", then "A") is in
crop.py's docstring.

Needs numpy and Pillow.
"""
import sys

import numpy as np
from PIL import Image

if __name__ == '__main__':
    src, dst, black = sys.argv[1], sys.argv[2], float(sys.argv[3])
    a = np.asarray(Image.open(src).convert('RGB'), np.float32) / 255
    L = a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722
    k = np.clip((L - black) / (1 - black), 0, 1) / np.maximum(L, 1e-4)
    out = np.clip(a * k[..., None], 0, 1)
    Image.fromarray((out * 255 + 0.5).astype(np.uint8)).save(
        dst, quality=92, subsampling=0, optimize=True, progressive=True)
    print(dst)
