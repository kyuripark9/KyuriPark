"""The pointer, drafts on trial (2026-12-14, the user's ask: "이 웹사이트의 커서를 커스텀하려고 해",
then of four drafts on a sheet, "B, C 시험용 보여줘", then "깔끔하고 디자인적으로는 B가 나은데,
직관적으로 알아보기 쉬운건 A야"):

  A    one dot, solid, 10px; over a link a thin ring round a small dot; a thin bar over words
  B    the pointer's own shapes, each in the logo's dots, an ink edge round light gray dots (the
       magpie's two inks): the arrow at rest, the pointing hand over a link, an I over words, an x over
       the lightbox's paper (since "너무 다른 디자인 스타일이 섞여있어 오히려 퀄리티가 떨어져보여. 하나로
       통일하면 좋겠는데", of B's arrow with A's ring over links, B+A: one style, the hand saying what
       A's ring said; the arrow all ink over a link until then)
  C    the site's own marks: + at rest, -> over a link into the site, the ↗ of Resume ↗ over one out of
       it, an I over words, x over the lightbox's paper (the --cursor-close it has, 16px as the + is):
       1.5px lines on a 4px rim of the paper's white
  B+C  C's marks in B's dots (the user's ask: "b 와 같은 픽셀 스타일을 유지하되, c와 같이 모양을 좀 더
       깔끔한 모양으로"): + at rest, a ring round a dot over a link (A's, in these dots; below), ↗ over
       a link out, an I over words, x over the lightbox's paper, each a line one dot wide, in ink, a
       size up from B
  B+C 1-8  B+C with eight shapes over a link, side by side on trial (the user's ask: "원이 잘 어울리는 데
       다른 디자인은 없을까", then of a sheet of eight, "8개 다 시험용으로 보여줘"): 1 the ring round a dot
       (B+C until then), 2 the ring, 3 a ring round a small one, 4 a disc, 5 a disc in halftone (the dots
       smaller out from the middle), 6 a diamond round a dot, 7 a square round a dot, 8 a square's
       corners round a dot; all 7 dots across, the rest of B+C's states the same in each. Of these
       the user's pick, 8 ("8번 좋아. 다만 링크 대각선 화살표도 모서리 점 으로 통일하는 건 어떨지. 그리고
       대각선+점 의 크기를 좀 키워줘."): over a link out of the site too, in ↗'s place, and 9 dots
       (23px) across as the + is, each corner's arms 3 dots long
  On dark (html.cursor-dark), each in white: B's dots round dark gray ones, C's lines on an ink rim.

Writes, into assets/cursors/, each as <draft>-<state>-<tone>.png at the CSS pixel and @2x, and
assets/css/cursor.css, the rules that put them on the page while html[data-cursor] says which draft
(cursor.js sets it from ?cursor=a, b, c, bc1 to bc8 or off, keeps it for the tab, and marks the dark under the
pointer and the words under it).

    python3 tools/cursor/make.py
"""
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "assets", "cursors")
CSS = os.path.join(ROOT, "assets", "css", "cursor.css")
INK, PAPER, GRAY, DARK_GRAY = (22, 22, 22), (255, 255, 255), (187, 186, 181), (111, 111, 108)
TONES = {"light": {"ink": INK, "fill": GRAY, "rim": PAPER},
         "dark": {"ink": PAPER, "fill": DARK_GRAY, "rim": INK}}
SS = 8  # supersampling

# ---- dots (B) ----------------------------------------------------------------------------------
P = 2.05  # the dots' pitch, CSS px
ARROW = ["#", "##", "#o#", "#oo#", "#ooo#", "#oooo#", "#ooooo#", "#oooooo#", "#ooo####", "#o##oo#",
         "##..#oo#", "....#oo#", ".....##"]
HAND = ["...##.....",
        "..#oo#....",
        "..#oo#....",
        "..#oo#....",
        "..#oo##...",
        "..#oo#o##.",
        ".##oo#o#o#",
        "#o#ooooooo#",
        "#oooooooooo#",
        ".#ooooooooo#",
        "..#ooooooo#",
        "...#oooooo#",
        "...#######."]
IBEAM = ["##.##", "..#..", "..#..", "..#..", "..#..", "..#..", "..#..", "..#..", "##.##"]
CROSS = ["#.....#", ".#...#.", "..#.#..", "...#...", "..#.#..", ".#...#.", "#.....#"]


