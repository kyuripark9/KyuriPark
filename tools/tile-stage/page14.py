"""The WAVE LENGTH font book's spread 14|15 (printed 11|12: Grid A's opener, then its grid) as
Editorial Collection's book loop shows it (book.html, "swap"), since 2026-12-10, the user's
asks, with page 14 cut from the loop, in turn: "이 페이지는 [AMNVWXYZ] 이 글자 부분과 [A] 이 A
만 남기고 다른 글자들은 지운 후, 재배치해줘"; "이 페이지 레이아웃 다시 더 감각적이고 깔끔하게";
of a try with the A as tall as the grid's letters: "그리드 A 섹션이고 그리드 A에는 이 캐릭터들이
포함이 된다라는 걸 알려주는 페이지인데, 그게 잘 인식이 안돼. A 가 너무 크니까 [TYPE A] 이
페이지와 구분도 잘 안되고. 필요하면 텍스트를 더해도 돼."; of a GRID A heading over the letters
and 8 CHARACTERS under them: "8 Characters는 없애줘. GRID A 와 [the A] 이 부분에서 A 가
반복되니, 그리드라는 말과 [the A] 이 글자를 합쳐줘. 그리고 재 배치."; of GRID beside the A with
the letters in a line under them, left-aligned: "내용은 좋은데 디자인적으로 레이아웃이 안예뻐...
다시 예쁘게 너가 다른 페이지들과 잘어울리게 디자인해줘. 꼭 이전에 물어본 질문들은 안지켜도
돼."; then "더 낫다! 좀 더 감각적으로. 글자가 더 작아도 되니."; "이 글자들을 좀 더 아래에
배치해줘."; "좋아 다만 좀 더 다른 페이지들과 더 어울리게 같은 책에 있는 페이지라는 게 느껴지게
조금 더 수정을 해 줘"; then, of a try with only two of page 15's lines carried across and the
book's running head added, "음 차라리 오른쪽 페이지에 있는 그리드를 훨씬 키워서 왼쪽 페이지에도
조금 넘어오게 하는건?"; then, of page 14's name and letters set on the grid's lines run across
it, "이 글자 부분이 그리드 선에 맞춰서 있는게 디자인적으로 어색해."; then "좋아! [the running head
WAVE LENGTH] 이 부분은 빼줘."

So the spread is one sheet, as the book's grid pages are: page 15's grid, the construction of
A M N V W X Y Z, drawn 1.7 times as large, fills page 15 and runs over the fold into page 14,
its frame's left edge 300 px short of the fold (x 1450 of page 14), its circles past that, the
whole drawing cut off straight at x 1180 of page 14, so its lines across, which ran across page
15 from edge to edge, run from there to page 15's outer edge; its upright and slanting lines
run off the top and foot; its baseline is the line the page numbers stand on (y 2270). Page
14's words keep off its lines, on clean paper, in the room the drawing leaves, all centred on
one axis (x 600):

- the section's name, the book's own: its word GRID, which stood upright on this page, turned
  to read across, at seven tenths of its printed size, over its A at six tenths, the two then
  as wide as each other, the A's feet at y 847;
- the letters drawn on that grid, AMNVWXYZ, two rows of four, 90 px tall, each centred in its
  column, 210 px apart, 100 px between the rows, the second's foot at y 2013 (where the A's and
  the letters stood in the page's try before the grid grew, which the user liked);
- the page numbers, 11 and 12, as printed, on the grid's baseline.

GRID A CONCEPT and the Korean lines under it stay gone. All of it is drawn from the book's PDF
(Sejong/Editorial/RGB Font Book.pdf, the file the print JPGs were exported from: they match it
to a pixel), its vectors rendered by pdfpage.swift: the grid straight at its new size, the
letters at three times the print size, laid out and brought down to it, so all stays sharp.
The PDF stops at the page's edge, so the grid's lines across stop there too; on the right they
are carried on to the spread's edge, from a stretch of each where nothing else crosses it. The
book's print files are left as they are.

    python3 tools/tile-stage/page14.py
    python3 tools/tile-stage/make.py editorial-book

Needs Pillow and NumPy, and swift (Xcode's command line tools).
"""
import os
import subprocess
import tempfile

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
PDF = os.path.expanduser("~/Documents/Portfolio/Sejong/Editorial/RGB Font Book.pdf")
OUT = {14: os.path.join(HERE, "pages", "editorial-14.png"),
       15: os.path.join(HERE, "pages", "editorial-15.png")}

