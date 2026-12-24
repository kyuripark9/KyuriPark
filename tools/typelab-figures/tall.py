"""TypeLab's page, its Features cells on paper: the whole app in a tall window, in use (since 2026-12-13, the user's ask
of the cells cut from the demo recording: "이 화면들 화면이 잘려보이지 않게, 가로 세로로. 그리고 위 아래 부분을
여백으로 두지 말것"). tall.mjs records typelab.ink at 780 x 1258, the cells' own shape, while the pointer moves on a
plan; this lays macOS's own cursor on each frame where the plan has the pointer (cursor.swift's pictures, the arrow or
the pointing hand, as the app sets it there), takes the screencast's frames at 30 fps, runs the last few into the first
for a seamless loop and writes tall-NAME.mp4 and its poster, tall-NAME.jpg, 960 x 1548, to assets/images/typelab:

    python3 tools/typelab-figures/tall.py [style points library export] [--out FOLDER]

style: Start with a style, Fat Face and then Didone picked. points: Didone's Q in Points, the tail's end point dragged
down and back. library: My designs with twelve fonts, sorted by Name and by Recent again (its list made by the LinkedIn
kit's designs.mts, in the TypeLab folder). export: the Export window, four styles picked and Download pressed, held on
"Building…" (since 2026-12-13, in the Finder cell's place), in a 680 x 1097 window since later that day, where the app
lays the window out in one column, larger in the cell (tall.mjs's W). Runs its own headless Chrome (CDP_PORT, 9396), at twice the pixels, and
needs Swift (for the cursors), an ffmpeg with libx264 (imageio-ffmpeg) and Pillow."""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
TYPELAB = os.path.expanduser("~/Documents/Career/Portfolio/Ai projects/TypeLab")
NODE = os.environ.get("NODE", os.path.join(TYPELAB, ".tools/node/bin/node"))
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PORT = int(os.environ.get("CDP_PORT", "9396"))
SIZE = (960, 1548)   # 780 x 1258 CSS px, as the cells show them (a 635px cell at 1920 wide, at twice the pixels)
FPS = 30
FADE = 6             # frames: the loop's last run into its first
NAMES = ("style", "points", "library", "export")


def ffmpeg():
    if os.environ.get("FFMPEG"):
        return os.environ["FFMPEG"]
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        sys.exit("Needs ffmpeg with libx264: python3 -m pip install --user imageio-ffmpeg, or set FFMPEG to one.")


def start_chrome(work):
    proc = subprocess.Popen(
        [CHROME, "--headless=new", f"--remote-debugging-port={PORT}", f"--user-data-dir={os.path.join(work, 'chrome')}",
         "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "--force-device-scale-factor=2",
         "--window-size=780,1258", "about:blank"],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(40):
        try:
            urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/version", timeout=1)
            return proc
        except OSError:
            time.sleep(0.5)
    proc.kill()
    sys.exit(f"Chrome didn't come up on port {PORT}.")


def cursors(work):
    folder = os.path.join(work, "cursors")
    subprocess.run(["swift", os.path.join(HERE, "cursor.swift"), folder, "2"], check=True, stdout=subprocess.DEVNULL)
    k = 2
    # hot spots: NSCursor.arrow's (4, 4) pt, NSCursor.pointingHand's (13, 8) pt, its fingertip (as cursor.py)
    return {kind: (Image.open(os.path.join(folder, f"{kind}.png")).convert("RGBA"), hot)
            for kind, hot in (("arrow", (4 * k, 4 * k)), ("hand", (13 * k, 8 * k)))}


def make(name, work, ff, cur, out):
    frames = os.path.join(work, name)
    env = {**os.environ, "CDP_PORT": str(PORT)}
    if name == "library":
        env["DESIGNS"] = os.path.join(work, "designs.json")
        if not os.path.exists(env["DESIGNS"]):
            subprocess.run(["sh", "tools/node.sh", "npx", "tsx", "ad/linkedin/source/designs.mts", env["DESIGNS"]],
                           cwd=TYPELAB, check=True, stdout=subprocess.DEVNULL)
    subprocess.run([NODE, os.path.join(HERE, "tall.mjs"), name, frames], check=True, env=env)
    with open(os.path.join(frames, "frames.json")) as f:
        shots = json.load(f)
    with open(os.path.join(frames, "ptr.json")) as f:
        ptr = json.load(f)
    seq = []
    j = 0
    for n, at in enumerate(ptr["at"]):
        t = shots["t0"] + n / FPS            # the screen as it was then: its last frame by that time
        while j + 1 < len(shots["at"]) and shots["at"][j + 1] <= t:
            j += 1
        im = Image.open(os.path.join(frames, f"{j:04d}.jpg")).convert("RGBA")
        k = im.width / ptr["vw"]
        pic, hot = cur[at["kind"]]
        im.alpha_composite(pic, (round(at["x"] * k - hot[0]), round(at["y"] * k - hot[1])))
        seq.append(im.convert("RGB").resize(SIZE, Image.LANCZOS))
    for i in range(FADE):  # the seam: the last FADE frames run into the first FADE, and the loop starts after them
        seq[-FADE + i] = Image.blend(seq[-FADE + i], seq[i], (i + 1) / (FADE + 1))
    seq = seq[FADE:]
    base = os.path.join(out, f"tall-{name}")
    enc = subprocess.Popen([ff, "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
                            "-s", f"{SIZE[0]}x{SIZE[1]}", "-r", str(FPS), "-i", "-",
                            "-vf", "scale=out_color_matrix=bt709:out_range=tv",
                            "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p",
                            "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                            "-movflags", "+faststart", "-an", base + ".mp4"], stdin=subprocess.PIPE)
    for im in seq:
        enc.stdin.write(im.tobytes())
    enc.stdin.close()
    if enc.wait():
        sys.exit(f"{name}: the encoder failed")
    seq[0].save(base + ".jpg", quality=88)
    print(f"{base}.mp4  {len(seq) / FPS:.1f} s  {os.path.getsize(base + '.mp4') / 1e6:.2f} MB")


def main():
    args = sys.argv[1:]
    out = os.path.join(ROOT, "assets/images/typelab")
    if "--out" in args:
        i = args.index("--out")
        out = os.path.abspath(args[i + 1])
        del args[i:i + 2]
        os.makedirs(out, exist_ok=True)
    names = args or list(NAMES)
    bad = [n for n in names if n not in NAMES]
    if bad:
        sys.exit(f"No such cell: {', '.join(bad)} (there are {', '.join(NAMES)})")
    ff = ffmpeg()
    work = tempfile.mkdtemp(prefix="typelab-tall-")
    chrome = start_chrome(work)
    try:
        cur = cursors(work)
        for name in names:
            make(name, work, ff, cur, out)
    finally:
        chrome.kill()
        chrome.wait()
        shutil.rmtree(work, ignore_errors=True)


if __name__ == "__main__":
    main()
