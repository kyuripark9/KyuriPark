"""A flat print file printed on tracing paper (vellum), the same print several times, the sheets
stacked a little apart and askew on black, each showing the ones under it through it, as an Archive
cell (18:25, 1800 x 2500). After a Pinterest pin the user gave (kr.pinterest.com/pin/706572629084579013,
a poster's sheets stacked on black, its type echoed soft through the sheets above).

How the light is worked out, in linear light: each sheet reflects R of the light and lets T through,
both ways; what lies under a sheet is seen through it softened (the paper scatters it) and dimmed
(T going down and T coming back up), so a stack adds up as R + T^2 Rb / (1 - R Rb), Rb the stack
under it. One sheet on black is a gray; the more sheets, the whiter, as vellum piles do. The print's
ink sits on each sheet and darkens what that sheet gives back, so a sheet's own print is sharp and
the prints under it come up through it as soft, faded echoes. Then one light from above (its pool
a little above the middle), a faint tooth, a fine grain.

    python3 tools/archive-grade/vellum.py SRC OUT [--name=value ...] [--seed=N]

Archive 002 (A Designer's Anatomy, the poster), 2026-12-04, the user's ask ("이 이미지를 [the pin]
이 예시처럼 트레이싱지가 겹쳐 비추는 느낌으로 바꿔줘", with the poster's cell; before, the print
on a black table, tools/archive-grade/table.py). Made from the print file (002.webp) with the
defaults:

    python3 tools/archive-grade/vellum.py assets/images/archive/002.webp assets/images/archive/002.jpg
    sips -Z 800 assets/images/archive/002.jpg --out assets/images/archive/002-small.jpg

Then (the user's ask: "뒤에 있는 종이들은 뒤집혀 있기도 하고 불규칙하게. 지금은 제목이 겹쳐 보여서
조금 어색해": the sheets all one way up, each title echoed just beside the top one's) the sheets under
the top one lie each its own way: one upside down, one face down (its print mirrored, and soft,
seen through its own paper), one face down and upside down, the lowest the right way up but
turned well off; set further apart and turned more, not in a regular back and forth. The top
sheet is the only one that reads the right way. Then ("겹쳐져 있는 여러 종이들이 삐죽 삐죽
튀어나와 있는데 좀 더 정갈하게 정리해달라"; turning them a third less alone was tried first and
taken back) a tidy pile: the sheets moved off the top one by about a quarter as much (1-1.6% of
the frame, from 2-6%) and turned 1.3-2.8 degrees (from 3.4-9), each still lying its own way, so
their edges show as thin, even strips round the top sheet; the sheets a little bigger (76% of the
frame's width to 78%) to fill the cell as before.

--gray=1 makes it black and white, as the pin is.

Archive 015 (ROTA Copter), 2026-12-12: the user's own Midjourney image of it (015-mj.jpg, "Made
with Midjourney"), after an album and a print on gray (album.py) didn't sit with the other cells,
flat and without a dark; of two ways offered, the image filling its cell (crop.py) or the paper
print kept on black under one light, as 002, the user picked the second ("B"). The image given a
white border (3% of its width) as a printed sheet has, the sheets 88% of the frame's width as it
lies wide, and the prints under the top one faint (--echo, .25: at full strength their drones,
upside down and mirrored, stood large through the top print's pale floor):

    python3 -c "from PIL import Image; im = Image.open('assets/images/archive/015-mj.jpg').convert('RGB'); \\
        m = round(0.03 * im.width); c = Image.new('RGB', (im.width + 2 * m, im.height + 2 * m), 'white'); \\
        c.paste(im, (m, m)); c.save('/tmp/015-sheet.png')"
    python3 tools/archive-grade/vellum.py /tmp/015-sheet.png assets/images/archive/015-vellum.jpg --size=0.88 --echo=0.25
    sips -Z 800 assets/images/archive/015-vellum.jpg --out assets/images/archive/015-vellum-small.jpg

Then ("트레이싱지 여러겹 말고 한장만") the top sheet alone (--sheets=1), its paper giving back a
little more (--R=.42: at .30 one sheet on black is a dim gray):

    python3 tools/archive-grade/vellum.py /tmp/015-sheet.png assets/images/archive/015-vellum.jpg --size=0.88 --sheets=1 --R=0.42
    sips -Z 800 assets/images/archive/015-vellum.jpg --out assets/images/archive/015-vellum-small.jpg

Not kept: the user went back to the render, on tracing paper on white (album.py's docstring).

Needs numpy, scipy and Pillow, and grade.py next to it (grain, parse).
"""
import os
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grade  # noqa: E402  (grain, parse)

DEFAULTS = dict(
    W=1800, H=2500,      # the file, 18:25
    size=0.78,           # a sheet's width, of the frame's
    rise=0.0,            # the stack's middle above the frame's, of the height
    R=0.30,              # what one sheet gives back of the light (linear)
    T=0.66,              # what it lets through, each way
    diffuse=5.0,         # px: how soft what's under a sheet comes up through it (each sheet adds)
    ground=0.012,        # the black under the stack (0-1, as shown)
    light=1.5,           # the light's strength
    pool=0.30,           # how much it falls off toward the frame's edges
    pool_r=0.55,         # its reach, of the frame's diagonal
    shade=0.06,          # each sheet a touch lighter or darker than the next (not all one tone)
    back=0.55,           # a face-down sheet's print, seen through its paper: this much of its ink
    back_blur=2.0,       # px: and this soft
    tooth=0.010,         # the paper's surface
    gray=0.0,            # 1: black and white
    echo=1.0,            # the prints under the top one, this much of their ink (002: all of it)
    sheets=5,            # how many of SHEETS, from the top (1: the top sheet alone)
    grain=0.035, grain_ends=0.85, grain_lights=0.3,
)

