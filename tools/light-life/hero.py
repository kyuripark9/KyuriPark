"""Light Life's page's first screen: its Work tile's lamp in the sky, wide (2026-12-14, the
user's ask: "첫 히어로 페이지는 썸네일 에니메이션과 같은 이미지로 통일해줘").

    python3 tools/light-life/hero.py              # assets/images/light-life/sky.mp4 + sky.jpg
    python3 tools/light-life/hero.py --still      # the still alone, to look at

The tile's own scene and loop (tools/tile-stage/lamp.py: the 2024 render keyed off its studio,
its floor's shadow and light on the sky, the same 180 frames: lit; its light going out; the
head turned up and set back down; the base's flash; its color coming in; lit), in a 2400 x 1350
frame. The lamp at the render's own size (s = 1, 633px tall; the tile enlarges it 1.74 times),
centered, its base's foot at 68% of the height: the page cuts the frame to its window (1.7 to 1.9
across on a laptop, 0.5 on a phone, centered) and the title's paper covers its last 14-17%.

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

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, "tools", "tile-stage"))
import lamp  # noqa: E402

W, H = 2400, 1350
S = 1.0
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
        base_pill = lamp.pill(frames)
        print("keying and staging, ", end="", flush=True)
        todo = [lamp.SEQ[0]] if still_only else sorted(set(lamp.SEQ))
        for n in todo:
            alpha, a = lamp.key(lamp.load(frames, n), base_pill)
            frame = lamp.place(a, alpha, sky, W, H, S, X, Y)
            frame.save(os.path.join(tmp, f"t{n:04d}.png"))
            if n == lamp.SEQ[0]:
                frame.save(OUT + ".jpg", quality=90, optimize=True, progressive=True)
        if still_only:
            print(OUT + ".jpg")
            return
        for i, n in enumerate(lamp.SEQ):
            shutil.copy(os.path.join(tmp, f"t{n:04d}.png"), os.path.join(loop, f"{i:04d}.png"))
        print("encoding.")
        subprocess.run([ff, "-loglevel", "error", "-y", "-framerate", "30",
                        "-i", os.path.join(loop, "%04d.png"), "-c:v", "libx264", "-preset", "slow",
                        "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an",
                        OUT + ".mp4"], check=True)
        print(OUT + ".jpg", OUT + ".mp4")
    finally:
        shutil.rmtree(tmp)


if __name__ == "__main__":
    main()
