"""Clack's project page, made from Clack itself (README.md here):

    python3 tools/clack/make.py hero [--capture]   the first screen's loop: the ten materials, one stroke round them
    python3 tools/clack/make.py stills             the pictures under it, from Clack and its history
    python3 tools/clack/make.py embed              Clack, to play on the page (assets/prototypes/clack)
    python3 tools/clack/make.py chat [--capture]   the page's video: one wait in a Mac's Chrome (chat.mp4)
    python3 tools/clack/make.py cells [--capture]  the page's six cells, Clack on paper and on laptops (cell-*)

hero: capture.mjs hero's frames (with --capture, made first, in a headless Chrome on CDP_PORT; see
capture.mjs), each material's last C frames crossfaded into its first so it loops (the picture healing
back where the stroke went), laid five over five as on the first screen, encoded as materials.mp4 and its
still materials.jpg (the stroke along the bottom row, the top one still healing) in assets/images/clack/.
stills: see stills() below. embed: the Keyboard repo's extension/build.sh into a temporary folder, and its
clack.html (as index.html), clack.js and fonts/ into assets/prototypes/clack/: Clack as its browser
extension carries it, its fonts its own, asking nothing of any other site."""
import os
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
KEYBOARD = os.path.expanduser("~/Documents/Career/Portfolio/Ai projects/Keyboard")
NODE = os.path.expanduser("~/Documents/Career/Portfolio/Ai projects/TypeLab/.tools/node/bin/node")
IDS = ["slime", "cyano", "bubble", "wax", "thock", "gummy", "pudding", "soap", "snow", "sugar"]
N, C = 210, 12            # the loop's frames (7 s at 30 fps, a round of the stroke), and those crossfaded into its start
CELL = (480, 560)         # a material's cell on the first screen, in the loop's pixels
STILL = 120               # the still: the stroke along the bottom row, the top one still healing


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
    sys.exit("Needs ffmpeg with libx264: python3 -m pip install --user imageio-ffmpeg, or set FFMPEG to one.")