def marked(n, points):  # an n-by-n grid of dots, "#" at the points (x, y)
    rows = [["."] * n for _ in range(n)]
    for x, y in points:
        rows[y][x] = "#"
    return ["".join(r) for r in rows]


# C's marks in B's dots, a size up from B's (the user's ask: "커서 사이즈를 좀 거 키워줘"): the dots
# and their pitch 1.27 times B's, the marks 9 dots (23px) across, the x 7. Over a link, A's ring round
# a dot, in these dots (a circle on the grid, 7 dots across, below): the shape the user
# found plain to read ("직관적으로 알아보기 쉬운건 A"), the + drawn in to a dot with a ring round it. (The
# -> there until "오른쪽 가르키는 화살표 대신에 좀 더 직관적으로 쓰일 수 있는 모양이 없을까", then for a
# moment the pointing hand in outline, until "손가락은 다른 모양들과 안어울리는데..".) ↗ still over a link
# out of the site, as Resume ↗ says it.
BC_P, BC_R = 2.6, 1.12
M = 9


def circle(r):  # a circle of radius r on the grid, one dot wide (the midpoint way), round (0, 0)
    pts, x, y, d = set(), 0, r, 1 - r
    while x <= y:
        for a, b in ((x, y), (y, x)):
            pts.update({(a, b), (-a, b), (a, -b), (-a, -b)})
        if d < 0:
            d += 2 * x + 3
        else:
            d += 2 * (x - y) + 5
            y -= 1
        x += 1
    return pts


# The ring and the ↗ 7 dots (18px) across, as the x is (the user's ask: "+, x 의 사이즈는 좋은데, 원이랑
# 화살표는 아래있는 글자까지 가려. 좀 더 작게."; 11 and 9 until then)
S = 7
OUT_MARK = marked(S, [(i, S - 1 - i) for i in range(S)] + [(i, 0) for i in range(2, S)]
                  + [(S - 1, i) for i in range(5)])
DOT_MARKS = {  # B+C's states but the one over a link (LINK_SHAPES)
    "default": (marked(M, [(4, i) for i in range(M)] + [(i, 4) for i in range(M)]), (12, 12)),
    "out": (OUT_MARK, (9, 9)),
    "text": (marked(M, [(4, i) for i in range(M)] + [(x, y) for x in (2, 3, 5, 6) for y in (0, M - 1)]),
             (12, 12)),
    "close": (CROSS, (9, 9)),
}


# over a link, eight shapes on trial, each 7 dots across round the middle dot (3, 3): (rows, dot size)
def round_middle(pts):
    return [(x + 3, y + 3) for x, y in pts]


MIDDLE = [(3, 3)]
RING_7 = round_middle(circle(3))
DISC = [(x, y) for x in range(S) for y in range(S) if (x - 3) ** 2 + (y - 3) ** 2 <= 3.3 ** 2]
DIAMOND = [(x, y) for x in range(S) for y in range(S) if abs(x - 3) + abs(y - 3) == 3]
SQUARE = [(x, y) for x in range(S) for y in range(S) if x in (0, S - 1) or y in (0, S - 1)]


def corners(n, arm):  # a square's corners, n dots across, each corner's arms arm dots past it
    e = n - 1
    return [(x, y) for x in range(n) for y in range(n)
            if (x in (0, e) or y in (0, e)) and min(x, e - x) + min(y, e - y) <= arm]


def halftone(x, y):  # the logo's halftone: dots smaller out from the middle
    return BC_R * (1.25 - .75 * ((x - 3) ** 2 + (y - 3) ** 2) ** .5 / 3.3)


LINK_SHAPES = [  # (the name on the switch, rows, dot size; and for 8, over a link out too)
    ("원 + 점", marked(S, RING_7 + MIDDLE), BC_R),
    ("원", marked(S, RING_7), BC_R),
    ("겹원", marked(S, RING_7 + round_middle(circle(1))), BC_R),
    ("채운 원", marked(S, DISC), BC_R),
    ("하프톤 원", marked(S, DISC), halftone),
    ("마름모 + 점", marked(S, DIAMOND + MIDDLE), BC_R),
    ("네모 + 점", marked(S, SQUARE + MIDDLE), BC_R),
    ("모서리 + 점", marked(M, corners(M, 2) + [(4, 4)]), BC_R, "out"),
]


