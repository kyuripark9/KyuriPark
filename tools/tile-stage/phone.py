"""Phones on the black stage: Palette's cell on Archive, and TypeLab's page's phone (below).

    python3 tools/tile-stage/phone.py                       Palette's (or --out /some/folder, to compare)
    python3 tools/tile-stage/phone.py typelab               TypeLab's
    python3 tools/tile-stage/phone.py typelab --circle      TypeLab's second: a circle of the o's grid
                                                            resized (stage-phone-circle.jpg/.mp4;
                                                            off the page since 2026-12-13: finder.py's
                                                            iPad took its cell)
    python3 tools/tile-stage/phone.py typelab --effects     its third: fills tapped (stage-phone-effects)
    python3 tools/tile-stage/phone.py typelab --points      a point of the Q pulled (stage-phone-points)
    python3 tools/tile-stage/phone.py lightlife             Light Life's app on the phone, stills (light-life/phone-routine|health|make.jpg)
    python3 tools/tile-stage/phone.py typelab --library     My designs, a still (stage-phone-library.jpg;
                                                            DESIGNS: the list's JSON, as tall.py makes it)

TypeLab's (since 2026-12-04, TypeLab's page, row 10, its usability test, the user's ask, with the
Work tile's iMac: "이 대표 썸네일 영상과 모바일 버전 영상을 넣는게 어때?"): the tile's drag on a phone,
in step with it, captured from typelab.ink by touch (capture.mjs typelab-phone, 390 x 797 at 2x).
An iPhone's screen is 390 x 844 with its status bar over the top 47, and TypeLab leaves no room for
it (no safe-area inset), so the page goes in under a band of its header's own color, where the
island sits, nothing in it (no clock or battery drawn), as the app on a home screen. A headless
phone draws no finger, so a touch mark is drawn where it held the line (TOUCH), a soft gray disc,
as iOS shows touches. No grain and no grade, as the iMac's screen on the tile. Writes
assets/images/typelab/stage-phone.jpg (the still, the loop's first frame) and stage-phone.mp4 (6 s,
30 fps, 1080 x 1500, as Palette's). Needs the internet (typelab.ink).

Palette's cell on Archive: its walkthrough playing on a phone on the black stage (README.md here,
Palette's phone). Since 2026-11-29, the user's ask, with the cell of its phone among tubes in a
sky (010) and TypeLab's tile: "이 gif 대신에, ... 위에 비디오를 보여주는 폰 화면을 틀어줘. ...
예를 들어 이렇게".

    python3 tools/tile-stage/phone.py                       (or --out /some/folder, to compare)

Writes assets/images/archive/026.jpg (the still, 1080 x 1500: the loop's first frame) and 026.mp4
(the loop, 1080 x 1500, 30 fps, H.264, silent). The phone is stage.html's (?device=phone),
rendered once (render.mjs phone); the recording is laid into its screen's shape (mask.png), at the
screen's size (540 x 1167 from the recording's 592 x 1280, so it stays sharp). Reads the recording
from ~/Documents/Portfolio/Sejong/palette (or PALETTE_VIDEO). Needs Google Chrome, the node make.py
uses, and an ffmpeg with libx264 (as make.py finds it).

Since 2026-11-30 (the user's ask: the app, made in 2024, looked dated, "유저가 그걸 못알아치게하는
방법은 없을까?", then "추천한대로 해줘"), not the whole 2:08 but a loop of about 13 s cut from it
(SEGMENTS): only its stretches with none of the class prototype's Korean callouts over them, none
of its splash, loading, "It's a match" or "Task completed!" screens, and not Explore's pill-framed
cards; the prototype's purple Reset button, in every frame, filled in from around it (RESET); the
screen a little dimmer (DIM) and the whole frame under a fine, fixed grain, multiplied, so its
blacks stay black (GRAIN), so it reads as a phone photographed in the dark rather than as a raw
screen to scrutinize.

Since later on 2026-11-30 (the user's ask, with the loop on Network's screen: "이 영상을 흑백으로
만들고, 보라색 위에 있는 흰색 글자가 안보이는 부분의 대비감을 조절해서 글자가 잘 보이게 해줘"), in black
and white (GRAY): the app's lavender, about (203, 180, 243), comes out of a plain gray nearly as
light as the white type on it (its Project pill, chat bubbles, Join, unread dots, Hall b on the
floor plan, the Meeting card), so a pixel's gray is darkened by how purple it is (blue over green,
red not far over green, so its pinks and reds keep their own gray): the lavender a mid gray, still
lighter than the dark gray of the pills and cards round it, so a picked tab still reads as
picked, and the white type on it bright against it. How purple a pixel is goes by blue's lead
over green out of its blue, so a deep purple and a light one of the same hue are cut alike, and
the cut goes with its square, so a paler, grayer purple is cut much less: the Meeting card's
pale lavender line ("Team Task Of Ideation 1") stays light over the card's deeper purple, which
goes dark; type's soft edges, part purple, darken only in part, so it stays smooth.
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile

os.environ.setdefault("CDP_PORT", "9392")  # not make.py's, so both can run at once
import make  # noqa: E402  (its Chrome, node and ffmpeg)

VIDEO = os.environ.get("PALETTE_VIDEO", os.path.expanduser(
    "~/Documents/Portfolio/Sejong/palette/ＵＩ ｖｉｄｅｏ.mp4"))  # "ＵＩ ｖｉｄｅｏ.mp4"
# (start, end, hold): seconds of the recording (its frames' own times, at 30 fps, as trim reads them:
# a seek with -ss lands up to 0.2 s off), each stretch without a callout over it (checked at 10 fps), its last frame held a little longer where the stretch is short; a hard cut between,
# as a tap changes the screen. It opens on Co House, its still, and ends on Exhibition, whose
# Co House card was tapped for it, so the loop runs round as the app does.
SEGMENTS = [
    (79.75, 82.45, 0),    # Co House: its photo, scrolled down to its floor plan, Hall b lit
    (85.35, 87.25, 0),    # Hall b: its size, daily rental fee and images
    (29.4, 30.1, 0.9),    # Network: artists' works (Vivid Resonance, Words We Weave)
    (61.2, 62.0, 0.7),    # Message: partnering and following
    (64.05, 66.0, 0),     # Serena Woods' chat, down to the project invitation
    (67.05, 67.7, 0.85),  # Seoul Craftsmans' schedule, Oct 20 2024
    (77.65, 78.35, 0.8),  # Exhibition: spaces to rent
]
RESET = (16, 16, 98, 46)  # x, y, w, h in the recording: the prototype's Reset button, filled in
DIM = 0.95                # the screen's light
GRAIN = (0xF8, 14)        # the grain's paper and its spread: a fine, fixed grain, multiplied
GRAY = (0.26, 0.55)       # black and white: a purple's gray cut by this much from this purple
                          # (blue's lead over green, out of blue: the lavender's), less by its
                          # square below it
SCALE = 1.5   # stage.html's 720 x 1000 at 1.5: 1080 x 1500
OUT = "assets/images/archive/026"

TYPELAB_OUT = "assets/images/typelab/stage-phone"
# --circle: the Features grid's phone on the grid (capture.mjs typelab-phone-circle, since 2026-12-13)
TYPELAB_CIRCLE_OUT = "assets/images/typelab/stage-phone-circle"
# --effects: the Features cells' fifth, fills tapped (capture.mjs typelab-phone-effects, since 2026-12-13)
TYPELAB_POINTS_OUT = "assets/images/typelab/stage-phone-points"  # --points (since 2026-12-23)
TYPELAB_EFFECTS_OUT = "assets/images/typelab/stage-phone-effects"
# --library: the Features cells' fifth since 2026-12-13, My designs on the phone, a still (capture.mjs typelab-phone-library)
TYPELAB_LIBRARY_OUT = "assets/images/typelab/stage-phone-library"
STATUS = 47        # an iPhone's status bar, CSS px over the page: 390 x 844 less the 797 captured
TOUCH = (16, 0.2, 0.55)   # the touch mark: its radius in CSS px, its gray's opacity, its rim's (white)


def typelab(args):
    mode = ("circle" if "--circle" in args else "points" if "--points" in args else "effects" if "--effects" in args
            else "library" if "--library" in args else "")
    out = {"circle": TYPELAB_CIRCLE_OUT, "points": TYPELAB_POINTS_OUT, "effects": TYPELAB_EFFECTS_OUT,
           "library": TYPELAB_LIBRARY_OUT}.get(mode, TYPELAB_OUT)
    base = os.path.join(make.ROOT, out)
    if "--out" in args:
        folder = os.path.abspath(args[args.index("--out") + 1])
        os.makedirs(folder, exist_ok=True)
        base = os.path.join(folder, os.path.basename(out))
    from PIL import Image, ImageDraw
    ff = make.find_ffmpeg()
    work = tempfile.mkdtemp(prefix="tile-phone-")
    frames = os.path.join(work, "frames")
    chrome = make.start_chrome(work)
    try:
        print("phone, ", end="", flush=True)
        make.node(os.path.join(make.HERE, "render.mjs"), "phone", "-", work, str(SCALE))
        print("frames, ", end="", flush=True)
        make.node(os.path.join(make.HERE, "capture.mjs"),
                  f"typelab-phone-{mode}" if mode else "typelab-phone", frames)
    finally:
        chrome.kill()
        chrome.wait()
    try:
        with open(os.path.join(work, "screen.json")) as f:
            s = json.load(f)
        with open(os.path.join(frames, "touch.json")) as f:
            touch = json.load(f)
        shots = os.path.join(work, "shots")
        os.makedirs(shots)
        r, gray, rim = TOUCH
        for n, at in enumerate(touch["at"]):
            im = Image.open(os.path.join(frames, f"{n:04d}.jpg")).convert("RGB")
            k = im.width / touch["vw"]                       # the capture's pixels to a CSS px
            band = round(STATUS * k)
            # the header's color, from its corner above the menu button
            px = sorted(im.crop((0, 0, round(12 * k), round(4 * k))).getdata())
            screen = Image.new("RGB", (im.width, im.height + band), px[len(px) // 2])
            screen.paste(im, (0, band))
            # the finger: a soft gray disc with a light rim, drawn at 4x and brought down
            q = 4
            mark = Image.new("RGBA", (round(2 * r * k * q) + 8 * q,) * 2, (0, 0, 0, 0))
            d = ImageDraw.Draw(mark)
            m = 4 * q
            d.ellipse((m, m, mark.width - m, mark.height - m), fill=(40, 40, 40, round(255 * gray)),
                      outline=(255, 255, 255, round(255 * rim)), width=round(1.2 * k * q))
            mark = mark.resize((mark.width // q, mark.height // q), Image.LANCZOS)
            if at and at.get("a", 1) > 0:   # (a tap's mark fades after it: "a"; none between taps)
                if at.get("a", 1) < 1:
                    mark.putalpha(mark.getchannel("A").point(lambda v, a=at["a"]: round(v * a)))
                cx, cy = at["x"] * k, (at["y"] + STATUS) * k
                screen.paste(mark, (round(cx - mark.width / 2), round(cy - mark.height / 2)), mark)
            screen.resize((s["w"], s["h"]), Image.LANCZOS).save(os.path.join(shots, f"{n:04d}.png"))
        graph = (f"[2:v]format=rgb24,pad=iw+{s['x']}:ih+{s['y']}:{s['x']}:{s['y']}:black,"
                 f"pad=1080:1500:0:0:black[v];"
                 f"[1:v]format=gray[m];[v][m]alphamerge=shortest=1[va];"
                 f"[0:v][va]overlay=0:0:shortest=1:format=auto,format=yuv420p[out]")
        inputs = ["-framerate", "30", "-loop", "1", "-i", os.path.join(work, "body.png"),
                  "-framerate", "30", "-loop", "1", "-i", os.path.join(work, "mask.png"),
                  "-framerate", "30", "-i", os.path.join(shots, "%04d.png")]
        n = len(touch["at"])
        if n > 1:  # (a still, --library, has no loop)
            print(f"encoding {n} frames, ", end="", flush=True)
            subprocess.run([ff, "-loglevel", "error", "-y", *inputs, "-filter_complex", graph,
                            "-map", "[out]", "-frames:v", str(n), "-c:v", "libx264", "-preset", "slow",
                            "-crf", "18", "-movflags", "+faststart", "-an", base + ".mp4"], check=True)
        print("still", flush=True)
        png = os.path.join(work, "still.png")
        subprocess.run([ff, "-loglevel", "error", "-y", *inputs, "-filter_complex",
                        graph.replace(",format=yuv420p[out]", "[out]"),
                        "-map", "[out]", "-frames:v", "1", png], check=True)
        subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "88", png,
                        "--out", base + ".jpg"], check=True, capture_output=True)
    finally:
        shutil.rmtree(work, ignore_errors=True)


LIGHTLIFE_OUT = "assets/images/light-life"
# (all five were on the page for an hour, 2026-12-14; then only Where you live, one black tile among the
# lamp's light ones, the user: the lamp and app band already shows the app's screen; then with it the 2024
# tablet's routine and sunlight health redrawn for the phone, the user: "이 예전버전 UI는 2027 트랜드에
# 맞게, 그리고 모바일 디자인에 맞게 리디자인해줘"; then redrawn again of the app's own parts, the first
# redraw's cards "촌스럽고 Ai 스러워", and Where you live gave way to its Customize your sunlight, "다른 더
# 필요한 화면을 보여줘")
LIGHTLIFE_SCREENS = ("routine", "health", "make")
LIGHTLIFE_TILE = (1200, 1500)   # the page's cells' 4:5, the stage's black carried out to the sides


def lightlife(args):
    """Light Life's app on the phone, one still a screen, for its page (since 2026-12-14, the user's
    ask: as many pictures as TypeLab's page, in an order that tells the story, the 2026 app after the
    2024 tablet): capture.mjs light-life-screens, the prototype's own 390 x 844 screen at 3x, laid into
    stage.html's phone on the black stage at its screen's size, as TypeLab's phones. Writes
    assets/images/light-life/phone-<name>.jpg, 1200 x 1500, the cells' 4:5 (LIGHTLIFE_SCREENS)."""
    folder = os.path.join(make.ROOT, LIGHTLIFE_OUT)
    if "--out" in args:
        folder = os.path.abspath(args[args.index("--out") + 1])
        os.makedirs(folder, exist_ok=True)
    from PIL import Image
    work = tempfile.mkdtemp(prefix="tile-phone-")
    frames = os.path.join(work, "frames")
    chrome = make.start_chrome(work)
    try:
        print("phone, ", end="", flush=True)
        make.node(os.path.join(make.HERE, "render.mjs"), "phone", "-", work, str(SCALE))
        print("screens, ", end="", flush=True)
        make.node(os.path.join(make.HERE, "capture.mjs"), "light-life-screens", frames)
    finally:
        chrome.kill()
        chrome.wait()
    try:
        with open(os.path.join(work, "screen.json")) as f:
            s = json.load(f)
        body = Image.open(os.path.join(work, "body.png")).convert("RGB")
        mask = Image.open(os.path.join(work, "mask.png")).convert("L")
        for name in LIGHTLIFE_SCREENS:
            shot = Image.open(os.path.join(frames, name + ".png")).convert("RGB")
            screen = Image.new("RGB", body.size, (0, 0, 0))
            screen.paste(shot.resize((s["w"], s["h"]), Image.LANCZOS), (s["x"], s["y"]))
            out = Image.composite(screen, body, mask.crop((0, 0) + body.size) if mask.size != body.size else mask)
            tile = Image.new("RGB", LIGHTLIFE_TILE, (0, 0, 0))
            tile.paste(out, ((tile.width - out.width) // 2, (tile.height - out.height) // 2))
            tile.save(os.path.join(folder, f"phone-{name}.jpg"), quality=90, progressive=True)
            print(name, end=" ", flush=True)
        print()
    finally:
        shutil.rmtree(work, ignore_errors=True)


def main():
    args = sys.argv[1:]
    if args[:1] == ["typelab"]:
        return typelab(args[1:])
    if args[:1] == ["lightlife"]:
        return lightlife(args[1:])
    base = os.path.join(make.ROOT, OUT)
    if "--out" in args:
        folder = os.path.abspath(args[args.index("--out") + 1])
        os.makedirs(folder, exist_ok=True)
        base = os.path.join(folder, os.path.basename(OUT))
    if not os.path.exists(VIDEO):
        sys.exit(f"No recording at {VIDEO} (set PALETTE_VIDEO).")
    ff = make.find_ffmpeg()
    work = tempfile.mkdtemp(prefix="tile-phone-")
    chrome = make.start_chrome(work)
    try:
        print("phone, ", end="", flush=True)
        make.node(os.path.join(make.HERE, "render.mjs"), "phone", "-", work, str(SCALE))
    finally:
        chrome.kill()
        chrome.wait()
    try:
        with open(os.path.join(work, "screen.json")) as f:
            s = json.load(f)
        body, mask = (os.path.join(work, n) for n in ("body.png", "mask.png"))
        # the recording, its Reset filled in, at the screen's size and a little dimmer, cut to
        # SEGMENTS; laid on the phone through the screen's shape, and the grain over it all
        n = len(SEGMENTS)
        rx, ry, rw, rh = RESET
        graph = (f"[2:v]fps=30,delogo=x={rx}:y={ry}:w={rw}:h={rh},"
                 f"scale={s['w']}:{s['h']}:flags=lanczos,setsar=1,"
                 f"colorchannelmixer=rr={DIM}:gg={DIM}:bb={DIM},split={n}"
                 + "".join(f"[s{i}]" for i in range(n)) + ";")
        for i, (a, b, hold) in enumerate(SEGMENTS):
            graph += f"[s{i}]trim=start={a}:end={b},setpts=PTS-STARTPTS"
            if hold:  # in frames (its stop_duration is passed over after a trim)
                graph += f",tpad=stop_mode=clone:stop={round(hold * 30)}"
            graph += f"[c{i}];"
        paper, spread = GRAIN
        # its gray (Rec. 709's weights), less where it is purple: p, blue over green (out of
        # blue, below); w, how far it is a purple and not a pink or magenta (red well under
        # blue's lead over green)
        full, most = GRAY
        gray = ("st(0,r(X,Y));st(1,g(X,Y));st(2,b(X,Y));"
                "st(3,max(ld(2)-ld(1),0));"
                "st(4,clip((0.7*ld(3)-(ld(0)-ld(1)))/8,0,1));"
                "(0.2126*ld(0)+0.7152*ld(1)+0.0722*ld(2))"
                f"*(1-{most}*pow(min(ld(3)*ld(4)/max(ld(2),1)/{full},1),2))")
        graph += ("".join(f"[c{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=0,"
                  # numbered afresh, frame by frame: the held frames' times otherwise
                  # repeat, and the overlay below keeps only one of each
                  f"setpts=N/(30*TB),"
                  f"format=gbrp,geq=r='{gray}':g='{gray}':b='{gray}',"
                  f"pad=iw+{s['x']}:ih+{s['y']}:{s['x']}:{s['y']}:black,"
                  f"pad=1080:1500:0:0:black[v];"
                  f"[1:v]format=gray[m];[v][m]alphamerge=shortest=1[va];"
                  f"[0:v][va]overlay=0:0:shortest=1:format=auto,format=gbrp[ph];"
                  f"color=c=0x{paper:02x}{paper:02x}{paper:02x}:s=1080x1500:r=30,format=gray,"
                  f"noise=alls={spread}:allf=u,format=gbrp[g];"
                  # the phone's body in black and white too
                  f"[ph][g]blend=all_mode=multiply:shortest=1,hue=s=0,format=yuv420p[out]")
        inputs = ["-framerate", "30", "-loop", "1", "-i", body,
                  "-framerate", "30", "-loop", "1", "-i", mask, "-i", VIDEO]
        # the phone's images and the grain run forever: the loop ends with its cuts
        frames = round(sum(b - a + hold for a, b, hold in SEGMENTS) * 30)
        print(f"encoding {frames} frames, ", end="", flush=True)
        subprocess.run([ff, "-loglevel", "error", "-y", *inputs, "-filter_complex", graph,
                        "-map", "[out]", "-frames:v", str(frames), "-c:v", "libx264",
                        "-preset", "slow", "-crf", "20", "-movflags", "+faststart", "-an",
                        base + ".mp4"], check=True)
        print("still", flush=True)
        png = os.path.join(work, "still.png")
        subprocess.run([ff, "-loglevel", "error", "-y", *inputs, "-filter_complex", graph,
                        "-map", "[out]", "-frames:v", "1", png], check=True)
        subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "88", png,
                        "--out", base + ".jpg"], check=True, capture_output=True)
    finally:
        shutil.rmtree(work, ignore_errors=True)


if __name__ == "__main__":
    main()