def frame(frames, n):
    """The loop's frame n: the ten cells, each crossfaded from its last C frames into its first."""
    W, H = CELL
    out = Image.new("RGB", (W * 5, H * 2))
    for k, id_ in enumerate(IDS):
        im = Image.open(os.path.join(frames, id_, f"{n:04d}.jpg")).convert("RGB").resize(CELL, Image.LANCZOS)
        if n < C:
            tail = Image.open(os.path.join(frames, id_, f"{N + n:04d}.jpg")).convert("RGB").resize(CELL, Image.LANCZOS)
            a = (n + 1) / (C + 1)
            a = a * a * (3 - 2 * a)
            im = Image.blend(tail, im, a)
        out.paste(im, ((k % 5) * W, (k // 5) * H))
    return out


def hero(capture):
    work = tempfile.mkdtemp(prefix="clack-hero-")
    frames = os.environ.get("CLACK_FRAMES") or os.path.join(work, "frames")
    try:
        if capture:
            subprocess.run([NODE, os.path.join(HERE, "capture.mjs"), "hero", frames], check=True)
        out = os.path.join(ROOT, "assets/images/clack")
        W, H = CELL[0] * 5, CELL[1] * 2
        ff = subprocess.Popen([find_ffmpeg(), "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                               "-s", f"{W}x{H}", "-r", "30", "-i", "-", "-c:v", "libx264", "-preset", "slow",
                               "-crf", os.environ.get("CRF", "26"), "-tune", "grain", "-pix_fmt", "yuv420p",
                               "-movflags", "+faststart", "-an", os.path.join(out, "materials.mp4")],
                              stdin=subprocess.PIPE)
        for n in range(N):
            im = frame(frames, n)
            ff.stdin.write(im.tobytes())
            if n == STILL:
                im.save(os.path.join(out, "materials.jpg"), quality=88, optimize=True, progressive=True)
        ff.stdin.close()
        if ff.wait():
            sys.exit("ffmpeg failed")
        for f in ("materials.mp4", "materials.jpg"):
            print(f, os.path.getsize(os.path.join(out, f)) // 1024, "KB")
    finally:
        shutil.rmtree(work, ignore_errors=True)


def embed():
    work = tempfile.mkdtemp(prefix="clack-embed-")
    try:
        build = os.path.join(work, "build")
        subprocess.run(["bash", os.path.join(KEYBOARD, "extension/build.sh"), build], check=True)
        dest = os.path.join(ROOT, "assets/prototypes/clack")
        shutil.rmtree(dest, ignore_errors=True)
        os.makedirs(dest)
        shutil.copy(os.path.join(build, "clack.html"), os.path.join(dest, "index.html"))
        shutil.copy(os.path.join(build, "clack.js"), os.path.join(dest, "clack.js"))
        shutil.copytree(os.path.join(build, "fonts"), os.path.join(dest, "fonts"))
        print("Clack in", os.path.relpath(dest, ROOT))
    finally:
        shutil.rmtree(work, ignore_errors=True)


# the pictures under the first screen: (file, how capture.mjs makes it, its width at most, JPEG quality)
CLOSE = [("close-soap.jpg", "soap"), ("close-snow.jpg", "snow"), ("close-thock.jpg", "thock")]
# Wax Ball's looks, oldest first, each the commit where it had that look (the last: Clack now)
LOOKS = ["5cb0525", "2cd0539", "ad6f302", "e84d77b", "70eb44c", None]
# the first versions, a keyboard: 딸깍 (its first commit), and that day's clack with realistic keycaps
FIRST = [("first-ddalkkak.jpg", "b47c58a"), ("first-keyboard.jpg", "7019341")]
STORE = [("extension-writing.jpg", "1"), ("extension-play.jpg", "2"), ("extension-done.jpg", "3")]


def jpg(src, dst, quality=88, width=None):
    im = Image.open(src).convert("RGB")
    if width and im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(dst, quality=quality, optimize=True, progressive=True)
    print(os.path.relpath(dst, ROOT), im.size)


def stills():
    """The page's other pictures, all from Clack itself: three materials close (still), Wax Ball's
    looks from the Keyboard repo's history (look), its first versions (first), and the browser
    extension as its store pictures show it, the browser alone (store, the repo served here)."""
    import functools
    import http.server
    import threading
    work = tempfile.mkdtemp(prefix="clack-stills-")
    out = os.path.join(ROOT, "assets/images/clack")
    node = lambda *a: subprocess.run([NODE, os.path.join(HERE, "capture.mjs"), *a], check=True)

    def at(commit):
        """The Keyboard repo's index.html as it was at commit, in the work folder."""
        if not commit:
            return os.path.join(KEYBOARD, "index.html")
        path = os.path.join(work, commit, "index.html")
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "wb") as f:
            f.write(subprocess.run(["git", "-C", KEYBOARD, "show", f"{commit}:index.html"],
                                   capture_output=True, check=True).stdout)
        return path
    try:
        for name, id_ in CLOSE:
            node("still", work, id_, "480", "720", "1.9")
            jpg(os.path.join(work, f"{id_}.jpg"), os.path.join(out, name))
        for k, commit in enumerate(LOOKS, 1):
            node("look", work, at(commit), "wax")
            jpg(os.path.join(work, "wax.jpg"), os.path.join(out, f"wax-{k}.jpg"))
        for name, commit in FIRST:
            node("first", work, at(commit))
            jpg(os.path.join(work, "first.jpg"), os.path.join(out, name), 85, 2400)
        handler = functools.partial(type("Quiet", (http.server.SimpleHTTPRequestHandler,),
                                         {"log_message": lambda *a: None}), directory=KEYBOARD)
        server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            for name, shot in STORE:
                node("store", work, shot, f"http://clack.localhost:{server.server_address[1]}")
                jpg(os.path.join(work, f"store-{shot}.png"), os.path.join(out, name))
        finally:
            server.shutdown()
    finally:
        shutil.rmtree(work, ignore_errors=True)
    print("Then: python3 build.py images, for their smaller copies.")


# The page's six cells (since 2026-12-14 ~8:20pm, the user's asks: "모바일 화면보다는 노트북 화면이 이 툴에 더
# 걸맞아", the black cells as loops and the paper ones still, the black ones showing Clack on the right of the screen,
# as a widget window, and its ten materials in order inside the screen, none of it twice; then, as TypeLab's, "검은
# 배경에 노트북안에 있는 화면을 보여주는 에니메이션과 조합된 6개 체커보드"): three across and two down, paper and
# black by turns, every cell one shape; on black a laptop whole, across its cell, its screen playing.
# On paper, Clack alone at three moments of a wait, made as posters (since 2026-12-14 ~9pm, the user's ask: "화질
# 좋게, 그리고 레이아웃이나 이미지 바뀌어도 되니까 포스터처럼 보일 정도로 이쁘게"): clack-chat/poster.html, the real
# Clack in a frame as the side panel holds it, 660 x 1064 at 2x so its canvas is drawn whole (Clack draws at most at
# 2x: the panel's frame at 3x came out soft), its marks a size down and spaced apart as the user asked of them ("이
# 부분들의 글자와 요소들의 크기와 간격을 조정해줘"), the moment set by the page and one path drawn on purpose
# (capture.mjs laptop, the last frame kept): one straight cut rising across Soap Cutting while an answer is written
# (an S came first: "이 s 라인 못생겼어");
# Sugar Slime raked in five rows, then let go and gone gray (Cyanotype's gray read as a murky cloud field, Wax Ball's
# as little at all); a ring of holes burned in Thocky Keys, BACK IN 6S. On black, a Mac's screen (capture.mjs laptop, a page of
# assets/prototypes/clack-chat/ playing its own loop) on tile-stage's MacBook (render.mjs screen, laptop), set in the
# middle of the cell's shape on the stage's own black.
PAPER = [  # (file, material, poster.html's moment, the second kept: its path's end, or Clack's letting go)
    ("cell-writing", "soap", "writing", 4.45),    # CLAUDE.AI WRITING · 0:07
    ("cell-ready", "sugar", "gray", 14.35),       # gone gray: CLACK LET GO · YOUR ANSWER IS WAITING (the user's ask:
                                                  # "Ai 가 끝나서 비활성화 되는 기능도 보여줘야해")
    ("cell-back", "thock", "back", 3.15)]         # BACK IN 6S
LAPTOPS = [  # (file, its page in clack-chat/, the poster's second, the light its screen casts on the keys, the frames
             # its end dissolves over into its start: 0 for a take that meets itself)
    ("cell-panel", "?mac&demo=open&panel=360&sound=pudding", 4.0, "205,210,220", 15),  # opened from the toolbar, at
                                                       # the window's right, played until the answer is done and Clack
                                                       # lets go, shut, the pointer back at the answer
    ("cell-menubar", "menubar.html?demo&sound=gummy", 5.0, "150,165,205", 15),  # the Mac app, its popover under the
                                                                            # menu bar's ring (Chewy Jellies: Sugar
                                                                            # Slime is the gray poster's)
    ("cell-materials", "play.html?demo", 0.9, "200,200,210", 0)]   # the web version, 01 to 10, 1.2 s each
POSTER = (660, 1064, 2)       # the paper's frame (780 / 1258) and scale: 1320 x 2128
SCREEN = (1280, 832, 2)       # a MacBook Air's screen, at its "larger text" size, at 2x
STAGE = 4                     # the stage (720 x 1000) at 4: 2880 x 4000, the laptop's lit box x 132-2747, y 1617-3176
FIT = (2773, 2396)            # the cell's width on the stage (the laptop 94% of it) and its middle's height there
WIDE = (2560, 2064)           # the laptop's cell since 2026-12-21: two of the row's three columns, as tall as the paper
                              # still beside it (1560 / 1258), and sharp there on a 2x screen (1080 x 1742 before)


def encode(frames, path, size, crf="20"):
    """Frames (PIL images, an iterable) into an H.264 .mp4 at 30 fps."""
    ff = subprocess.Popen([find_ffmpeg(), "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", f"{size[0]}x{size[1]}", "-r", "30", "-i", "-", "-c:v", "libx264", "-preset", "slow",
                           "-crf", os.environ.get("CRF", crf), "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an",
                           path], stdin=subprocess.PIPE)
    for im in frames:
        ff.stdin.write(im.tobytes())
    ff.stdin.close()
    if ff.wait():
        sys.exit("ffmpeg failed")


def cells(capture):
    """The six cells (PAPER, LAPTOPS), captured with --capture in their own headless Chrome (this repo served on
    127.0.0.1), else from CLACK_FRAMES (a folder with poster-MOMENT/ and lap-NAME/ in it;
    CLACK_CELLS=laptops, or a cell-NAME or more, makes those alone), into assets/images/clack/:
    the paper's stills, cell-*.jpg, and the laptops' loops, cell-*.mp4 and their posters, cell-*-wide.jpg."""
    import functools
    import http.server
    import json
    import threading
    sys.path.insert(0, os.path.join(ROOT, "tools/tile-stage"))
    os.environ.setdefault("CDP_PORT", "9393")
    import make as stage   # tile-stage's: its Chrome, node and stage (render.mjs screen)
    work = tempfile.mkdtemp(prefix="clack-cells-")
    frames = os.environ.get("CLACK_FRAMES") or os.path.join(work, "frames")
    out = os.path.join(ROOT, "assets/images/clack")
    cap = os.path.join(HERE, "capture.mjs")
    # only these cells made ("laptops", or names: "cell-menubar"), the others left as they are (each take draws anew)
    only = os.environ.get("CLACK_CELLS")
    laptops = [lap for lap in LAPTOPS if only in (None, "laptops") or lap[0] in only.split(",")]
    more = []
    chrome = stage.start_chrome(work)
    try:
        if capture:
            handler = functools.partial(type("Quiet", (http.server.SimpleHTTPRequestHandler,),
                                             {"log_message": lambda *a: None}), directory=ROOT)
            server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
            threading.Thread(target=server.serve_forever, daemon=True).start()
            pages = f"http://127.0.0.1:{server.server_address[1]}/assets/prototypes/clack-chat/"
            try:
                for _, sound, moment, keep in PAPER if not only else []:
                    os.environ.update(LAPTOP_KEEP=str(keep), LAPTOP_Q="100")
                    stage.node(cap, "laptop", os.path.join(frames, f"poster-{moment}"),
                               f"{pages}poster.html?state={moment}&sound={sound}", *map(str, POSTER))
                for k in ("LAPTOP_KEEP", "LAPTOP_Q"):
                    os.environ.pop(k, None)
                for base, page, *_ in laptops:
                    stage.node(cap, "laptop", os.path.join(frames, "lap-" + base[5:]), pages + page,
                               *map(str, SCREEN))
            finally:
                server.shutdown()
        # the laptops: each frame on the stage's MacBook
        # (the three at once, each in a Chrome of its own: tabs of one Chrome wait for each other)
        def put(i):
            base, _, _, glow, _ = laptops[i]
            subprocess.run([stage.NODE, os.path.join(stage.HERE, "render.mjs"), "screen",
                            os.path.join(frames, "lap-" + base[5:]), os.path.join(work, base), str(STAGE), glow, "laptop"],
                           check=True, env={**os.environ, "CDP_PORT": str(ports[i])})
        first = int(stage.PORT)
        ports = [first + i for i in range(len(laptops))]
        for port in ports[1:]:
            stage.PORT = port
            more.append(stage.start_chrome(os.path.join(work, str(port))))
        with ThreadPoolExecutor(len(laptops)) as pool:
            list(pool.map(put, range(len(laptops))))
    finally:
        for each in [chrome, *more]:
            each.kill()
            each.wait()
    try:
        # on paper: the poster's one frame, whole
        for base, sound, moment, keep in PAPER if not only else []:
            d = os.path.join(frames, f"poster-{moment}")
            shot = sorted(f for f in os.listdir(d) if f.endswith(".jpg"))[-1]
            Image.open(os.path.join(d, shot)).convert("RGB").save(os.path.join(out, base + ".jpg"), quality=90,
                                                                   optimize=True, progressive=True)
            print(base, "still")
        # on black: the staged frames, the laptop in the middle of the cell's shape; a take that ends elsewhere than it
        # began (since 2026-12-14 ~9:30pm the side panel's and the menu bar's: the answer there by then) has its last
        # K frames dissolved into its first K, and starts after them, so it runs on without a cut
        w, mid = FIT
        h = round(w * WIDE[1] / WIDE[0])

        def finish(lap):
            base, _, poster, _, K = lap
            d = os.path.join(work, base)
            shots = sorted(f for f in os.listdir(d) if f.endswith(".jpg"))

            def get(i, d=d, shots=shots):
                im = Image.open(os.path.join(d, shots[i])).convert("RGB")
                cell = Image.new("RGB", (w, h), (0, 0, 0))
                cell.paste(im, (round((w - im.width) / 2), round(h / 2 - mid)))
                return cell.resize(WIDE, Image.LANCZOS)
            n = len(shots)

            def looped(n=n, K=K, get=get):
                for i in range(K, n):
                    im = get(i)
                    if i >= n - K:
                        a = (i - (n - K) + 1) / (K + 1)
                        im = Image.blend(im, get(i - (n - K)), a * a * (3 - 2 * a))
                    yield im
            encode(looped(), os.path.join(out, base + ".mp4"), WIDE, "18")
            get(round(poster * 30)).save(os.path.join(out, base + "-wide.jpg"), quality=88, optimize=True,
                                          progressive=True)
            print(base, len(shots), "frames,", os.path.getsize(os.path.join(out, base + ".mp4")) // 1024, "KB")
        with ThreadPoolExecutor(len(laptops)) as pool:
            list(pool.map(finish, laptops))
    finally:
        shutil.rmtree(work, ignore_errors=True)


# One wait, from question to answer (since 2026-12-14, the user's asks: the page should show Clack's idea, keeping
# your focus while the AI writes and sending you back the moment it's done; a Mac's Chrome, a chat about Clack;
# capture.mjs chat): the page's video, a loop with no controls.
CHAT_DEMO = (1440, 810, 2)          # the video: CSS width, height, scale (2880 x 1620, so it stays sharp on a wide
                                    # screen: 1920 x 1080 from 1280 x 720 was soft there, the user's ask "화질은 이
                                    # 부분이 좋으니, 이 화질로", of the page's live window beside it)
CHAT_FADE = 15                      # the loop's last frames dissolve into its first, so it runs on without a cut


def chat(capture):
    """capture.mjs chat twice (with --capture, in its own headless Chrome, this repo served on 127.0.0.1; else from
    CLACK_FRAMES, a folder with demo/ in it) into assets/images/clack/: chat.mp4 (the wait in a Mac's Chrome, 23 s
    at 30 fps, less its first half second, its last dissolving into its first) and chat-poster.jpg (its first
    frame). The cells are cells()'s."""
    import functools
    import http.server
    import json
    import threading
    work = tempfile.mkdtemp(prefix="clack-chat-")
    frames = os.environ.get("CLACK_FRAMES") or os.path.join(work, "frames")
    out = os.path.join(ROOT, "assets/images/clack")
    try:
        if capture:
            sys.path.insert(0, os.path.join(ROOT, "tools/tile-stage"))
            os.environ.setdefault("CDP_PORT", "9393")
            import make as stage
            chrome = stage.start_chrome(work)
            handler = functools.partial(type("Quiet", (http.server.SimpleHTTPRequestHandler,),
                                             {"log_message": lambda *a: None}), directory=ROOT)
            server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
            threading.Thread(target=server.serve_forever, daemon=True).start()
            page = f"http://127.0.0.1:{server.server_address[1]}/assets/prototypes/clack-chat/?demo"
            try:
                cap = os.path.join(HERE, "capture.mjs")
                os.environ["CHAT_Q"] = "100"
                stage.node(cap, "chat", os.path.join(frames, "demo"), page, *map(str, CHAT_DEMO))
            finally:
                server.shutdown()
                chrome.kill()
                chrome.wait()
        demo = os.path.join(frames, "demo")
        shots = sorted(f for f in os.listdir(demo) if f.endswith(".jpg"))
        n, K = len(shots), CHAT_FADE
        loop = os.path.join(work, "loop")
        os.makedirs(loop)
        for i in range(K, n):
            im = Image.open(os.path.join(demo, shots[i])).convert("RGB")
            if i >= n - K:
                a = (i - (n - K) + 1) / (K + 1)
                a = a * a * (3 - 2 * a)
                im = Image.blend(im, Image.open(os.path.join(demo, shots[i - (n - K)])).convert("RGB"), a)
            im.save(os.path.join(loop, f"{i - K:04d}.png"))
        jpg(os.path.join(loop, "0000.png"), os.path.join(out, "chat-poster.jpg"), 88)
        subprocess.run([find_ffmpeg(), "-y", "-loglevel", "error", "-framerate", "30", "-i", os.path.join(loop, "%04d.png"),
                        "-c:v", "libx264", "-preset", "slow", "-tune", "animation", "-crf", os.environ.get("CRF", "18"),
                        "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", os.path.join(out, "chat.mp4")], check=True)
        print("chat.mp4", os.path.getsize(os.path.join(out, "chat.mp4")) // 1024, "KB")
    finally:
        shutil.rmtree(work, ignore_errors=True)


if __name__ == "__main__":
    what = sys.argv[1:2]
    if what == ["chat"]:
        chat("--capture" in sys.argv)
    elif what == ["cells"]:
        cells("--capture" in sys.argv)
    elif what == ["hero"]:
        hero("--capture" in sys.argv)
    elif what == ["embed"]:
        embed()
    elif what == ["stills"]:
        stills()
    else:
        sys.exit(__doc__)
