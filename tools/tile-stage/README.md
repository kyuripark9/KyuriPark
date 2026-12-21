# Tile stage

Makes Work's tile images (README's Thumbnail rule, Stage): every work on one black stage,
under one light, doing its one thing, so the grid reads as one wall, as gougoucore.com's does.

**A day room, tried on 2026-12-11** (the user's ask: the site read dark and gloomy, and they want to
come across as a positive designer people want to work with) **and taken back the same day** for
TypeLab's, Clack's and NBCUniversal's tiles (the user: "검은 배경이었던 work 썸네일들이 더
디자인적으로 나았던거 같아"): they are in the black room again. It stays here to use: a tile made
in the **day room** (`room="day"` in `make.py`'s TILES; `ROOM=day` for `render.mjs`;
`?room=day` on `stage.html` and `globe.html`): the same machine or globe, the same view, in a
bright studio, a seamless warm-white sweep (#efece6 round the middle), lighter toward the upper
right; the MacBook's deck and the iMac's chin and stand in aluminum, black keys and bezels; a
soft floor shadow, thrown a little left; the globe's steel mirroring a mid-gray room with dark
flags, so it still reads as steel, printed in its own colors (no sepia, glow or dark corners,
less grain). Light Life's lamp floats in a sunny sky since the same day, and that one stays
(`lamp.py`'s SKY_TIME, "day": the same cloud photo, its gaps made blue, its clouds white; a soft
sunset, "dusk", was tried later that day and turned back). Without
`room`, the black room below. On a project page a stage made by day is
marked `"room": "day"` in content/projects.json, so its band is that warm white, not black.

- **Work that is a screen** (`stage.html`): a MacBook seen from nearly level, the eye at its
  deck's height, its keyboard only a sliver, its metal edges catching one light from the right in crisp white lines (Clack), or an iMac seen from a little above, no keyboard (TypeLab), both as
  wide as each other and on one baseline (both a little bigger since 2026-11-29, the user's ask:
  "typelab과 clack의 컴퓨터 크기를 아주조금씩 더 키워줘"; `--k` in `stage.html`), straight on in a pure black room; or a phone
  standing upright. No light hangs in the air: the screen lights only the machine itself, its
  keys and deck, its stand's foot, in the screen's own colours, and shows a faint pixel grid, so
  it reads as a lit screen without a glow round it (not on TypeLab's iMac or Clack's MacBook:
  no grid or grain on their screens, and no grade on their tiles on the site, `"grade": "clean"`;
  the user's asks, 2026-11-28, they dimmed the screens and got in the way). The screen is the real app, captured frame by
  frame (`capture.mjs`), with its cursor where it has one (a hand on gougoucore's tiles; drawn by
  `stage.html` for TypeLab, since a headless screen has none). (The phone still has its earlier
  light round it in the air.)
- **Work that is printed** (`print.html`): the prints lying on the black table under a light
  from above, seen from above, in a stack; every so often the top one is drawn away toward
  you, out of the light, and the next lies under it.
- **Work that is a book** (`book.html`; Editorial Collection's tile until 2026-11-28, now its
  posters, below): the book lying open on the same black table under the
  same light, seen from above, after gougoucore.com's magazine tile. No page turns: a spread, then
  the next, cut like a GIF's frames, each as if copied by hand on its own, so the book never lies
  quite the same (a little moved and turned, its pages rising off the spine more or less, their
  edges fanning out at the sides more or less; `seed` in its SETUPS picks the set). The pages are
  the book's own print files.
- **Work that can't be shown** (`globe.html`; NBCUniversal's, shown on request only: the
  site's README, Locked projects): an object on the same stage that says where the work was
  done. Since 2026-11-28 (the user's ask: the wire globe on a desk stand, drawn, read as a
  drawing and not as Universal), the globe that stands at a theme park's gate, built in 3D
  (three.js r147, its classic build, here) and lit: a lattice of flat steel straps, the land as
  steel plates on it (Natural Earth 1:110m, public domain), caps at the poles; the word
  UNIVERSAL in solid steel letters standing in front of it on a ring held by three legs, in
  the site's own face (Source Serif Text 500, not the brand's lettering; no logo); a low round
  plinth. The globe turns inside the ring, the word holds still; the light pools on the floor,
  the lattice's shadows turning in it. A quarter turn in 6 s (the user's asks: faster, as
  gougoucore.com's turning objects, then slower than their turn in about 5 s, twice), so its
  loop is a whole turn, 24 s, 720 frames (`frames` in `make.py`, `FRAMES` in the page): the
  land comes round only once a turn. Its letters and land are in `globe-data.js`, written by
  `globe-data.py` (which says what it needs). Then (the user's ask, the same day: more
  vintage, cleaner, stronger) fewer, bolder straps (every 30°), one leg, hidden behind the
  pedestal, deep letters with satin faces, a low eye nearly level with the word, a harder
  light from the left; and printed as an old silver print (`post()` in the page): warm
  monochrome, deep blacks, the highlights glowing a little into the dark, the corners falling
  off, grain. Then (that night, the letters thinner, the north pole's finial off; and, asked why
  it still didn't read as real, the user's pick of the answer's first four, 2026-11-29) made to
  read as a photograph of a steel thing: its finish uneven (brushed, duller and brighter in
  patches), the straps' edges chamfered, the land cut from sheet with a thickness, a little
  warped, its edges rolled, the straps' crossings riveted under small plates; shadows that
  soften the further they fall, a little light bounced into them, contact shadows where parts
  meet; a long lens's focus on the word; the print's curve rolling into its blacks and whites,
  not cut off at them. Drawn in passes (the scene, its depth, the contact shadows, the lens);
  `?off=pcss,ao,dof,maps,nmap` on the page leaves any of them out, to compare. Then (the user's
  next ask, the same day) a little of the grain new each frame, as film's, and the letters as
  cut stainless: their faces brushed across, satin, weathered a little toward their feet, their
  returns polished (with dim cards to each side for them to mirror, so the word holds to its
  ends), a flat chamfer between catching the light round each letter. Then (the user's ask, the
  same day: "universal이 띠 위에 올려진 연출 말고, 지구본에 부착되어 함께 회전하는 건 어때?") the ring
  and its leg taken off and the letters bolted to the globe's equator, a little off its face,
  turning with it: read whole from the front at the loop's start (its still), then carried round,
  seen backwards through the lattice behind, coming back from the left. Then (the user's pick, the
  same day, the front bare for about 8 s of the 24 with one word on a third of the equator) the
  word twice, on opposite sides: one going, the other coming, every 12 s. Since 2026-12-14 its
  loop is 1440 x 2000, the still's size (`loop_scale` 2, crf 26, about 7.8 MB): its page opens on
  it a window wide, where the 720 x 1000 loop was stretched about 2.5 times and its steel and
  letters went soft (the user's ask, with the page: "지구본 백터화로 화질 높여줘"). Drawn from the
  globe's own geometry at twice the size, it is sharp as a vector would be; a picture traced to
  vectors would have flattened its steel into a few flat grays.
- **Light Life, the lamp itself** (`lamp.py`; since 2026-11-28, the user's asks: the product, not
  its app; in a sky, as the work is about sunlight; the moving shadow under it kept): its own
  2024 render (`Portfolio/Sejong/light life/linked_1.252.avi`), keyed off its studio and
  floating in an overcast sky, with the render's own floor shadow and floor light laid on the
  sky under it, so they move as the lamp does. Since 2026-12-14 (the user's ask, once Light
  Life's page's first screen was so) the lamp is drawn as shapes, not keyed pixels
  (`tools/light-life/vector.py`: sharp edges, its head's turn going up eased and coming down
  the render's own, its base's top face always there with the sky in it, its base's light on the
  floor in its own color), 1440 x 2000 as the other tiles (720 x 1000 before; `--raster` makes
  the keyed one). The one tile not on the black stage. The sky,
  `light-life-sky.jpg`, is "Cloudy Sky (Via Andrea Costa) in 2024.01.jpg" by CAPTAIN RAJU on
  Wikimedia Commons, CC0 (no credit needed), cropped to its clouds. Needs numpy, Pillow, and
  scipy.
- **Light Life, the lamp in layers** (`lamp_layers.py`; since 2026-12-11, for the lamp beside
  the app on Light Life's page, lit as the app sets it: the user's ask, the product and the
  app changing together): the same render's frame 172 (both lights on) and frame 60 (the
  base's off), keyed as `lamp.py` keys them, cut into `assets/prototypes/light-life/lamp/`:
  the lamp unlit (`off.webp`; the render never turns its head off, so the unlit head is drawn
  from the render's own tones: the tube's inside the darkest gray of its face, the glass a
  frosted gray lit from above), the head lit (`head.webp`), where the base's light is and its
  white-hot middle (`base.webp`, `core.webp`, white masks the page colors), the floor's
  shadow and the base's light on it (`shadow.webp`, `floor-light.webp`), all in one box of the
  render (x 250 to 1250, y 20 to 844); and `clouds.webp`, the sky photo's clouds as a mask, for
  the sky the page painted in the time's colors (no longer used since that evening, nor kept in
  the site: the lamp stands alone on the app's head's frame's colors). Used by the page again
  since 2026-12-13 (the user's ask: "그냥 정면 제품이미지로 해줘"), after the two below were tried
  in its place (2026-12-12 to 13). The same day the base's light made to read as light through
  ribbed glass, not a flat shape (the user's ask: "빛부분을 좀 더 자연스러운 사실적으로 보이게";
  the render's light is clipped white, flat across its waves): `base.webp` softened along the
  ribs, the unlit frame's rib shading in it by row, strongest in its middle and half as strong
  at the waves' tips; `core.webp` only in the middle; both only as far as the lamp is there,
  its edge pixels at their share (at full, its foot drew a thin line of light under the lamp:
  "이부분 누끼 이상해"). Then its glass as ribbed glass (the user's ask: "하단 조명 부분, 재질과
  형태 등을 좀 더 자연스럽고 현실적으로"; the render's ribs soft flat stripes): in `off.webp`,
  each flute (the render's own, 18 px apart, a groove at y 583) a round lens, a fine bright
  line of the room's light high on it and a sheen round that, darker to its foot, a fine dark
  groove between two, in the render's own smoke; the glass set back in its frame, which shades
  its edge, most along its top; the room a little brighter in its top. In `base.webp` and
  `core.webp` the light gathered to a band in each flute's middle, dimmer to its grooves. All
  of it about half as round since ("굴곡진 걸 덜하게 해줘"): the flutes read as rods. Then
  drawn at twice the render's size, its outline as shapes (the user's ask: "누끼가 잘 안따져
  보이거나 픽셀로 깨져 보이는 것들을 수정해줘. 백터 느낌이 나게"; the render's lamp is 633 px
  tall and was cut out pixel by pixel, then shown about 1.4 times as big): the head and the base
  each a rounded rectangle fitted to where the render's outline crosses half (head middle
  749.5, 338.7, half sizes 231.0 x 231.2, corners 76.2; base 749.5, 653.3, 230.8 x 85.1, 82.1),
  a 2 px dark rim drawn along each (the render's own rim color), the base's glass set 5 px in by
  the same shape, and inside them the render's tones sampled smoothly (bicubic) from at least
  3.2 px in, so no edge pixel is in them. `off.webp`, `head.webp`, `base.webp` and `core.webp`
  are 2000 x 1648 (the page sizes every layer to the box, so the size doesn't matter to it);
  the floor's shadow and light, soft anyway, stay at the render's size, kept a pixel and a half
  off the fitted outline.
- **Light Life, the lamp at eye level** (`lamp_eye.py`; not used by the page: on it for an hour
  on 2026-12-13, then the front view again, above; the user's ask, with
  their render `A-1.250.png`: "이 이미지로 바꿔줘. 바닥에 반사되는 부분이 끊기지 않게"). The lamp
  from the front left, the camera at its table's height, both lights on, on a white table in a
  studio whose wall is a flat 235 (every pixel), the table top a strip 15 px tall whose front
  edge cut the lamp's reflection off under its foot. So the floor goes on past that edge to the
  box's foot (y 1300, the render ending at 1125), and the lamp's reflection with it: the whole
  box above the foot mirrored about the foot line (fitted through the bottom of the base's dark
  edge), the image extended symmetrically so a blur at the foot mixes lamp and reflection alike,
  blurred 1.2 px plus .07 px for each px from the foot and faded over 150 px, .42 of the lamp's
  darkening, .34 of its face's light, .62 of its base's; its shadow at the foot, dark where it
  touches and a little round it; and the base's light a thin pool at the foot. Into
  `assets/prototypes/light-life/lamp/eye/`: `body.webp` (multiply: the wall white, the lamp
  unlit, the floor's shadow and reflection; the floor's own tone is the page's `.floor`, .886
  at its back edge, undone on the lamp's foot below it), `key.webp`, `face.webp` (the face: what
  the dark rim round the opening encloses, from its glass, its convex hull, as the tube's
  shadowed inside is as dark as the rim), `face-refl.webp`, `glow.webp` and `core.webp` (the
  window: the base's whole front, from its left end to the dark rim down its right side, from
  its top rim to its foot, its ribs as dark as the rim; drawn unlit as smoked glass with the
  render's ribs, by row), `spill.webp` (the pool and the lights' reflection), `bloom.webp` (the
  round glass alone, fitted to its left edge, centre 990,594, radii 80 x 131: the head's bloom
  from the whole white face washed out the opening's rim, "후광이 비출때는 제품의 테두리도 더
  자연스럽게") and `occl.webp` (how much of the page's sun glow the lamp hides, drawn over the
  body: its coverage, the render's own at its edge, as a share of the way from the wall's 235
  to its nearest inside color, less just inside the edge, the glow wrapping round it; the glow
  multiplied through the lamp read as seen through it). Box x 720 to 1380, y 300 to 1300.
- **Light Life, the lamp at three-quarters** (`lamp_angle.py`; not used by the page: on it
  2026-12-12 to 13; the user's
  ask of the front view: "이 제품이 실제 제품처럼 안느껴져"; shown it beside their own renders,
  they picked `A-1.247.png`, 2000 x 1125, the lamp from the left and a little below, its chrome
  tube, open face and ribbed window in sight). The still has both lights on in a light gray
  studio, so: the lamp cut out (darker than the studio, or its lights, then filled row by row
  and column by column, its outline being convex both ways; its foot where the dark steps to
  the floor sharply, a smooth curve through it; its thin edges off the flat 235 wall), the
  studio modeled without it (the wall a flat 235, the floor a smooth surface fitted away from
  the lamp, its shadow and its light, met softly at the horizon), and cut into
  `assets/prototypes/light-life/lamp/angle/`: the whole box, lamp and studio, as a share of
  the studio's light (`body.webp`, to multiply the ground by, so the studio becomes the ground,
  wall and floor alike, no horizon; NOTHING CUT OUT, the lamp's edge the render's own, so it
  meets the ground as it met the studio: the first try, the lamp cut out on its own layer, had
  a hard, light-fringed edge and read as pasted on, "누끼가 잘 안따여져서 오히려 더 합성해둔 거
  같아"; the face's glass and the base's window drawn unlit inside, from the render's own tones:
  the tube's inside dimmed, the glass a frosted gray, the window smoked glass with the ribs of
  its unlit right end carried across it, so no ghost of the light's waves stays; the render's
  yellow taken to gray off the window, on the floor and the chrome), the lamp unlit as the
  studio lit it, inside its outline, on black (`key.webp`, a very little of it added), the face
  lit (`face.webp`), the base's light and its white-hot middle (`glow.webp`, `core.webp`, white
  masks) and its light on the floor (`spill.webp`), all in one box of the render (x 300 to
  1500, y 40 to 1125). The face is what the dark rim round the opening encloses, filled from
  its glass (a straight edge cut its round corners); the window's left end a smooth curve
  through each row's first warm pixel. (Tried and dropped on 2026-12-12, at the user's
  pointing out five awkward spots: a second, soft floor shadow, which leaked a gray ring round
  the lamp; the ground's sun glow kept off the lamp by a soft mask, which drew a light line
  round its edge.)
  `--debug=DIR` writes the regions over the render to `DIR/debug.png`.
- **Light Life, the dark hall round the lamp** (`lamp_hall.py`; since later on 2026-12-11, the
  user's asks: the lamp's two functions didn't show in the sky alone, a room round it read
  "촌스러운", then, with a picture of a dark exhibition hall, a great white screen at its
  back over a low stage, a dark space to go with the app's black stage): the hall as a
  camera sees it, drawn here (a box of concrete, two rails and a light strip in its ceiling,
  a low stage, an opening on the sky in its back wall), and lit one light at a time, so the
  page can mix them as the app sets them: `hall-day.webp` (by the sky in the opening),
  `hall-house.webp` (by the ceiling's strip, and the strip), `hall-color.webp` (by the lamp's
  base) and `hall-sun.webp` (by the lamp's head, its round glass facing you), each a white
  mask, its alpha the light. The opening, the strip and the head are area lights (Lambert's
  formula, exact), the base a row of points; the stage's edge and the lamp shade them; the
  floor's gloss mirrors each, blurred. It prints where the opening and the lamp fall, for
  `lamp.css`. Floor and walls from Poly Haven's "Concrete Floor Worn 001" and "Hangar
  Concrete Floor" (CC0, no credit needed; fetched once into `~/.cache/polyhaven`). No longer
  used since that evening (the user's asks: the lamp alone on a dark ground, then that ground
  the app's head's frame's colors); its pictures aren't kept in the site.
- **Editorial Collection, its posters on a wall** (`posters.py`; since 2026-11-28, the user's
  ask, with a gougoucore.com tile of a banner hung on an old stone wall: "포스터들로 ... 같은
  배경 위에 포스터 여러개가 번갈아가며 나오게"): a poster pasted flat on a raw concrete wall
  in sunlight, 66% of the tile's width (since later on 2026-11-29, the user's ask: "포스터의
  크기를 아주 조금만 더 키워주고"; 62.5% before, the user's ask, of everything: "처음과 지금의
  중간정도로"; 47% the night before, 78% that morning, the user's ask:
  "배경을 좀 더 깔끔한 느낌으로. 그리고 포스터가 화면에 좀더 꽉 차게. 대비감 있게"); every 1.2 s it is swapped for the next, cut like a GIF's frames, all three in the
  loop (3.6 s; since 2026-11-29, the user's ask, with the tile showing each: "포스터는 이
  세개만 번갈아가며 보여줘"; five over 6 s before), each put up a little differently (a little moved and turned, its paper lying a little
  unevenly). One tile since that night (the user's ask: "Editorial collection 이 지금은 두칸을
  차지하고 있는데, 한칸으로 줄여줘"; before, the wide tile, a poster in each half, the halves
  taking turns). The posters are their print files (`Portfolio/Sejong/poster`, or `POSTER_DIR`).
  The wall (since later that night, the user's ask, with a photo of a poster on a raw concrete
  wall in sun: "이런 느낌의 배경으로"; that afternoon worn beige concrete, "좀 더 직접 찍은 것
  같이 자연스럽고 빈티지한 배경으로", then a scanned gray stone wall, "좀더 realistic한 회색
  돌벽으로", the posters hung from binder clips on strings), `editorial-wall.jpg`, is Poly
  Haven's "Concrete" by Rob Tuytel, CC0 (no credit needed), a scan of a real cast concrete wall:
  `posters.py --bake DIR` (DIR holding its 4k diffuse, normal (OpenGL) and AO maps from
  polyhaven.com/a/concrete) cuts 1.4 m of it (a form joint near the left), covers the tie
  hole's round swirl under the poster and a void by its left edge with the wall's own surface
  from beside them (`PATCHES`), fills its big pores, the fine ones left, the joints kept (since
  later on 2026-11-29, the user's ask: "벽 위에 이런 큰 구멍들과 무늬들이 어색해. 줄여줘"), makes it a warm gray (the user's asks, later that day: "따뜻한 색감을
  조금 다시 놓어줘", then "배경을 좀 더 따듯하게"; cool for an hour before), its stains and bands as they are, and lights it
  with soft daylight through a window, a hint warm, a mullion's wide, soft shade slanting down its right, right of
  the poster (`sun_mask`, moved right by `SHIFT` as the poster grew, so none falls on it), the
  light fading toward the lower right, its pits dark, its relief faint (since later on
  2026-11-29, the user's ask, with a photo of a poster on such a wall,
  pinterest.com/pin/616500636530585467: "이 예시처럼 좀 더 선명하고 자연스러운 느낌으로, 배경과
  빛 설정 등을 수정"; a warm sun from the upper right before). As on 2026-11-28 night again since 2026-11-29
  (the user's ask: "벽, 그림자, 빛과 사진 느낌을 다시 어젯밤 거친 콘크리트로 바꿔줘"; that day
  for two hours a smoother, cleaner panel of the scan, the shadow over the top right corner, then
  every setting halfway: "배경을 좀 더 깔끔한 느낌으로 ... 대비감 있게", "지금은 너무
  뽀샤시해 ... 사실적으로", "처음과 지금의 중간정도로"). For an hour that day the light strong and
  sharp (the user's ask: "전체적으로 빛/그림자 환경이 더 선명하고 강렬하고 대비감
  있었으면 좋겠어"): a strong warm sun, deep, sharp shade. The poster takes the same light. It reads
  as paper pasted on the wall (since later on 2026-11-29, the user's ask: "포스터와 벽 사이의
  그림자가 더 잘보이게. 지금은 포스터가 붙어있는 종이라는 느낌이 잘 안나"; a faint hairline
  shadow before; then lighter and tighter, little gradient in it, the user's ask: "그림자
  그라데이션을 줄여줘. 그리고 지금보다 덜 보이게"): its edges a hair off the wall, its corners a
  little more, so it throws a shadow down and left, a dark line where it meets the wall and a
  narrow one under the lifted edge, a little deeper at the corners; its lit edges catch the light. Then the wall is graded as a good phone takes it today
  (crisp, its tones as they are, a little sharpened, a fine noise new each shot; flat and soft,
  then an S curve, before);
  the poster stays crisp, in its own colors and blacks, only a faint noise (since 2026-11-29, the
  user's ask: "포스터도 빛이 번지는 느낌 없이 선명하[게]"), and the loop is the still's full
  size, 1440 × 2000, so it stays sharp on a 2x screen. On the site it takes no grade (`"grade": "clean"`), so its contrast stays. Like Light Life's, not on the black stage. Needs numpy, Pillow, and scipy.

- **TypeLab's phone, on its page** (`phone.py typelab`; since 2026-12-04, the user's ask, with the
  Work tile's iMac: "이 대표 썸네일 영상과 모바일 버전 영상을 넣는게 어때?"): beside the tile's loop in
  TypeLab's row 10 (its usability test, at three screen widths), the same drag on Palette's phone
  below, in step with it: typelab.ink in its phone layout, captured by touch (`capture.mjs
  typelab-phone`, 390 × 797 at 2x, the line held at its left so the app's readout stays on the
  screen), under a band of the header's own color where an iPhone's status bar is (TypeLab leaves
  no safe-area room; nothing drawn in it), a soft gray touch mark where the finger is. No grain or
  grade, as the iMac's screen. `typelab/stage-phone.jpg` and `.mp4`, 1080 × 1500, 6 s. Not a tile,
  so not in `make.py`. Since 2026-12-13 two more for the page's checkerboard of features (its
  "cells" block, after the user's Figma frame of the page): `phone.py typelab --circle`
  (`capture.mjs typelab-phone-circle`), DM Serif Display's o in Only o, the outer oval of its
  construction grid held and resized, 100% out to 112%, in to 88% and back, the letter and its
  place in the row of letters with it (the Q first, whose many circles overlapped: the user, "원형
  construction 그리드를 조절할 수 있다는 걸 좀 더 잘 보이게. 원들이 너무 겹쳐보여"), and
  `phone.py typelab --effects` (`capture.mjs typelab-phone-effects`), Wood Type's "Amibes
  Display" at 76px, a finger tapping its fills, Halftone, Pixels, Liquid and Solid again, the
  touch mark fading after each tap: `typelab/stage-phone-circle.*`, `typelab/stage-phone-effects.*`.
  And a still, `phone.py typelab --library` (`capture.mjs typelab-phone-library`, the cards, two on the
  screen (the user's pick over the list; `LIBRARY_VIEW=list` for the list, a row a font, four); `DESIGNS`, the LinkedIn kit's list as tall.py makes it): My designs with twelve
  fonts, signed out, its answers given by the capture, nothing read from or written to
  typelab.ink: `typelab/stage-phone-library.jpg` (since 2026-12-13, the user's ask of the whole
  window's library loop: "5번은 이렇게 폰 화면으로 바꿔줘", with no animation).
- **TypeLab's iMac, opening its page** (`make.py typelab-page`; since 2026-12-11, the user's ask,
  of the page's first screen, the tile's iMac beside the phone: "타입랩의 이 랩탑의 화면의 화질이
  모바일 화면에 비해 너무 떨어져"): the tile's drag, captured at 2x (`dpr`), staged at 3, cut to the
  middle two thirds of the frame, all the page shows of it (`crop_h`), at crf 18:
  `typelab/stage-desktop.jpg` and `.mp4`, 2160 × 2000, 6 s, in step with the phone's; the page's
  `"hero"` shows it at `"height": 1` (the tile's, at 1.5, showed the same middle). Since the same
  day `render.mjs` stages a screen at its scale by the page's zoom, not the device's scale
  factor: Chrome draws a layer turned in 3D (the iMac's screen leaning back, the MacBook's lid) at
  one pixel per CSS px whatever the device's scale and stretches it, so a sharp capture still came
  out soft. The tiles' own loops (TypeLab's, Clack's) were made before that and are as they were
  until remade. TypeLab's tile was remade on 2026-12-20 (the user's ask: its tile on Work was
  blurry) from `stage-desktop.jpg` and `.mp4` themselves, not a new capture (TypeLab's `cdp.mjs`
  wasn't on that machine): each put back in its full 2160 × 3000 frame (500 px of black above,
  the same below) and scaled by 2/3 to the tile's 1440 × 2000, the loop at crf 22. The same
  drag, framing and timing as before, its screen sharp. Clack's tile is still the soft one.
- **TypeLab's Export, on an iPad on its page** (`tablet.py`; since 2026-12-13, the user's asks, of
  the Export band, a bare window on black: "같은 형태의 모니터 안에 있도록"; of the hero's iMac
  drawn round it, "모니터가 정면으로 보이는 아이패드로"): `stage.html`'s tablet, an iPad on its side,
  its screen square to us and in the loop's own 16:9 (the whole screen as recorded, never cut: "아이패드
  화면과 아이패드 제품 모양이 안맞고 화면 크기가 계속 바뀌어. 전체화면을 녹화한걸로 다시 녹화해줘"),
  its bezel a 6 px hairline and no camera so the
  device hardly shows ("검은 테두리 부분을 아주 얇게, 기기가 거의 티가 안나게"; an 11"'s true 34 px
  was too thick), the phone's body and, at half strength, the phone's light from the right,
  rendered once on a wider stage, 1600 × 1000 (`render.mjs phone - OUT 1.5 tablet`), and the
  Export loop (`tools/typelab-figures/loops.py`'s `loop-export.mp4`) laid into its screen pixel
  for pixel, filling it. `typelab/stage-tablet-export.jpg` and `.mp4`,
  2400 × 1500, the loop's 18 s; the page's "stage" block shows it at `"height": 1`, `"trim": 0.15`
  (the black at its sides, so on a phone it fills the band's height). Off the page since later on
  2026-12-13 (the user: "이 섹션은 없애줘"; the Export cell, tall.py's `export`, took its place).
- **Palette's cell on Archive, its walkthrough on a phone** (`phone.py`; since 2026-11-29, the
  user's ask, with the cell of its phone among tubes in a sky, 010, and TypeLab's tile: "이 gif
  대신에, ... 위에 비디오를 보여주는 폰 화면을 틀어줘. ... 예를 들어 이렇게"): `stage.html`'s
  phone, redone in the black stage's light (straight on, nothing round it, its island and
  buttons, its metal edge catching one light from the right in one white hairline all the way
  round, brightest at the top-right corner and down the right side, fading toward the left; at
  first each corner was an arc of its own, ending hard, and the user found them awkward: "폰
  모서리 하이라이터가 어색해"), rendered once (`render.mjs phone`: the body, and its
  screen's shape as a mask), and the user's screen recording (`Portfolio/Sejong/palette/ＵＩ
  ｖｉｄｅｏ.mp4`, 2:08, or `PALETTE_VIDEO`) laid into the screen by ffmpeg, at the screen's
  size so it stays sharp. Since 2026-11-30 (the user's ask: the app, made in 2024, looked dated,
  "유저가 그걸 못알아치게하는 방법은 없을까?", then "추천한대로 해줘"), not the whole recording
  but a loop of about 13 s cut from it (`SEGMENTS`, hard cuts, as taps): Co House's page
  scrolled down to its floor plan, Hall b's details, Network's works, Message, a chat down to its
  project invitation, a schedule, and Exhibition, whose Co House card leads round to the start;
  only stretches with none of the class prototype's Korean callouts over them (checked at 10 fps
  on the frames' own times, as trim reads them: a seek with `-ss` lands up to 0.2 s off), none of
  its splash, loading, "It's a match" or "Task completed!" screens, and not Explore's pill-framed
  cards. The prototype's purple Reset button, in every frame, is filled in from around it
  (`RESET`, ffmpeg's delogo); the screen a little dimmer (`DIM`) and the whole frame under a
  fine, fixed grain, multiplied, so its blacks stay black (`GRAIN`). Since later on 2026-11-30
  (the user's ask: "이 영상을 흑백으로 만들고, 보라색 위에 있는 흰색 글자가 안보이는 부분의 대비감을
  조절해서 글자가 잘 보이게 해줘"), in black and white (`GRAY`, ffmpeg's geq): a plain gray made the
  app's lavender nearly as light as the white type on it, so each pixel's gray is cut by how
  purple it is (blue's lead over green, out of its blue; pinks and reds left alone), with the
  square of it, so the lavender (the Project pill, chat bubbles, Join, unread dots, the calendar's
  20, Hall b) goes a mid gray, still lighter than the dark pills and cards round it, and the
  Meeting card's deeper purple goes dark while its pale lavender line stays light; white type
  stays white. `archive/026.jpg` (the still,
  the loop's first frame, 1080 × 1500) and `026.mp4` (the loop, 1080 × 1500, 30 fps, about
  1.2 MB); `"motion"` in archive.json plays it over the still. Not on Work, so not in `make.py`'s
  TILES.

```sh
python3 tools/tile-stage/make.py typelab           # or clack, nbcu, editorial-book, editorial-pattern-book, all
python3 tools/tile-stage/phone.py                  # Palette's phone on Archive (above)
python3 tools/tile-stage/phone.py typelab          # TypeLab's phone, on its page (below)
python3 tools/tile-stage/phone.py lightlife        # Light Life's app on the phone: routine, health, make (redrawn, tools/light-life/screens/)
python3 tools/tile-stage/tablet.py lightlife       # the 2024 tablet app on the iPad, two frames of its walkthrough (off the page since 2026-12-14)
python3 tools/tile-stage/tablet.py                 # TypeLab's Export on an iPad, on its page (above)
python3 tools/tile-stage/lamp.py                   # Light Life's (below)
python3 tools/tile-stage/lamp_layers.py            # Light Life's lamp in layers, front view, for its page (below)
python3 tools/tile-stage/lamp_eye.py               # at eye level (no longer used)
python3 tools/tile-stage/lamp_angle.py             # at three-quarters (no longer used)
python3 tools/tile-stage/lamp_hall.py              # the dark hall round it, its lights apart (below)
python3 tools/tile-stage/posters.py                # Editorial Collection's (below)
python3 tools/tile-stage/make.py nbcu --out ~/Desktop/try   # somewhere else, to compare
```

Each tile gets `stage.jpg` (the still, 1440 × 2000) and `stage.mp4` (the loop: 6 s, 30 fps,
720 × 1000, silent, seamless, opening on the still; TypeLab's and Clack's 1440 × 2000, so their
screens stay sharp, and Editorial Collection's, 3.6 s, so its posters do) in its project's image folder; Editorial
Collection, `pieces/editorial-posters.jpg` and `.mp4` (its book, the wide tile's before, opens its
page since 2026-11-30: `pieces/editorial-book.mp4`, `-left.jpg`, `-right.jpg`, its
`"opener"`, `make.py editorial-book`, its loop 2880 × 2000 at crf 18 (`loop_scale`, `crf`), since
near a window wide its 1440 × 1000 loop of 90ffe2c lost its hairlines and their colors ran;
`editorial-stage-*` on disk were since overwritten by a first posters try; its spread 14|15,
Grid A's opener and its grid, is one sheet since 2026-12-10 (after many tries at page 14 alone,
the user: "오른쪽 페이지에 있는 그리드를 훨씬 키워서 왼쪽 페이지에도 조금 넘어오게"): page 15's
grid drawn 1.7 times as large, its lines thinned back to their printed weight, running over the
fold into page 14 and cut off straight there;
on page 14, in the room it leaves, on clean paper, off its lines (the user: "글자 부분이 그리드
선에 맞춰서 있는게 디자인적으로 어색해"), the page's own GRID turned across over its A, and
AMNVWXYZ in two rows of four; all drawn from the book's PDF by `pdfpage.swift`:
`page14.py` makes `pages/editorial-14.png` and `-15.png`, which `book.html` shows in their place,
`swap`, the book's print files left as they are). `content/projects.json` points
each tile's `"detail"` at the still and its `"motion"` at the loop.

Editorial Collection's Pattern Book (not a tile: a work on its page, beside Mock & Proper,
since 2026-12-14, the user's ask: "패턴북도 이 책처럼 넘어가는 연출로 해서 추가해줘") lies open on
the same stage as the font book, `book.html`'s `pattern`, square every time (`turn: 0`, the
user's ask: turned one way, then the other, the wide book read crooked): 42 landscape A4 pages,
each spread an odd page and the next, a spread a second from all through it (17|18, the big
stroke with its station's name, 37|38, the insert twice, 31|32, 27|28, the second big stroke
29|30, the white lines on blue, 39|40; 23|24 and 21|22 swapped for 17|18 and 37|38 the same
evening, the user's ask: "다른 더 퀄리티 있는 페이지로 대체"; then 31|32, 27|28 and 29|30 added and
33|34 taken out: "이 세페이지 추가 해줘", "이 페이지는 지워줘"), and one of its short inserts (the
user's asks: "속지도 넘기는 거 보여줘"; "속지는 두장이 아니라 한장이야. 양면이고, 그래서 넘기면 왼쪽에서 오른쪽으로 가야해"): one leaf
printed on both sides, bound in the fold of 13|14, lying on the left, its face 15 (blank) up,
then, the book where it lay, turned over to the right, its face 16 (信賴 憤怒 and its story) up;
on the page under it from the fold out, bent with it, a soft shadow past its outer edge (a
spread's third item in `spreads`, [left, right] with the other null; a fourth, 'hold', keeps
the copy before it; `insert` its width of a page's). `make.py editorial-pattern-book` draws its pages from the PDF's vectors
(`~/Documents/Portfolio/Sejong/Editorial/Pattern book/Pattern Book.pdf`, or `PATTERN_BOOK`;
`pdfpage.swift` at 2 px a point, `2x`, so its narrow pages come out as large as the rest) into
its temporary folder and hands them to `book.html` as `?pages=` (`BOOK_PAGES`, `render.mjs`);
its frame 1440 × 1000, the shape of the page's wide cell, made at 2 (2880 × 2000, crf 18) for
the pages' hairlines: `pieces/editorial-pattern-book.jpg` (the still, its first spread) and
`.mp4` (10 s, 300 frames, 4.6 MB: `book.html` sets `window.FRAMES` from its `T`). Its smaller copy, `-small.jpg`, by
`python3 build.py images`.

| Tile | What's on the stage | Its one thing |
|---|---|---|
| TypeLab | typelab.ink on an iMac, 16:9 at 1440 × 810: DM Serif Display's h (the Headline Serif card) on its construction grid, All letters (since 2026-11-28, the user's asks: a letter's construction grid edited, in place of Weight on "Galaxy", the change dramatic for a tile's small screen; then a letter that reads at once as a font's, so the tool reads as a font tool: Block's Q, tried first, didn't) | the cursor holds the h's x-height line and drags it down from Lowercase height ~97 (the shoulder high under the ascender) to ~22 (the shoulder low, the grid's circles swelling round it) and back up; the lowercase row under it and the grid's row over it grow and shrink with it. It rests on the tall h and passes over the h's own 74 from one frame to the next, since near 74 the grid reads the top serif's slant as a line across the canvas that would flicker. The grid's lines and the letter's outline are drawn about twice as heavy as the app draws them, so they read at a tile's size |
| Light Life | the lamp itself, its 2024 render, in an overcast sky (`lamp.py`, not on the stage) | lit; its light out; the head turned up and set down; the base's flash; its gold coming in, the shadow under it moving with it |
| Clack | Clack's own page (`Ai projects/Keyboard/index.html`) on a laptop | one stroke over Cyanotype, the print sinking back |
| NBCUniversal | a steel globe, its land in plates, steel letters, UNIVERSAL, bolted round its equator, on a plinth, seen from low, printed as an old warm silver print (`globe.html`; the work is shown on request: README, Locked projects) | a whole turn in the 24 s loop (a quarter turn in 6 s), the word, twice, on opposite sides, carried round with it, one facing front at the start and the other 12 s on, the lattice's shadows turning on the floor |
| Editorial Collection | its posters pasted on a raw concrete wall in sunlight, crisp, as if photographed with a phone (`posters.py`, not on the stage): Regine Schumann's for MMCA Seoul 2020, and the Just Jerk dance festival's 節度 and yellow one, one at a time (since 2026-11-28 night, the tile one cell; before, one in each half of the wide tile; since 2026-11-29 these three only, the user's ask: "포스터는 이 세개만 번갈아가며 보여줘"; ZINO VATNAYA's and the festival's dark one too before) | swapped for the next every 1.2 s: Regine Schumann, 節度, yellow Just Jerk (`SCHEDULE` in `posters.py`), a 3.6 s loop |
| Editorial Collection, until 2026-11-28 | the WAVE LENGTH font book open (`Portfolio/Sejong/book/RGB font book`), a letter a spread: drawn on its grid on the left, set on the right | a spread a second, each a new copy, from all through the book (A, the whole alphabet near the back, Grid A's opener near the front, T, the magenta spread after the cover, M), so the pages under the open ones lie thick on one side, then the other, the thicker side higher with its edges fanned wider; the spine sunk deeper or shallower, the book turned, moved, nearer or further (since 2026-11-28, the user's ask: A to F alone lay the same way every time); a slim book, as it is (80 pages, its stacks, their edges, the spine and the shadow under it shallow; less grain, less darkening toward its foot: the user's asks, the same day); a soft shade into the spine, no bands (no P, V, W or X: the book's labels under them are a letter off) |

What goes on the stage, and when the loop starts (its still), is set in `make.py` (TILES),
`capture.mjs` (each app's action), `print.html` (SETUPS: which prints, in what order),
`book.html` (SETUPS: which book, which spreads), `globe.html` (SETUPS: the turn's length;
WORD, PLINTH and the rest: the globe's sizes; the camera and the light at its end), and `posters.py` (POSTERS, SCHEDULE: which posters, when).

Needs Google Chrome, the node in `~/Documents/Portfolio/Ai projects/TypeLab/.tools` (or set
`NODE`), TypeLab's `tools/browser/cdp.mjs`, and an ffmpeg with libx264 (set `FFMPEG`, or
`python3 -m pip install --user imageio-ffmpeg`). TypeLab's tile needs the internet (it's
captured from typelab.ink); Light Life's reads its render from `~/Documents/Portfolio/Sejong/light life`
(or `LAMP_AVI`);
Editorial Collection's reads its posters from `~/Documents/Portfolio/Sejong/poster` (or
`POSTER_DIR`); its book, when it was the tile, read its pages from
`~/Documents/Portfolio/Sejong/book/RGB font book`.
