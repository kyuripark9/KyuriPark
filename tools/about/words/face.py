# The face in About's sentence: Kyuri's portrait in dots (assets/about/kyuri-portrait.json, drawn by
# tools/about/kyuri/portrait.py), cut at the shoulders, with nothing behind it. So small, round dots would
# only grey it, so each cell is a full square. Run from the repository's root.
import json
from PIL import Image, ImageDraw

C = 6  # pixels a cell
TOP, END = 13, 160
j = json.load(open("assets/about/kyuri-portrait.json"))
cells, w, h = j["cells"], j["cols"], j["rows"]
ink = {k: tuple(int(v[i:i + 2], 16) for i in (1, 3, 5)) + (255,) for k, v in j["inks"].items()}
# a cell wider all round, so the space outside is one piece; what it cannot reach (the face) stays white
m = Image.new("RGBA", (w + 2, h + 2), (255, 255, 255, 255))
for y, row in enumerate(cells):
    for x, c in enumerate(row):
        if c != " ":
            m.putpixel((x + 1, y + 1), ink[c])
ImageDraw.floodfill(m, (0, 0), (0, 0, 0, 0))
m = m.crop((0, TOP + 1, w + 2, END + 1))
m = m.crop(m.getbbox())
m.resize((m.width * C, m.height * C), Image.NEAREST).save("assets/images/about/word-kyuri.png", optimize=True)
print(m.size)
