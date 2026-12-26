# Opening (film)

The site's opening, as a film. Since 2026-12-13 it plays over Home the first time Home opens in a browser tab: `assets/images/opening/opening.mp4` (3600x2250, 24 fps, 5.5 s, 2.2 MB), cut by `cine.py --web` up to the white and drawn as pixels by `pixels.py`, and the site's `assets/js/opening.js` develops the page itself out of that white (see the main README, Motion, "Home intro"). It fills the whole frame, with no bars (the user's ask of 2026-12-13: "위아래 검은 띠 잘리는 건 없애줘"; it was shot in scope, 2.39:1, before; the first draft, `opening-draft.mp4`, with the bars and a screenshot of Home at its end, is in git history at 0ecd740).

## Since 2026-12-24: `machine/`

The site's film is a 3D one: the magpie and the persimmon as machines. Two cuts, `opening.mp4` (2880x1800) and `opening-tall.mp4` (1040x2250, for windows up to 3/4 wide, with its own framing), both without words; the page sets them (`site/src/styles/opening.css`), at the times in `opening.json`, which is now kept by hand. The burst is at 5.063 s; the star after it is still `star.py`'s.

- **`model.py`**, **`mech.py`**: the materials and lights; the machines' parts and how they move (gears, a solved four-bar linkage, hinged shells).
- **`drama.py`**: the cut, its times and its camera. Needs Python with `bpy`. One render at a time on this Mac.
- **`film.py`**: the frames, the exposures left behind, the lamp's glow and the star, as one film.

```sh
cd tools/opening/machine; export TIMES=$(cat times.txt)
python drama.py out=S/fin-wide w=2880 h=1800 n=48      # about 15 minutes
python drama.py out=S/fin-tall w=1040 h=2250 n=48      # about 7
# S/star-hi/112.png to 141.png: the star's frames, 3600x2250, from star.py (numbered as it numbers them)
python film.py S wide ../../../assets/images/opening/opening.mp4
python film.py S tall ../../../assets/images/opening/opening-tall.mp4
```

- **`land.py`**, **`land_pack.py`** (2026-12-25): the magpie by itself, on nothing, for its landing: it comes out of the pop and turns into the header's logo in the browser (`site/src/scripts/home/land.ts`). Render, then pack:

```sh
python land.py out=S/land n=20 w=800 h=800 lens=140    # about a minute
python3 land_pack.py S/land
```

The words are one sentence over the whole film since 2026-12-25 (*I'll make* / *your products* / *Pop!*): Home's own sentence says who it is.

Then encode both (`site/scripts/encode-video.mjs --only opening/opening.mp4 opening/opening-tall.mp4`). `star.py make` writes the film before this one over `opening.mp4` and `opening.json`: do not run it for the site.

## From 2026-12-23: `star.py`

The site's film is drawn by `star.py`, in the look of About's film (`tools/about/shot.py`): crisp dots, the glow only on the magpie as it lights up, the closing fruit and the star. The story, the words and the times up to the burst are those below; the burst is now the fruit closing to a point and a four-pointed star of white dots that fills the frame. 5.9 s.

```sh
python3 -W ignore tools/opening/star.py make FRAMES_DIR       # the film and opening.json, about a minute
python3 -W ignore tools/opening/star.py at DIR 1.4,3.6,4.9    # single frames
```

Then encode it for the site (`site/scripts/encode-video.mjs`). What follows is the film before it, whose figures and times it still uses.

## The scene

1. Black. The magpie's dots light up one by one while out of focus, then the focus pulls in. Subtitle: *Hi, I'm Kyuri*.
2. As the wings pass level, the magpie spins fast in 3D about its head-to-tail line. At the fastest point it is already a 3D orange persimmon. The persimmon slows down, overshoots a little and settles.
3. Subtitle: *I'll make your products*. The persimmon swells. Its throbs and its shaking grow, and it ripens redder. It holds for a moment, then bursts. As it bursts, the subtitle cuts to *Pop!*.
4. The burst's light floods the frame from where it burst and burns it out to white. Home develops out of the white, out of focus and a little close at first, its darks coming up last. The grain goes as it settles, ending on the page itself. On the site, the film stops at the white and the page develops live (`opening.js`), so it fits any window and any Home.

The site's cut (since 2026-12-14, the user's ask: "about페이지 검은 배경과 화질 수정된 것처럼, 오프닝 에니메이션도 수정해줘", About's film's fix) is drawn by `pixels.py`: 3600x2250 (the 1440x900 frame at 2.5x), each dot on whole pixels 11 px apart, the camera held still (no push-in; the kick at the burst stays), one moment a frame (no half shutter), no grain in the black (it boiled in the encode), grain only in the light, the glow 1.3x. It has no words in it (since later the same day, the user's ask: "오프닝 페이지의 자막을 about 페이지의 자막과 사이즈를 맞춰줘"): the page sets the subtitles over it as About's film's are (style.css's `.film-line`, the same size at any window's), at the times `cine.py --web` writes beside the film, `assets/images/opening/opening.json` (build.py's `opening` reads it, `assets/js/opening.js` shows them). Before, they were burned in, so they grew and shrank with the window's crop of the film (24px on a phone, where About's are 17px). The full film ending on Home (below) is still drawn by `cine.py` at 1440x900 as before: the camera pushes in slowly all the way to the burst, with a small kick as it bursts. Its shooting choices:

