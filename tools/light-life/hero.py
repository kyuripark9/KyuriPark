"""Light Life's page's first screen: its Work tile's lamp in the sky, wide (2026-12-14, the
user's ask: "첫 히어로 페이지는 썸네일 에니메이션과 같은 이미지로 통일해줘").

    python3 tools/light-life/hero.py              # assets/images/light-life/sky.mp4 + sky.jpg
    python3 tools/light-life/hero.py --still      # the still alone, to look at

The tile's own scene and loop (tools/tile-stage/lamp.py: the 2024 render, its floor's shadow
and light on the sky, the same 180 frames: lit; its light going out; the head turned up and set
back down; the base's flash; its color coming in; lit), in a 3200 x 1800 frame (2400 x 1350 until
later that day). The lamp a third larger than the render (s = 4/3, 844px tall; the tile enlarges
it 1.74 times), centered, its base's foot at 68% of the height: the page cuts the frame to its
window (1.7 to 1.9 across on a laptop, 0.5 on a phone, centered) and the title's paper covers its
last 14-17%.

The lamp drawn as shapes (vector.py here, since later on 2026-12-14, the user's ask: "제품
이미지의 퀄리티가 떨어져. 이 이미지처럼 벡터화로"), not the render's pixels enlarged: its edges
sharp at the frame's size, a laptop's screen's pixel for each of the frame's, the floor's shadow
without rings; the frame dithered by half a level so the sky's gradients do not band, the video
at -crf 17.

Sky: hero-sky.jpg here, from the same photo as the tile's ("Cloudy Sky (Via Andrea Costa) in
2024.01.jpg" by CAPTAIN RAJU, Wikimedia Commons, CC0, no credit needed), cut wide from its
clouds left of the streetlight and above the roofs (x 220 to 4300, y 1500 to 3795 of 5792 x
4344, its white bank at the foot) and set to 2400 x 1350, then made the tile's day (SKY_TIME).
"""
import os
import shutil
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(ROOT, "tools", "tile-stage"))
import lamp  # noqa: E402
import vector  # noqa: E402

W, H = 3200, 1800
S = W / 2400
X = W / 2 - (750 - lamp.BX) * S          # the lamp's middle (x 750 in the render) centered
Y = 0.68 * H - (741 - lamp.BY) * S       # its base's foot (y 741) at 68% of the height
OUT = os.path.join(ROOT, "assets", "images", "light-life", "sky")


def main():
    still_only = "--still" in sys.argv[1:]
    ff = lamp.find_ffmpeg()
    tmp = tempfile.mkdtemp(prefix="light-life-hero-")
    try:
        frames, loop = os.path.join(tmp, "frames"), os.path.join(tmp, "loop")
        os.makedirs(frames)
        os.makedirs(loop)
        print("reading the render, ", end="", flush=True)
        subprocess.run([ff, "-loglevel", "error", "-i", lamp.AVI,
                        os.path.join(frames, "%04d.png")], check=True)
        sky = Image.open(os.path.join(HERE, "hero-sky.jpg")).convert("RGB")
        if lamp.SKY_TIME:
            sky = lamp.tint_sky(sky, lamp.SKY_TIME)
        sky = np.asarray(sky.resize((W, H), Image.LANCZOS)).astype(np.float32)
        print("fitting the shapes, ", end="", flush=True)
        L = vector.Lamp(frames)
        print("drawing, ", end="", flush=True)
        shots = vector.shots(lamp.SEQ)
        todo = [shots[0]] if still_only else sorted(set(shots))
        for n, fall in todo:
            o = vector.scene(L, n, sky, S, X, Y, S / lamp.S0, fall)
            o = o + np.random.default_rng(2 * n + fall).uniform(-.5, .5, o.shape)
            frame = Image.fromarray(o.clip(0, 255).astype(np.uint8))
            frame.save(os.path.join(tmp, f"t{n:04d}{'d' * fall}.png"))
            if (n, fall) == shots[0]:
                frame.save(OUT + ".jpg", quality=90, optimize=True, progressive=True)
        if still_only:
            print(OUT + ".jpg")
            return
        for i, (n, fall) in enumerate(shots):
            shutil.copy(os.path.join(tmp, f"t{n:04d}{'d' * fall}.png"), os.path.join(loop, f"{i:04d}.png"))
        print("encoding.")
        subprocess.run([ff, "-loglevel", "error", "-y", "-framerate", "30",
                        "-i", os.path.join(loop, "%04d.png"), "-c:v", "libx264", "-preset", "slow",
                        "-crf", "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an",
                        OUT + ".mp4"], check=True)
        print(OUT + ".jpg", OUT + ".mp4")
    finally:
        shutil.rmtree(tmp)


if __name__ == "__main__":
    main()
