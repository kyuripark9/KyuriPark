"""The Editorial page's quiet stills: each of its three posters alone on black, as a rest between
their loops (2026-12-11, the user's asks: the loops filled the page edge to edge and felt busy,
"애니메이션이 없는 포스터 ... 빈벽 위에 ... 연출을 한 정적인 이미지를 하나 추가를 해서 좀 더
숨통이 트이게"; of a first still with all three side by side on a wall, "한 이미지당 하나의
포스터로"; of the poster at 34% of the frame's width, "포스터가 너무 작아", then at 52%, "좀만
더 크게"; and of the Work tile's concrete wall behind it, "배경을 벽 돌로 하지 말고 그냥
블랙으로").

    python3 tools/editorial/stills.py              # assets/images/pieces/editorial-{1,2,3}-still.jpg
    python3 tools/editorial/stills.py --out DIR    # somewhere else, to compare
    python3 tools/editorial/stills.py --size 0.5   # a poster's width, of the frame's, to try

Each poster at the same size and place in each still (SIZE of the frame's width, its middle at
MID_Y, square to the frame), in its own colors, its paper a hair uneven (broad, faint waves) and
a faint grain, on pure black. Stills, 1440 x 2000, a cell's 18:25, no loop.
Needs numpy, Pillow and scipy, and the posters' print files (tools/tile-stage/posters.py's
POSTER_DIR and POSTERS).
"""
import math
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, "tools", "tile-stage"))
import posters as P  # noqa: E402

OUT_DIR = os.path.join(ROOT, "assets/images/pieces")
STILLS = {"jeoldo": "editorial-1-still.jpg",        # the gallery's editorial-1, -2, -3
          "regine": "editorial-2-still.jpg",
          "jerk-yellow": "editorial-3-still.jpg"}
W, H = 1440, 2000
SIZE = 0.75         # a poster's width, of the frame's (0.57, then 0.78: "이미지 더 꽉차게 키워줘", then "아주 조금만 줄여줘"); height √2 of it
MID_Y = 0.5         # its middle's height, of the frame's: the middle
WAVE = 0.008        # the paper's faint unevenness


def load(name, pw, ph):
    src = Image.open(os.path.join(P.POSTER_DIR, P.POSTERS[name]))
    src.draft("RGB", (pw * 2, ph * 2))
    img = src.convert("RGB").resize((pw, ph), Image.LANCZOS)
    return np.asarray(img, np.float32) / 255


def still(poster, shot):
    """The poster, square in the frame, on black."""
    ph, pw = poster.shape[:2]
    x0, y0 = round((W - pw) / 2), round(H * MID_Y - ph / 2)
    v, u = np.mgrid[0:ph, 0:pw].astype(np.float32)
    phase = 1.7 * shot + 0.4
    shade = 1 + WAVE * (np.sin(2 * np.pi * 1.3 * u / pw + phase)
                        + 0.6 * np.sin(2 * np.pi * 0.9 * v / ph + 2 * phase))
    rng = np.random.default_rng(2000 + shot)
    grain = nd.gaussian_filter(rng.normal(0, 0.006, (ph, pw)), 0.5)
    paper = np.clip(poster * shade[..., None] + grain[..., None], 0, 1)
    img = np.zeros((H, W, 3), np.float32)
    img[y0:y0 + ph, x0:x0 + pw] = paper
    return Image.fromarray((img * 255 + 0.5).astype(np.uint8))


def main():
    args = sys.argv[1:]
    out_dir = os.path.abspath(args[args.index("--out") + 1]) if "--out" in args else OUT_DIR
    size = float(args[args.index("--size") + 1]) if "--size" in args else SIZE
    os.makedirs(out_dir, exist_ok=True)
    pw = round(W * size)
    ph = round(pw * math.sqrt(2))
    for shot, (name, file) in enumerate(STILLS.items()):
        out = os.path.join(out_dir, file)
        still(load(name, pw, ph), shot).save(out, quality=90)
        print("wrote", out)


if __name__ == "__main__":
    main()
