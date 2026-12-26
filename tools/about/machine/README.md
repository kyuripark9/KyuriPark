# About's film

Since 2026-12-24 the opening's machines (`tools/opening/machine`) tell About's story too: the magpie, a flock of it, a clover that becomes the persimmon's calyx, the fruit opened on its lamp, pulled apart by the cursor, and four works beside it before the pop. Two cuts, `assets/images/about/film.mp4` (2880x1800) and `film-tall.mp4` (1040x2250, for windows up to 3/4 wide, with its own staging), both without words: the page sets them, at the times in `assets/about/film.json`, which is kept by hand. The burst is at 14.35 s.

Since 2026-12-25 the site plays only the story of it, frames 33 to 310: the greeting is Home's sentence, the pop the opening's. The sources keep the whole film; `cut` in `site/scripts/encode-video.mjs` is where it is cut, `film.json` has the times of the cut film, and `film-first.jpg` and `film-first-tall.jpg` are frame 33.

```sh
cd tools/about/machine                                 # Python with bpy; one render at a time on this Mac
python about.py out=S/fin-wide n=32 w=2880 h=1800
python about.py out=S/fin-tall n=32 w=1040 h=2250
# S/star-hi/112.png to 141.png: the opening's star, see tools/opening/README.md
python film.py S wide ../../../assets/images/about/film.mp4 FFMPEG
python film.py S tall ../../../assets/images/about/film-tall.mp4 FFMPEG
only=33 python film.py S wide first FFMPEG             # frame 33, the still the page opens on: film-first.jpg (tall: film-first-tall.jpg)
```

Then encode both: `site/scripts/encode-video.mjs --only about/film.mp4 about/film-tall.mp4`.
