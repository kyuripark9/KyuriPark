"""About's film (since 2026-12-13, the user's ask: "About 페이지를 오프닝 에니메이션처럼 영화처럼
에니메이션을 보여주는 방식으로 바꿔줘", and their pick: it plays by itself, as a film): Home's
opening (tools/opening/), shot the same way, told slowly with About's story.

    Black. The magpie's dots light up out of focus, the focus pulls in, and it beats its wings
    while the first step's words go by. As its wings pass level it spins into the orange
    persimmon, which turns slowly while the second step's go by. With the last step's line it
    swells, trembles, ripens redder and bursts ("Pop!"), and the burst's light burns the frame
    out to the page's white. The film stops there, as Home's does; the page develops out of it
    (assets/js/about-film.js).

The words are not in the picture: the page sets them over the film as subtitles, in its own
text (build.py's about_film), so they stay sharp at any size, read by screen readers, and the
film is cut to fill any window. This writes their times beside the film:

    assets/images/about/film.mp4   the film, 1440x900, 24 fps, a keyframe a second
    assets/about/film.json         {"duration", "burst", "burn", "scenes": [{"figure", "at"}],
                                    "lines": [{"text", "at", "to"}], "place": {...}, "story"}

The words are site.json's about "story", cut into subtitles (subtitles()): each step's lead and
text a sentence at a time, the time each is on by its length; a text with no sentence's end in
it ("Kkachiul, Korea") a place's name, set small in the frame's corner while its step plays; a
link ("See my work") left to the page. Each step's figure is on for as long as its words take,
so the film is cut to the story: change the story and run this again (build.py says so).

    python3 tools/about/film.py [--crf 25] [--frames DIR]
    python3 tools/about/film.py --stills DIR --at 1.0,6.5,16.6     # single frames
    python3 tools/about/film.py --plan                             # the times only

It needs what tools/opening/cine.py needs (Pillow, numpy, scipy, ffmpeg). About 8 minutes.
"""
import argparse, json, math, os, re, shutil, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "tools/opening"))
import video as V  # noqa: E402
import cine as C   # noqa: E402
import flap        # noqa: E402

FILM = os.path.join(ROOT, "assets/images/about/film.mp4")
CUES = os.path.join(ROOT, "assets/about/film.json")
SITE = os.path.join(ROOT, "content/site.json")

FIRST = V.HELLO_IN   # the first line comes on (0.65 s, as the opening's "Hi, I'm Kyuri")
GAP = 0.12           # between one line and the next: off, then on, the film's way
PLACE = False        # the place's name ("Kkachiul, Korea") small in the frame's corner while the
                     # first step plays; off since later on 2026-12-13 (the user's ask: "이 글자
                     # 없애줘"); the steps' page still says it
HOLD = -0.25         # the last line of a step may be cut this much short to meet the wings: it
                     # stays on till the spin, so it is up at least its time less this


def read_time(text):
    """How long a line stays on: long enough to read it, by its length (about 21 letters a
    second, at least 1.5 s, at most 4.2)."""
    return min(4.2, max(1.5, 0.8 + 0.048 * len(text)))


SENTENCE = re.compile(r"(?<=[.!?])\s+(?=[A-Z\"'‘“])")
LINK = re.compile(r"^\s*\[[^\]]+\]\([^)]+\)\s*$")


def plain(text):
    """site.json's inline markup out: *words* and [label](url) as their words."""
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    return text.replace("*", "").strip()


def signature(story):
    """The story's words as plain text, each step's lead and texts, " / " between: build.py
    reads it the same way and asks for the film again when site.json's no longer match."""
    parts = []
    for step in story:
        texts = step.get("text") or []
        parts += [step["lead"]] + ([texts] if isinstance(texts, str) else texts)
    return " / ".join(plain(p) for p in parts if p.strip())


def subtitles(story):
    """site.json's about "story" as the film's words: [{"figure", "lines", "place"}]."""
    steps = []
    for step in story:
        texts = step.get("text") or []
        if isinstance(texts, str):
            texts = [texts]
        lines = [s for s in SENTENCE.split(plain(step["lead"])) if s]
        place = None
        for t in texts:
            if not t.strip() or LINK.match(t):
                continue                         # a link: the page's, not the film's
            t = plain(t)
            if not re.search(r"[.!?]$", t):      # no sentence: a place's name
                place = t
                continue
            lines += [s for s in SENTENCE.split(t) if s]
        steps.append({"figure": step["figure"], "lines": lines, "place": place})
    return steps


