"""Light Life's page, told by its pictures: the lamp from the competition to the show, and the app from the
tablet to the phone (since 2026-12-14, the user's ask: "Type lab에 비해 비주얼 내용이 부족해. Typelab 만큼
비주얼을 넣어줘. 그리고 의미없는 반복되는 이미지 말고, 스토리가 이해되는 이미지 배치로").

    python3 tools/light-life/story.py [SOURCE]     (SOURCE: ~/Documents/Portfolio/Sejong/light life)

Writes, in assets/images/light-life, in the page's cells' shape, 4:5:

  lamp-2023.webp     the first lamp, for the 2023 competition (Image/LIGHTLIFE-01.jpg, 2480 x 2476, dated
                     July 2023): the round lamp before its sun, cut to 4:5 round the lamp, 1200 x 1500.

The cells take turns, light and black, as TypeLab's (the user's ask, later that day: "Type lab 처럼 검은
배경을 타일처럼 넣어주고, 검은 배경 이미지는 디지털 제품으로, 아닌 밝은 이미지는 제품이미지로"): the
lamp on light grounds (this, and images.py's lamp-lit / lamp-stacked), the app on black
(tools/tile-stage/tablet.py lightlife: the 2024 app on an iPad; phone.py lightlife: the 2026 app on a phone).
For an hour that day this also cut the wall lamp (Image/D-1.246.png, on the cells' paper), the 2024 tablet
photo (portfolio/11759768.png), the 2024 poster (Image/S_이미지e.png) and the show booth (Image/DP.264.jpg),
all off the page at the user's ask ("이 이미지들은 빼줘"): CUTS below keeps how.
"""
import os
import sys

from PIL import Image

Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "assets/images/light-life")
SOURCE = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser("~/Documents/Portfolio/Sejong/light life")


def cut(src, cx, out, size=(1200, 1500)):
    """The source cut to the cells' 4:5, its full height, centered on x = cx (in its own pixels)."""
    im = Image.open(src).convert("RGB")
    w = round(im.height * size[0] / size[1])
    x = min(max(0, round(cx - w / 2)), im.width - w)
    im.crop((x, 0, x + w, im.height)).resize(size, Image.LANCZOS).save(out, quality=88, method=6)


# (source, center x, file): the cuts made for that hour, kept to redo them (not written: off the page)
CUTS = [("Image/S_이미지e.png", 2985, "poster-2024.webp"), ("Image/DP.264.jpg", 1000, "booth-2024.webp"),
        ("portfolio/11759768.png", 1862, "tablet-2024.webp")]


def main():
    cut(os.path.join(SOURCE, "Image/LIGHTLIFE-01.jpg"), 1240, os.path.join(OUT, "lamp-2023.webp"))
    print("lamp-2023.webp")


if __name__ == "__main__":
    main()
