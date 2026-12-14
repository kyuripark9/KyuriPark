# Opening (film)

The site's opening, as a film. Since 2026-12-13 it plays over Home the first time Home opens in a browser tab: `assets/images/opening/opening.mp4` (1440x900, 24 fps, 5.5 s), cut by `cine.py --web` up to the white, and the site's `assets/js/opening.js` develops the page itself out of that white (see the main README, Motion, "Home intro"). It fills the whole frame, with no bars (the user's ask of 2026-12-13: "위아래 검은 띠 잘리는 건 없애줘"; it was shot in scope, 2.39:1, before; the first draft, `opening-draft.mp4`, with the bars and a screenshot of Home at its end, is in git history at 0ecd740).

## The scene

1. Black. The magpie's dots light up one by one while out of focus, then the focus pulls in. Subtitle: *Hi, I'm Kyuri*.
2. As the wings pass level, the magpie spins fast in 3D about its head-to-tail line. At the fastest point it is already a 3D orange persimmon. The persimmon slows down, overshoots a little and settles.
3. Subtitle: *I'll make your products*. The persimmon swells. Its throbs and its shaking grow, and it ripens redder. It holds for a moment, then bursts. As it bursts, the subtitle cuts to *Pop!*.
4. The burst's light floods the frame from where it burst and burns it out to white. Home develops out of the white, out of focus and a little close at first, its darks coming up last. The grain goes as it settles, ending on the page itself. On the site, the film stops at the white and the page develops live (`opening.js`), so it fits any window and any Home.

The camera pushes in slowly all the way to the burst, with a small kick as it bursts. Shooting choices:

- **Shutter:** a half shutter (three moments a frame).
- **Burst:** the burst's nearer dots fly into bokeh.
- **Film look:** fine grain, a faint halation, a cool lift in the blacks, and a soft vignette.
- **Light:** the light is `assets/js/flight.js`'s: each dot a lamp, glows round them, and each row smeared sideways.

## Files

- **`solid.py`:** the magpie (from `tools/magpie-flight/flap.py`'s measures) and the persimmon as 3D solids, drawn in the magpie's dots.
- **`spin.py`:** the spin from magpie to persimmon.
- **`video.py`:** the cut: the timeline, the swell and burst, the subtitles, and the light. It also renders a plain 30 fps version.
- **`cine.py`:** `video.py` shot like a film. With `--web`, the site's cut.

About's film (since 2026-12-13 evening) is these, with a longer timeline cut to About's story and no words in the picture: `tools/about/film.py`.

## Run

The site's cut (no Home in it; `--paper` is the page's white, `ffffff` by default; crf 25 keeps the grain at about 2.8 MB):

```sh
python3 tools/opening/cine.py assets/images/opening/opening.mp4 --web --crf 25 [--frames DIR]
```

`--frames DIR` keeps the frames there and reuses them, to encode again without drawing them again.

The whole film, ending on Home: Home is the page the film ends on: a 1440x900 screenshot of the running site. Headless Chrome keeps a 15px scrollbar gutter (`scrollbar-gutter: stable`), so capture 15px wider and cut it off:

```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars \
  --window-size=1455,900 --virtual-time-budget=6000 --screenshot=/tmp/home.png http://localhost:8002/
python3 -c "from PIL import Image; Image.open('/tmp/home.png').crop((0,0,1440,900)).save('/tmp/home.png')"

python3 tools/opening/cine.py OUT.mp4 /tmp/home.png [--crf 20]
python3 tools/opening/cine.py x.mp4 /tmp/home.png --stills DIR --at 1.4,3.2,5.3   # single frames
```

It needs Python 3 with Pillow, numpy and scipy, and ffmpeg (found the way `flap.py` finds it). A full render takes about 2.5 minutes.
