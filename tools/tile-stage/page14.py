"""The WAVE LENGTH font book's page 14 (printed 11, its grid's opener) as Editorial Collection's
book loop shows it (book.html, "swap"), since 2026-12-10, the user's ask, with the page cut from
the loop: "이 페이지는 [AMNVWXYZ] 이 글자 부분과 [A] 이 A 만 남기고 다른 글자들은 지운 후,
재배치해줘".

Only the alphabet line, AMNVWXYZ, and the A are kept, cut from the page's own print file, the
same pixels, not scaled. Gone: GRID A CONCEPT, the Korean lines under it, the upright GRID and
the page number. Both now stand on the A's left margin, where it stood, each on a line of the
grid drawn across the facing page (15), which runs into the gutter: the alphabet's top on its
top line (y 847), the A's foot on its baseline (y 2013), so the spread lines up across the fold.
The book's print files are left as they are.

    python3 tools/tile-stage/page14.py
    python3 tools/tile-stage/make.py editorial-book

Needs Pillow.
"""
import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.expanduser("~/Documents/Portfolio/Sejong/book/RGB font book/"
                         "19011868유영인 19011863 박규리_page-0014.jpg")
OUT = os.path.join(HERE, "pages", "editorial-14.png")

PAD = 6                                    # white kept round each piece, past its ink
ROW = (740, 860, 1507, 941)                # AMNVWXYZ's ink, left top right bottom
A = (234, 1649, 621, 2074)                 # the A's
MARGIN = 234                               # the A's left edge, as printed
TOP_LINE, BASELINE = 847, 2013             # page 15's grid lines


def main():
    src = Image.open(SRC).convert("RGB")
    page = Image.new("RGB", src.size, (255, 255, 255))  # the print file's paper: pure white
    for (l, t, r, b), (x, y) in ((ROW, (MARGIN, TOP_LINE)),
                                 (A, (MARGIN, BASELINE + 1 - (A[3] - A[1])))):
        page.paste(src.crop((l - PAD, t - PAD, r + PAD, b + PAD)), (x - PAD, y - PAD))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    page.save(OUT)
    print(OUT)


if __name__ == "__main__":
    main()