W, H = 1749, 2481                          # a print file's size, px; all below in it
K = 3                                      # page 14's pieces laid out at three times that

# page 15's grid, as printed: its frame's left edge, its lines across (their middle rows),
# where along them nothing else crosses (at its left edge and its right), its page number
FRAME_LEFT = 558
ACROSS = {"top": 847, "upper": 1320, "lower": 1420.5, "base": 2014}
CLEAR = ((6, 18), (1731, 1743))
FOLIO_15 = (1510, 2228, 1566, 2280)
# ... drawn this much larger, its frame's left edge here on page 14, its baseline here
SCALE, FRAME_AT, BASE_AT = 1.7, 1450, 2270
CUT = 1180                                 # on page 14, the drawing cut off straight here

# page 14's pieces: where they are, printed
ROW = (700, 840, 1600, 960)                # AMNVWXYZ
A = (200, 1600, 700, 2120)                 # the A
GRID = (250, 1100, 400, 1500)              # the upright GRID
FOLIO_14 = (150, 2200, 260, 2300)          # 11
# ... and how they're set
AXIS = 600                                 # the middle of the room the grid leaves
A_FOOT, LETTERS_FOOT = 847, 2013           # the A's feet; the letters' second row's
A_SIZE, GRID_SIZE, GAP = 0.6, 0.7, 75      # the A and GRID against their printed size; between
CAP, PITCH, ROW_GAP, COLS = 90, 210, 100, 4  # the letters: height, spacing, rows apart, a row
PAD = 10                                   # white kept round each piece, past its ink


def render(n, width):
    """The book's page `n`, from its PDF, `width` px wide."""
    with tempfile.TemporaryDirectory() as tmp:
        png = os.path.join(tmp, f"page-{n}.png")
        subprocess.run(["swift", os.path.join(HERE, "pdfpage.swift"), PDF, str(n), str(width), png],
                       check=True)
        img = Image.open(png).convert("RGB")
        img.load()
    return img


def ink(img, area, k=K):
    """The box of the ink in `area` (printed px) of an image at k."""
    l, t, r, b = (round(v * k) for v in area)
    sub = np.asarray(img.crop((l, t, r, b)).convert("L")) < 250
    ys, xs = np.where(sub.any(1))[0], np.where(sub.any(0))[0]
    return l + xs[0], t + ys[0], l + xs[-1] + 1, t + ys[-1] + 1


def letters(img, box):
    """The boxes of the letters in a line of them, left to right."""
    cols = np.where((np.asarray(img.crop(box).convert("L")) < 250).any(0))[0]
    runs, start = [], cols[0]
    for prev, x in zip(cols, cols[1:]):
        if x > prev + 2 * K:
            runs.append((start, prev))
            start = x
    runs.append((start, cols[-1]))
    return [(box[0] + a, box[1], box[0] + b + 1, box[3]) for a, b in runs]


def cut(img, box):
    """The ink in `box` (of an image at K), with PAD of white round it."""
    p = PAD * K
    return img.crop((box[0] - p, box[1] - p, box[2] + p, box[3] + p))


def size_of(piece):
    """A cut piece's ink, width and height, in printed px."""
    return piece.width / K - 2 * PAD, piece.height / K - 2 * PAD


def put(page, piece, size, x, y):
    """Lay a cut piece on `page` (at K) at `size` times its printed size, its ink's top left at
    x, y (printed px)."""
    if size != 1:
        piece = piece.resize((round(piece.width * size), round(piece.height * size)), Image.LANCZOS)
    page.paste(piece, (round((x - PAD * size) * K), round((y - PAD * size) * K)))


