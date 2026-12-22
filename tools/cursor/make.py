"""The site's pointer: the site's own marks drawn in the logo's dots, each a line one dot wide, in
ink, or in white where white stands out more (html.cursor-dark, which cursor.js sets):

  default  a +, 9 dots (30px, the logo's height) across
  link     a square's corners round a dot, 9 dots across, each corner's arms 3 dots long, over every
           link, into the site and out of it
  text     an I, 9 dots tall, over words (over a letter's own box only, .cursor-text, cursor.js)
  close    an x, 7 dots across, over the lightbox's paper
  a work   its own mark, over every link to it (data-mark="<name>"): the five works' on Home and at
           a work's end, and the Archive's fifteen
  a doing  a link's corners round what a press does (DOES): view, before, next, drag, unlock.
           Not over the mail: it hid the big letters, and the sign beside them says it already

The marks are assets/logo/pixel-marks.json, picked on 2026-12-21 from redesign/pixel-marks/: one
drawing each, every line one dot wide (thicker ones looked heavier than the rest). The works' look
one size, so they aren't one height: a round one 11 dots, a square one less.

Its dots are the logo's (since 2026-12-15, the user's ask: "커서의 픽셀 크기를 로고의 픽셀 크기와
같게 해줘"): the header's magpie, 9 rows in 30px from 768px (style.css, .is-magpie-dots-small), so
3.33px apart, each 0.88 of that wide (magpie-dots-small.svg's dots, r .44 a row). Before, 2.6px
apart and r 1.12 (a + 23px across).

Picked on 2026-12-14 from a trial (in git history, 7923ff3): drafts A (a dot), B (the pointer's own
shapes in dots), C (the site's marks in lines), then B+C (C's marks in B's dots: "b 와 같은 픽셀
스타일을 유지하되, c와 같이 모양을 좀 더 깔끔한 모양으로"), a size up ("커서 사이즈를 좀 거 키워줘"),
then eight shapes over a link side by side, of which 8, the corners round a dot ("8번 좋아. 다만 링크
대각선 화살표도 모서리 점 으로 통일하는 건 어떨지. 그리고 대각선+점 의 크기를 좀 키워줘."); its switch
gone once it was picked ("커서 모양을 정했으니 이 선택지는 안보여줘도 돼"). Lessons from it: one style
for every state (solid lines mixed with dots looked cheap); geometric marks only (a pointing hand
didn't sit with them); over a link no bigger than the + (a bigger ring hid the words under it).

Writes, into assets/cursors/, <state>-<tone>.png at the CSS pixel and @2x, and the rules that put
them on the page while html.site-cursor says it's on (cursor.js, on a mouse): assets/css/cursor.css,
and version 3's own, site/src/styles/cursor.css (its files are at /cursors/).

    python3 tools/cursor/make.py
"""
import json
import math
import os
import re
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "assets", "cursors")
CSS = os.path.join(ROOT, "assets", "css", "cursor.css")
SITE_CSS = os.path.join(ROOT, "site", "src", "styles", "cursor.css")
TONES = {"light": (22, 22, 22), "dark": (255, 255, 255)}  # the ink, or white on dark
SS = 8  # supersampling
LOGO_H, LOGO_ROWS, LOGO_R = 30, 9, 0.44  # the header's magpie from 768px: px tall, its rows,
                                         # its dots' radius in rows
P = LOGO_H / LOGO_ROWS  # the dots' pitch, CSS px: the logo's
R = LOGO_R * P          # and their radius


def marked(n, points):  # an n-by-n grid of dots, "#" at the points (x, y)
    rows = [["."] * n for _ in range(n)]
    for x, y in points:
        rows[y][x] = "#"
    return ["".join(r) for r in rows]


def corners(n, arm):  # a square's corners, n dots across, each corner's arms arm dots past it
    e = n - 1
    return [(x, y) for x in range(n) for y in range(n)
            if (x in (0, e) or y in (0, e)) and min(x, e - x) + min(y, e - y) <= arm]


M = 9
CROSS = ["#.....#", ".#...#.", "..#.#..", "...#...", "..#.#..", ".#...#.", "#.....#"]
STATES = {  # state -> its rows (its hotspot the middle dot's middle, hotspot())
    "default": marked(M, [(4, i) for i in range(M)] + [(i, 4) for i in range(M)]),
    "link": marked(M, corners(M, 2) + [(4, 4)]),
    "text": marked(M, [(4, i) for i in range(M)] + [(x, y) for x in (2, 3, 5, 6) for y in (0, M - 1)]),
    "close": CROSS,
}
MARKS = json.load(open(os.path.join(ROOT, "assets", "logo", "pixel-marks.json")))  # name -> rows
name = lambda mark: mark.replace("-", "")  # a state's: cursor.js reads letters and numbers only
WORKS = ["typelab", "light-life", "clack", "editorial", "nbcuniversal"]
ARCHIVE = [mark for mark in MARKS if re.fullmatch(r"a\d+", mark)]
DOES = {  # what a press does there: a link's corners round a sign of it -> where
    "c-view": [".is-collection a.archive-tile"],
    "c-prev": ['.lightbox .lightbox-arrow[data-step="-1"]'],
    "c-next": ['.lightbox .lightbox-arrow[data-step="1"]'],
    "c-drag": ['input[type="range"]', ".day-line"],
    "c-lock": ["button.lock-open:not(:disabled)"],
}
STATES.update({name(mark): MARKS[mark] for mark in [*WORKS, *ARCHIVE, *DOES]})


