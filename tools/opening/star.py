"""Home's opening since 2026-12-23, drawn as About's film is (tools/about/shot.py): crisp dots on black, the glow
only on the magpie as it lights up, the closing fruit and the star. What it tells is as before, at the same times
up to the burst (video.py's): the magpie, its spin into the persimmon, the swell. Then, as in About's, the fruit
closes to a point and pops: a four-pointed star of white dots, held, then filling the frame to the page's white.

    python3 -W ignore tools/opening/star.py make FRAMES_DIR       the film and its subtitles' times; frames there are kept
    python3 -W ignore tools/opening/star.py at DIR 1.4,3.6,4.9    some frames
Then encode it for the site: site/scripts/encode-video.mjs."""
import json, math, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + "/../..")
sys.path.insert(0, ROOT + "/tools/about")
import shot as A
V, C, F, M = A.V, A.C if hasattr(A, "C") else A.M.C, A.F, A.M

A.STAR, A.FILL = .55, .55                                # s: quicker than About's, as this one is the way in
WHITE = (1.02, .30)                                      # s after the burst: the star's last gaps close, and how long they take
POP = (1.40, .35)                                        # s after the burst: "Pop!" starts to go, and how long it takes
C.BURN = (V.BURST + WHITE[0], WHITE[1])
FRAMES = math.ceil((V.BURST + sum(POP) + .05) * C.FPS)


def figure(t, dt):
    if t >= V.BURST:
        out = {}; A.pop(t, out); return M.dots(out)
    return A.closing(t) if t > V.BURST - A.CLOSE else M.own(t, dt)


def cues():
    r = lambda v: round(float(v), 3); gone = V.BURST + POP[0]
    return {"duration": r(FRAMES / C.FPS), "burst": r(V.BURST), "burn": [r(gone), r(gone + POP[1])],
            "lines": [{"text": V.HELLO, "at": r(V.HELLO_IN), "to": r(V.SPIN0)},
                      {"text": V.LINE, "at": r(V.LINE_IN), "to": r(V.BURST)},
                      {"text": V.POP, "at": r(V.BURST), "to": r(gone + POP[1]), "pop": True}]}


def make(d):
    os.makedirs(d, exist_ok=True); jobs = max(1, min(8, (os.cpu_count() or 2) - 2))
    run = [subprocess.Popen([sys.executable, "-W", "ignore", os.path.abspath(__file__), "part", d, f"{i}/{jobs}"]) for i in range(jobs)]
    if any([p.wait() for p in run]): sys.exit("a job failed; run again: the frames drawn are kept")
    film = ROOT + "/assets/images/opening/opening.mp4"; part = d + "/opening.part.mp4"
    subprocess.run([M.flap.find_ffmpeg(), "-v", "error", "-y", "-framerate", str(C.FPS), "-i", f"{d}/%04d.png", "-c:v", "libx264",
                    "-pix_fmt", "yuv420p", "-crf", "19", "-preset", "slow", "-g", str(C.FPS), "-keyint_min", str(C.FPS),
                    "-an", "-movflags", "+faststart", part], check=True)
    os.replace(part, film)
    with open(ROOT + "/assets/images/opening/opening.json", "w") as f:
        json.dump(cues(), f, ensure_ascii=False, indent=1); f.write("\n")


if __name__ == "__main__":
    how, d = sys.argv[1:3]
    if how == "make": make(d); sys.exit()
    os.makedirs(d, exist_ok=True); C.PAPER[:] = [1, 1, 1]
    A.figure = figure; V.figure_dots, F.lit, F.look = A.shown, A.lit, A.look
    F.burn = lambda img, b: A.burn(img, A.ramp(b, 0., 1.))
    if how == "at":
        for s in sys.argv[3].split(","): F.frame(float(s), int(float(s) * C.FPS)).save(f"{d}/t{float(s):05.2f}.png")
    else:
        p, n = (int(v) for v in sys.argv[3].split("/"))
        for i in range(p, FRAMES, n):
            f = f"{d}/{i:04d}.png"
            if not os.path.exists(f): F.frame(i / C.FPS, i).save(f + ".png"); os.replace(f + ".png", f)
