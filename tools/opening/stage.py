"""The opening film's magpie (and persimmon) as dots for the page: Home's stage (2026-12-14 night).

The user's ask: "팝! 터지고나서 흰색화면으로 전환된 다음, 오프닝에 있던 까치가 흰 화면 위에서 똑같이
나는 걸로, 대신 유저가 흰 화면에서 마우스를 움직이면 까치가 그쪽 방향으로 살짝 당겨지는 느낌으로": the
same bird as the film's (spin.bird_cells: the 3D magpie set in dots on the film's 91 x 91 grid,
lit as the film lights it), its wingbeat in FRAMES phases of one beat (video.BEAT), and the
film's persimmon (video.kam_cells at rest), written for assets/js/home-stage.js to draw on the
white with the page's own dots.

    python3 tools/opening/stage.py      -> assets/images/opening/stage.json

Each frame a string, six characters a dot, read across: its row and column on the grid (two
base-36 digits each), its size (one, 0 to z: 0 to 1 of a whole dot) and its light (one, 0 to z:
the film's grey, 0 to 1). The persimmon the same, with its colour as six hex digits after each
dot's six: twice, drawn at SET and HELD of the film's size on the bird's grid ("persimmon",
"held"), so its dots are the bird's size. "pitch", "center" and "dot" place them as the film does at 1440 x 900 (spin.P, CX,
CY, flap.DOT), so the page can set the bird where the film had it.
"""
import json, os, sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import spin   # noqa: E402  (first: it finds flap, in tools/magpie-flight)
import flap   # noqa: E402
import video as V  # noqa: E402

FRAMES = 20
SET, HELD = 0.42, 0.22   # the persimmon's sizes on the page, set down and in hand, of the film's
OUT = os.path.join(spin.ROOT, "assets/images/opening/stage.json")
D36 = "0123456789abcdefghijklmnopqrstuvwxyz"


def b36(v, n):
    s = ""
    for _ in range(n):
        s = D36[v % 36] + s
        v //= 36
    return s


def q(v):
    return D36[max(0, min(35, round(float(v) * 35)))]


def encode(lv, rgb, colour=False):
    out = []
    for r, c in zip(*np.nonzero(lv > 0.02)):
        g = float(np.mean(rgb[r, c])) / 255
        s = b36(int(r), 2) + b36(int(c), 2) + q(min(1.0, lv[r, c])) + q(g)
        if colour:
            s += "".join(f"{int(max(0, min(255, round(float(x))))):02x}" for x in rgb[r, c])
        out.append(s)
    return "".join(out)


def main():
    frames = []
    for i in range(FRAMES):
        cov, rgb = spin.bird_cells(i / FRAMES)
        frames.append(encode(np.vectorize(flap.level)(cov), rgb))
    kam = {}
    for name, k in (("persimmon", SET), ("held", HELD)):   # drawn small on the bird's own grid:
        lv, rgb = V.kam_cells(0.0, scale=k)                # its dots the bird's size
        kam[name] = encode(lv, rgb, colour=True)
    data = {
        "n": spin.N, "pitch": spin.P, "center": [spin.CX, spin.CY], "frame": [spin.W, spin.H],
        "dot": flap.DOT, "beat": V.BEAT, "level": V.LEVEL,
        "frames": frames, "kam": [SET, HELD], **kam,
    }
    with open(OUT, "w") as f:
        json.dump(data, f, separators=(",", ":"))
    print(f"{os.path.relpath(OUT, spin.ROOT)}: {FRAMES} frames, {os.path.getsize(OUT) // 1024} KB")


if __name__ == "__main__":
    main()
