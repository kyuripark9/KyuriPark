"""Remakes Work's stage tiles: each one's still and 6-second loop (README.md here).

    python3 tools/tile-stage/make.py typelab clack nbcu   (or: all)
    (Light Life's tile, the lamp itself in a sky, is made by lamp.py; Editorial Collection's,
    its posters on a stone wall, by posters.py.)
    python3 tools/tile-stage/make.py nbcu --out /some/folder   (somewhere else, to compare)

Writes stage.jpg (1440 x 2000) and stage.mp4 (720 x 1000, 6 s, 30 fps, H.264, silent; TypeLab's,
Clack's and NBCUniversal's 1440 x 2000, their loop_scale) into the project's image folder. (typelab-page: not a
tile, TypeLab's page's opening iMac, stage-desktop.jpg and .mp4, 2160 x 2000.) (A wide tile, made as Editorial Collection's book was until
2026-11-28, `halves`: its two halves, <out>-left.jpg and -right.jpg, and one loop for both,
1440 x 1000.)
Needs Google Chrome, the node in ~/Documents/Portfolio/Ai projects/TypeLab/.tools (or NODE),
TypeLab's tools/browser/cdp.mjs, and an ffmpeg with libx264 (FFMPEG, or
`python3 -m pip install --user imageio-ffmpeg`). The frames go in a temporary folder, deleted
after each tile (about 100 MB at a time).
"""
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
NODE = os.environ.get("NODE", os.path.expanduser(
    "~/Documents/Career/Portfolio/Ai projects/TypeLab/.tools/node/bin/node"))
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PORT = int(os.environ.get("CDP_PORT", "9391"))
N = 180  # frames in a loop: 6 s at 30 fps (a tile's "frames" may make it longer: NBCUniversal's)
# Editorial Collection's Pattern Book, its print file (book.html's "pattern")
PATTERN_BOOK = os.environ.get("PATTERN_BOOK", os.path.expanduser(
    "~/Documents/Portfolio/Sejong/Editorial/Pattern book/Pattern Book.pdf"))

# start: the loop's first frame, and the still (the moment that shows the work best);
# crossfade: frames past N captured to fade into the first ones (Clack's print sinking back)
TILES = {
    # loop_scale 2: its loop 1440 x 2000, not 720 x 1000, so the app's small type stays sharp on a
    # tile (the user's ask, 2026-11-28: "여전히 화면이 침침하고 그리드가 시야를 방해하는 것으로 보여")
    # room="day" would make a tile in stage.html's day room, a bright studio (README.md here); tried
    # on TypeLab's, Clack's and NBCUniversal's on 2026-12-11 (the user's ask: the site read dark
    # and gloomy) and taken back the same day (the user: "검은 배경이었던 work 썸네일들이 더
    # 디자인적으로 나았던거 같아"), so all three are in the black room again
    "typelab": dict(capture=True, device="desktop", glow="255,246,232", start=0, loop_scale=2,
                    out="assets/images/typelab/stage"),
    # TypeLab's page opens on that iMac, beside its phone (content/projects.json's "hero"), near
    # a window tall, where the tile's loop, its app captured at 1.25x and staged at 1440 x 2000,
    # showed its type soft beside the phone's (the user's ask, 2026-12-11: "타입랩의 이 랩탑의
    # 화면의 화질이 모바일 화면에 비해 너무 떨어져"): the same drag captured at 2x (dpr), staged at 3
    # (2160 x 3000), cut to the middle two thirds the page shows of it (crop_h: 2160 x 2000), kept
    # finer (crf 18). Its own file, stage-desktop, so the tile's loop stays its size.
    "typelab-page": dict(capture="typelab", dpr=2, device="desktop", glow="255,246,232", start=0,
                         loop_scale=3, still_scale=3, crop_h=2 / 3, crf=18,
                         out="assets/images/typelab/stage-desktop"),
    # TypeLab's page, that iMac with My designs on it, its twelve fonts scrolled through (since 2026-12-23, the
    # user's Figma frame: "My design desktop screen"). DESIGNS: the list's JSON, as typelab-figures/tall.py makes it.
    "typelab-library": dict(capture=True, dpr=2, device="desktop", glow="255,246,232", start=0, frames=240,
                            loop_scale=2, still_scale=2, crop_h=2 / 3, crf=19,
                            out="assets/images/typelab/stage-library"),
    "clack": dict(capture=True, device="laptop", glow="60,95,210", start=90, crossfade=24,
                  loop_scale=2, out="assets/images/clack/stage"),  # its screen sharp too, the same day
    # Clack's page opens on that MacBook as its tile does (the user's ask, 2026-12-11: the first
    # screen "홈 워크 페이지에서 사용한 썸네일 이미지와 같은 애니메이션으로"), a window wide: the
    # same stroke captured at 2x, staged at 3, cut to the band round the laptop (crop_h of the
    # height from crop_y down: the laptop sits a little under the frame's middle), crf 18
    "clack-page": dict(capture="clack", dpr=2, device="laptop", glow="60,95,210", start=90,
                       crossfade=24, loop_scale=3, still_scale=3, crop_h=0.5, crop_y=0.35, crf=18,
                       out="assets/images/clack/stage-page"),
    # Light Life's is the lamp itself in a sky since 2026-11-28 (the user's asks): lamp.py
    # NBCUniversal's work is shown on request only (its page locked: README, Locked projects),
    # so its tile is a globe on the stage, not the work (globe.html), since 2026-11-28
    # (frames: its loop is a whole turn, 24 s, as the land comes round only once a turn)
    # loop_scale 2 since 2026-12-14: its loop 1440 x 2000, the still's size, as its page opens on
    # it a window wide, where the 720 x 1000 loop was stretched about 2.5 times and its steel and
    # letters went soft (the user's ask, with the page: "지구본 백터화로 화질 높여줘"); crf 26, not
    # 22: 7.8 MB, not 13.2, its picture the same (SSIM 0.989 against 22's, the difference its grain)
    "nbcu": dict(globe="nbcu", start=0, frames=720, loop_scale=2, crf=26,
                 out="assets/images/nbcuniversal/stage"),
    # Editorial Collection's is its posters on a stone wall since 2026-11-28 (the user's ask):
    # posters.py. Its book (book.html) was, until then:
    # "editorial": dict(book="editorial", start=0, halves=True,
    #                   out="assets/images/pieces/editorial-stage"),
    # The book opens Editorial Collection's page since 2026-11-30 (its "opener" in projects.json),
    # near a window wide, so its loop is made at 2 (2880 x 2000) and kept finer (crf 18): at 1440
    # x 1000 its hairline construction lines faded and broke, and their pink and blue, kept at
    # half that again, ran (the user's ask: "화질이 떨어져보이는 이유 분석", then "그렇게 해줘")
    "editorial-book": dict(book="editorial", start=0, halves=True, loop_scale=2, crf=18,
                           out="assets/images/pieces/editorial-book"),
    # Not a tile: Editorial Collection's Pattern Book, a work on its page, beside Mock & Proper
    # (since 2026-12-14, the user's ask: the pattern book too, its spreads turning as the font
    # book's do), on the same stage (book.html's "pattern"), its frame 1440 x 1000, the shape of
    # the page's wide cell, made at 2 (2880 x 2000) and kept finer, for its pages' hairlines, as
    # the font book's. Its pages drawn from its PDF's vectors (pdf: its 42 pages, pdf_scale px a
    # point, by pdfpage.swift: a page 1682 px wide, its narrow inserts 420) into the temporary
    # folder, for book.html. frames: ten spreads, a second each (since the same evening, the
    # user's asks: its insert too, one leaf, on the left, then turned over to the right; three
    # more spreads, one less).
    "editorial-pattern-book": dict(book="pattern", pdf=PATTERN_BOOK, pdf_pages=42, pdf_scale=2,
                                   start=0, frames=300, loop_scale=2, crf=18,
                                   out="assets/images/pieces/editorial-pattern-book"),
}


