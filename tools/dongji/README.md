# DONGJI 동지 — 가장 긴 밤의 선물

A concept brand made from three images (the boots, the stocking, the norigae):
Korean objects remade as Christmas objects, around 동지, the winter solstice, four days before Christmas.

Open `index.html` in a browser for the case study. The posters are in `out/`.

## Files

| Path | What it is |
| --- | --- |
| `src/` | The three original images, untouched |
| `prep.py` | Grades the three into one series (one sky blue, lifted blacks, one grain), enlarges them by 5/3, puts DONGJI's woven label on the boots in place of the UGG label, and cuts the detail crops. Writes `img/` |
| `posters.html` | The four posters, 800 x 1000 each, stacked |
| `render.py` | Renders `posters.html` with Chrome into `out/poster-*.png` and `.jpg` (1600 x 2000). `python3 render.py sheet` also writes `out/posters-sheet.jpg` |
| `index.html` | The case study: idea, translation table, symbol, wordmark, color, type, posters, details, applications |
| `brand.css` | Fonts and colors shared by both pages |
| `mark.svg` | The symbol, 해받이 (the sun cradle), in 동지 Blue and 팥 Red |
| `fonts/` | Hahmlet, Source Serif Display/Text, Bodoni Moda, IBM Plex Mono (all OFL, licenses beside them) |

Rebuild everything, from the repo root:

```
python3 tools/dongji/prep.py && python3 tools/dongji/render.py sheet
```

## Facts the copy rests on

- 동지헌말 冬至獻襪: new beoseon for the elders on 동지, to walk on the lengthening sun (『성호사설』)
- 동지 as 아세 亞歲, 작은설 (『동국세시기』)
- 하선동력 夏扇冬曆: fans at 단오, calendars at 동지 (『동국세시기』)
- 동지 2026: 12월 22일(화) 05:50 KST (한국천문연구원 월별 천문현상)
- Seoul's daylight on 12.22: 9h 34m (NOAA's approximation, 37.5665°N), drawn in the posters' curve