def dots(rows, colors, r=0.88, p=P):
    def draw(d, k):
        for y, row in enumerate(rows):
            for x, ch in enumerate(row):
                if ch in colors:
                    cx, cy, rr = (x + .5) * p * k, (y + .5) * p * k, (r(x, y) if callable(r) else r) * k
                    d.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), fill=colors[ch] + (255,))
    return max(len(r) for r in rows) * p, len(rows) * p, draw


# ---- one dot (A) -------------------------------------------------------------------------------
def dot(color):
    def draw(d, k):
        d.ellipse((1 * k, 1 * k, 11 * k, 11 * k), fill=color + (255,))
    return 12, 12, draw


def ring(color):
    def draw(d, k):
        d.ellipse((2 * k, 2 * k, 30 * k, 30 * k), outline=color + (255,), width=round(1 * k))
        d.ellipse((13.5 * k, 13.5 * k, 18.5 * k, 18.5 * k), fill=color + (255,))
    return 32, 32, draw


def bar(color):
    def draw(d, k):
        d.rounded_rectangle((2.25 * k, 1 * k, 3.75 * k, 23 * k), radius=.75 * k, fill=color + (255,))
    return 6, 24, draw


# ---- lines (C) ---------------------------------------------------------------------------------
MARKS = {
    "default": [[(16, 8), (16, 24)], [(8, 16), (24, 16)]],
    "link": [[(8, 16), (24, 16)], [(18.5, 10.5), (24, 16), (18.5, 21.5)]],
    "out": [[(9.2, 22.8), (21.5, 10.5)], [(12.6, 10.5), (21.5, 10.5), (21.5, 19.4)]],
    "text": [[(16, 7), (16, 25)], [(12.5, 7), (19.5, 7)], [(12.5, 25), (19.5, 25)]],
    "close": [[(10, 10), (22, 22)], [(22, 10), (10, 22)]],
}


def lines(paths, core, rim):
    def draw(d, k):
        for width, color, round_ends in ((4, rim, True), (1.5, core, False)):
            for path in paths:
                pts = [(x * k, y * k) for x, y in path]
                d.line(pts, fill=color + (255,), width=round(width * k), joint="curve")
                if round_ends:
                    r = width * k / 2
                    for x, y in pts:
                        d.ellipse((x - r, y - r, x + r, y + r), fill=color + (255,))
    return 32, 32, draw


# each draft's states: state -> (drawing for a tone, hotspot)
DRAFTS = {
    "a": {
        "default": (lambda t: dot(t["ink"]), (6, 6)),
        "link": (lambda t: ring(t["ink"]), (16, 16)),
        "text": (lambda t: bar(t["ink"]), (3, 12)),
    },
    "b": {
        "default": (lambda t: dots(ARROW, {"#": t["ink"], "o": t["fill"]}), (1, 1)),
        "link": (lambda t: dots(HAND, {"#": t["ink"], "o": t["fill"]}), (8, 1)),
        "text": (lambda t: dots(IBEAM, {"#": t["ink"]}), (5, 9)),
        "close": (lambda t: dots(CROSS, {"#": t["ink"]}), (7, 7)),
    },
    "c": {state: ((lambda p: lambda t: lines(p, t["ink"], t["rim"]))(paths), (16, 16))
          for state, paths in MARKS.items()},
}


def in_dots(rows, size=BC_R):
    return lambda t: dots(rows, {"#": t["ink"]}, size, BC_P)


# B+C 1-8: one file each over a link, the other states' files shared, as bc-<state>-<tone>
# (a state's third item names the files' draft when it isn't its own)
# (with no "out" of its own, a draft's link out takes its link's: B+C 8's)
for n, (_, rows, size, *out_too) in enumerate(LINK_SHAPES, 1):
    middle = round(len(rows) / 2 * BC_P)  # the hotspot, at the middle dot
    DRAFTS[f"bc{n}"] = {**{state: (in_dots(r), spot, "bc") for state, (r, spot) in DOT_MARKS.items()
                           if not (state == "out" and out_too)},
                        "link": (in_dots(rows, size), (middle, middle))}