- **Shutter:** a half shutter (three moments a frame).
- **Burst:** the burst's nearer dots fly into bokeh.
- **Film look:** fine grain, a faint halation, a cool lift in the blacks, and a soft vignette.
- **Light:** the light is `assets/js/flight.js`'s: each dot a lamp, glows round them, and each row smeared sideways.

## Files

- **`solid.py`:** the magpie (from `tools/magpie-flight/flap.py`'s measures) and the persimmon as 3D solids, drawn in the magpie's dots.
- **`spin.py`:** the spin from magpie to persimmon.
- **`video.py`:** the cut: the timeline, the swell and burst, the subtitles, and the light. It also renders a plain 30 fps version.
- **`cine.py`:** `video.py` shot like a film. With `--web`, the site's cut, drawn by `pixels.py`.
- **`pixels.py`:** the site's cut as pixels (3600x2250, a clean black). `tools/about/film.py` has its own copy of the same renderer (the same numbers); keep the two alike.

About's film (since 2026-12-13 evening) is these, with a longer timeline cut to About's story and no words in the picture: `tools/about/film.py`.

## Run

The site's cut (no Home in it; `--paper` is the page's white, `ffffff` by default; crf 24 is about 2.2 MB and looks the same as 20, at 4.4 MB):

```sh
python3 tools/opening/cine.py assets/images/opening/opening.mp4 --web --crf 24 [--frames DIR] [--jobs N]
python3 tools/opening/cine.py x.mp4 --web --stills DIR --at 1.4,3.6,4.9      # single frames
```

`--cues-only` writes the subtitles' times alone (after a change to `video.py`'s times, the film must be drawn again too). `--frames DIR` keeps the frames there and reuses them, to encode again without drawing them again (keep it outside `assets/`). The frames are drawn in `--jobs` processes side by side (the cores but two; about 1 GB each): about a minute in 10. The film is written aside and moved in whole.

The whole film, ending on Home: Home is the page the film ends on: a 1440x900 screenshot of the running site. Headless Chrome keeps a 15px scrollbar gutter (`scrollbar-gutter: stable`), so capture 15px wider and cut it off:

```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars \
  --window-size=1455,900 --virtual-time-budget=6000 --screenshot=/tmp/home.png http://localhost:8002/
python3 -c "from PIL import Image; Image.open('/tmp/home.png').crop((0,0,1440,900)).save('/tmp/home.png')"

python3 tools/opening/cine.py OUT.mp4 /tmp/home.png [--crf 20]
python3 tools/opening/cine.py x.mp4 /tmp/home.png --stills DIR --at 1.4,3.2,5.3   # single frames
```

It needs Python 3 with Pillow, numpy and scipy, and ffmpeg (found the way `flap.py` finds it). A full render takes about 2.5 minutes.
