"""Light Life's cover (2026-12-23): the lamp from the front, moving as on its Work tile (hero.py's loop and
shapes), larger, in hero.py's sky: the same light blue and its white clouds, a little softer (the user's
asks: "정면의 에니메이션이 들어간 이미지가 나아", then, of an even deeper blue tried here, "하늘색 하늘배경이 더
이뻣어. 톤만 조정하면 될거같아"). The words over it are black, so the clouds can stay white.

    LAMP_AVI=<the user's linked_1.252.avi> python3 tools/light-life/front.py [--still]

Writes assets/images/light-life/front.mp4 + .jpg (3200 x 1800) and front-tall.mp4 + .jpg (1170 x 2532, a phone's)."""
import os
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path[:0] = [HERE, os.path.join(ROOT, "tools", "tile-stage")]
import lamp  # noqa: E402
import vector  # noqa: E402

OUT = os.path.join(ROOT, "assets", "images", "light-life", "front")
# w, h, the lamp's scale, its foot's height, the part of the photo's width shown
SIZES = {"": (3200, 1800, 1.58, .755, (0, 1)), "-tall": (1170, 2532, 1.52, .60, (.36, .72))}
SKY = [(0, (116, 170, 226)), (1, (206, 229, 244))]
# said in the file, so every browser shows the sky the header's own blue
BT709 = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"]
CLOUD = (250, 250, 247)


def sky(w, h, part):
    im = Image.open(os.path.join(HERE, "hero-sky.jpg")).convert("RGB")
    im = im.crop((int(im.width * part[0]), 0, int(im.width * part[1]), im.height)).resize((w, h), Image.LANCZOS)
    # lamp.tint_sky's, with a softer edge to the clouds
    l = nd.gaussian_filter(np.asarray(im).astype(np.float32).mean(2), h / 900)
    lo, hi = np.percentile(l, 20), np.percentile(l, 94)
    m = (np.clip((l - lo) / (hi - lo), 0, 1) ** 1.6)[..., None] * .92
    v = np.linspace(0, 1, h, dtype=np.float32) ** .85
    g = np.stack([np.interp(v, [p for p, _ in SKY], [c[i] for _, c in SKY]) for i in range(3)], 1)
    return g[:, None, :].astype(np.float32) * (1 - m) + np.array(CLOUD, np.float32) * m


def draw(job):
    frames, tmp, size, todo = job
    w, h, s, foot, part = SIZES[size]
    bg, L = sky(w, h, part), vector.Lamp(frames)
    x, y = w / 2 - (750 - lamp.BX) * s, foot * h - (741 - lamp.BY) * s
    for n, fall in todo:
        o = vector.scene(L, n, bg, s, x, y, s / lamp.S0, fall)
        o = o + np.random.default_rng(2 * n + fall).uniform(-.5, .5, o.shape)
        Image.fromarray(o.clip(0, 255).astype(np.uint8)).save(os.path.join(tmp, f"t{size}{n:04d}{'d' * fall}.png"), compress_level=1)


def main():
    ff, tmp = lamp.find_ffmpeg(), tempfile.mkdtemp(prefix="light-life-front-")
    try:
        frames = os.path.join(tmp, "frames")
        os.makedirs(frames)
        subprocess.run([ff, "-loglevel", "error", "-i", lamp.AVI, os.path.join(frames, "%04d.png")], check=True)
        shots = vector.shots(lamp.SEQ)
        todo = [shots[0]] if "--still" in sys.argv else sorted(set(shots))
        n = 1 if len(todo) == 1 else 4
        with ProcessPoolExecutor(2 * n) as pool:
            list(pool.map(draw, [(frames, tmp, size, todo[i::n]) for size in SIZES for i in range(n)]))
        for size in SIZES:
            first = os.path.join(tmp, f"t{size}{shots[0][0]:04d}{'d' * shots[0][1]}.png")
            Image.open(first).save(OUT + size + ".jpg", quality=90, optimize=True, progressive=True)
            if len(todo) == 1:
                continue
            loop = os.path.join(tmp, "loop" + size)
            os.makedirs(loop)
            for i, (k, fall) in enumerate(shots):
                os.link(os.path.join(tmp, f"t{size}{k:04d}{'d' * fall}.png"), os.path.join(loop, f"{i:04d}.png"))
            subprocess.run([ff, "-loglevel", "error", "-y", "-framerate", "30", "-i", os.path.join(loop, "%04d.png"),
                            "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-pix_fmt", "yuv420p", *BT709, "-movflags",
                            "+faststart", "-an", OUT + size + ".mp4"], check=True)
            print(OUT + size + ".mp4", os.path.getsize(OUT + size + ".mp4") // 1024, "KB")
    finally:
        shutil.rmtree(tmp)


if __name__ == "__main__":
    main()