# the sheets, bottom to top: (x, y) of the middle off the frame's, of its width and height; turn,
# degrees; how it lies: "up" (face up, the right way), "turned" (face up, upside down), "down" (face
# down, mirrored left to right), "down-turned" (face down and upside down: mirrored top to bottom)
SHEETS = [
    (0.012, 0.014, 2.2, "up"),
    (-0.014, -0.009, -1.8, "turned"),
    (-0.007, -0.016, 2.8, "down"),
    (0.011, 0.008, -1.3, "down-turned"),
    (0.000, 0.000, -0.4, "up"),
]


def to_lin(x):
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def to_srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)


def place(img, w, h, cx, cy, turn):
    """img (RGBA) turned by turn degrees, its middle at (cx, cy) on a w x h frame: float RGBA."""
    t = img.rotate(turn, resample=Image.BICUBIC, expand=True)
    out = Image.new("RGBA", (w, h), (255, 255, 255, 0))
    out.paste(t, (round(cx - t.width / 2), round(cy - t.height / 2)), t)
    return np.asarray(out, np.float32) / 255


def make(src, P, seed=7):
    W, H = int(P["W"]), int(P["H"])
    poster = Image.open(src).convert("RGB")
    pw = round(W * P["size"]); ph = round(pw * poster.height / poster.width)
    p = np.asarray(poster.resize((pw, ph), Image.LANCZOS), np.float32) / 255
    if P["gray"]:
        p = np.repeat(grade.lum(p)[..., None], 3, -1)
    # the ink, as what it lets through: the print's white (its lightest) is bare paper
    ink = to_lin(p) / np.percentile(to_lin(p), 99.5, axis=(0, 1))
    ink = np.clip(ink, 0, 1)
    rng = np.random.default_rng(seed + 1)
    tooth = gaussian_filter(rng.standard_normal((ph, pw)).astype(np.float32), 0.8)
    tooth *= P["tooth"] / max(float(tooth.std()), 1e-6)
    def paper(ink):
        a = np.concatenate([np.clip(ink * (1 + tooth[..., None]), 0, 1),
                            np.ones((ph, pw, 1), np.float32)], -1)
        return Image.fromarray((a * 255 + 0.5).astype(np.uint8))
    # face down, the print is under the paper: seen through it, softer and fainter
    back = 1 - P["back"] * (1 - np.stack([gaussian_filter(ink[..., c], P["back_blur"])
                                          for c in range(3)], -1))
    face_up, face_down = paper(ink), paper(back)
    lies = {"up": face_up,
            "turned": face_up.transpose(Image.Transpose.ROTATE_180),
            "down": face_down.transpose(Image.Transpose.FLIP_LEFT_RIGHT),
            "down-turned": face_down.transpose(Image.Transpose.FLIP_TOP_BOTTOM)}

    R, T = P["R"], P["T"]
    stack = np.full((H, W, 3), to_lin(np.float32(P["ground"])), np.float32)
    cx0, cy0 = W / 2, H / 2 - P["rise"] * H
    n = len(SHEETS)
    for i, (dx, dy, turn, lie) in enumerate(SHEETS):
        if i < n - int(P["sheets"]):   # only the top ones of the pile
            continue
        s = place(lies[lie], W, H, cx0 + dx * W, cy0 + dy * H, turn)
        f, m = s[..., :3], s[..., 3:]
        if i < len(SHEETS) - 1:   # the prints under the top one: their ink this faint
            f = 1 - P["echo"] * (1 - f)
        under = np.stack([gaussian_filter(stack[..., c], P["diffuse"]) for c in range(3)], -1)
        r = R * (1 + P["shade"] * ((i % 2) * 2 - 1) * (1 - i / n))
        mine = f * (r + T * T * under / (1 - r * under))
        stack = stack * (1 - m) + mine * m

    # one light from above, its pool a little above the middle
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.hypot(xx - W / 2, yy - H * 0.46) / np.hypot(W, H)
    light = P["light"] * (1 - P["pool"] * np.clip(d / P["pool_r"], 0, 1) ** 2)
    a = to_srgb(stack * light[..., None]).astype(np.float32)

    a = grade.grain(a, P, seed)
    if P["gray"]:
        a = np.repeat(grade.lum(a)[..., None], 3, -1)
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


if __name__ == "__main__":
    src, out = sys.argv[1], sys.argv[2]
    P, seed = grade.parse(sys.argv[3:], DEFAULTS)
    img = make(src, P, seed)
    if out.lower().endswith((".jpg", ".jpeg")):  # as grade.py saves: the red type's color kept sharp
        img.save(out, quality=90, subsampling=0, optimize=True, progressive=True)
    else:
        img.save(out)
