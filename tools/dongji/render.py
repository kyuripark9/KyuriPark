"""DONGJI — renders the posters to PNG with headless Chrome.

    python3 tools/dongji/render.py            # all four posters, 1600 x 2000 each, into out/
    python3 tools/dongji/render.py sheet     # also out/posters-sheet.jpg, the four side by side

posters.html stacks the four 800 x 1000 posters; Chrome draws the page at twice that,
and each poster is cut from it.
"""
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
OUT = HERE / "out"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
NAMES = ["00-gifts-for-the-longest-night", "01-kkotsin", "02-beoseon", "03-norigae"]


def shoot(page, width, height, scale=2):
    with tempfile.TemporaryDirectory() as tmp:
        png = Path(tmp) / "shot.png"
        subprocess.run([
            CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
            f"--force-device-scale-factor={scale}", f"--window-size={width},{height}",
            "--virtual-time-budget=4000", f"--screenshot={png}", page.as_uri(),
        ], check=True, capture_output=True)
        return Image.open(png).convert("RGB")


def main():
    OUT.mkdir(exist_ok=True)
    shot = shoot(HERE / "posters.html", 800, 1000 * len(NAMES))
    posters = []
    for i, name in enumerate(NAMES):
        p = shot.crop((0, i * 2000, 1600, (i + 1) * 2000))
        p.save(OUT / f"poster-{name}.png", optimize=True)
        p.save(OUT / f"poster-{name}.jpg", quality=92)
        posters.append(p)
        print("wrote", OUT / f"poster-{name}.png")
    if "sheet" in sys.argv[1:]:
        gap, h = 40, 1000
        small = [p.resize((800, 1000), Image.LANCZOS) for p in posters]
        sheet = Image.new("RGB", (gap + len(small) * (800 + gap), h + 2 * gap), (226, 221, 213))
        for i, p in enumerate(small):
            sheet.paste(p, (gap + i * (800 + gap), gap))
        sheet.save(OUT / "posters-sheet.jpg", quality=88)
        print("wrote", OUT / "posters-sheet.jpg")


if __name__ == "__main__":
    main()