def grid_spread():
    """Page 15's grid, SCALE times larger, over both pages (2W x H), its lines as fine as
    printed, cut off at CUT on page 14, its lines across carried out to the right edge."""
    big = render(15, round(W * SCALE * 2))                    # at twice the size it'll have
    sx, sy = big.width / 2 / W, big.height / 2 / H
    x0, y0 = round(FRAME_AT - FRAME_LEFT * sx), round(BASE_AT - ACROSS["base"] * sy)
    # only the rows that fall on the sheet; its lines, drawn SCALE times as thick, thinned
    # back to their printed weight (a px off each side at twice the size), then brought down
    top, bottom = max(0, -y0), min(round(big.height / 2), H - y0)
    big = big.crop((0, 2 * top, big.width, 2 * bottom)).filter(ImageFilter.MaxFilter(3))
    a = np.asarray(big.resize((round(big.width / 2), bottom - top), Image.LANCZOS)).copy()
    l, t, r, b = FOLIO_15                                     # its page number, put back later
    a[max(0, round(t * sy) - top):max(0, round(b * sy) - top), round(l * sx):round(r * sx)] = 255
    sheet = np.full((H, 2 * W, 3), 255, np.uint8)
    left, right = max(0, -x0), min(a.shape[1], 2 * W - x0)
    sheet[y0 + top:y0 + bottom, x0 + left:x0 + right] = a[:, left:right]
    for y in ACROSS.values():
        rows = slice(round(y0 + y * sy) - 4, round(y0 + y * sy) + 5)
        c0, c1 = CLEAR[1]
        line = sheet[rows, x0 + round(c0 * sx):x0 + round(c1 * sx)].min(axis=1)
        outside = slice(x0 + a.shape[1] - 12, 2 * W)
        sheet[rows, outside] = np.minimum(sheet[rows, outside], line[:, None, :])
    sheet[:, :CUT] = 255
    return sheet


def page_14():
    """Page 14's pieces on white."""
    src = render(14, W * K)
    page = Image.new("RGB", (W * K, H * K), (255, 255, 255))

    a = cut(src, ink(src, A))
    grid = cut(src, ink(src, GRID)).rotate(90, expand=True)   # read across, left to right
    aw, ah = (v * A_SIZE for v in size_of(a))
    gw, gh = (v * GRID_SIZE for v in size_of(grid))
    put(page, a, A_SIZE, AXIS - aw / 2, A_FOOT - ah)
    put(page, grid, GRID_SIZE, AXIS - gw / 2, A_FOOT - ah - GAP - gh)

    row = letters(src, ink(src, ROW))
    size = CAP / ((row[0][3] - row[0][1]) / K)
    for i, box in enumerate(row):
        r, c = divmod(i, COLS)
        w = (box[2] - box[0]) / K * size
        put(page, cut(src, box), size, AXIS + (c - (COLS - 1) / 2) * PITCH - w / 2,
            LETTERS_FOOT - (2 - r) * CAP - (1 - r) * ROW_GAP)

    folio = ink(src, FOLIO_14)
    put(page, cut(src, folio), 1, folio[0] / K, folio[1] / K)
    return np.asarray(page.resize((W, H), Image.LANCZOS))


def folio_15():
    """Page 15's number on white, where it was printed."""
    src = render(15, W * K)
    page = Image.new("RGB", (W * K, H * K), (255, 255, 255))
    folio = ink(src, FOLIO_15)
    put(page, cut(src, folio), 1, folio[0] / K, folio[1] / K)
    return np.asarray(page.resize((W, H), Image.LANCZOS))


def main():
    sheet = grid_spread()
    pages = {14: np.minimum(sheet[:, :W], page_14()),         # ink over lines: darkening only
             15: np.minimum(sheet[:, W:], folio_15())}
    for n, page in pages.items():
        os.makedirs(os.path.dirname(OUT[n]), exist_ok=True)
        Image.fromarray(page).save(OUT[n])
        print(OUT[n])


if __name__ == "__main__":
    main()