def render(name, w, h, draw):
    for scale, suffix in ((1, ""), (2, "@2x")):
        k = scale * SS
        W, H = int(-(-w * scale // 1)), int(-(-h * scale // 1))
        big = Image.new("RGBA", (W * SS, H * SS), (0, 0, 0, 0))
        draw(ImageDraw.Draw(big), k)
        big.resize((W, H), Image.LANCZOS).save(os.path.join(OUT, f"{name}{suffix}.png"))


def main():
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        if f.endswith(".png"):
            os.remove(os.path.join(OUT, f))
    done = set()
    for draft, states in DRAFTS.items():
        for state, (make, _, *own) in states.items():
            for tone, colors in TONES.items():
                name = f"{(own or [draft])[0]}-{state}-{tone}"
                if name not in done:
                    render(name, *make(colors))
                    done.add(name)

    def value(draft, state, tone):
        _, (x, y), *own = DRAFTS[draft][state]
        u = f"/assets/cursors/{(own or [draft])[0]}-{state}-{tone}"
        fallback = "pointer" if state in ("link", "out") else "text" if state == "text" else "auto"
        return (f'cursor: url("{u}.png") {x} {y}, {fallback};\n'
                f'  cursor: -webkit-image-set(url("{u}.png") 1x, url("{u}@2x.png") 2x) {x} {y}, {fallback};\n'
                f'  cursor: image-set(url("{u}.png") 1x, url("{u}@2x.png") 2x) {x} {y}, {fallback};')

    # where each state goes: the site's own cursor rules (style.css), turned into the draft's
    # (as lists, each selector at its own weight: a link out over a link, a tab at rest over a button)
    LINK = ['a[href]', 'button:not(:disabled)', '[role="button"]', 'summary', 'label[for]', 'select',
            '.sound-toggle', '.ring-object', '.chapter-open', '.play-pick', '.qa-q', '.film-play',
            'input[type="checkbox"]', 'input[type="radio"]', 'input[type="submit"]', 'input[type="button"]']
    OUT_LINK = ['a[href][target="_blank"]', 'a[href^="mailto:"]']
    REST = ['.work-tab[aria-pressed="true"]', '.work-view[aria-pressed="true"]', '.globe-key [data-lit]',
            '.lightbox img', '.lightbox video', '.lightbox .lightbox-caption', '.lightbox .lightbox-story']
    TEXT = ['input:not([type="checkbox"], [type="radio"], [type="submit"], [type="button"])', 'textarea',
            '.cursor-text']
    rules = []
    for tone, html in (("light", 'html[data-cursor="{d}"]'), ("dark", 'html[data-cursor="{d}"].cursor-dark')):
        for draft, states in DRAFTS.items():
            h = html.format(d=draft)

            def rule(sels, state, important=False):
                v = value(draft, state, tone)
                if important:
                    v = v.replace(";", " !important;")
                return ",\n".join(f"{h} {sel}".rstrip() for sel in sels) + f" {{\n  {v}\n}}"
            rules.append(f"{h},\n{h} body {{\n  {value(draft, 'default', tone)}\n}}")
            if "close" in states:  # the draft's own x over the lightbox (A keeps the site's)
                rules.append(rule([".lightbox", ".lightbox-close"], "close"))
                rules.append(rule([".lightbox .lightbox-arrow", ".lightbox a"], "link"))
            rules += [rule(LINK, "link"), rule(OUT_LINK, "out" if "out" in states else "link"),
                      rule(REST, "default"), rule(TEXT, "text", important=True)]
    rules.append("""/* the trial's switch, at the window's foot, right (cursor.js) */
.cursor-switch {
  position: fixed;
  right: 16px;
  bottom: 16px;
  z-index: 10000;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 4px 6px 4px 12px;
  background: #fff;
  border: 1px solid var(--color-text);
  font: 400 var(--size-label) / 1 var(--font);
  color: var(--color-text);
}
.cursor-switch span {
  margin-right: 6px;
  font-weight: var(--weight-label-small);
}
.cursor-switch button {
  padding: 4px 6px;
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
}
.cursor-switch button[aria-pressed="true"] {
  background: var(--color-text);
  color: #fff;
}""")
    head = ("/* The pointer on trial, drafts A (a dot), B (dots), C (the site's marks) and B+C 1-8 (C's marks in B's dots,\n"
            "   eight shapes over a link): written by\n"
            "   tools/cursor/make.py, which says what each is; cursor.js turns one on. Light rules\n"
            "   first, then the same for dark (html.cursor-dark), which win over them. */\n\n")
    with open(CSS, "w") as f:
        f.write(head + "\n\n".join(rules) + "\n")
    print(f"wrote {len(os.listdir(OUT))} files into {OUT} and {CSS}")


if __name__ == "__main__":
    main()
