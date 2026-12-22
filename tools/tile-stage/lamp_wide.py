"""Light Life's Work tile, wide, for a cell half the window across (2026-12-21, the user's ask: in
a 1.08 crop of the tall tile the turned head came to the cell's top edge).

    LAMP_AVI=... python3 tools/tile-stage/lamp_wide.py            # light-life/stage-wide.jpg + .mp4
    LAMP_AVI=... python3 tools/tile-stage/lamp_wide.py --still    # the lit still and the turned head

lamp.py's scene and loop as they are, in a 2160 x 2000 frame (TypeLab's stage-desktop's), the lamp
at twice the render: the head turned up most stands as far from the top as the base's foot from the
bottom. The sky is the tile's, cut to the frame. Drawn by several processes at once.
"""
import multiprocessing
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path[:0] = [HERE, os.path.join(ROOT, "tools", "light-life")]
import lamp  # noqa: E402
import vector  # noqa: E402

W, H = 2160, 2000
S = 2.0
X = W / 2 - (750 - lamp.BX) * S
Y = 250
SKY_TOP = 850        # of the sky at the frame's width, 3000 tall
WORKERS = 5
OUT = os.path.join(ROOT, "assets", "images", "light-life", "stage-wide")
L = SKY = TMP = None  # (set before the workers are forked)


def draw(shot):
    n, fall = shot
    o = vector.scene(L, n, SKY, S, X, Y, S / lamp.S0, fall)
    o = o + np.random.default_rng(2 * n + fall).uniform(-.5, .5, o.shape)
    Image.fromarray(o.clip(0, 255).astype(np.uint8)).save(name(shot), compress_level=1)


def name(shot):
    return os.path.join(TMP, f"t{shot[0]:04d}{'d' * shot[1]}.png")


def main():
    global L, SKY, TMP
    ff = lamp.find_ffmpeg()
    with tempfile.TemporaryDirectory(prefix="lamp-wide-") as TMP:
        frames, loop = os.path.join(TMP, "frames"), os.path.join(TMP, "loop")
        os.makedirs(frames)
        os.makedirs(loop)
        subprocess.run([ff, "-loglevel", "error", "-i", lamp.AVI, os.path.join(frames, "%04d.png")], check=True)
        sky = lamp.tint_sky(Image.open(lamp.SKY).convert("RGB"), lamp.SKY_TIME)
        sky = sky.resize((W, round(W * 25 / 18)), Image.LANCZOS).crop((0, SKY_TOP, W, SKY_TOP + H))
        SKY = np.asarray(sky).astype(np.float32)
        L = vector.Lamp(frames)
        shots = vector.shots(lamp.SEQ)
        if "--still" in sys.argv:
            for shot, out in ((shots[0], "still"), ((1, False), "turned")):
                draw(shot)
                Image.open(name(shot)).save(os.path.join(os.environ.get("OUT_DIR", "."), f"wide-{out}.jpg"), quality=88)
            return
        with multiprocessing.get_context("fork").Pool(WORKERS) as pool:
            pool.map(draw, sorted(set(shots)), chunksize=2)
        for i, shot in enumerate(shots):
            os.link(name(shot), os.path.join(loop, f"{i:04d}.png"))
        Image.open(name(shots[0])).save(OUT + ".jpg", quality=88, optimize=True, progressive=True)
        subprocess.run([ff, "-loglevel", "error", "-y", "-framerate", "30", "-i", os.path.join(loop, "%04d.png"),
                        "-c:v", "libx264", "-preset", "slow", "-crf", "19", "-pix_fmt", "yuv420p",
                        "-movflags", "+faststart", "-an", OUT + ".mp4"], check=True)
        print(OUT + ".jpg", OUT + ".mp4")


if __name__ == "__main__":
    main()