def plan(story):
    """The film's times from its words, and the opening's timeline set to them (video.py's and
    cine.py's globals, which their drawing reads)."""
    steps = subtitles(story)
    figures = [s["figure"] for s in steps]
    if figures != ["magpie", "persimmon", "pop"]:
        sys.exit(f"the film tells magpie, persimmon, pop in that order; the story has {figures}")
    lines, t = [], FIRST

    def say(text, at=None):
        nonlocal t
        at = t if at is None else at
        lines.append({"text": text, "at": round(at, 3), "to": round(at + read_time(text), 3)})
        t = at + read_time(text) + GAP

    # the magpie, beating its wings while its words go by; it spins as its wings next pass level
    for text in steps[0]["lines"]:
        say(text)
    end = lines[-1]["to"] + HOLD
    beats = math.ceil(end / V.BEAT - V.LEVEL)
    V.SPIN0 = (beats + V.LEVEL) * V.BEAT
    lines[-1]["to"] = round(V.SPIN0, 3)       # its last line goes as it starts to spin
    V.LAND = V.SPIN0 + V.TA + V.TB
    # the persimmon, turning slowly while the second step's words go by
    t = V.LAND + 0.15
    for text in steps[1]["lines"]:
        say(text)
    # the last step's line: the persimmon swells (as in the opening, 0.75 s after the line comes
    # on), bursts, and "Pop!" on the cut
    pop_in = t
    for text in steps[2]["lines"]:
        say(text)
    V.SWELL = (pop_in + 0.75, 1.05)
    V.BURST = V.SWELL[0] + V.SWELL[1]
    V.LINE_IN = pop_in
    for line in lines[len(lines) - len(steps[2]["lines"]):]:
        line["to"] = round(min(line["to"], V.BURST), 3)
    lines[-1]["to"] = round(V.BURST, 3)
    C.BURN = (V.BURST + 0.28, 0.5)
    C.DEVELOP = (C.BURN[0] + C.BURN[1] + C.HOLD, 1.0)
    C.OPEN = (C.DEVELOP[0] + 0.3, 0.85)
    C.END = C.OPEN[0] + C.OPEN[1] + 0.6
    V.HOME = (V.BURST + 0.65, 0.65)
    lines.append({"text": V.POP, "at": round(V.BURST, 3), "to": round(C.BURN[0] + C.BURN[1], 3),
                  "pop": True})
    place = None
    if PLACE and steps[0]["place"]:
        place = {"text": steps[0]["place"], "at": round(FIRST + 0.5, 3), "to": round(V.SPIN0 - 0.15, 3)}
    frames = int(math.ceil(C.DEVELOP[0] * C.FPS))
    return {
        "duration": round(frames / C.FPS, 3),
        "burst": round(V.BURST, 3),
        "burn": [round(C.BURN[0], 3), round(C.BURN[0] + C.BURN[1], 3)],
        "scenes": [{"figure": "magpie", "at": 0}, {"figure": "persimmon", "at": round(V.SPIN0, 3)},
                   {"figure": "pop", "at": round(pop_in, 3)}],
        "lines": lines,
        "place": place,
        "story": signature(story),
    }, frames


def write_cues(cues):
    os.makedirs(os.path.dirname(CUES), exist_ok=True)
    with open(CUES, "w") as f:
        json.dump(cues, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print("wrote", os.path.relpath(CUES, ROOT))


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--plan", action="store_true", help="write the times only")
    ap.add_argument("--stills")
    ap.add_argument("--at", default="")
    ap.add_argument("--crf", default="25")
    ap.add_argument("--frames", help="keep the frames in this folder (and reuse them if there)")
    ap.add_argument("--paper", default="ffffff", help="the page's white, as hex")
    a = ap.parse_args()
    story = json.load(open(SITE))["about"]["story"]
    cues, frames = plan(story)
    V.FONT = "franklin"
    V.text_items = lambda t: []               # the words are the page's
    C.PAPER[:] = [int(a.paper[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    for line in cues["lines"]:
        print(f'{line["at"]:6.2f} {line["to"]:6.2f}  {line["text"]}')
    print(f'spin {V.SPIN0:.2f}  land {V.LAND:.2f}  swell {V.SWELL[0]:.2f}  burst {V.BURST:.2f}  '
          f'white {C.DEVELOP[0]:.2f}  ({frames} frames)')
    if a.stills:
        os.makedirs(a.stills, exist_ok=True)
        for s in a.at.split(","):
            t = float(s)
            C.frame(t, int(t * C.FPS), None).save(os.path.join(a.stills, f"t{t:05.2f}.png"))
        return
    if a.plan:
        write_cues(cues)
        return
    tmp = a.frames or FILM + ".frames"
    os.makedirs(tmp, exist_ok=True)
    for i in range(frames):
        name = os.path.join(tmp, f"{i:04d}.png")
        if not (a.frames and os.path.exists(name)):
            C.frame(i / C.FPS, i, None).save(name)
        if i % 24 == 0:
            print(f"{i}/{frames}", flush=True)
    os.makedirs(os.path.dirname(FILM), exist_ok=True)
    # a keyframe every second, so a click on to the next scene lands without decoding the film
    # up to it
    subprocess.run([flap.find_ffmpeg(), "-v", "error", "-y", "-framerate", str(C.FPS),
                    "-i", os.path.join(tmp, "%04d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p",
                    "-crf", a.crf, "-preset", "slow", "-tune", "grain", "-g", str(C.FPS),
                    "-keyint_min", str(C.FPS), "-an", "-movflags", "+faststart", FILM], check=True)
    if not a.frames:
        shutil.rmtree(tmp)
    print("wrote", os.path.relpath(FILM, ROOT), f"{os.path.getsize(FILM) / 1e6:.1f} MB")
    write_cues(cues)     # last, with the film it times, so the two never disagree for long


if __name__ == "__main__":
    main()