def hotspot(rows):  # the middle dot's middle, CSS px, to the nearest (a hotspot is whole)
    return round((len(rows[0]) // 2 + .5) * P), round((len(rows) // 2 + .5) * P)


def render(name, rows, color):
    w, h = max(len(r) for r in rows) * P, len(rows) * P
    for scale, suffix in ((1, ""), (2, "@2x")):
        k = scale * SS
        W, H = math.ceil(w * scale - 1e-6), math.ceil(h * scale - 1e-6)  # (9 x 10/3 is 30.000…04)
        big = Image.new("RGBA", (W * SS, H * SS), (0, 0, 0, 0))
        d = ImageDraw.Draw(big)
        for y, row in enumerate(rows):
            for x, ch in enumerate(row):
                if ch == "#":
                    cx, cy, rr = (x + .5) * P * k, (y + .5) * P * k, R * k
                    d.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), fill=color + (255,))
        big.resize((W, H), Image.LANCZOS).save(os.path.join(OUT, f"{name}{suffix}.png"))


def value(state, tone):
    x, y = hotspot(STATES[state])
    u = f"/assets/cursors/{state}-{tone}"
    fallback = "text" if state == "text" else "auto" if state in ("default", "close") else "pointer"
    return (f'cursor: url("{u}.png") {x} {y}, {fallback};\n'
            f'  cursor: -webkit-image-set(url("{u}.png") 1x, url("{u}@2x.png") 2x) {x} {y}, {fallback};\n'
            f'  cursor: image-set(url("{u}.png") 1x, url("{u}@2x.png") 2x) {x} {y}, {fallback};')


# where each state goes: the site's own cursor rules (style.css), turned into these
# (as lists, each selector at its own weight: a tab at rest over a button)
LINK = ['a[href]', 'button:not(:disabled)', '[role="button"]', 'summary', 'label[for]', 'select',
        '.sound-toggle', '.ring-object', '.chapter-open', '.play-pick', '.qa-q', '.film-play',
        'input[type="checkbox"]', 'input[type="radio"]', 'input[type="submit"]', 'input[type="button"]',
        'label:has(input)', 'input[type="range"]', '.day-line']
REST = ['.work-tab[aria-pressed="true"]', '.work-view[aria-pressed="true"]', '.globe-key [data-lit]',
        '.lightbox img', '.lightbox video', '.lightbox .lightbox-caption', '.lightbox .lightbox-story']
TEXT = ['input:not([type="checkbox"], [type="radio"], [type="submit"], [type="button"], [type="range"])', 'textarea',
        '.cursor-text']


def main():
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        if f.endswith(".png"):
            os.remove(os.path.join(OUT, f))
    for state, rows in STATES.items():
        for tone, color in TONES.items():
            render(f"{state}-{tone}", rows, color)

    rules = []
    for tone, h in (("light", "html.site-cursor"), ("dark", "html.site-cursor.cursor-dark")):
        def rule(sels, state, important=False):
            v = value(state, tone)
            if important:
                v = v.replace(";", " !important;")
            return ",\n".join(f"{h} {sel}" for sel in sels) + f" {{\n  {v}\n}}"
        rules += [f"{h},\n{h} body {{\n  {value('default', tone)}\n}}",
                  rule([".lightbox", ".lightbox-close"], "close"),
                  rule([".lightbox .lightbox-arrow", ".lightbox a"], "link"),
                  rule(LINK, "link"),
                  *[rule([f'a[data-mark="{mark}"]'], name(mark)) for mark in [*WORKS, *ARCHIVE]],
                  *[rule(sels, name(mark)) for mark, sels in DOES.items()],
                  rule(REST, "default"), rule(TEXT, "text", important=True)]
    head = ("/* The site's pointer, the site's own marks in the logo's dots: written by tools/cursor/make.py,\n"
            "   which says what each is; cursor.js turns it on (html.site-cursor, on a mouse). Light rules\n"
            "   first, then the same for dark (html.cursor-dark), which win over them. */\n\n")
    with open(CSS, "w") as f:
        f.write(head + "\n\n".join(rules) + "\n")
    with open(SITE_CSS, "w") as f:
        # version 3 turns its pointer over against the page itself (styles/pointer.css): one tone, and
        # each rule says its mark (--mark: its name, and the point it points with) for scripts/cursor.js
        site = "\n\n".join(rules[:len(rules) // 2]).replace("/assets/cursors/", "/cursors/")
        site = re.sub(r'  cursor: url\("/cursors/(\w+)-light\.png"\) (\d+) (\d+), \w+( !important)?;',
                      lambda m: f"  --mark: {m[1]} {m[2]} {m[3]}{m[4] or ''};\n{m[0]}", site)
        f.write("/* The site's pointer, the site's own marks in the logo's dots: written by tools/cursor/make.py,\n"
                "   which says what each is; scripts/cursor.js puts them under the pointer (pointer.css), on a\n"
                "   mouse. The cursors are for a browser that cannot turn the page over behind them. */\n\n"
                + site + "\n")
    print(f"wrote {len(os.listdir(OUT))} files into {OUT}, {CSS} and {SITE_CSS}")


if __name__ == "__main__":
    main()