def find_ffmpeg():
    if os.environ.get("FFMPEG"):
        return os.environ["FFMPEG"]
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        pass
    if shutil.which("ffmpeg"):
        return shutil.which("ffmpeg")
    sys.exit("Needs ffmpeg with libx264: python3 -m pip install --user imageio-ffmpeg, "
             "or set FFMPEG to one.")


def start_chrome(work):
    proc = subprocess.Popen(
        [CHROME, "--headless=new", f"--remote-debugging-port={PORT}",
         f"--user-data-dir={os.path.join(work, 'chrome')}", "--no-first-run",
         "--no-default-browser-check", "--hide-scrollbars", "about:blank"],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(40):
        try:
            urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/version", timeout=1)
            return proc
        except OSError:
            time.sleep(0.5)
    proc.kill()
    sys.exit(f"Chrome didn't come up on port {PORT}.")


def node(*args):
    subprocess.run([NODE, *args], check=True, env={**os.environ, "CDP_PORT": str(PORT)})


def make(name, t, work, ff, out_dir):
    print(f"{name}: ", end="", flush=True)
    tmp = os.path.join(work, name)
    frames, staged, still = (os.path.join(tmp, d) for d in ("frames", "staged", "still"))
    start, xf, n = t["start"], t.get("crossfade", 0), t.get("frames", N)
    os.environ["ROOM"] = t.get("room", "")  # render.mjs: stage.html's room
    assert start >= xf, "the still can't be one of the crossfaded frames"
    if t.get("capture"):
        print("capturing, ", end="", flush=True)
        app = t["capture"] if isinstance(t["capture"], str) else name
        node(os.path.join(HERE, "capture.mjs"), app, frames, *([str(t["dpr"])] if t.get("dpr") else []))
        print("staging, ", end="", flush=True)
        node(os.path.join(HERE, "render.mjs"), "screen", frames, staged, str(t.get("loop_scale", 1)),
             t["glow"], t["device"])
        node(os.path.join(HERE, "render.mjs"), "screen", frames, still, str(t.get("still_scale", 2)),
             t["glow"], t["device"], str(start))
    else:
        os.environ["BOOK_PAGES"] = ""  # render.mjs: a book's pages, drawn from its PDF here
        if t.get("pdf"):
            print("drawing its pages, ", end="", flush=True)
            pages = os.path.join(tmp, "pages")
            os.makedirs(pages)
            draws = [subprocess.Popen(["swift", os.path.join(HERE, "pdfpage.swift"), t["pdf"],
                                       str(n), f"{t['pdf_scale']}x", os.path.join(pages, f"{n}.png")])
                     for n in range(1, t["pdf_pages"] + 1)]
            if any(d.wait() for d in draws):
                sys.exit(f"Couldn't draw the pages of {t['pdf']}.")
            os.environ["BOOK_PAGES"] = pages
        print("staging, ", end="", flush=True)
        kind = next(k for k in ("book", "globe", "print") if t.get(k))
        node(os.path.join(HERE, "render.mjs"), kind, t[kind], staged, str(t.get("loop_scale", 1)))
        node(os.path.join(HERE, "render.mjs"), kind, t[kind], still, "2", str(start))

    # the loop: its first frames faded in from the frames captured past its end, then begun at
    # `start`, so it opens on the still
    def frame(i):
        return os.path.join(staged, f"{i:04d}.jpg")
    seq = os.path.join(tmp, "seq")
    os.makedirs(seq)
    for i in range(xf):
        a = i / xf
        blended = os.path.join(tmp, f"blend-{i:04d}.jpg")
        subprocess.run([ff, "-loglevel", "error", "-y", "-i", frame(i), "-i", frame(n + i),
                        "-filter_complex", f"[0][1]blend=all_expr='A*{a}+B*(1-{a})'",
                        "-frames:v", "1", "-q:v", "2", blended], check=True)
    for j in range(n):
        i = (j + start) % n
        src = os.path.join(tmp, f"blend-{i:04d}.jpg") if i < xf else frame(i)
        os.symlink(src, os.path.join(seq, f"{j:04d}.jpg"))
    print("encoding", flush=True)
    base = (os.path.join(out_dir, f"{name}-{os.path.basename(t['out'])}") if out_dir
            else os.path.join(ROOT, t["out"]))
    # crop_h: only that share of the frame's height, from its middle, or from crop_y of the way
    # down (even, for H.264)
    top = (f"trunc(ih*{t['crop_y']}/2)*2" if t.get("crop_y") is not None
           else f"trunc(ih*(1-{t.get('crop_h', 1)})/4)*2")
    crop = ([f"crop=iw:trunc(ih*{t['crop_h']}/2)*2:0:{top}"] if t.get("crop_h") else [])
    vf = ["-vf", crop[0]] if crop else []
    subprocess.run([ff, "-loglevel", "error", "-y", "-framerate", "30",
                    "-i", os.path.join(seq, "%04d.jpg"), *vf, "-c:v", "libx264", "-preset", "slow",
                    "-crf", str(t.get("crf", 22)), "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an",
                    base + ".mp4"], check=True)
    png = os.path.join(still, f"{start:04d}.png")
    if t.get("halves"):
        for side, x in (("left", 0), ("right", 1440)):
            subprocess.run([ff, "-loglevel", "error", "-y", "-i", png, "-vf",
                            f"crop=1440:2000:{x}:0", "-q:v", "3", f"{base}-{side}.jpg"], check=True)
    else:
        if crop:
            cut = os.path.join(tmp, "still-cut.png")
            subprocess.run([ff, "-loglevel", "error", "-y", "-i", png, *vf, cut], check=True)
            png = cut
        subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "88", png,
                        "--out", base + ".jpg"], check=True, capture_output=True)
        # progressive, so a page shows the whole still at once and sharpens it as it loads, not
        # top down (since 2026-12-13, TypeLab's hero: "이미지도 바로 나오게"); its tables kept
        from PIL import Image
        with Image.open(base + ".jpg") as still:
            still.load()
            still.save(base + ".jpg", "JPEG", quality="keep", progressive=True, optimize=True)
    shutil.rmtree(tmp)


def main():
    args = sys.argv[1:]
    out_dir = None
    if "--out" in args:
        k = args.index("--out")
        out_dir = os.path.abspath(args[k + 1])
        os.makedirs(out_dir, exist_ok=True)
        del args[k:k + 2]
    names = list(TILES) if args == ["all"] else args
    if "light-life" in names:
        sys.exit("Light Life's tile is the lamp in a sky now: python3 tools/tile-stage/lamp.py")
    if "editorial" in names:
        sys.exit("Editorial Collection's tile is its posters on a wall now: "
                 "python3 tools/tile-stage/posters.py")
    unknown = [n for n in names if n not in TILES]
    if not names or unknown:
        sys.exit(f"Which tiles? {', '.join(TILES)}, or all." + (f" (Not: {', '.join(unknown)}.)" if unknown else ""))
    ff = find_ffmpeg()
    work = tempfile.mkdtemp(prefix="tile-stage-")
    chrome = start_chrome(work)
    try:
        for name in names:
            make(name, TILES[name], work, ff, out_dir)
    finally:
        chrome.kill()
        chrome.wait()
        shutil.rmtree(work, ignore_errors=True)


if __name__ == "__main__":
    main()
