# Opening (draft film)

A draft of the site's opening, as a film. It is not on the site yet. `opening-draft.mp4` is the current cut (1440x900, 24 fps, 7.2 s).

## The scene

1. Black, in scope (2.39:1). The magpie's dots light up one by one while out of focus, then the focus pulls in. Subtitle: *Hi, I'm Kyuri*.
2. As the wings pass level, the magpie spins fast in 3D about its head-to-tail line. At the fastest point it is already a 3D orange persimmon. The persimmon slows down, overshoots a little and settles.
3. Subtitle: *I'll make your products*. The persimmon swells. Its throbs and its shaking grow, and it ripens redder. It holds for a moment, then bursts. As it bursts, the subtitle cuts to *Pop!*.
4. The burst's light floods the frame from where it burst and burns it out to white. Home develops out of the white, out of focus and a little close at first. The bars open as it settles, and the grain goes with them, ending on the page itself.

The camera pushes in slowly all the way to the burst, with a small kick as it bursts. Shooting choices:

- **Shutter:** a half shutter (three moments a frame).
- **Burst:** the burst's nearer dots fly into bokeh.
- **Film look:** fine grain, a faint halation, and a cool lift in the picture's blacks only, so the frame shows against the pure black bars.
- **Light:** the light is `assets/js/flight.js`'s: each dot a lamp, glows round them, and each row smeared sideways.

## Files

- **`solid.py`:** the magpie (from `tools/magpie-flight/flap.py`'s measures) and the persimmon as 3D solids, drawn in the magpie's dots.
- **`spin.py`:** the spin from magpie to persimmon.
- **`video.py`:** the cut: the timeline, the swell and burst, the subtitles, and the light. It also renders a plain 30 fps version.
- **`cine.py`:** `video.py` shot like a film. This makes `opening-draft.mp4`.

## Run

Home is the page the film ends on: a 1440x900 screenshot of the running site. Headless Chrome keeps a 15px scrollbar gutter (`scrollbar-gutter: stable`), so capture 15px wider and cut it off:

```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars \
  --window-size=1455,900 --virtual-time-budget=6000 --screenshot=/tmp/home.png http://localhost:8002/
python3 -c "from PIL import Image; Image.open('/tmp/home.png').crop((0,0,1440,900)).save('/tmp/home.png')"

python3 tools/opening/cine.py OUT.mp4 /tmp/home.png [--crf 20]
python3 tools/opening/cine.py x.mp4 /tmp/home.png --stills DIR --at 1.4,3.2,5.3   # single frames
```

It needs Python 3 with Pillow, numpy and scipy, and ffmpeg (found the way `flap.py` finds it). A full render takes about 2.5 minutes.
