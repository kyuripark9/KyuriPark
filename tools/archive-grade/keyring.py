"""Character drawings made into tags of different shapes, sizes, materials, colors and uses, hung
together on a wire key ring over a metal bar, on a dark studio sweep, as an Archive cell (18:25,
1800 x 2500). After a Pinterest pin the user gave (kr.pinterest.com/pin/16395986141306105: a white
card, a black acrylic quarter circle, a frosted strip and a cut-out shape on a wire ring with a
screw lock, hung on a bar against a dark gray sweep).

The tags (TAGS), each threaded on the ring through its punched hole:
  plate  a round plate of spun (circularly brushed) steel, the drawing engraved in it: its dark
         lines cut as grooves, its colored parts (the orange patches, the gray lamp) etched matte,
         the rest left polished
  card   a rectangle of tracing paper (vellum), the drawing printed on it
  strip  a bookmark: a long, narrow strip of frosted acrylic in the character's orange, its foot
         cut in a V, the drawing printed small near its foot, straight on the acrylic
  cut    a keychain charm of clear acrylic, die-cut round the drawing with a border and a round
         tab at the top for its hole (stickers.py's cut), the drawing printed on it opaque
  cloud  one of the clouds drawn round a character, cut out of frosted pale blue acrylic
  letters a word in a script, cut out of polished chrome: the letters raised and rounded on a
         backing cut round them, an eyelet at the word's start, its side seen under it
  puff   one of the clouds drawn round a character, in polished chrome, blown up like a balloon
         (inflate: a membrane's height under even pressure), an eyelet on top

Each drawing is cut out along its dark outline (stickers.py's way): what lay round the character
(the white, a cloud, a pencil) is not printed. Light is worked out in linear light. Tracing paper
gives back R of the light falling on it and lets T of what lies behind it through, softened (the
ring, the tags behind, the sweep); frosted acrylic, tinted, gives back less and lets more through,
its edges catching the light; clear acrylic lets nearly all through, barely softened, its thick
edges bright. Prints on tracing paper and on the frosted acrylic darken what they give back (no
white under them, so they are in the material, not on it); on the clear acrylic the print is opaque
(white under the color). The steel plate is lit by the same light: a bright bowtie along the light's
line through its middle (as spun metal shows it), fine rings, its grooves' walls lit on the side
toward the light and shaded on the other, their floors dark, its edge bevelled.
Each tag shades the tags just behind it a little. The wire, its screw lock and the bar are shaded as
metal cylinders, the wire's strands twisted. The ring passes behind each tag before its hole and in
front after it, so it threads them; over the bar, one side goes behind it, the other in front.

    python3 tools/archive-grade/keyring.py OUT SRC1 SRC2 SRC3 SRC4 [--name=value ...] [--seed=N]

Archive 034 (용천이, a dragon character the user designed as a mascot for Bucheon University (부천대),
four drawings of it), 2026-12-04, the user's ask (after 034 was
four tracing-paper stickers on black, stickers.py): "[the pin] 이 이미지처럼 고리에 거는 디자인으로
바꿔줘. 크기와 모양, 재질 색상, 기능 등을 이 이미지처럼 감각적으로 다양하게 변형":

    B=~/Documents/Portfolio/Sejong/branding
    python3 tools/archive-grade/keyring.py assets/images/archive/034.jpg \\
        $B/용천이1.jpg $B/용천이2.jpg $B/용천이3.jpg $B/용천이4.jpg
    sips -Z 800 assets/images/archive/034.jpg --out assets/images/archive/034-small.jpg

(since 2026-12-08 in two steps, keyring.py then grade.py: see the end, the last one.)

The tags fan out from the ring as in the pin: the black disc high on the left, the tracing-paper
card hanging down left in front of it (the disc's foot and print come up soft through the paper),
the bookmark down the middle, the keychain in front on the right, hung from a tab on its left
ear. The disc behind the card was first in front of it (as in the pin) and then the card, at the
back, had nothing to show through it; a periwinkle disc (the book's blue, "color" on the tag) was
tried too. On the near-black sweep the black disc read as clear glass: the sweep is a little
lighter (the pin's charcoal) and the disc's gloss one narrow band, not a wash.

Then the user: "판에 스티커를 붙여논 듯한 부분을 수정. 맨 뒤에 있는 원은 매탈 음각 판으로 바꿔줘":
the card's drawing was a white kiss-cut sticker on it, and the bookmark's printed opaque, and both
read as stickers stuck on; now both are printed straight into their material. The black acrylic
disc is the engraved steel plate.

Then the user, of the flying drawing (용천이3): "이 캐릭터를 맨 앞 메인으로 해줘. 그리고 구름
모형도 추가해서": the flying character is the clear acrylic keychain, in front and the biggest,
hung from a tab on its head so it hangs to the right (the waving one is now on the bookmark), and
two clouds of the flying drawing's own (its puffy cloud on the right: big, and small and mirrored)
are cut out of frosted pale blue acrylic: the big one hangs behind the flying character's head and
shows above and beside it, the small one over the card's top. So that a tag can hang further back
than the ring's order would put it (the big cloud is threaded after the flying character but hangs
behind it), each tag has a depth (z), and the wire, between two holes, comes out of the one in
front and goes into the next behind it. Its long flat cloud read as a strip of paper; its third
cloud is cut off by the wing in the drawing.

Then the user: "3,4 번 캐릭터는 빼줘" (asked which: the steel plate with the lamp character and the
bookmark with the waving one): both taken off the ring, so the flying character (bigger) and the
tracing-paper card hang with the two clouds; the small cloud now hangs behind the card and shows
through its paper, and the bar is a little lower so the tags sit nearer the frame's middle. The
plate and the bookmark are still made here, if they go back in TAGS.

Then the user, with another pin (two hang tags on a string over black: an opaque white card, and a
tracing-paper one over part of it, the card's print soft through it): "이런식으로 하나는 트레이싱지
느낌, 하나는 불투명한 느낌으로 해줘". The flying character, still in front, is die-cut out of
tracing paper (a little thinner than the defaults, R 0.22 / T 0.58: gray over the dark, bright over
the card), and the card behind it is opaque white card ("paper"); the two moved closer, so the
tracing paper lies over the card's right half: the card's edge shows through its body as a soft
line, the reading character's feet soft through the wing, both faces clear. Its clear acrylic
(the kind's own) is still made here.

Then the user: "뒤에 있는 종이 캐릭터를 손들고 있는 캐릭터로 바꿔줘": the white card has the
waving character (drawing 0) on it, a little smaller and nearer its middle so all of it is on the
card, its raised hand just clear of the tracing paper, the B on its front faint through the wing.

Then the user, with the first pin again (one of its tags is plain black): "두번째 있는 캐릭터는
빼주고 그냥 컬러 종이로 바꿔줘", and that 용천이 is a dragon, designed as Bucheon University's
mascot. The card has no drawing now: plain paper in one color, a cobalt blue, against the dragon's
orange; orange (lost under the wings), black (lost in the dark) and pale blues (the clouds' own,
and the book's in drawing 1) were tried.

Then the user, with a pin of a carabiner of chrome charms (among them the word "burnin'" in a script,
raised letters on a cut backing, and a star blown up round in chrome): "이렇게 쇠 고리 모양의
용천이 영어 레터링 모형과, 구름모형 이런 입체 쇠 모양으로 바꿔줘. 구름은 한개만". The two
frosted clouds go: in their place a chrome nameplate, Yongcheoni (용천이 in Latin letters) in
Pacifico (round and bold, joined, so it cuts as one piece, as the pin's does), hanging down from
its eyelet in front of the blue card, and ONE chrome cloud, the flying drawing's own cloud blown up,
hanging level from an eyelet on top above the dragon's head. Chrome mirrors a dark studio: a
softbox overhead, a strip light on the left, a softbox in front fading down and right, dark between
them, so its curves read in white and black; the letters are polished, their backing duller, so the
word reads. The ring is a little bigger and the bar lower, so the four spread along it. A flat-topped
puff (a round edge, a flat middle) read as a beveled plate, not blown up, so the cloud is inflated.

Then the user: "파란 종이는 빼줘. 그리고 구도, 재질, 크기, 디테일 등을 수정해줘". The card goes. Laid
out as the carabiner pin is: the pieces side by side on a bigger ring, each read whole, hanging to
three lengths, only their edges over each other: the dragon on the left (it looks right, toward
the rest), a little smaller; the nameplate hanging plumb in front of its border's edge; the cloud
on the right, lowest, on a ball chain from a link on the wire (the pin's star hangs on one). With
nothing behind it, the tracing paper made the dragon a muddy gray, so its print is laid on white
ink (as prints on vellum are), its colors clear, and its border is bare tracing paper, its cut edge
catching the light; a chrome grommet rims its hole. Tried and dropped: the dragon in the middle
(it hid the other two), the cloud on a chain across the dragon (the chain crossed its face), the
nameplate across the dragon's wing (a muddle).

Then the user, with two more pins (a frosted acrylic tag cut round its letters in a bubbly line, the
letters engraved as outlines; a chunky chain of round links and bar links): "용천이 레터링 폰트를
구름이 연상되는 귀여운 폰트로 바꾸고, 이런 반투명한 재질의 디자인으로 바꿔줘. 그리고 구름 체인
부분은 이런 큰 체인으로 바꾸고, 구름 모양도 동글동글 매끄럽고 통통한 모형으로". The nameplate is
frosted acrylic now: Yongcheoni in Fredoka Bold (round, bubbly, the cutest of the round faces here:
Nunito, Arial Rounded, Chalkboard), cut a little way round the letters so its outline bumps with
them, the letters' outlines engraved (frosted white, a groove's shade by them), its polished edge a
clear band; what hangs behind it shows soft through. The ball chain is a chunky chain: an oval bail
on the wire, bar links seen edge on (a seam round their middle) and rings seen face on, in turn, the
bars long enough that the rings sit apart as the pin's do. The cloud is no longer the drawing's: a
plump cartoon cloud (four round lobes on an oval base, the hollows filled a little), inflated, a
gentle bump on each lobe, its chrome a smooth studio (bright above, the floor below) with a sharp
catch of the light. Tried and dropped: the cloud as a cluster of balls (with the studio's boxy
softboxes each ball showed a dark square like an eye; with one ball big, a ball on a dish), short
bars (the rings crowded into a stack of O's), a thick frosting (a white plate, not see-through).

Then the user (marking the bar, the chain and the nameplate, with the carabiner pin and two refs of
bubble letters made of cloud puffs): "상단에 바 없애주고, 세개의 키체인이 부채꼴모양으로 펼쳐지는
구도로. 이 부분 어색해. 고리는 3개 정도만, 그리고 더 자연스러운 모양과 흐름으로. 글자가 너무
정직한 느낌이야, 이런 폰트로 수정". No bar: the ring is bigger and hangs from above the frame, its
top out of it, as in the pin. The three fan out from its curve, each hanging out along the ring's
radius where it is threaded (turn = at - 90 for a tag, chain_turn = 90 - at): the dragon to the left,
leaning, the nameplate straight down the middle, the cloud to the right on its chain. The chain is
three chunky oval links (oval_chain), each a quarter turn from the last about the chain's line: the
first edge on, as a link on a wire across it must be, then face on, then edge on into the cloud's
eyelet, each turned and leaning a little more or less, as links hang. The nameplate's letters are
capitals made of cloud puffs (cloud_letters: each letter of Fredoka Bold a touch fatter, round puffs
of a few sizes set a little apart along a line just inside its outline, each letter on its own and
set apart so the word still reads; puffed together they ran into one blob), its cut and its
engraved outline following the scallops. Tried and dropped: the dragon on the left with the
nameplate hanging to its right (it covered the dragon's face, which looks right), the dragon in the
middle (the cloud hid behind its head), a small ring (the three bunched at the top of the frame).

Then the user: "폰트가 더 도톰하고 서로 겹치게, 하나의 덩어리로. 그리고 재질을 더 자연스럽게,
용천이 캐릭터를 맨 앞에. 구름은 맨 뒤로 겹쳐보이게. 그리고 아카이브에 어울리는 효과를 넣어주고,
배경도 아카이브와 어울리게." The letters: Fredoka at a lighter weight (500) grown round (fat), so
the strokes are fat and even, puffed, set close so each one overlaps the last (overlap: its outline
engraved over the one under it, as bubble letters are drawn), each a little up or down and leaning;
fat as they are, each letter's own hollows (E's arms' gaps, G's mouth, the V of a Y) are carved
back as slits so the word still reads (at weight 700, or puffed bigger, the G, E and H ran into
blobs), and their faces frosted whiter than the plate round them; the plate stays whole inside an
O. The order: the dragon in front (z 5), the nameplate behind it, the cloud at the back, hung
behind the nameplate and peeking out to its right, seen soft through the frosted plate. The
Archive is mostly photographs in real light (a phone on a sofa in hard light, a pad on a sunlit
sidewalk crossed by a fence's shadow, a bedroom's dawn light in stripes), so the dark studio sweep
went: scene "wall", the keychain hanging on a nail just above the frame in front of a plain warm
off-white wall, in sun from the upper left through a window (wall()): every piece casts its shadow
on the wall down and right of it, the further it hangs from the wall the further and softer, and the
translucent pieces' shadows let light through (the tracing paper's warm, its print's colors in it;
the acrylic's paler, darker along its cut edge and its engraved lines); the window's shape on the
wall, its edges soft as a far window's are, leaves the lower left and upper right corners in the
room's cooler light and a glazing bar's soft shadow across the lower left. What hangs is lit by the
same sun and room: the tracing paper shows the lit wall or its own shadow through it, the acrylic
is milky, its cut edge bright where it faces the sun and its side seen below and right of its face,
the chrome mirrors a light room. Tried: the cloud in the middle, behind both (it all but vanished),
the window's edges the other way round (only a corner lit; the rest dark blue-gray).

Then the user, with a photo of plush keychains in curly boucle (white and yellow, their faces
embroidered in black thread, each on a woven tape): "용천이 캐릭터를 이런 털 질감으로 시도해보는 건
어때?" The dragon is a plush now (kind "plush", plush_shape): the drawing's own outline its shape,
the pieces between its black lines sewn together in the drawing's colors (cream, orange, the blush
dyed in); the lines that part two pieces are seams, a crease along each, and the rest are
embroidered in near-black satin thread, sitting on the pile: the mouth, the wink, the eye (its glint
in white thread), the arm, the collar's tag in orange thread. It is blown up like a cushion, the
wing sewn on over it, a step higher at its edge, shading the body down and right of it. Its pile is
boucle (boucle()): knots of coiled yarn, each heaped up round, its turns grooves on it, no two alike,
packed close and in clumps, the knots past its edge making it lumpy, the light deep in the pile
darker and its color richer; lit by the same sun and room as the rest, with its own shadows, and it
casts a plush's full shadow on the wall (thick_d: its outline further from the wall than its back).
It hangs by an orange woven tape (tape_layer: grosgrain ribs, folded over the wire, sewn into the top
of its head), a little smaller than the tracing paper was so it clears the frame's edge and only its
ear goes over the nameplate. No redraw: the drawing's own shape, colors and lines, made in a
material. Tried: thin loops of yarn (gray sandpaper at the Archive's size), round coils (rows of
little rings), a flatter cushion (a slab).

Then the user, 2026-12-08: "털 별로다 다시 이전으로": the dragon is die-cut tracing paper again
(VELLUM_DRAGON; the plush kept as PLUSH_DRAGON). And, with a crop of the ring's shadow broken off
under the top of the frame, and gougoucore.com/13/ (flash at night, blown whites, film halation,
close crops): "그림자 부분은 끊긴 부분을 수정해줘. 그리고 아카이브에 어울리는 구도, 필터, 빛번짐,
배경 등등을 적용해줘". The shadows were the pieces in the frame moved down and right, so the
ring's top, above the frame, threw none: its shadow stopped in two ends. Now the ring's shadow
comes from its whole shape (wire_alpha), wherever its points are. The scene is "flash" (FLASH):
the same off-white wall at night, lit by a flash a little up and left of the eye, its light's middle
behind the three and falling off fast round it, dark toward the frame's edges; the shadows hard and
close behind what casts them (down and a little right), a touch bigger the further it hangs out;
the room's own light dim and warm. The camera is closer (zoom 1.15, a cut of the render brought
back to size), the three filling the frame and in its middle. Then grade.py, the Archive's look
after the same page (015, 021, 030, 032 have it): a harder curve, the whites a little blown, more
color, film halation bleeding warm round the bright pieces, a little bloom, lens falloff, a touch
of color fringing, grain. So 034 is made in two steps now:

    B=~/Documents/Portfolio/Sejong/branding
    python3 tools/archive-grade/keyring.py /tmp/034-render.png \\
        $B/용천이1.jpg $B/용천이2.jpg $B/용천이3.jpg $B/용천이4.jpg --grain=0
    python3 tools/archive-grade/grade.py /tmp/034-render.png assets/images/archive/034.jpg \\
        --black=0.02 --white=0.97 --contrast=5.5 --pivot=0.45 --sat=1.15 --split=0.3 \\
        --halation=0.65 --bloom=0.35 --bloom_g=0.95 --bloom_b=0.9 --vignette=0.35 --fringe=0.9 \\
        --soften=0.4 --grain=0.05
    sips -Z 800 assets/images/archive/034.jpg --out assets/images/archive/034-small.jpg

Tried: a lighter wall (the light round the three a flat gray), more bloom (the chrome cloud went a
flat gray under the glow of the white pieces), the flash's sharp catch in the chrome (one on each
of the cloud's two lobes, side by side, read as eyes).

Then the user, the same day, with a pin of a silver keychain on black (a spring ring, a frosted
acrylic tag, silver beads and stars, lit evenly from the front, no shadow): "이런 배경, 빛, 질감
등으로 바꿔줘". The scene is "black" (BLACK): the three on black, no shadow showing, lit from the
front by a big soft light; the chrome a satin silver (a big softbox in front, one overhead, a white
card below so the cloud's foot reads, black round them: bright where a curve faces the eye, dark
at its edge, its boxes' edges soft), the wire a brighter silver; the tracing paper's bare border
giving back more of the light, a pale frosted band, its cut edge brighter; the nameplate's
acrylic clear enough to go dark over the black and its letters frosted white, so the word reads
(frosted whole, as on the wall, the letters were lost in it). The same closer frame, and
grade.py gentler (030's and 032's curve, little halation and bloom, a fine grain):

    B=~/Documents/Portfolio/Sejong/branding
    python3 tools/archive-grade/keyring.py /tmp/034-render.png \\
        $B/용천이1.jpg $B/용천이2.jpg $B/용천이3.jpg $B/용천이4.jpg --grain=0
    python3 tools/archive-grade/grade.py /tmp/034-render.png assets/images/archive/034.jpg \\
        --black=0 --white=1 --contrast=3.6 --pivot=0.45 --sat=1.0 --split=0.3 --halation=0.25 \\
        --bloom=0.3 --bloom_g=0.95 --bloom_b=0.9 --vignette=0.2 --fringe=0.6 --soften=0.4 \\
        --grain=0.04
    sips -Z 800 assets/images/archive/034.jpg --out assets/images/archive/034-small.jpg

The flash on the wall is still here (--scene can't be given on the command line: set scene in
DEFAULTS to "flash", and run grade.py with the settings above this). Tried: the chrome's boxes
softer (the cloud a foggy blur, its foot lost in the black).

Then the user, the same day, with a pin of a worn steel tag (a die-cut stainless plate, scuffed and
mottled, its logo printed black, on a polished carabiner, on a sweep black above and white below,
coarse grain, a cool tone): "이런 배경, 질감, 톤, 재질로 바꿔줘. 쇠의 사실감과 질감도 적용", and
(asked how far) "이름 태그를 쇠로, 용천이 캐릭터는 그대로 유지". The scene is "sweep" (SWEEP): the
three in a studio on that sweep, black down to past the dragon's face, through a cool blue-gray to
a white floor round their feet, no shadow on it; a soft light from above in front. The nameplate
is a sheet of worn stainless steel (material "sheet", steel_sheet; its tag's on_sweep): the same
cut round its letters, a little wider, the letters printed in a glossy black, worn in a few specks,
each one's outline over the one under it left bare, a steel line between them (an outline 0.5 px
in spread its soft side over the whole plate: 2 px); the steel bright under the softbox at its
top, darker at its foot, brushed, mottled, with handled dull patches and hairline scratches, its
cut edge bright, its side seen below it. The chrome (the cloud, the links, the grommet) is a real
mirror in that studio: the white floor in what faces down, its far edge sharp; a strip light
above; black between; its surface not quite smooth (its reflections waver), smudged and finely
scratched (c_wear). The dragon stays tracing paper, the sweep's black and white coming up through
its border. Then grade.py cool and gritty: a firm curve, less color (the dragon's orange kept),
the split tone's cool shadows, little halation or bloom, a coarse grain:

    B=~/Documents/Portfolio/Sejong/branding
    python3 tools/archive-grade/keyring.py /tmp/034-render.png \\
        $B/용천이1.jpg $B/용천이2.jpg $B/용천이3.jpg $B/용천이4.jpg --grain=0
    python3 tools/archive-grade/grade.py /tmp/034-render.png assets/images/archive/034.jpg \\
        --black=0.02 --white=0.98 --contrast=5 --pivot=0.45 --sat=0.9 --split=0.6 \\
        --halation=0.15 --bloom=0.2 --bloom_g=0.97 --bloom_b=0.95 --vignette=0.15 --fringe=0.5 \\
        --soften=0.5 --grain=0.08 --grain_size=1.4
    sips -Z 800 assets/images/archive/034.jpg --out assets/images/archive/034-small.jpg

(The black version: scene "black" in DEFAULTS, and the grade above this one.) Tried: scratches
all over at full strength (a spider's web over the black letters and the cloud), the chrome's
lights soft-edged (the links read as glass, the cloud as milk), the steel without its brushed
grain and ragged patches (a flat gray, plastic).

Then the user: "좋아. 용천이 캐릭터가 잘 안어울리는 느낌인데, 왜인지 분석해줘". Measured: the dragon's
cream was as bright at its foot as at its head (0.80 / 0.84) where the sweep behind went from 0.03
to 0.91 and the chrome turned with the studio: the tracing paper's print on white ink took no
light and showed nothing through; a clean flat drawing among scuffed metal; no thickness, edge or
gloss; 93% of the frame's colored pixels in it; the biggest piece, and its border split in two
across the sweep. Of three ways offered (a hard enamel charm, the tracing paper lit, a print on
steel), the user: "a". On the sweep the dragon is a hard enamel charm (material "enamel",
enamel(); its tag's on_sweep): the same die-cut, its border narrower, plain metal; the drawing's
thin black lines raised metal ridges, black nickel (plating), round on top; its filled black (the
eye, the mouth) black enamel; its colors (the blush too) glossy enamel set a little below the
lines, climbing their walls; the metal the chrome's mirror of the studio, its side under it; in
the enamel's gloss a softbox above the camera, mirrored at one height of it (the camera near:
a flat face mirrors as a convex one would), so the light glares across its head. No redraw: the
drawing's own shape, lines and colors, made in enamel and metal. Tried: the outline's black taken
as filled where it runs thick (black enamel in dashes all round the rim, like stitching), hairline
scratches on the rim (cut short by the enamel: stitches again), a stronger glare (the head's
orange washed out). The commands are as above.

Then the user: "구름을 용천이 캐그보다 앞에 둬줘" (태그, the name tag, which the cloud hung behind):
tried, the cloud in front of the nameplate (z 4.5; a little smaller, 500, hung from further round
the ring, at 70, over the nameplate's right edge only, as in front where it hung it hid the word's
middle; the frame a touch to the right), and the user: "아 별로다. 다시 뒤로 돌려줘": back behind
the nameplate, as it was.

Then the user: "용천이 캐릭터 테두리 부분에 좀더 입체감을 줘". The charm's metal is a rounded bead now,
not a flat band: 8 px high, rounding over 10 px in from either side (the border round on top, a
little wider, 16; the thin lines lower beads), so the studio runs along it, the strip light on its
crest and the white floor in its lower side; the enamel lower inside it (2 px), shaded just inside
its walls (e_ao); the charm's side thicker (11 px). A quarter round (sheer at its foot) glinted in
whiskers along the cut edge where the surface wavers: the bead's foot is gentler (bead()).

Needs numpy, scipy and Pillow, and grade.py and vellum.py next to it.
"""
import os
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grade  # noqa: E402  (grain, parse)
from vellum import to_lin, to_srgb  # noqa: E402

DEFAULTS = dict(
    W=1800, H=2500,      # the file, 18:25
    outline=0.6,         # what counts as a drawing's outline: darker than this (0-1)
    # the bar and the ring
    bar_y=450.0, bar_r=16.0,  # (the bar, if bar is 1: the ring rests on it)
    ring_x=960.0, ring_rx=400.0, ring_ry=460.0, wire=13.0,
    lock=20.0,           # degrees round the ring (from its right, down) where the screw lock sits
    bar=0, ring_y=430.0,   # bar 0: no bar, the ring hangs from above the frame, its middle at ring_y
    # the light (linear): a pool a little above the tags' middle
    light=1.9, pool=0.35, pool_r=0.6, light_y=0.42,
    # the sweep behind (as shown, 0-1): dark at the top, lighter toward the foot
    sweep_top=0.10, sweep_mid=0.14, sweep_foot=0.45,
    # tracing paper
    R=0.26, T=0.55, diffuse=7.0,
    paper=0.80,          # white card, white ink: what it gives back (matte, opaque)
    # frosted acrylic (the bookmark), and its tint (the character's orange, as shown)
    fR=0.20, fT=0.62, fdiffuse=11.0, frim=0.45,
    tint_r=0.98, tint_g=0.66, tint_b=0.22,
    # clear acrylic (the keychain charm)
    cR=0.014, cT=0.92, cdiffuse=1.2, crim=0.55, cdepth=5.0,
    # spun steel (the plate), as shown before the light's pool (linear)
    m_base=0.07, m_bow=0.42, m_env=0.10, m_matte=0.11, m_lip=0.55, m_bevel=0.45, m_rings=0.08,
    depth=3.0,           # the grooves' depth (px, as slopes go); the etched parts' a quarter of it
    # polished chrome (the lettering, the puffed cloud): what it mirrors (linear), by the way a
    # point's surface turns: the eye's side (a flat face), a softbox overhead, a strip light on
    # the left, a dim one on the right, the sweep below, the dark studio between them
    c_front=0.30, c_front_from=0.90, c_box=1.2, c_spec=2.2, c_up=1.6, c_left=0.85, c_right=0.30, c_down=0.75, c_dark=0.05,
    c_wall=0.035, c_wall_rim=0.40,  # its side: dark, bright along the face's edge
    c_tint_r=0.93, c_tint_g=0.95, c_tint_b=0.99,
    print_=0.42,         # an opaque print on acrylic gives back this much of its color
    shadow=0.30,         # how much a tag shades the tags just behind it
    tooth=0.010,
    grain=0.030, grain_ends=0.85, grain_lights=0.3,
    # scene "sweep": a studio sweep, black above, white below (SWEEP, over these); "black": on
    # black, a big soft light in front (BLACK); "flash": the wall
    # below at night, lit by a flash (FLASH); "wall": a plain wall in sun through a window; else
    # the studio's dark sweep. The sun's
    # strength on the wall and on what hangs, the room's light, their colors (sRGB), how much the
    # sun falls off down and right; the wall's paint, its unevenness and tooth; a shadow's offset
    # per px of distance from the wall (down, right), its soft edge (px, and per px of distance);
    # d0 + dz * z: how far a tag of depth z hangs from the wall (px); what light tracing paper
    # (v_sh) and frosted acrylic (f_sh) let through into their shadows, and how soft
    scene="sweep",
    sun=0.80, sun_obj=0.55, amb=0.26, sun_fall=0.30,
    sun_col=(1.0, 0.95, 0.86), amb_col=(0.84, 0.90, 1.0),
    wall_col=(0.93, 0.92, 0.895), wall_blot=0.012, wall_tooth=0.010,
    sun_dx=0.55, sun_dy=0.85, pen0=1.5, pen_k=0.03, sh_diffuse=6.0,
    d0=50.0, dz=12.0, v_sh=0.40, f_sh=0.55,
    # the window's light on the wall (see wall()): the lower left and upper right corners outside
    # it, a glazing bar's soft shadow across the lower left
    win_edges=((0.0, 0.80, 36.0, 80.0), (0.80, 0.0, 216.0, 80.0)),
    win_bars=((0.0, 0.66, 36.0, 20.0, 34.0),), bar_dark=0.75,
)

# scene "flash": the same wall at night, lit by a flash a little up and left of the eye (as the
# gougoucore.com/13/ pictures are), over DEFAULTS: sun_* are the flash's here. Its light's middle on the wall
# (flash_x, flash_y, of the frame), how fast it falls off round it (flash_r px, flash_pow), how far
# it is from the wall (flash_d px: what hangs further out throws a bigger shadow); its shadows
# close behind what casts them (sun_dx, sun_dy per px from the wall) and hard (pen0, pen_k), the
# room's own light dim and warm (a lamp somewhere); chrome's catch of the light is the flash's
FLASH = dict(sun=0.75, sun_obj=1.2, amb=0.035, sun_col=(1.0, 0.985, 0.97),
             amb_col=(1.0, 0.80, 0.60), sun_dx=0.20, sun_dy=0.36, pen0=1.2, pen_k=0.012,
             sh_diffuse=4.0, flash_x=0.45, flash_y=0.42, flash_r=720.0, flash_pow=2.2,
             flash_d=2600.0,
             # chrome under it: darker round its catch (the room is dark), the catch softer (a
             # sharp one on each of the cloud's lobes read as two eyes)
             c_spec=0.5, c_dark=0.02, c_front=0.18, c_down=0.45,
             # the camera closer (zoom), the frame cut round (frame_x, frame_y): the three fill
             # it, the ring moved right (ring_x) so they sit in its middle
             zoom=1.15, frame_x=782.0, frame_y=1087.0, ring_x=1062.0)

# scene "black": on black (velvet: no shadow shows), lit from the front by a big soft light, as a
# product shot (the user's pin of a silver keychain on black, 2026-12-08), over DEFAULTS: the
# sweep black, the light (light, its pool); chrome a satin silver (k_*): a big softbox in front of
# it, one overhead, the black room round them, its edges dark; each tag's "on_black" over its own
# settings (the frosted acrylic giving back more of the light, as a thick frosted plate does)
BLACK = dict(sweep_top=0.0, sweep_mid=0.0, sweep_foot=0.0, light=1.0, pool=0.30, pool_r=0.75,
             light_y=0.45, k_front=1.05, k_top=0.55, k_down=0.30, k_spec=0.5, k_soft=0.6, c_dark=0.012,
             c_wall=0.02, c_wall_rim=0.30, wire_gain=1.35,  # the wire a brighter silver
             zoom=1.15, frame_x=782.0, frame_y=1087.0, ring_x=1062.0)

# scene "sweep": in a studio, on a sweep that is black above and white below, through a cool
# blue-gray (the user's pin of a worn steel tag, 2026-12-08), over DEFAULTS: the sweep (its
# change from sweep_y0 to sweep_y1, px in the render, its black and its white, sRGB, its band's
# tint), no shadow on it (it is far); a soft light from above in front (light, its pool); chrome
# polished (w_*: the white floor below in it, a softbox above the eye, its catch), worn (c_wear:
# its surface wavering, c_wobble px; smudges; scratches, c_scratch_n per million px); the
# nameplate a worn stainless sheet (s_*, steel_sheet: the softbox's fall on it from s_hi to s_lo,
# its mottle, fine blast, handled patches, scratches, the black ink and its gloss, its bright cut
# edge, its side); each tag's "on_sweep" over its own settings
SWEEP = dict(light=1.0, pool=0.20, pool_r=0.8, light_y=0.40,
             sweep_y0=1060.0, sweep_y1=1780.0, sweep_lo=0.012, sweep_hi=0.93,
             sweep_tint=(0.80, 0.86, 1.0),
             w_floor=1.15, w_box=0.30, w_top=0.95, w_spec=1.4, c_dark=0.012, c_wall=0.02,
             c_wall_rim=0.35, c_wear=0.6, c_wobble=0.2, c_scratch_n=120.0, wire_gain=1.0,
             s_hi=0.95, s_lo=0.26, s_mottle=0.12, s_fine=0.08, s_brush=0.07, s_patch=0.55,
             s_patch_gray=0.05, s_scratch=0.22, s_scratch_n=260.0, s_ink=0.012, s_gloss=0.05, s_edge=0.55,
             s_side=0.22, s_tint=(0.90, 0.93, 0.97),
             zoom=1.15, frame_x=782.0, frame_y=1087.0, ring_x=1062.0)

# in their order on the ring, left to right: kind; which drawing (0-3, the sources' order); the
# tag's size; where its hole is on it; where it is threaded on the ring (degrees from the ring's
# right, down: 90 is the bottom); its turn (degrees, clockwise); the drawing's size on it and its
# middle (art None: plain, no drawing); z, its depth (the bigger, the nearer); material, if not its
# kind's own ("vellum", "opaque" card, "frosted", "clear", "steel"), R and T for its tracing paper,
# color (sRGB) for its card. letters: text in a font at a size (px), its backing's border and round,
# its edge's bevel, the letters' lift and its width, how much the backing mirrors (back); puff: a
# cloud of drawing 2 puffed up, its eyelet eye_at across its top; depth: a chrome piece's side (px).
# white_ink: how much a tracing-paper tag's print is laid on white ink (0-1); edge: its cut edge's
# glint; grommet: a metal eyelet round its hole, px wide; chain: it hangs on a ball chain this long
# (px), chain_turn degrees off the plumb, from a link on the wire; links: on a chunky chain of so many
# bar links (a ring between each two), link its size, from a bail on the wire. letters in frosted
# acrylic: axes (a variable font's, in its order), the letters' outline engraved (etch_in px inside
# it, etch_w wide, etch_k how white), thick: its polished edge's band. puff: shape "round", a plump
# cartoon cloud width px wide (round_cloud), inflated (puff) with a bump on each lobe (bumps);
# soft_env: a smooth studio in its chrome, box: its front softbox's fall. puffs: the letters made
# of round puffs, like clouds (cloud_letters: fat, puff_in, puff_r, puff_gap, track); ovals: it
# hangs on a short chain of so many chunky oval links (oval_chain), link their size. overlap: the
# puffed letters set close (track below 0), each over the last, its outline engraved over the one
# under it; bob, tilt: each a little up or down and leaning; notch: each letter's own hollows kept
# open (px from the letter, of size); fill_k: the letters' faces frosted whiter; side: the acrylic's
# cut edge lit where it faces the sun, its side side_px below and right of the face. A cloud is
# one of the clouds drawn round drawing 2 (which, mirror), in frosted acrylic of its own tint.
# plush: drawing art made a plush in boucle (plush_shape: puff, its cushion's height, px; front, a
# point in each piece sewn on in front, of the drawing's box, lift and step its height; crease, the
# seams'), its pile (boucle: loop, yarn, dome, groove, squash, gap, elev, clump, floor), lit (gain,
# wrap, ao, sat, sh_soft, sh_max, fuzz: the lumps past its edge, nsoft), embroidered (th_h, press),
# hung by a tape (tape: its length, px, to the top of the head, tab_at across it; tape_w, tape_col).
# the dragon die-cut out of tracing paper, in front (the plush was tried after it and dropped)
VELLUM_DRAGON = dict(kind="cut", art=2, scale=0.48, border=32.0, round=42.0, tab=46.0, tab_at=0.62,
                     at=117, turn=30.0, z=5, material="vellum", R=0.22, T=0.58, white_ink=0.85,
                     edge=0.25, grommet=10.0, on_black=dict(R=0.40, edge=0.45),
                     on_sweep=dict(material="enamel", border=16.0, round=24.0, grommet=0.0,
                                   plating=(0.42, 0.43, 0.46), e_metal=8.0, e_round=10.0,
                                   e_level=2.0, e_ao=0.45, depth=11.0, e_smooth=1.0))
# the dragon as a boucle plush on a woven tape (tried 2026-12-05, dropped; put it in TAGS for it)
PLUSH_DRAGON = dict(kind="plush", art=2, scale=0.44, tab_at=0.58, tuck=8.0, at=118, turn=28.0, z=5,
                    puff=240.0, puff_pow=1.0, front=[(0.28, 0.59)], lift=30.0, step=0.45, crease=8.0,
                    seam_r=11.0, loop=24.0, yarn=7.0, dome=0.6, groove=0.8, squash=0.6,
                    turns=(250, 500), tighten=0.35, rise=5.0, elev=3.0, gap=0.62, clump=2.5,
                    floor=1.0, soft=0.5, gain=1.45, wrap=0.15, ao=0.22, sat=1.0, nsoft=0.5,
                    sh_soft=4.0, sh_max=0.6, fuzz=10.0, th_h=7.0, press=0.92, tape=110.0,
                    tape_w=40.0, thick_d=30.0, sh_k=2.0)
TAGS = [
    VELLUM_DRAGON,
    dict(kind="letters", material="frosted", text="YONGCHEONI",
         font="~/Library/Fonts/Fredoka[wdth,wght].ttf", axes=(500, 100), size=190,
         puffs=True, fat=0.10, puff_in=0.06, puff_r=0.10, puff_gap=1.3, track=-0.10, bob=0.05,
         tilt=8.0, notch=0.045, overlap=True,
         border=22.0, round=10.0, bevel=6.0, lift=0.0, lift_w=1.0,
         tint=(0.93, 0.95, 1.0), fR=0.32, fT=0.55, frim=0.75, thick=10.0, side=0.9, side_px=5.0,
         fill_k=0.5, etch_in=3.0, etch_w=5.0, etch_k=0.6, at=92, turn=84.0, z=4,
         on_black=dict(fR=0.30, frim=0.9, fill_k=0.85, etch_k=0.8),
         on_sweep=dict(material="sheet", etch_in=2.0, etch_w=4.0, side_px=6.0, border=30.0)),
    dict(kind="puff", shape="round", width=600, eye_at=0.5, at=85, turn=-8.0, z=3, depth=10,
         puff=1.5, bumps=0.35, smooth=2.0, box=0.6, soft_env=True,
         ovals=3, link=1.8, chain_turn=10.0),
]
HOLE_R = 19.0


def soft(d):
    """Signed distance (px, negative inside) to a soft 0-1 edge, a pixel wide."""
    return np.clip(0.5 - d, 0, 1).astype(np.float32)


def art(src, scale, P):
    """A drawing at a scale, cropped to its silhouette: its print (linear RGB, 1 where nothing is
    printed), where it is printed (0-1), and the silhouette (bool)."""
    img = Image.open(src).convert("RGB")
    img = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
    a = np.asarray(img, np.float32) / 255
    L = a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722
    dark = ndi.binary_closing(L < P["outline"], np.ones((3, 3)), iterations=2)
    fill = ndi.binary_fill_holes(dark)
    lab, n = ndi.label(fill)
    sil = lab == (1 + int(np.argmax(ndi.sum(fill, lab, range(1, n + 1)))))
    keep = ndi.gaussian_filter((ndi.distance_transform_edt(~sil) < 2).astype(np.float32), 0.8)
    ink = np.clip(to_lin(a) / np.percentile(to_lin(a), 99.5, axis=(0, 1)), 0, 1)
    ink = ink * keep[..., None] + (1 - keep[..., None])
    ys, xs = np.nonzero(sil)
    sl = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
    return ink[sl], keep[sl], sil[sl]


def src_size(src, P):
    """A drawing's silhouette's size in its source file (w, h)."""
    _, _, sil = art(src, 0.25, P)
    return sil.shape[1] / 0.25, sil.shape[0] / 0.25


def die_cut(sil, border, rnd):
    """A die-cut shape a border's width round a silhouette, its gaps and hollows narrower than
    about rnd closed, its corners a touch round (stickers.py's cut): 0-1."""
    grown = ndi.distance_transform_edt(~sil) < border + rnd
    cut = np.clip(ndi.distance_transform_edt(grown) - rnd + 0.5, 0, 1)
    cut = ndi.gaussian_filter(cut, 1.2)
    return np.clip((cut - 0.5) * 2.2 + 0.5, 0, 1).astype(np.float32)


def lay(canvas, piece, cx, cy):
    """Put a piece's middle at (cx, cy) on a canvas (same number of channels), in place."""
    h, w = piece.shape[:2]
    y0, x0 = round(cy - h / 2), round(cx - w / 2)
    ys = slice(max(y0, 0), min(y0 + h, canvas.shape[0]))
    xs = slice(max(x0, 0), min(x0 + w, canvas.shape[1]))
    canvas[ys, xs] = piece[ys.start - y0:ys.stop - y0, xs.start - x0:xs.stop - x0]


def cloud_shape(src, which, scale, P):
    """One of the clouds drawn round a character (pale blue, no outline), at a scale: 0-1, cropped
    to it. which: "right" (the one furthest right) or "top" (the highest)."""
    a = np.asarray(Image.open(src).convert("RGB"), np.float32) / 255
    L = a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722
    blue = (a[..., 2] - a[..., 0] > 0.025) & (L > 0.8)
    dark = ndi.binary_fill_holes(ndi.binary_closing(L < P["outline"], np.ones((3, 3)), iterations=2))
    lab, n = ndi.label(dark)
    char = lab == (1 + int(np.argmax(ndi.sum(dark, lab, range(1, n + 1)))))
    blue &= ~ndi.binary_dilation(char, iterations=6)
    blue = ndi.binary_opening(blue, iterations=2)
    lab, n = ndi.label(blue)
    big = [k + 1 for k, v in enumerate(ndi.sum(blue, lab, range(1, n + 1))) if v > 20000]
    mid = {k: ndi.center_of_mass(lab == k) for k in big}
    k = max(big, key=lambda k: mid[k][1]) if which == "right" else min(big, key=lambda k: mid[k][0])
    sl = ndi.find_objects(lab)[k - 1]
    m = np.pad((lab[sl] == k).astype(np.float32), 24)
    # its edge was soft in the drawing, and noisy where it was found: smoothed, then anti-aliased
    m = ndi.gaussian_filter((ndi.gaussian_filter(m, 6.0) > 0.5).astype(np.float32), 1.5)
    img = Image.fromarray((m * 255).astype(np.uint8))
    img = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
    m = np.asarray(img, np.float32) / 255
    return np.clip((m - 0.5) * 3 + 0.5, 0, 1)


def tag(t, srcs, P):
    """A tag, flat and upright: dict of alpha, ink (its print), keep (where printed), hole (x, y),
    and for the steel plate its face (linear RGB, before the light's pool)."""
    k = t["kind"]
    out = {}
    if k == "cloud":
        alpha = cloud_shape(srcs[t["art"]], t["which"], t["scale"], P)
        if t.get("mirror"):
            alpha = alpha[:, ::-1].copy()
        h, w = alpha.shape
        out.update(alpha=alpha, ink=np.ones((h, w, 3), np.float32), keep=np.zeros((h, w), np.float32),
                   hole=(t["hole"][0] * w, t["hole"][1] * h))
    elif k in ("letters", "puff"):
        out.update(chrome_shape(t, srcs, P))
    elif k == "plush":
        return plush_shape(t, srcs, P)
    elif k == "cut":
        ink, keep, sil = art(srcs[t["art"]], t["scale"], P)
        b, r, tr = t["border"], t["round"], t["tab"]
        pad = int(b + r + 2 * tr + 8)
        sil = np.pad(sil, pad)
        ink = np.pad(ink, ((pad, pad), (pad, pad), (0, 0)), constant_values=1)
        keep = np.pad(keep, pad)
        # the tab: a round piece on the top of the head, tab_at across it, its hole in it
        ys, xs = np.nonzero(sil)
        tx = xs.min() + t.get("tab_at", 0.5) * (xs.max() - xs.min())
        col = ys[np.abs(xs - tx) < tr]
        ty = col.min() - tr * 0.55
        yy, xx = np.mgrid[0:sil.shape[0], 0:sil.shape[1]]
        alpha = die_cut(sil | (np.hypot(xx - tx, yy - ty) < tr - b), b, r)
        ys, xs = np.nonzero(alpha > 0)
        sl = (slice(ys.min() - 2, ys.max() + 3), slice(xs.min() - 2, xs.max() + 3))
        out.update(alpha=alpha[sl], ink=ink[sl], keep=keep[sl],
                   hole=(tx - sl[1].start, ty - sl[0].start))
    else:
        w, h = (t["d"], t["d"]) if k == "plate" else (t["w"], t["h"])
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32) + 0.5
        if k == "plate":
            alpha = soft(np.hypot(xx - w / 2, yy - h / 2) - w / 2 + 1)
        else:
            rr = 5.0  # the corners, a touch round
            qx = np.abs(xx - w / 2) - (w / 2 - 1 - rr)
            qy = np.abs(yy - h / 2) - (h / 2 - 1 - rr)
            d = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + \
                np.minimum(np.maximum(qx, qy), 0) - rr
            if t.get("notch"):  # a bookmark's foot, cut in a V
                depth = t["notch"] * w
                v = (h - 1 - depth) + depth * np.abs(xx - w / 2) / (w / 2)  # the V's edge, by x
                d = np.maximum(d, (yy - v) / np.hypot(1, 2 * depth / w))
            alpha = soft(d)
        ink = np.ones((h, w, 3), np.float32)
        keep = np.zeros((h, w), np.float32)
        if t.get("art") is not None:  # a card with no art is plain paper
            sw, sh = src_size(srcs[t["art"]], P)
            if k == "plate":  # the drawing's box's corners inside the circle
                s = t["fit"] * w / np.hypot(sw, sh)
            else:
                s = min(t["fit"] * w / sw, t["fit"] * h / sh)
            a_ink, a_keep, a_sil = art(srcs[t["art"]], s, P)
            cx, cy = t["place"][0] * w, t["place"][1] * h
            lay(ink, a_ink, cx, cy)
            lay(keep, a_keep, cx, cy)
        out.update(alpha=alpha, ink=ink, keep=keep, hole=(t["hole"][0] * w, t["hole"][1] * h))
        if k == "plate":
            out["face"] = plate_face(alpha, ink, keep, t["turn"], P)
            out["ink"], out["keep"] = np.ones_like(ink), np.zeros_like(keep)
    yy, xx = np.mgrid[0:out["alpha"].shape[0], 0:out["alpha"].shape[1]].astype(np.float32) + 0.5
    hx, hy = out["hole"]
    out["alpha"] = out["alpha"] * (1 - soft(np.hypot(xx - hx, yy - hy) - HOLE_R))
    return out


def bevel(d, w):
    """A rounded edge's height (0-1) at a distance d inside it, w wide: a quarter round."""
    u = np.clip(d / w, 0, 1)
    return np.sqrt(1 - (1 - u) ** 2).astype(np.float32)


def cloud_letters(sil, t):
    """Letters puffed up into clouds: made fatter, then round puffs set along a line just inside
    their outline, a little apart and of a few sizes, so the outline goes in round scallops and
    the letters run into each other here and there: bool."""
    rng = np.random.default_rng(t.get("seed", 5))
    size = t["size"]
    fat = t.get("fat", 0.04) * size
    glyph = sil
    if fat > 0:
        sil = ndi.distance_transform_edt(~sil) < fat
    D = ndi.distance_transform_edt(sil)
    r_in, R = t.get("puff_in", 0.09) * size, t.get("puff_r", 0.13) * size
    gap = t.get("puff_gap", 1.05) * R
    ys, xs = np.nonzero(np.abs(D - r_in) < 0.8)
    order = rng.permutation(len(ys))
    blocked = np.zeros(sil.shape, bool)
    yy, xx = np.mgrid[0:sil.shape[0], 0:sil.shape[1]]
    out = D > r_in
    g = int(gap) + 1
    for i in order:
        y, x = ys[i], xs[i]
        if blocked[y, x]:
            continue
        y0, y1, x0, x1 = max(y - g, 0), y + g + 1, max(x - g, 0), x + g + 1
        blocked[y0:y1, x0:x1] |= np.hypot(yy[y0:y1, x0:x1] - y, xx[y0:y1, x0:x1] - x) < gap
        r = R * (1 + t.get("puff_jit", 0.18) * (rng.random() * 2 - 1))
        r0 = int(r) + 1
        y0, y1, x0, x1 = max(y - r0, 0), y + r0 + 1, max(x - r0, 0), x + r0 + 1
        out[y0:y1, x0:x1] |= np.hypot(yy[y0:y1, x0:x1] - y, xx[y0:y1, x0:x1] - x) < r
    if t.get("notch"):
        # the letter's own hollows (inside its hull, outside it: E's arms' gaps, G's mouth, the
        # V of a Y, an O's middle) kept open as slits, so the fat letter still reads
        from scipy.spatial import ConvexHull
        ys, xs = np.nonzero(glyph)
        pts = np.stack([xs, ys], 1)
        hull = pts[ConvexHull(pts).vertices]
        img = Image.new("L", glyph.shape[::-1], 0)
        ImageDraw.Draw(img).polygon([tuple(map(float, q)) for q in hull], fill=255)
        inhull = np.asarray(img) > 127
        far = ndi.distance_transform_edt(~glyph) > t["notch"] * size
        carve = ndi.gaussian_filter((inhull & far & ~ndi.binary_dilation(
            ~inhull, iterations=int(0.02 * size))).astype(np.float32), 0.06 * size) > 0.35
        out &= ~carve
    return ndi.gaussian_filter(out.astype(np.float32), 1.2) > 0.5


def round_cloud(width):
    """A plump cartoon cloud, about width px wide: round lobes on an oval base, round underneath
    too, the hollows between them filled a little so it reads soft: its alpha (0-1), and the
    lobes as balls (px high), for a bump on each; cropped to it."""
    Wd, Hd = int(width * 1.2), int(width * 0.9)
    yy, xx = np.mgrid[0:Hd, 0:Wd].astype(np.float32)
    x, y = (xx - Wd / 2) / width, (yy - Hd / 2) / width
    lobes = np.zeros((Hd, Wd), np.float32)
    for cx, cy, r in ((-0.30, 0.06, 0.15), (-0.08, -0.06, 0.21), (0.17, -0.04, 0.19),
                      (0.36, 0.07, 0.13)):
        lobes = np.maximum(lobes, np.sqrt(np.clip(r * r - (x - cx) ** 2 - (y - cy) ** 2, 0, None)))
    base = ((x / 0.42) ** 2 + ((y - 0.09) / 0.14) ** 2) < 1
    m = ndi.gaussian_filter(((lobes > 0) | base).astype(np.float32), width * 0.02) > 0.45
    m = ndi.gaussian_filter(m.astype(np.float32), 1.0)
    lobes = ndi.gaussian_filter(lobes * width, width * 0.015)
    ys, xs = np.nonzero(m > 0.5)
    sl = (slice(ys.min() - 2, ys.max() + 3), slice(xs.min() - 2, xs.max() + 3))
    return m[sl], lobes[sl]


def inflate(mask, step=3):
    """A shape blown up like a balloon (px high): the square root of the solution of a Poisson
    equation in it (the height of a membrane under even pressure, its edge held at 0), solved on a
    coarser grid and brought back up: round at the edge, curved all over, no ridges."""
    from scipy.sparse import diags
    from scipy.sparse.linalg import spsolve
    small = ndi.zoom(mask.astype(np.float32), 1 / step, order=1) > 0.5
    idx = -np.ones(small.shape, int)
    idx[small] = np.arange(int(small.sum()))
    n = int(small.sum())
    rows, cols = [], []
    ys, xs = np.nonzero(small)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        y2, x2 = ys + dy, xs + dx
        ok = (y2 >= 0) & (y2 < small.shape[0]) & (x2 >= 0) & (x2 < small.shape[1])
        j = np.full(ys.shape, -1)
        j[ok] = idx[y2[ok], x2[ok]]
        rows.append(idx[ys, xs][j >= 0])
        cols.append(j[j >= 0])
    from scipy.sparse import coo_matrix
    Lp = coo_matrix((np.ones(sum(len(r) for r in rows)), (np.concatenate(rows), np.concatenate(cols))),
                    shape=(n, n)).tocsr()
    M = diags(np.full(n, 4.0)) - Lp
    u = spsolve(M.tocsc(), np.full(n, float(step * step)))
    U = np.zeros(small.shape, np.float32)
    U[small] = u
    U = ndi.zoom(U, (mask.shape[0] / U.shape[0], mask.shape[1] / U.shape[1]), order=1)
    return (np.sqrt(np.clip(U, 0, None) * 2) * mask).astype(np.float32)


def plush_shape(t, srcs, P):
    """A drawing made a plush in boucle: the drawing's outline its shape, the pieces between its
    black lines sewn together, each in the drawing's colors (the lines that part two pieces become
    seams; the others, and the small pieces, as the eye's glint and the collar's tag, are
    embroidered), blown up like a cushion (puff px high), the pieces in front (front: a point in
    each, of the drawing's box) sewn on over it, lift px higher, a step (of lift) at their edge.
    Upright, as tag() gives a tag: alpha, ink (the boucle's colors, linear), keep (0), hole (where
    its tape goes in, tab_at across its top), and h (its height, px), stitch (where embroidered,
    0-1), tcol (the thread's color, linear), th (the thread's round, 0-1), sd (px inside its edge,
    negative outside)."""
    ink, _, sil = art(srcs[t["art"]], t["scale"], P)
    pad = 48
    sil = np.pad(sil, pad)
    ink = np.pad(ink, ((pad, pad), (pad, pad), (0, 0)), constant_values=1)
    s = to_srgb(ink)
    L = s[..., 0] * 0.2126 + s[..., 1] * 0.7152 + s[..., 2] * 0.0722
    line = (L < t.get("line", 0.35)) & sil
    open_ = sil & ~ndi.binary_dilation(line)
    lab, n = ndi.label(open_)
    areas = ndi.sum(open_, lab, range(1, n + 1))
    pmin, smin = t.get("piece_min", 1500), t.get("stitch_min", 150)
    big = [k + 1 for k in range(n) if areas[k] >= pmin]
    badge = [k + 1 for k in range(n) if smin <= areas[k] < pmin]
    # a line is a seam where it parts two pieces (or a piece from the outside), else embroidered
    r = t.get("seam_r", 7.0)
    inside = ndi.distance_transform_edt(sil)
    near = (inside <= r).astype(np.int16)
    for k in big:
        near += ndi.distance_transform_edt(lab != k) <= r
    ys, xs = np.nonzero(sil)
    fronts = []
    for fx, fy in t.get("front", []):
        k = lab[int(ys.min() + fy * np.ptp(ys)), int(xs.min() + fx * np.ptp(xs))]
        if k:
            fronts.append(k)
    if fronts:  # the lines just round a piece sewn on in front are its seam, not embroidery
        near = near + (ndi.distance_transform_edt(~np.isin(lab, fronts)) <= t.get("front_r", 14.0))
    seam = line & (near >= 2) & (inside > r)  # the seams inside it (not its edge)
    lines = line & (near < 2)
    stitch = lines | np.isin(lab, badge)
    # what is left of a line where it runs into a seam or the edge, a tick, is not embroidered
    sl_, ns = ndi.label(stitch)
    sz = ndi.sum(stitch, sl_, range(1, ns + 1))
    stitch = np.isin(sl_, [k + 1 for k in range(ns) if sz[k] >= t.get("stitch_part", 250)])
    # the boucle's colors: each piece's own, carried over the lines and the embroidery
    fur = np.isin(lab, big)
    _, (iy, ix) = ndi.distance_transform_edt(~fur, return_indices=True)
    alb = blur3(ink[iy, ix], 1.2)
    # the thread's: dark for the lines, a small piece's own color for it
    src = np.zeros_like(ink)
    src[lines] = to_lin(np.array(t.get("thread", (0.07, 0.06, 0.06)), np.float32))
    for k in badge:
        m = lab == k
        src[m] = np.median(ink[m], axis=0)
    _, (iy, ix) = ndi.distance_transform_edt(~stitch, return_indices=True)
    tcol = src[iy, ix]
    st = np.clip(ndi.gaussian_filter(stitch.astype(np.float32), 0.7) * 1.3, 0, 1)
    th = bevel(ndi.distance_transform_edt(stitch), t.get("th_w", 2.0))
    # the cushion, the pieces sewn on in front, a crease along each seam
    hm = inflate(sil, step=4)
    hm = t["puff"] * (hm / max(float(hm.max()), 1e-6)) ** t.get("puff_pow", 0.8)
    for k in fronts:
        piece = ndi.binary_dilation(lab == k, iterations=4) & sil  # with its outline
        hp = inflate(piece, step=3)
        hp = hp / max(float(hp.max()), 1e-6)
        stp = t.get("step", 0.4)
        hm = hm + t["lift"] * (stp + (1 - stp) * hp) * ndi.gaussian_filter(
            piece.astype(np.float32), 1.0)
    cr = ndi.gaussian_filter(seam.astype(np.float32), t.get("crease_w", 2.5))
    hm = hm - t.get("crease", 8.0) * cr / max(float(cr.max()), 1e-6)
    hm = np.clip(hm, 0, None) * sil
    sd = np.clip(inside - ndi.distance_transform_edt(~sil), -30, 30).astype(np.float32)
    tx = xs.min() + t.get("tab_at", 0.5) * np.ptp(xs)
    ty = ys[np.abs(xs - tx) < 3].min() + t.get("tuck", 8.0)
    return dict(alpha=ndi.gaussian_filter(sil.astype(np.float32), 0.7), ink=alb.astype(np.float32),
                keep=np.zeros(sil.shape, np.float32), hole=(float(tx), float(ty)),
                h=hm.astype(np.float32), stitch=st, tcol=tcol.astype(np.float32),
                th=th.astype(np.float32), sd=sd)


def boucle(h, w, t, rng):
    """Boucle's pile: small curled loops of yarn packed close, each standing up in its middle and
    its ends going down into the backing (heights, px, over the backing; and each loop's tone).
    loop: a loop's width (px), yarn: the yarn's (px), rise: how far a loop stands up, elev: how
    much higher or lower one sits than the next (px)."""
    size, yarn = t.get("loop", 14.0), t.get("yarn", 4.0)
    S = int(size * 1.2 + yarn) + 4
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32) - (S - 1) / 2
    rr, aa = np.hypot(xx, yy), np.arctan2(yy, xx)
    stamps = []
    for _ in range(48):  # a curl: a coil of yarn, a turn or more, tightening toward its end
        r0 = size / 2 * rng.uniform(0.6, 1.0)
        tr = yarn / 2 * rng.uniform(0.8, 1.2)
        span = np.deg2rad(rng.uniform(*t.get("turns", (300, 560))))
        a0, way = rng.uniform(0, 2 * np.pi), rng.choice((-1.0, 1.0))
        u = np.linspace(0, 1, 96, dtype=np.float32)
        rad = r0 * (1 - t.get("tighten", 0.45) * u)
        px, py = rad * np.cos(a0 + way * span * u), rad * np.sin(a0 + way * span * u)
        dd = np.hypot(xx[..., None] - px, yy[..., None] - py)
        j = np.argmin(dd, -1)
        d = np.take_along_axis(dd, j[..., None], -1)[..., 0]
        frac = u[j]
        # the coil stands up in its middle, its ends go down into the backing; a later turn of
        # it over an earlier one
        hgt = np.sqrt(np.clip(tr * tr - d * d, 0, None)) + \
            t.get("rise", 3.0) * (np.sin(np.pi * frac) ** 0.6 + 0.25 * frac)
        if t.get("dome"):  # a knot: the coil heaped up round, its turns grooves on it
            R = r0 + tr
            dome = np.sqrt(np.clip(1 - (rr / R) ** 2, 0, None))
            tube = np.sqrt(np.clip(1 - (d / tr) ** 2, 0, None))
            hgt = np.where(rr < R, t["dome"] * R * dome * (1 - t.get("groove", 0.4) * (1 - tube)), 0)
            if t.get("squash"):  # no two alike: some knots longer one way, turned any way
                q = np.deg2rad(rng.uniform(0, 180))
                c, sn = np.cos(q), np.sin(q)
                sq = rng.uniform(t["squash"], 1.0)
                M = np.array([[c, -sn], [sn, c]]) @ np.diag([1.0, 1 / sq]) @ np.array([[c, sn], [-sn, c]])
                ctr = np.array([(S - 1) / 2, (S - 1) / 2])
                hgt = ndi.affine_transform(hgt, M, ctr - M @ ctr, order=1)
            stamps.append(hgt.astype(np.float32))
            continue
        stamps.append(np.where(d < tr, hgt, 0).astype(np.float32))
    m = np.zeros((h + S, w + S), np.float32)
    tone = np.zeros_like(m)
    g = size * t.get("gap", 0.55)
    gy, gx = np.mgrid[0:h + S:g, 0:w + S:g]
    pts = np.stack([gy.ravel(), gx.ravel()], -1) + rng.uniform(-g / 2, g / 2, (gy.size, 2))
    pts = pts[rng.permutation(len(pts))]
    elev = rng.uniform(0, t.get("elev", 2.0), len(pts)).astype(np.float32)
    tn = rng.normal(0, t.get("tone", 0.04), len(pts)).astype(np.float32)
    ks = rng.integers(0, len(stamps), len(pts))
    for (y, x), e, c, k in zip(pts.astype(int), elev, tn, ks):
        if y < 0 or x < 0 or y > h or x > w:
            continue
        st = stamps[k]
        sub = m[y:y + S, x:x + S]
        top = (st > 0) & (st + e > sub)
        sub[top] = st[top] + e
        tone[y:y + S, x:x + S][top] = c
    o = S // 2
    return m[o:o + h, o:o + w], tone[o:o + h, o:o + w]


def tape_layer(wp, hw, t, P, W, H):
    """The woven tape a plush hangs by, folded over the wire, its end sewn into the plush's top:
    alpha, height (px) and color (linear), in the picture."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    v = np.array([hw[0] - wp[0], hw[1] - wp[1]], np.float32)
    ln = float(np.hypot(*v))
    v /= ln
    along = (xx - wp[0]) * v[0] + (yy - wp[1]) * v[1]
    across = (xx - wp[0]) * -v[1] + (yy - wp[1]) * v[0]
    wt = t.get("tape_w", 34.0)
    rf = P["wire"] / 2 + 2.5  # the fold, round the wire
    A = soft(np.abs(across) - wt / 2) * soft(-along - rf) * soft(along - ln - 20)
    hgt = np.where(along < 0, np.sqrt(np.clip(rf * rf - along * along, 0, None)), rf)
    hgt = hgt + 0.35 * np.sin(2 * np.pi * along / t.get("rib", 2.6))  # grosgrain's ribs
    hgt = hgt + 0.6 * np.clip((np.abs(across) - (wt / 2 - 3)) / 2, 0, 1)  # its edges, woven tight
    col = to_lin(np.array(t.get("tape_col", (0.90, 0.52, 0.10)), np.float32))
    # the weave: fine ribs across it; the fold over the wire catching the sun, the tape drawn in
    # just under the wire; its edges, the one toward the sun lit, the other in its own shade
    tone = 1 + 0.08 * np.sin(2 * np.pi * along / t.get("rib", 2.6))
    tone = tone * (1 + 0.30 * np.clip(1 - (along + rf) / 5, 0, 1))
    tone = tone * (1 - 0.18 * np.exp(-((along - rf - 3) / 3.5) ** 2))
    side = across * np.sign(-v[1] * -P["sun_dx"] + v[0] * -P["sun_dy"])  # + toward the sun
    tone = tone * (1 + 0.20 * np.clip((side - wt / 2 + 3) / 3, 0, 1)) * \
        (1 - 0.25 * np.clip((-side - wt / 2 + 3) / 3, 0, 1))
    return A.astype(np.float32), hgt.astype(np.float32), (tone[..., None] * col).astype(np.float32)


def sun_way(P):
    """Toward the sun (x right, y down, z toward the eye), as the shadows on the wall fall."""
    v = np.array([-P["sun_dx"], -P["sun_dy"], 1.0], np.float32)
    return v / np.linalg.norm(v)


def sunlit(Hs, P, wrap):
    """A surface's normal from its height (px), and the sun on it as on a flat face (1), wrapped
    round its turning (a fuzzy surface's soft terminator)."""
    gy, gx = np.gradient(Hs)
    nz = 1 / np.sqrt(1 + gx * gx + gy * gy)
    nx, ny = -gx * nz, -gy * nz
    Lv = sun_way(P)
    ndl = nx * Lv[0] + ny * Lv[1] + nz * Lv[2]
    dif = np.clip((ndl + wrap) / (1 + wrap), 0, None) / ((Lv[2] + wrap) / (1 + wrap))
    return (nx, ny, nz), dif


def plush_render(G, t, P, sunp, ambp, seed):
    """A plush in boucle in the picture, lit by the sun (sunp) and the room (ambp): its color and
    its alpha, the loops' fuzz round its edge."""
    H_, W_ = G["A"].shape
    ys, xs = np.nonzero(G["Sd"] > -12)
    y0, y1 = max(ys.min() - 4, 0), min(ys.max() + 5, H_)
    x0, x1 = max(xs.min() - 4, 0), min(xs.max() + 5, W_)
    sl = (slice(y0, y1), slice(x0, x1))
    hm, sd, alb = G["Hm"][sl], G["Sd"][sl], G["I"][sl]
    st, tc, th = G["St"][sl], G["Tc"][sl], G["Th"][sl]
    rng = np.random.default_rng(seed + 21)
    m, tone = boucle(y1 - y0, x1 - x0, t, rng)
    m = ndi.gaussian_filter(m, t.get("soft", 0.0)) if t.get("soft") else m  # the yarn's fuzz
    if t.get("clump"):  # the curls in clumps, some standing higher than others
        cl = ndi.gaussian_filter(rng.standard_normal(m.shape).astype(np.float32), t.get("clump_w", 9.0))
        m = m + t["clump"] * cl / max(float(cl.std()), 1e-6) * np.clip(m, 0, 1)
        m = np.clip(m, 0, None)
    if t.get("floor"):  # no bare backing between the curls: the fibers fill it
        fl = ndi.gaussian_filter(rng.standard_normal(m.shape).astype(np.float32), 2.0)
        m = np.maximum(m, t["floor"] * (1 + 0.5 * fl / max(float(fl.std()), 1e-6)))
    mmax = max(float(m.max()), 1e-6)
    # the pile pressed down round and under the embroidery
    m = m * (1 - t.get("press", 0.75) * np.clip(ndi.gaussian_filter(st, 1.5) * 1.6, 0, 1))
    Hb = hm + m
    Ht = hm + t.get("th_h", 3.0) * (0.5 + 0.5 * th)
    wt = st * np.clip((Ht - Hb) / 0.8 + 0.5, 0, 1)  # where the thread shows
    Hs = Hb * (1 - wt) + Ht * wt
    # the edge: a loop standing out past it is there, a gap just inside it is not
    A = np.clip(0.5 + sd + t.get("fuzz", 5.0) * (m / mmax - 0.45), 0, 1)
    Hs = Hs * (A > 0.5)
    (nx, ny, nz), dif = sunlit(ndi.gaussian_filter(Hs, t.get("nsoft", 0.0)), P, t.get("wrap", 0.3))
    # its own shadows (a loop's on the next, the pieces in front on the cushion): along the way
    # to the sun, does the surface rise above the sun's line?
    Lv = sun_way(P)
    lxy = float(np.hypot(Lv[0], Lv[1]))
    dx, dy, tanE = Lv[0] / lxy, Lv[1] / lxy, Lv[2] / lxy
    occ = np.zeros_like(Hs)
    for k in (1, 2, 3, 4, 6, 8, 11, 15, 20, 26, 33, 42):
        Hk = ndi.shift(Hs, (-dy * k, -dx * k), order=1, cval=0.0)
        occ = np.maximum(occ, Hk - Hs - k * tanE)
    shad = 1 - t.get("sh_max", 1.0) * (1 - np.clip(1 - occ / t.get("sh_soft", 2.0), 0, 1))
    shad = shad[..., None]
    ao = np.clip(1 - t.get("ao", 0.10) * (ndi.gaussian_filter(Hs, 3.0) - Hs), 0.3, 1)[..., None]
    dif = dif[..., None]
    sp, ap = sunp[sl], ambp[sl]
    fiber = ndi.gaussian_filter(rng.standard_normal(Hs.shape).astype(np.float32), 0.6)
    fiber = 1 + 0.05 * fiber / max(float(fiber.std()), 1e-6)
    # light deep in the pile has bounced off the yarn more: darker, its color richer
    deep = np.clip(1 - np.minimum(ao, shad), 0, 1)
    tint = np.clip(alb, 1e-4, 1) ** (t.get("sat", 0.0) * deep)
    fur = alb * tint * t.get("gain", 1.0) * (1 + tone[..., None]) * fiber[..., None] * \
        (sp * dif * shad + ap * ao * (0.55 + 0.45 * nz[..., None]))
    # the thread, satin: a soft sheen where it turns to the sun
    hv = Lv + np.array([0, 0, 1], np.float32)
    hv /= np.linalg.norm(hv)
    spec = np.clip(nx * hv[0] + ny * hv[1] + nz * hv[2], 0, 1) ** t.get("th_pow", 24)
    thread = tc * (sp * dif * shad + ap * ao) + t.get("th_spec", 0.25) * sp * spec[..., None] * shad
    col = fur * (1 - wt[..., None]) + thread * wt[..., None]
    out = np.zeros((H_, W_, 3), np.float32)
    out[sl] = col
    Af = np.zeros((H_, W_), np.float32)
    Af[sl] = A
    return out, Af


def chrome_shape(t, srcs, P):
    """A charm of polished metal, with an eyelet, its hole for the ring: alpha, its height (px),
    and the hole. letters: a word in a script, the letters raised on a backing cut round them, the
    eyelet at the word's start. puff: one of the drawing's clouds, puffed up, the eyelet on top."""
    ER = HOLE_R + t.get("eye_w", 13.0)  # the eyelet's outer radius
    k = t["kind"]
    if k == "letters":
        font = ImageFont.truetype(os.path.expanduser(t["font"]), int(t["size"]))
        if t.get("axes"):  # a variable font's axes, in its order (Fredoka: weight, width)
            font.set_variation_by_axes(list(t["axes"]))
        x0, y0, x1, y1 = font.getbbox(t["text"])
        pad = int(t["border"] + t["round"] + 2 * ER + 8)
        img = Image.new("L", (x1 - x0 + 2 * pad, y1 - y0 + 2 * pad), 0)
        ImageDraw.Draw(img).text((pad - x0, pad - y0), t["text"], font=font, fill=255)
        sil = np.asarray(img, np.float32) > 127
        letters = None
        if t.get("puffs"):  # letters made of puffs, like a cloud, each on its own
            track = t.get("track", 0.06) * t["size"]
            wtot = sum(font.getlength(c) for c in t["text"]) + track * (len(t["text"]) - 1)
            shape = (y1 - y0 + 2 * pad, int(wtot) + 2 * pad)
            sil = np.zeros(shape, bool)
            letters = []
            x = float(pad)
            rng = np.random.default_rng(t.get("seed", 5))
            for i, c in enumerate(t["text"]):
                one = Image.new("L", shape[::-1], 0)
                bob = t.get("bob", 0.0) * t["size"] * (rng.random() * 2 - 1)  # a little up or down
                ImageDraw.Draw(one).text((x - x0, pad - y0 + bob), c, font=font, fill=255)
                tilt = t.get("tilt", 0.0) * (rng.random() * 2 - 1)  # and leaning a little
                if tilt:
                    cxl = x + font.getlength(c) / 2
                    one = one.rotate(tilt, Image.BICUBIC, center=(cxl, shape[0] / 2))
                L1 = cloud_letters(np.asarray(one, np.float32) > 127, dict(t, seed=t.get("seed", 5) + i))
                letters.append(L1)
                sil |= L1
                x += font.getlength(c) + track
    else:
        lobes = None
        if t.get("shape") == "round":
            m, lobes = round_cloud(t["width"])
        else:
            m = cloud_shape(srcs[t["art"]], t["which"], t["scale"], P)
        if t.get("mirror"):
            m = m[:, ::-1]
        pad = int(2 * ER + 8)
        sil = np.pad(m, pad) > 0.5
        if lobes is not None:
            lobes = np.pad(lobes[:, ::-1] if t.get("mirror") else lobes, pad)
    ys, xs = np.nonzero(sil)
    if k == "letters":  # up and left of the word's top-left-most point
        i = int(np.argmin(xs + ys * t.get("eye_slope", 1.0)))
        ex, ey = xs[i] - ER * 0.5, ys[i] - ER * 0.5
    else:  # on top of the cloud, eye_at across it
        ex = xs.min() + t.get("eye_at", 0.5) * (xs.max() - xs.min())
        ey = ys[np.abs(xs - ex) < 6].min() - ER * 0.45
    yy, xx = np.mgrid[0:sil.shape[0], 0:sil.shape[1]].astype(np.float32) + 0.5
    r = np.hypot(xx - ex, yy - ey)
    if k == "letters":
        # (the plate whole inside the letters' hollows: an O's middle is acrylic, not a hole)
        body = die_cut(ndi.binary_fill_holes(sil) | (r < ER - t["border"]), t["border"], t["round"])
    else:
        body = np.maximum(ndi.gaussian_filter(sil.astype(np.float32), 1.0), soft(r - ER))
    alpha = body * (1 - soft(r - HOLE_R))
    D = ndi.distance_transform_edt(alpha > 0.5).astype(np.float32)
    if k == "letters":  # the backing's rounded edge, the letters raised on it, rounded
        h = t["bevel"] * bevel(D, t["bevel"])
        h = h + t["lift"] * bevel(ndi.distance_transform_edt(sil).astype(np.float32), t["lift_w"])
    elif lobes is not None:  # blown up, a bump for each lobe, the eyelet's round wire with it
        h = t.get("puff", 1.0) * inflate(sil) + t.get("bumps", 0.3) * lobes
        ring = np.clip(1 - np.abs(r - (HOLE_R + ER) / 2) / ((ER - HOLE_R) / 2), 0, 1)
        h = np.where((r < ER + 1) & (h < 1), (ER - HOLE_R) / 2 * np.sqrt(ring), h)
    else:  # puffed up like a balloon: curved all over, round at its edge
        h = t.get("puff", 1.0) * inflate(sil)
        # the eyelet: a round wire
        ring = np.clip(1 - np.abs(r - (HOLE_R + ER) / 2) / ((ER - HOLE_R) / 2), 0, 1)
        h = np.where(r < ER + 1, np.maximum(h * (r >= ER), (ER - HOLE_R) / 2 * np.sqrt(ring)), h)
    h = ndi.gaussian_filter(h.astype(np.float32), t.get("smooth", 1.0)) * (alpha > 0.02)
    # an engraved line along the letters' outline, just inside it (for a plate of acrylic)
    etch = np.zeros_like(alpha)
    if k == "letters" and letters is not None and t.get("overlap"):
        # overlapping letters: each one's outline, the next one laid over it hiding what it covers
        w = t.get("etch_w", 3.0)
        seq = letters if t.get("over", 1) > 0 else letters[::-1]
        for L1 in seq:
            DL = ndi.distance_transform_edt(L1).astype(np.float32)
            line = np.clip(1 - np.abs(DL - t.get("etch_in", 2.5)) / (w / 2), 0, 1)
            inside = ndi.gaussian_filter((DL > t.get("etch_in", 2.5) + w / 2).astype(np.float32), 0.7)
            etch = np.maximum(etch * (1 - inside), line).astype(np.float32)
    elif k == "letters":
        DL = ndi.distance_transform_edt(sil).astype(np.float32)
        w = t.get("etch_w", 3.0)
        etch = np.clip(1 - np.abs(DL - t.get("etch_in", 2.5)) / (w / 2), 0, 1).astype(np.float32)
    # how much its faces mirror the eye's side: the letters polished, the backing duller
    shine = np.ones_like(alpha)
    if k == "letters":
        lit = ndi.gaussian_filter(sil.astype(np.float32), 1.0)
        shine = t.get("back", 0.45) + (1 - t.get("back", 0.45)) * lit
    ys, xs = np.nonzero(alpha > 0)
    sl = (slice(ys.min() - 2, ys.max() + 3), slice(xs.min() - 2, xs.max() + 3))
    a = alpha[sl]
    fill = ndi.gaussian_filter(sil.astype(np.float32), 0.8) if k == "letters" else np.zeros_like(alpha)
    return dict(alpha=a, h=h[sl], shine=shine[sl], etch=etch[sl], fill=fill[sl],
                ink=np.ones(a.shape + (3,), np.float32),
                keep=np.zeros(a.shape, np.float32), hole=(ex - sl[1].start, ey - sl[0].start))


def norm_noise(rng, h, w, s):
    """Smooth noise, s px across its blobs, of spread 1."""
    n = ndi.gaussian_filter(rng.standard_normal((h, w)).astype(np.float32), s)
    return n / max(float(n.std()), 1e-6)


def scratches(rng, h, w, n, way=-35.0, spread=50.0, length=(20, 260)):
    """Hairline scratches, as handled metal has them: n thin straight lines, most of them near one
    way (degrees), of random length and strength: 0-1."""
    img = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(img)
    for _ in range(int(n)):
        x, y = rng.uniform(0, w), rng.uniform(0, h)
        a = np.deg2rad(way + rng.normal(0, spread))
        ln = rng.uniform(*length)
        d.line([(x, y), (x + np.cos(a) * ln, y + np.sin(a) * ln)],
               fill=int(rng.uniform(70, 255)), width=1)
    return ndi.gaussian_filter(np.asarray(img, np.float32) / 255, 0.45)


def steel_sheet(G, t, P, seed):
    """A sheet of stainless steel, worn, as the user's pin's tag is (2026-12-08): bright, a softbox
    above it mirrored as a fall from its top to its foot; dull, darker patches where it was handled
    and weathered, a mottle, a fine blast and hairline scratches all over; the letters printed in a
    glossy black, a little worn; the outline of each letter over the one under it left bare (a
    steel line between them); its cut edge polished and bright. Its color (linear) in the
    picture, before the light's pool."""
    A, F, E = G["A"], G["F"], G["E"]
    Hh, Wh = A.shape
    ys, xs = np.nonzero(A > 0)
    y0, y1 = max(ys.min() - 4, 0), min(ys.max() + 5, Hh)
    x0, x1 = max(xs.min() - 4, 0), min(xs.max() + 5, Wh)
    sl = (slice(y0, y1), slice(x0, x1))
    h, w = y1 - y0, x1 - x0
    rng = np.random.default_rng(seed + 31)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    # the softbox above it: brightest at its top, a little more to the right
    v = np.clip(yy / h - 0.25 * (xx / w - 0.5), 0, 1)
    fall = P["s_hi"] + (P["s_lo"] - P["s_hi"]) * v ** 0.8
    big, mid, fine = norm_noise(rng, h, w, 22), norm_noise(rng, h, w, 4), norm_noise(rng, h, w, 0.7)
    # brushed: a grain along one way (streaks a few px across, long along it)
    brush = ndi.gaussian_filter(rng.standard_normal((h, w)).astype(np.float32), (0.6, 14))
    brush /= max(float(brush.std()), 1e-6)
    # handled, weathered: dull, darker patches, ragged, grainier
    patch = np.clip((big + 0.6 * mid - 0.35) / 0.5, 0, 1)
    refl = fall * (1 + P["s_mottle"] * mid + P["s_fine"] * fine + P["s_brush"] * brush) * \
        (1 - P["s_patch"] * patch)
    refl = refl + P["s_patch_gray"] * patch * (1 + 0.6 * fine)  # what a dull patch gives back
    sc = scratches(rng, h, w, P["s_scratch_n"] * h * w / 1e6)
    refl = refl * (1 - 0.25 * sc) + P["s_scratch"] * sc * fall
    # the letters, black ink, a gloss on it (the softbox in it, faint), worn in a few specks
    ink = (F[sl] * (1 - E[sl]))
    worn = np.clip((norm_noise(rng, h, w, 1.2) - 3.0) / 0.5, 0, 1) + 0.1 * sc
    ink = ink * (1 - np.clip(worn, 0, 1))
    black = P["s_ink"] + P["s_gloss"] * fall * (1 + 0.5 * mid)
    face = refl * (1 - ink) + black * ink
    face = face + P["s_edge"] * rim(A[sl], 2.5) * (0.6 + 0.4 * fall)
    out = np.zeros(A.shape, np.float32)
    out[sl] = np.clip(face, 0, None)
    return out[..., None] * np.array(P["s_tint"], np.float32)


def enamel(G, t, P, Lk, Ln):
    """A hard enamel charm (2026-12-08): the drawing die-cut in metal, its thin black lines raised
    metal ridges, plated (plating, an RGB tint: silver nickel 1, black nickel darker), filled
    black (an eye) black enamel, its colors glossy enamel set a little below the lines, climbing
    their walls (a meniscus), its bare border and tab plain metal, rounded at the cut, its side
    seen under it. The enamel: its color in the light, and the studio mirrored in its gloss, as
    the chrome mirrors it. Its color (linear) and alpha, in the picture."""
    A, I, K = G["A"], G["I"], G["K"]
    Hh_, Wh_ = A.shape
    ys, xs = np.nonzero(A > 0)
    pad = 24
    y0, y1 = max(ys.min() - pad, 0), min(ys.max() + pad, Hh_)
    x0, x1 = max(xs.min() - pad, 0), min(xs.max() + pad, Wh_)
    sl = (slice(y0, y1), slice(x0, x1))
    a, ink, keep = A[sl], I[sl], K[sl]
    srgb = to_srgb(np.clip(ink, 0, 1))
    L = srgb[..., 0] * 0.2126 + srgb[..., 1] * 0.7152 + srgb[..., 2] * 0.0722
    solid = a > 0.5
    dark = (L < t.get("e_dark", 0.38)) & (keep > 0.5) & solid
    r = t.get("e_thick", 7)  # black wider than about 2r: filled, black enamel (the eye, the
    # mouth), not the outline where it runs thick: black that touches the border is line
    disk = np.hypot(*np.mgrid[-r:r + 1, -r:r + 1]) <= r
    thick = ndi.binary_dilation(ndi.binary_opening(dark, disk), iterations=1) & dark
    lab, n = ndi.label(thick)
    rim_ = ndi.binary_dilation(solid & (keep < 0.5), iterations=r + 3)
    if n:
        touch = np.unique(lab[rim_ & thick])
        thick = thick & ~np.isin(lab, touch[touch > 0])
    # the enamel: the colors inside the outline, slivers too thin to fill (the outline's soft
    # outer edge, between it and the border) left to the metal
    fill = solid & (keep > 0.5) & ~dark
    fill = ndi.binary_opening(fill, np.ones((3, 3)))
    lab, n = ndi.label(fill)  # and specks of it (where the outline meets the border)
    if n:
        sizes = ndi.sum(fill, lab, range(1, n + 1))
        fill = np.isin(lab, 1 + np.nonzero(sizes >= t.get("e_speck", 80))[0])
    fill = fill | thick
    metal = solid & ~fill
    # heights (px): the metal e_metal high, rounded e_round px in from either side (a bead: the
    # border round on top, the thin lines lower beads), its cut edge round; the enamel lower
    # (e_level), up its walls near the metal; all of it bowed a touch (as a struck charm is)
    dm = ndi.distance_transform_edt(metal).astype(np.float32)
    dout = ndi.distance_transform_edt(solid).astype(np.float32)
    mh, rr = t.get("e_metal", 2.2), t.get("e_round", 1.8)

    def bead(d, w):  # a round rise w px wide, not steep at its foot (a quarter round's sheer
        u = np.clip(d / w, 0, 1)  # foot, wavering, glinted in whiskers along the edge)
        return 1 - (1 - u) ** 2
    hmet = mh * np.minimum(bead(dm, rr), bead(dout, max(3.0, rr)))
    de = ndi.distance_transform_edt(~metal).astype(np.float32)
    hen = t.get("e_level", mh - t.get("e_sink", 0.9)) + \
        t.get("e_meniscus", 0.7) * np.exp(-de / t.get("e_men_w", 2.5))
    Hh = np.where(metal, hmet, hen) + t.get("e_dome", 4.0) * ndi.gaussian_filter(a, 60)
    Hh = ndi.gaussian_filter(Hh.astype(np.float32), t.get("e_smooth", 0.6)) * (a > 0.02)
    # the metal, with its side, plated
    plating = np.array(t.get("plating", (1.0, 1.0, 1.0)), np.float32)
    # (no hairline scratches: cut short by the enamel on so narrow a rim, they read as stitches)
    mcol, ca = chrome(a, Hh, np.ones_like(a), dict(P, c_scratch_n=0.0), t.get("depth", 6.0))
    mcol = mcol * plating
    # the enamel: its color lit, and in its gloss (glass: unscuffed) a softbox above the camera,
    # the dark studio round it. The eye sees each point from its own way (the camera is near:
    # f px from the picture), so even a flat face mirrors the box at one height of it and not
    # the rest, as a convex mirror would (a bowl of height -r^2 / 4f)
    f = t.get("e_f", 3000.0)
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    cx, cy = P.get("frame_x", Wh_ / 2), P.get("frame_y", Hh_ / 2)
    He = Hh - ((xx - cx) ** 2 + (yy - cy) ** 2) / (4 * f)
    gy, gx = np.gradient(He)
    nz = 1 / np.sqrt(1 + gx * gx + gy * gy)
    nx, ny = -gx * nz, -gy * nz
    rx, ry = 2 * nz * nx, 2 * nz * ny

    def ss(lo, hi, x):
        u = np.clip((x - lo) / (hi - lo), 0, 1)
        return u * u * (3 - 2 * u)
    b0, b1, bw = t.get("e_box", (0.05, 0.22, 0.28))  # the box: up from b0 to b1, bw each side
    box = ss(b0 - 0.03, b0 + 0.03, -ry) * (1 - ss(b1 - 0.04, b1 + 0.04, -ry)) * \
        (1 - ss(bw - 0.06, bw + 0.06, np.abs(rx)))
    glare = t.get("e_glare", 0.55) * box + t.get("e_room", 0.03)
    col = np.where(thick[..., None], t.get("e_black", 0.012), ink)
    lit = Lk[sl] / Ln
    # the metal's walls shade the enamel just inside them
    din = ndi.distance_transform_edt(fill).astype(np.float32)
    ao = (1 - t.get("e_ao", 0.0) * np.exp(-din / t.get("e_ao_w", 4.0)))[..., None]
    en = col * t.get("e_gain", 0.85) * lit * (0.8 + 0.2 * nz[..., None]) * ao + \
        t.get("e_gloss", 0.5) * glare[..., None] * lit
    em = ndi.gaussian_filter(fill.astype(np.float32), 0.6)[..., None]
    out = mcol * lit * (1 - em) + en * em
    full = np.zeros((Hh_, Wh_, 3), np.float32)
    fa = np.zeros((Hh_, Wh_), np.float32)
    full[sl], fa[sl] = out, ca
    return full, fa


def chrome(A, Hh, shine, P, depth, way=(-0.45, 0.89), box=None, soft_env=False):
    """Polished metal in the picture, from its alpha and height: the color (linear) and its alpha,
    with its side (depth px) seen along way, under the face."""
    wear = P.get("c_wear", 0.0)
    if wear:  # a real piece's surface: not quite smooth (its reflections waver), scuffed
        rng = np.random.default_rng(int(A.sum()) % 100000)
        Hh = Hh + P["c_wobble"] * norm_noise(rng, *A.shape, 7) * (A > 0)
    gy, gx = np.gradient(Hh)
    nz = 1 / np.sqrt(1 + gx * gx + gy * gy)
    nx, ny = -gx * nz, -gy * nz
    rx, ry, rz = 2 * nz * nx, 2 * nz * ny, 2 * nz * nz - 1  # the eye's ray, mirrored

    def ss(a, b, x):
        u = np.clip((x - a) / (b - a), 0, 1)
        return u * u * (3 - 2 * u)
    # what is in front of it: a softbox, brightest up and left of the piece, fading down and right
    ys, xs = np.nonzero(A > 0.5)
    yy, xx = np.mgrid[0:A.shape[0], 0:A.shape[1]].astype(np.float32)
    u = (0.35 * (xx - xs.min()) / max(np.ptp(xs), 1) + (yy - ys.min()) / max(np.ptp(ys), 1)) / 1.35
    box = 1 + (P["c_box"] if box is None else box) * (0.5 - np.clip(u, 0, 1))
    Lv = sun_way(P) if P.get("scene") == "flash" else (-0.38, -0.70, 0.60)
    if P.get("scene") == "sweep":  # polished, in a studio on a sweep black above and white
        # below: the white floor in what faces down, a softbox above the eye in what faces it,
        # black round them; a sharp catch of the softbox on each curve toward it
        # (a mirror: the lights' edges sharp, black between, so it reads as metal, not glass)
        face = (P["c_dark"] + P["w_floor"] * ss(0.02, 0.22, ry)  # the floor, its far edge
                + P["w_box"] * ss(0.80, 0.90, rz) * ss(-0.1, 0.1, -ry)  # a box behind the eye
                + P["w_top"] * ss(0.50, 0.62, -ry) * (1 - ss(0.30, 0.42, np.abs(rx)))  # a strip
                + P["w_spec"] * ss(0.95, 0.993, -0.20 * rx - 0.55 * ry + 0.81 * rz))
    elif P.get("scene") == "black":  # satin silver in a black room: a big softbox in front (its
        # foot a little dimmer), one overhead, black round them, so a curve is bright where it
        # faces the eye and dark at its edge; the boxes' edges soft (k_soft: satin, not mirror)
        k = P["k_soft"]
        face = (P["c_dark"] + P["k_front"] * ss(0.05, 0.05 + 0.6 * k, rz) * (1 - 0.3 * ss(0.0, 0.8, ry))
                + P["k_top"] * ss(0.15, 0.15 + 0.5 * k, -ry) * (1 - ss(0.3, 0.95, np.abs(rx)))
                + P["k_down"] * ss(0.35, 0.85, ry)  # a white card below, so its foot reads
                + P["k_spec"] * ss(0.90, 0.99, -0.25 * rx - 0.45 * ry + 0.86 * rz))
    elif soft_env:  # a smooth studio, for round things: bright above, the floor below, gray in front
        face = (P["c_dark"] + P["c_front"] * 0.8 * shine * box * ss(0.55, 1.0, rz)
                + P["c_up"] * 0.9 * ss(0.15, 0.85, -ry) * (1 - 0.5 * ss(0.3, 0.9, np.abs(rx)))
                + P["c_left"] * 0.6 * ss(0.4, 0.95, -rx) * (1 - ss(0.2, 0.8, np.abs(ry)))
                + P["c_right"] * 0.6 * ss(0.5, 0.95, rx) * (1 - ss(0.2, 0.8, np.abs(ry)))
                + P["c_down"] * ss(0.25, 0.9, ry)
                # the light above left, a small sharp catch on every curve that faces it (under
                # a flash, the flash: nearer the eye)
                + P["c_spec"] * ss(0.965, 0.995, rx * Lv[0] + ry * Lv[1] + rz * Lv[2]))
    else:
        face = (P["c_dark"] + P["c_front"] * shine * box * ss(P["c_front_from"], 0.99, rz)
                + P["c_up"] * ss(0.35, 0.7, -ry) * (1 - ss(0.45, 0.8, np.abs(rx)))
                + P["c_left"] * ss(0.55, 0.85, -rx) * (1 - ss(0.35, 0.7, np.abs(ry)))
                + P["c_right"] * ss(0.6, 0.9, rx) * (1 - ss(0.35, 0.7, np.abs(ry)))
                + P["c_down"] * ss(0.3, 0.7, ry))
    if wear:  # dull smudges where it was handled, hairline scratches catching the light
        smudge = np.clip(norm_noise(rng, *A.shape, 18) - 0.7, 0, 1) * 0.5
        face = face * (1 - wear * smudge) + wear * smudge * 0.22
        sc = scratches(rng, *A.shape, P.get("c_scratch_n", 400) * A.size / 1e6, length=(10, 120))
        face = face * (1 - 0.3 * wear * sc) + 0.5 * wear * sc * (0.3 + face)
    col = np.zeros_like(A)
    al = np.zeros_like(A)
    n = max(int(round(depth)), 1)
    for k in range(n, 0, -1):
        sA = ndi.shift(A, (way[1] * k, way[0] * k), order=1)
        c = P["c_wall"] + P["c_wall_rim"] * (1 - k / (n + 1)) ** 3
        col = col * (1 - sA) + c * sA
        al = np.maximum(al, sA)
    col = col * (1 - A) + face * A
    tint = np.array([P["c_tint_r"], P["c_tint_g"], P["c_tint_b"]], np.float32)
    return col[..., None] * tint, np.maximum(al, A)


def chain(wp, t, P, W, H):
    """A ball chain from a link round the wire at wp, chain px long, its way chain_turn degrees off
    the plumb: where the charm's hole hangs, and the chain's alpha and height in the picture."""
    r, gap, rod = t.get("ball", 7.0), t.get("pitch", 17.0), 1.8
    lo, li = 16.0, 10.0  # the link's outer and inner radius
    lc = np.array([wp[0], wp[1] + li - P["wire"] / 2])
    ang = np.deg2rad(t.get("chain_turn", 0.0))
    d = np.array([np.sin(ang), np.cos(ang)])
    start = lc + d * (lo + r - 3)
    n = max(int(t["chain"] // gap), 1)
    balls = [start + d * gap * k for k in range(n + 1)]
    end = balls[-1]
    x0 = int(min(lc[0], end[0]) - 40); x1 = int(max(lc[0], end[0]) + 40)
    y0 = int(lc[1] - 40); y1 = int(end[1] + 40)
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32) + 0.5
    h = np.zeros(yy.shape, np.float32)
    al = np.zeros(yy.shape, np.float32)
    # the rod through the balls
    px, py = xx - start[0], yy - start[1]
    along = np.clip(px * d[0] + py * d[1], 0, gap * n)
    dist = np.hypot(px - along * d[0], py - along * d[1])
    h = np.maximum(h, np.sqrt(np.clip(rod * rod - dist * dist, 0, None)))
    al = np.maximum(al, soft(dist - rod))
    for b in balls:
        dist = np.hypot(xx - b[0], yy - b[1])
        h = np.maximum(h, np.sqrt(np.clip(r * r - dist * dist, 0, None)) * 1.6)
        al = np.maximum(al, soft(dist - r))
    # the link: a round wire bent into a ring
    dist = np.abs(np.hypot(xx - lc[0], yy - lc[1]) - (lo + li) / 2)
    tr = (lo - li) / 2
    h = np.maximum(h, np.sqrt(np.clip(tr * tr - dist * dist, 0, None)) * 1.6)
    al = np.maximum(al, soft(dist - tr))
    A = np.zeros((H, W), np.float32)
    Hh = np.zeros((H, W), np.float32)
    ys, xs = slice(max(y0, 0), min(y1, H)), slice(max(x0, 0), min(x1, W))
    A[ys, xs] = al[ys.start - y0:ys.stop - y0, xs.start - x0:xs.stop - x0]
    Hh[ys, xs] = h[ys.start - y0:ys.stop - y0, xs.start - x0:xs.stop - x0]
    # the last ball rests in the top of the charm's hole
    hw = end + d * (HOLE_R - r + 1)
    return (float(hw[0]), float(hw[1])), A, ndi.gaussian_filter(Hh, 0.6)


def oval_chain(wp, t, P, W, H):
    """A short chain of chunky oval links from the wire at wp, each a quarter turn from the last
    about the chain's line (the first edge on, for the wire runs across it; then face on; ...),
    each turned a little more or less and leaning a little, as links hang, the chain chain_turn
    degrees off the plumb: where the charm's hole hangs, the chain's alpha and height."""
    rng = np.random.default_rng(t.get("seed", 3))
    k = t.get("link", 1.0)
    a, b, tr = 21.0 * k, 35.0 * k, 9.0 * k  # an oval's middle line: half its width and length
    ang = np.deg2rad(t.get("chain_turn", 0.0))
    d = np.array([np.sin(ang), np.cos(ang)])
    n = int(t["links"])
    centers = [np.array(wp, float) + d * (b - tr - P["wire"] / 2)]
    for i in range(n - 1):
        centers.append(centers[-1] + d * (2 * b - 2 * tr))
    ER = HOLE_R + t.get("eye_w", 13.0)
    tre, rce = (ER - HOLE_R) / 2, (ER + HOLE_R) / 2
    hw = centers[-1] + d * (b - tr - tre + rce)
    pts = np.array(centers + [np.array(wp, float), hw])
    x0, x1 = int(pts[:, 0].min() - b - 30), int(pts[:, 0].max() + b + 30)
    y0, y1 = int(pts[:, 1].min() - b - 30), int(pts[:, 1].max() + 30)
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32) + 0.5
    h = np.zeros(yy.shape, np.float32)
    al = np.zeros(yy.shape, np.float32)
    th = np.linspace(0, 2 * np.pi, 160, endpoint=False)
    # face-on links first, the edge-on ones over them (they go through the others' holes)
    for i in sorted(range(n), key=lambda i: i % 2 == 0):
        edge = i % 2 == 0
        twist = np.deg2rad((76 if edge else 14) + rng.uniform(-8, 8))
        lean = ang + np.deg2rad(rng.uniform(-4, 4))
        du = np.array([np.sin(lean), np.cos(lean)])
        dv = np.array([np.cos(lean), -np.sin(lean)])
        ap = max(a * abs(np.cos(twist)), 0.5)
        c = centers[i]
        bx0, bx1 = int(c[0] - b - tr - 4 - x0), int(c[0] + b + tr + 4 - x0)
        by0, by1 = int(c[1] - b - tr - 4 - y0), int(c[1] + b + tr + 4 - y0)
        sy, sx = slice(max(by0, 0), by1), slice(max(bx0, 0), bx1)
        X, Y = xx[sy, sx], yy[sy, sx]
        # the middle line, sampled; each pixel's distance to it
        lx = c[0] + ap * np.cos(th)[:, None, None] * dv[0] + b * np.sin(th)[:, None, None] * du[0]
        ly = c[1] + ap * np.cos(th)[:, None, None] * dv[1] + b * np.sin(th)[:, None, None] * du[1]
        dist = np.sqrt(((X[None] - lx) ** 2 + (Y[None] - ly) ** 2).min(0))
        hh = np.sqrt(np.clip(tr * tr - dist * dist, 0, None)) * 1.3
        aa = soft(dist - tr)
        h[sy, sx] = h[sy, sx] * (1 - aa) + hh * aa
        al[sy, sx] = np.maximum(al[sy, sx], aa)
    A = np.zeros((H, W), np.float32)
    Hh = np.zeros((H, W), np.float32)
    ys, xs = slice(max(y0, 0), min(y1, H)), slice(max(x0, 0), min(x1, W))
    A[ys, xs] = al[ys.start - y0:ys.stop - y0, xs.start - x0:xs.stop - x0]
    Hh[ys, xs] = h[ys.start - y0:ys.stop - y0, xs.start - x0:xs.stop - x0]
    return (float(hw[0]), float(hw[1])), A, ndi.gaussian_filter(Hh, 0.7)


def link_chain(wp, t, P, W, H):
    """A chunky chain from a bail round the wire at wp: links seen face on (rings) and edge on
    (bars, a seam round their middle), in turn, links pairs of them, chain_turn degrees off the
    plumb: where the charm's hole hangs, the chain's alpha and height in the picture."""
    ang = np.deg2rad(t.get("chain_turn", 0.0))
    d = np.array([np.sin(ang), np.cos(ang)])
    nv = np.array([np.cos(ang), -np.sin(ang)])
    k = t.get("link", 1.0)                 # the links' size
    ba, bb, btr = 18.0 * k, 34.0 * k, 8.5 * k  # the bail: an oval loop, its wire's radius
    R, tr = 25.0 * k, 9.0 * k              # a ring: its middle's radius, its wire's radius
    Lb, tb = 100.0 * k, 9.0 * k            # a bar: its length, its half-thickness
    bail = np.array(wp, float) + d * (bb - btr - P["wire"] / 2)
    rings, bars = [], []
    U = bb  # the bottom of the link above, along the chain from the bail's middle
    tr_above = btr
    for i in range(int(t["links"])):
        top = U - tr_above - 2 * tb
        bars.append(top)
        bot = top + Lb
        if i == int(t["links"]) - 1:
            break
        rc = bot - 2 * tb - tr + R
        rings.append(rc)
        U, tr_above = rc + R, tr
    ER = HOLE_R + t.get("eye_w", 13.0)
    tre, rce = (ER - HOLE_R) / 2, (ER + HOLE_R) / 2
    hole_u = bars[-1] + Lb - 2 * tb - tre + rce
    x0 = int(min(wp[0], wp[0] + d[0] * hole_u) - 60); x1 = int(max(wp[0], wp[0] + d[0] * hole_u) + 60)
    y0 = int(wp[1] - 40); y1 = int(bail[1] + d[1] * hole_u + 40)
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32) + 0.5
    u = (xx - bail[0]) * d[0] + (yy - bail[1]) * d[1]
    v = (xx - bail[0]) * nv[0] + (yy - bail[1]) * nv[1]
    h = np.zeros(yy.shape, np.float32)
    al = np.zeros(yy.shape, np.float32)

    def tube(dist, r, k=1.3):
        return np.sqrt(np.clip(r * r - dist * dist, 0, None)) * k, soft(dist - r)
    # the bail
    rho = np.sqrt((v / ba) ** 2 + (u / bb) ** 2) + 1e-6
    g = np.sqrt((v / ba ** 2) ** 2 + (u / bb ** 2) ** 2) / rho + 1e-6
    hh, aa = tube(np.abs(rho - 1) / g, btr)
    h, al = np.maximum(h, hh), np.maximum(al, aa)
    for rc in rings:  # the rings, under the bars
        hh, aa = tube(np.abs(np.hypot(v, u - rc) - R), tr)
        h = np.where(aa > al, hh, h)
        al = np.maximum(al, aa)
    for top in bars:  # the bars, over the rings where they go through them
        uu = np.clip(u, top + tb, top + Lb - tb)
        hh, aa = tube(np.hypot(v, u - uu), tb)
        mid = top + Lb / 2
        hh = hh * (1 - 0.35 * np.exp(-((u - mid) / 2.2) ** 2)) + 4.0 * (aa > 0)
        h = h * (1 - aa) + hh * aa
        al = np.maximum(al, aa)
    A = np.zeros((H, W), np.float32)
    Hh = np.zeros((H, W), np.float32)
    ys, xs = slice(max(y0, 0), min(y1, H)), slice(max(x0, 0), min(x1, W))
    A[ys, xs] = al[ys.start - y0:ys.stop - y0, xs.start - x0:xs.stop - x0]
    Hh[ys, xs] = h[ys.start - y0:ys.stop - y0, xs.start - x0:xs.stop - x0]
    hw = bail + d * hole_u
    return (float(hw[0]), float(hw[1])), A, ndi.gaussian_filter(Hh, 0.7)


def plate_face(alpha, ink, keep, turn, P, seed=11):
    """A round spun-steel plate with a drawing engraved in it, upright, lit as it will hang (turned
    by turn): its face, linear RGB, before the light's pool."""
    h, w = alpha.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32) + 0.5
    c = w / 2
    rng = np.random.default_rng(seed)
    # what is engraved: the dark lines cut, the colored parts (orange, the lamp's gray) etched
    srgb = to_srgb(ink)
    Ls = srgb[..., 0] * 0.2126 + srgb[..., 1] * 0.7152 + srgb[..., 2] * 0.0722
    sat = srgb.max(-1) - srgb.min(-1)
    line = np.clip((0.40 - Ls) / 0.18, 0, 1) * keep
    gray = np.clip(1 - np.abs(Ls - 0.52) / 0.10, 0, 1) * np.clip(1 - sat / 0.08, 0, 1)
    orange = np.clip((sat - 0.30) / 0.15, 0, 1)
    fill = np.clip(gray + orange, 0, 1) * (1 - line) * keep
    line_b = ndi.gaussian_filter(line, 0.7)
    fill_b = ndi.gaussian_filter(fill, 0.6)
    height = -P["depth"] * (line_b + 0.25 * fill_b)
    gy, gx = np.gradient(height)
    nn = np.sqrt(gx * gx + gy * gy + 1)
    nx, ny, nz = -gx / nn, -gy / nn, 1 / nn
    # the light (up left, in front), as it falls on the plate once the plate is turned
    Lw = np.array([-0.35, -0.80, 0.50]); Lw /= np.linalg.norm(Lw)
    p = np.deg2rad(turn)
    lx = Lw[0] * np.cos(p) + Lw[1] * np.sin(p)
    ly = -Lw[0] * np.sin(p) + Lw[1] * np.cos(p)
    nL = nx * lx + ny * ly + nz * Lw[2]
    # spun steel: fine rings round the middle, a bright bowtie along the light's line through it,
    # the half toward the light a little brighter
    r = np.hypot(xx - c, yy - c)
    phi = np.arctan2(yy - c, xx - c)
    rings = ndi.gaussian_filter1d(rng.standard_normal(int(c) + 4).astype(np.float32), 0.6)
    rings /= max(float(rings.std()), 1e-6)
    rv = rings[np.clip(r.astype(int), 0, len(rings) - 1)]
    bow = np.exp(-(np.sin(phi - np.arctan2(ly, lx)) / 0.32) ** 2) * np.clip(r / (0.15 * c), 0, 1)
    toward = ((xx - c) * lx + (yy - c) * ly) / (c * np.hypot(lx, ly))
    polished = P["m_base"] + P["m_bow"] * bow * (1 + P["m_rings"] * rv) + \
        P["m_env"] * (1 + toward) / 2 + 0.004 * rv
    # etched: matte, a fine sandblast
    sand = ndi.gaussian_filter(rng.standard_normal((h, w)).astype(np.float32), 0.6)
    sand *= 0.012 / max(float(sand.std()), 1e-6)
    matte = P["m_matte"] * (0.7 + 0.3 * np.clip(nL / Lw[2], 0, 1.5)) + sand
    face = polished * (1 - fill_b) + matte * fill_b
    # the grooves: dark floors, the walls toward the light lit, the others shaded
    face = face * (1 - 0.85 * line_b)
    face = face + P["m_lip"] * np.clip(nL - Lw[2], 0, 1)
    face = face * (1 - 0.6 * np.clip((Lw[2] - nL) / Lw[2], 0, 1))
    # the bevel round the edge: lit where it faces the light
    edge = np.clip(alpha - ndi.minimum_filter(alpha, size=7), 0, 1)
    facing = ((xx - c) * lx + (yy - c) * ly) / np.maximum(r, 1) / np.hypot(lx, ly)
    face = face + P["m_bevel"] * edge * np.clip(facing, 0, 1)
    face = face * (1 - 0.5 * edge * np.clip(-facing, 0, 1))
    return np.clip(face, 0, None)[..., None] * np.array([0.93, 0.945, 0.97], np.float32)


def place(arr, hole_local, hole_world, turn, W, H, fill=0.0):
    """A tag's array turned by turn degrees (clockwise) about its hole, its hole at hole_world."""
    p = np.deg2rad(turn)
    c, s = np.cos(p), np.sin(p)
    M = np.array([[c, -s], [s, c]])  # world (y, x) -> local (y, x)
    off = np.array([hole_local[1], hole_local[0]]) - M @ np.array([hole_world[1], hole_world[0]])
    if arr.ndim == 2:
        return ndi.affine_transform(arr, M, off, output_shape=(H, W), order=1, cval=fill)
    return np.stack([ndi.affine_transform(arr[..., i], M, off, output_shape=(H, W), order=1,
                                          cval=fill) for i in range(arr.shape[2])], -1)


def metal(nx, ny, albedo, spec, power, stripes=None):
    """A metal surface lit from above left and in front, for a normal (nx, ny) in the picture's
    plane (its part toward the eye the rest): Lambert, a hard highlight, a dim surround."""
    nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0, 1))
    L = np.array([-0.35, -0.80, 0.50]); L /= np.linalg.norm(L)
    Hv = L + np.array([0, 0, 1.0]); Hv /= np.linalg.norm(Hv)
    diff = np.clip(nx * L[0] + ny * L[1] + nz * L[2], 0, 1)
    hi = np.clip(nx * Hv[0] + ny * Hv[1] + nz * Hv[2], 0, 1) ** power
    env = 0.10 + 0.25 * np.clip(-ny, 0, 1) + 0.05 * nz  # light above, the dark sweep elsewhere
    a = albedo * (0.25 + 0.75 * diff + env)
    if stripes is not None:
        a = a * (0.65 + 0.35 * stripes)
        hi = hi * (0.35 + 0.65 * stripes)
    return a + spec * hi


def ring_geometry(P):
    rx, ry = P["ring_rx"], P["ring_ry"]
    if not P.get("bar", 1):  # no bar: the ring hangs from above the frame, its middle at ring_y
        return P["ring_x"], P["ring_y"], rx, ry
    # the ring rests on the bar: the inside of its top on the bar's top
    return P["ring_x"], P["bar_y"] - P["bar_r"] + ry - P["wire"] / 2, rx, ry


LOCK_HALF, LOCK_R = 54.0, 12.5  # the screw lock's half length and its radius (px)


def ring_at(P, xx, yy):
    """The wire ring at points (x, y), in the frame or out of it: the angle round it (0 at the
    right, 90 degrees at the bottom), its radius there, and the signed distance from the wire's
    middle line (px, negative inside the ring)."""
    cx, cy, rx, ry = ring_geometry(P)
    ex, ey = (xx - cx) / rx, (yy - cy) / ry
    th = np.arctan2(ey, ex)
    reff = np.hypot(rx * np.cos(th), ry * np.sin(th))
    return th, reff, (np.hypot(ex, ey) - 1) * reff


def lock_at(P, xx, yy):
    """The screw lock at points (x, y): along it and across it (px), its way along (tx, ty), and
    its alpha."""
    cx, cy, rx, ry = ring_geometry(P)
    la = np.deg2rad(P["lock"])
    lx, ly = cx + rx * np.cos(la), cy + ry * np.sin(la)
    tx, ty = -np.sin(la) * rx, np.cos(la) * ry
    tn = np.hypot(tx, ty)
    tx, ty = tx / tn, ty / tn
    along = (xx - lx) * tx + (yy - ly) * ty
    across = (xx - lx) * ty - (yy - ly) * tx
    lock = soft(np.maximum(np.abs(across) - LOCK_R, np.abs(along) - LOCK_HALF))
    return along, across, tx, ty, lock


def wire_alpha(P, xx, yy):
    """The wire and its lock at points (x, y), in the frame or out of it: so the shadow of the
    ring's top, above the frame, still falls on the wall in it."""
    d = ring_at(P, xx, yy)[2]
    return np.maximum(soft(np.abs(d) - P["wire"] / 2), lock_at(P, xx, yy)[4])


def metal_layers(P, holes, zs):
    """The wire ring with its screw lock (color, alpha, each pixel's depth among the tags), and the
    bar (color, alpha; its depth -0.5). holes: where the tags hang on the ring (degrees), left to
    right; zs: their depths (the bigger, the nearer)."""
    W, H = int(P["W"]), int(P["H"])
    w = P["wire"]
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    th, reff, d = ring_at(P, xx, yy)  # th 0 at the right, 90 degrees at the bottom
    u = np.clip(d / (w / 2), -0.999, 0.999)
    alpha = soft(np.abs(d) - w / 2)
    stripes = 0.5 + 0.5 * np.sin(2 * np.pi * (th * reff / 9.0 + u * 0.9))  # twisted strands
    col = metal(u * np.cos(th), u * np.sin(th), 0.30, 0.9, 22, stripes)
    # depth: on the left behind everything (and the bar), along the bottom through each hole in
    # turn (behind its tag before the hole, in front after it), up the right side in front of
    # everything (and the bar). Between two holes it lies between the two tags' depths; where the
    # next tag hangs further back, it comes out of the one hole in front and goes to the next
    # behind, changing halfway.
    a = np.rad2deg(th)
    a = np.where(a < -90, a + 360, a)  # the right side -90..90, the left 90..270
    front = max(zs) + 1
    z = np.full((H, W), front, np.float32)
    for k in range(len(holes) - 1):
        seg = (a <= holes[k]) & (a > holes[k + 1])
        if zs[k + 1] > zs[k]:
            z = np.where(seg, (zs[k] + zs[k + 1]) / 2, z)
        else:
            mid = (holes[k] + holes[k + 1]) / 2
            z = np.where(seg & (a > mid), zs[k] + 0.25, z)
            z = np.where(seg & (a <= mid), zs[k + 1] - 0.25, z)
    z = np.where(a > holes[0], -1.0, z)

    # the screw lock: a knurled barrel on the wire, on the right
    along, across, tx, ty, lock = lock_at(P, xx, yy)
    lu = np.clip(across / LOCK_R, -0.999, 0.999)
    lock = lock * (1 - 0.85 * soft(np.abs(along) - 1.5))  # the screw's seam in the middle
    knurl = 0.5 + 0.5 * np.sin(2 * np.pi * (along + across) / 6.0) * \
        np.sin(2 * np.pi * (along - across) / 6.0)
    lcol = metal(lu * ty, -lu * tx, 0.42, 1.1, 30, 0.55 + 0.45 * knurl)
    col = np.where(lock > 0, lcol, col)
    alpha = np.maximum(alpha, lock)
    z = np.where(lock > 0, front, z)
    col = np.repeat(col[..., None], 3, -1) * np.array([0.98, 1.0, 1.03], np.float32)

    # the bar, side on, across the frame
    bu = np.clip((yy - P["bar_y"]) / P["bar_r"], -0.999, 0.999)
    balpha = soft(np.abs(yy - P["bar_y"]) - P["bar_r"])
    streak = 0.5 + 0.5 * np.sin(xx / 37.0) * np.sin(xx / 113.0 + 1.3)  # brushed, unevenly
    bcol = metal(np.zeros_like(bu), bu, 0.42, 1.3, 14, 0.85 + 0.15 * streak)
    bcol = np.repeat(bcol[..., None], 3, -1)
    return col, alpha, z, bcol, balpha


def blur3(x, s):
    return np.stack([ndi.gaussian_filter(x[..., c], s) for c in range(3)], -1)


def rim(A, width):
    """A band just inside a shape's edge, width px: 0-1."""
    return np.clip(A - ndi.minimum_filter(A, size=int(2 * width + 1)), 0, 1)


MATERIAL = {"card": "vellum", "cut": "clear", "strip": "frosted", "cloud": "frosted",
            "plate": "steel", "letters": "chrome", "puff": "chrome", "plush": "plush"}


def geometry(t, srcs, P, W, H):
    """A tag hung on the ring: its shapes, where its hole hangs, its chain, its alpha, print and
    where printed, all in the picture, and its material."""
    cx, cy, rx, ry = ring_geometry(P)
    g = tag(t, srcs, P)
    a = np.deg2rad(t["at"])
    p = np.deg2rad(t["turn"])
    wp = (cx + rx * np.cos(a), cy + ry * np.sin(a))
    CA = CH = None
    if t.get("ovals"):  # it hangs on a short chain of oval links
        hw, CA, CH = oval_chain(wp, dict(t, links=t["ovals"]), P, W, H)
    elif t.get("links"):  # it hangs on a chunky chain from a bail on the wire
        hw, CA, CH = link_chain(wp, t, P, W, H)
    elif t.get("chain"):  # it hangs on a ball chain from a link on the wire
        hw, CA, CH = chain(wp, t, P, W, H)
    elif t.get("tape"):  # it hangs by a tape folded over the wire, sewn into its top
        hw = (wp[0] - np.sin(p) * t["tape"], wp[1] + np.cos(p) * t["tape"])
    else:  # the wire rests at the top of the hole: the hole's middle hangs below it
        drop = HOLE_R - P["wire"] / 2 - 1
        hw = (wp[0] - np.sin(p) * drop, wp[1] + np.cos(p) * drop)
    G = dict(g=g, hw=hw, CA=CA, CH=CH,
                A=place(g["alpha"], g["hole"], hw, t["turn"], W, H),
                I=place(g["ink"], g["hole"], hw, t["turn"], W, H, fill=1.0),
                K=place(g["keep"], g["hole"], hw, t["turn"], W, H),
                E=place(g["etch"], g["hole"], hw, t["turn"], W, H) if g.get("etch") is not None
                else None,
                F=place(g["fill"], g["hole"], hw, t["turn"], W, H) if g.get("fill") is not None
                else None,
                mat=t.get("material", MATERIAL[t["kind"]]))
    if g.get("sd") is not None:  # a plush: its height, embroidery and edge, and its tape
        for key, k2, fill in (("h", "Hm", 0.0), ("stitch", "St", 0.0), ("tcol", "Tc", 0.0),
                              ("th", "Th", 0.0), ("sd", "Sd", -30.0)):
            G[k2] = place(g[key], g["hole"], hw, t["turn"], W, H, fill=fill)
        if t.get("tape"):
            G["tape"] = tape_layer(wp, hw, t, P, W, H)
    return G


def wall(P, casters, W, H, seed):
    """A plain wall in sun from the upper left, through a window (scene "wall"): its color
    (linear RGB), the shadows of what hangs in front of it on it, and the sun and the room's light
    (each linear RGB, before the wall's color, the sun's part with no shadows) for what hangs.
    casters: (alpha, what it lets through (0-1, RGB or a number), its distance from the wall (px)).
    A shadow falls down and right of what casts it, the further the further it hangs; its edge
    the softer the further, as the sun's is."""
    rng = np.random.default_rng(seed + 3)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    flash = P.get("scene") == "flash"
    # where the flash points (its light's middle on the wall); the sun's shadows all fall alike
    fx, fy = (P["flash_x"] * W, P["flash_y"] * H) if flash else (W / 2, H / 2)
    S = np.ones((H, W, 3), np.float32)
    for A, tr, dist in casters:
        oy, ox = P["sun_dy"] * dist, P["sun_dx"] * dist
        # a flash near the eye: the further a piece hangs from the wall, the bigger its shadow,
        # spread out from where the flash points (m), as well as offset (o) as the sun's is. The
        # wall at p is in the shadow of what hangs at q = c + (p - c - o) / m
        m = 1 + dist / P["flash_d"] if flash else 1.0
        pen = P["pen0"] + P["pen_k"] * dist

        def back(arr, cval):
            return ndi.affine_transform(arr, [1 / m, 1 / m], offset=(fy - (fy + oy) / m,
                                        fx - (fx + ox) / m), order=1, cval=cval)
        if callable(A):  # a shape known everywhere (the ring: its top above the frame too)
            As = A(fx + (xx - fx - ox) / m, fy + (yy - fy - oy) / m)
        else:
            As = back(A, 0.0)
        As = ndi.gaussian_filter(As, pen)
        if np.ndim(tr) == 3:
            trs = np.stack([ndi.gaussian_filter(back(tr[..., c], 1.0), pen + P["sh_diffuse"])
                            for c in range(3)], -1)
        else:
            trs = np.float32(tr)
        S *= 1 - As[..., None] * (1 - trs)
    if flash:  # the flash's light: brightest where it points, falling off round it, fast
        r = np.hypot(xx - fx, yy - fy) / P["flash_r"]
        fall = 1 / (1 + r * r) ** P["flash_pow"]
    else:
        # the window's light: strongest up and left, falling off down and right; the room's from
        # all round, a touch blue, a little less low down
        u = np.clip((0.55 * xx / W + yy / H) / 1.55, 0, 1)
        fall = 1 - P["sun_fall"] * u
        # the window's shape on the wall: the sun only inside it, its edges soft (the window is
        # far). win_edges: [x, y (of the frame), angle (degrees), softness (px)], lit to the
        # line's left; win_bars: [x, y, angle, half width, softness], a glazing bar's shadow
        for x0, y0, ang, sw in P.get("win_edges", []):
            a = np.deg2rad(ang)
            d = (xx - x0 * W) * -np.sin(a) + (yy - y0 * H) * np.cos(a)
            fall = fall * ndi.gaussian_filter((d < 0).astype(np.float32), sw)
        for x0, y0, ang, hw_, sw in P.get("win_bars", []):
            a = np.deg2rad(ang)
            d = (xx - x0 * W) * -np.sin(a) + (yy - y0 * H) * np.cos(a)
            fall = fall * (1 - P.get("bar_dark", 1.0) * ndi.gaussian_filter(
                (np.abs(d) < hw_).astype(np.float32), sw))
    fall = fall[..., None]
    sun = to_lin(np.array(P["sun_col"], np.float32))
    amb = to_lin(np.array(P["amb_col"], np.float32))
    room = (1 - 0.18 * (yy / H))[..., None]
    # the wall's paint: a warm off-white, faintly uneven, a fine tooth
    blot = ndi.gaussian_filter(rng.standard_normal((H // 8 + 2, W // 8 + 2)).astype(np.float32), 10)
    blot = ndi.zoom(blot / max(float(blot.std()), 1e-6), 8, order=1)[:H, :W]
    tooth = ndi.gaussian_filter(rng.standard_normal((H, W)).astype(np.float32), 0.9)
    tooth /= max(float(tooth.std()), 1e-6)
    alb = to_lin(np.array(P["wall_col"], np.float32)) * \
        (1 + P["wall_blot"] * blot + P["wall_tooth"] * tooth)[..., None]
    col = alb * (P["sun"] * sun * fall * S + P["amb"] * amb * room)
    sunp = P["sun_obj"] * sun * fall
    lights = sunp + P["amb"] * amb * room
    return col.astype(np.float32), lights.astype(np.float32), sunp.astype(np.float32)


def make(srcs, P, seed=7):
    W, H = int(P["W"]), int(P["H"])
    rng = np.random.default_rng(seed + 1)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    if P.get("scene") == "flash":  # the wall at night, lit by a flash: its own light
        P = dict(P, **FLASH)
    if P.get("scene") == "black":  # on black, a big soft light in front
        P = dict(P, **BLACK)
    if P.get("scene") == "sweep":  # a studio sweep, black above and white below
        P = dict(P, **SWEEP)
    on_wall = P.get("scene") in ("wall", "flash")

    # the tags in their order on the ring (left to right), each with its depth (its "z", or its
    # place in TAGS); drawn back to front, the ring's pieces and the bar between them
    scene_own = "on_" + str(P.get("scene"))  # a tag's own settings for the scene, if any
    tags = sorted([dict(t, z=t.get("z", float(i)), **t.get(scene_own, {}))
                   for i, t in enumerate(TAGS)], key=lambda t: -t["at"])
    rcol, ralpha, rz, bcol, balpha = metal_layers(P, [t["at"] for t in tags],
                                                  [t["z"] for t in tags])
    if not P.get("bar", 1):
        balpha = np.zeros_like(balpha)
    geo = [geometry(t, srcs, P, W, H) for t in tags]

    if on_wall:  # a wall in sun, the shadows of all that hangs on it
        def dist(z):
            return P["d0"] + P["dz"] * z
        tint = to_lin(np.array([P["tint_r"], P["tint_g"], P["tint_b"]], np.float32))
        # the ring's shadow from its whole shape: its top is above the frame, its shadow in it
        casters = [(lambda x, y: wire_alpha(P, x, y), 0.0,
                    dist(float(np.mean([t["z"] for t in tags]))))]
        for t, G in zip(tags, geo):
            if G["CA"] is not None:
                casters.append((G["CA"], 0.0, dist(t["z"])))
            if G["mat"] == "vellum":  # its light comes through, the print's colors in it, soft
                wk = (G["K"] * t.get("white_ink", 0.0))[..., None]
                tr = P["v_sh"] * (blur3(G["I"], 4.0) * (1 - wk) + 0.35 * wk)
            elif G["mat"] == "frosted":  # a good deal comes through, the engraved lines less
                tn = to_lin(np.array(t["tint"], np.float32)) if t.get("tint") else tint
                tr = P["f_sh"] * tn * np.ones((H, W, 3), np.float32)
                if G["E"] is not None:
                    tr = tr * (1 - 0.5 * G["E"][..., None])
                tr = tr * (1 - 0.6 * rim(G["A"], t.get("thick", 4.0))[..., None])
            elif G["mat"] == "clear":
                tr = 0.85
            else:
                tr = 0.0
            if G.get("tape") is not None:
                casters.append((G["tape"][0], 0.0, dist(t["z"])))
            A = G["A"]
            if t.get("grommet"):
                A = np.maximum(A, soft(np.abs(np.hypot(xx - G["hw"][0], yy - G["hw"][1]) -
                                              (HOLE_R + t["grommet"] / 2)) - t["grommet"] / 2))
            casters.append((A, tr, dist(t["z"]) + t.get("thick_d", 0.0)))
        stack, Lk, Ls = wall(P, casters, W, H, seed)
        Ln = P["sun_obj"] + P["amb"]
    else:  # the studio's sweep, the light's pool on the tags
        t = yy / H
        v = P["sweep_top"] + (P["sweep_mid"] - P["sweep_top"]) * np.clip(t / 0.6, 0, 1)
        v = v + (P["sweep_foot"] - P["sweep_mid"]) * np.clip((t - 0.6) / 0.4, 0, 1) ** 1.6
        v = v * (1 - 0.18 * ((xx / W - 0.5) * 2) ** 2)
        stack = np.repeat(to_lin(v)[..., None], 3, -1).astype(np.float32)
        if P.get("scene") == "sweep":  # black above, through a cool blue-gray, to a white floor
            u = np.clip((yy - P["sweep_y0"]) / (P["sweep_y1"] - P["sweep_y0"]), 0, 1)
            u = u * u * (3 - 2 * u)
            v = P["sweep_lo"] + (P["sweep_hi"] - P["sweep_lo"]) * u ** 1.3
            v = v * (1 + 0.02 * norm_noise(rng, H // 8 + 1, W // 8 + 1, 6).repeat(8, 0).repeat(8, 1)[:H, :W])
            cool = np.array(P["sweep_tint"], np.float32)
            tint = 1 - (1 - cool) * (4 * u * (1 - u))[..., None]  # the band between, blue-gray
            stack = (to_lin(np.clip(v, 0, 1))[..., None] * tint).astype(np.float32)
        d = np.hypot(xx - W / 2, yy - H * P["light_y"]) / np.hypot(W, H)
        Lk = (P["light"] * (1 - P["pool"] * np.clip(d / P["pool_r"], 0, 1) ** 2))[..., None]
        Ln = P["light"]
        Ls = Lk * 0.75
    rcol = rcol * Lk / Ln * P.get("wire_gain", 1.0)
    bcol = bcol * Lk / Ln

    ring_zs = sorted(set(np.unique(rz[ralpha > 0]).tolist()))
    events = [(z, "ring", None) for z in ring_zs] + [(-0.5, "bar", None)] + \
        [(t["z"], "tag", (t, G)) for t, G in zip(tags, geo)] + \
        [(t["z"] + 0.4, "tape", (t, G)) for t, G in zip(tags, geo) if G.get("tape") is not None]
    events.sort(key=lambda e: (e[0], e[1] != "tag"))

    tint = to_lin(np.array([P["tint_r"], P["tint_g"], P["tint_b"]], np.float32))
    covered = np.zeros((H, W), np.float32)  # where tags are, so far
    for z, what, tg in events:
        if what == "ring":
            m = (ralpha * np.isclose(rz, z))[..., None]
            stack = stack * (1 - m) + rcol * m
            continue
        if what == "bar":
            stack = stack * (1 - balpha[..., None]) + bcol * balpha[..., None]
            continue
        if what == "tape":  # over the wire, its end under the plush's boucle
            t, G = tg
            TA, TH, tcl = G["tape"]
            TA = TA * (1 - G.get("Af", 0.0))
            (_, _, nz), dif = sunlit(TH, P, 0.2)
            col = tcl * (Ls * dif[..., None] + (Lk - Ls) * (0.6 + 0.4 * nz)[..., None])
            stack = stack * (1 - TA[..., None]) + col * TA[..., None]
            covered = np.maximum(covered, TA)
            continue
        t, G = tg
        g, hw, A, I, K, mat = G["g"], G["hw"], G["A"], G["I"], G["K"], G["mat"]
        CA, CH = G["CA"], G["CH"]
        tooth = ndi.gaussian_filter(rng.standard_normal((H, W)).astype(np.float32), 0.8)
        tooth = (1 + tooth * (P["tooth"] / max(float(tooth.std()), 1e-6)))[..., None]

        # it shades the tags just behind it a little (down and right of it: the light is up left)
        if on_wall:
            k = 1.5 * t.get("sh_k", 1.0)
            sh = ndi.gaussian_filter(ndi.shift(A, (P["sun_dy"] * P["dz"] * k,
                                                   P["sun_dx"] * P["dz"] * k), order=1), 3.0 * k / 1.5)
        else:
            sh = ndi.gaussian_filter(np.roll(np.roll(A, 14, 0), 6, 1), 12)
        strength = P["shadow"] * {"vellum": 0.7, "opaque": 1.0, "clear": 0.35, "frosted": 0.45,
                                  "steel": 1.0, "chrome": 1.0, "plush": 1.0, "sheet": 1.0,
                                  "enamel": 1.0}[mat]
        stack = stack * (1 - strength * (sh * covered)[..., None])
        if CA is not None:
            cm, ca = chrome(CA, CH, np.ones_like(CA), P, 2.0, soft_env=bool(t.get("ovals")))
            stack = stack * (1 - ca[..., None]) + cm * Lk / Ln * ca[..., None]

        if mat == "vellum":  # tracing paper, the print on it
            mine = I * (t.get("R", P["R"]) * Lk * tooth +
                        t.get("T", P["T"]) * blur3(stack, P["diffuse"]))
            if t.get("white_ink"):  # the print laid on white ink first: it holds its colors
                wk = (K * t["white_ink"])[..., None]
                mine = mine * (1 - wk) + I * P["paper"] * Lk * tooth * wk
            # the cut edge catches the light
            mine = mine + t.get("edge", 0.0) * Lk * rim(A, 2.0)[..., None]
        elif mat == "opaque":  # card, matte, white or its "color" (sRGB), the print on it
            col = to_lin(np.array(t.get("color", (1.0, 1.0, 1.0)), np.float32))
            mine = I * col * P["paper"] * Lk * tooth
        elif mat == "frosted":  # frosted acrylic, tinted, the print in it
            tn = to_lin(np.array(t["tint"], np.float32)) if t.get("tint") else tint
            body = tn * (t.get("fR", P["fR"]) * Lk * tooth +
                         t.get("fT", P["fT"]) * blur3(stack, P["fdiffuse"]))
            mine = body * I + t.get("frim", P["frim"]) * Lk * (0.5 + 0.5 * tn) * \
                rim(A, 2.5)[..., None]
            if t.get("thick"):  # a thick plate: its polished edge, a clear band just inside it
                band = np.clip(rim(A, t["thick"]) - rim(A, 2.5), 0, 1)
                mine = mine * (1 - 0.45 * band[..., None]) + 0.18 * Lk * band[..., None]
            if t.get("side"):  # its cut edge: lit where it faces the sun (up and left), and its
                # side seen below and right of the face, a clear, darker band
                Ab = ndi.gaussian_filter(A, 1.5)
                gy, gx = np.gradient(Ab)
                gn = np.hypot(gx, gy) + 1e-6
                facing = np.clip((gx * 0.55 + gy * 0.85) / gn, 0, 1)  # the edge's outward normal
                lit = rim(A, 3.0) * facing ** 1.5  # is -grad; facing the sun: grad points away
                mine = mine + t["side"] * Lk * lit[..., None]
                sd = t.get("side_px", 5.0)
                Aside = np.clip(ndi.shift(A, (sd * 0.85, sd * 0.55), order=1) - A, 0, 1)
                side = tn * (0.10 * Lk + 0.55 * blur3(stack, 2.0)) * 0.8
                stack = stack * (1 - Aside[..., None]) + side * Aside[..., None]
            if t.get("fill_k") and G["F"] is not None:  # the letters' faces frosted whiter
                mine = mine * (1 - t["fill_k"] * G["F"][..., None]) + \
                    t["fill_k"] * G["F"][..., None] * (0.62 * Lk + 0.25 * blur3(stack, 9.0))
            if G["E"] is not None and G["E"].any():  # engraved lines, frosted white,
                E = G["E"]  # a groove's shade by them
                Es = ndi.shift(E, (1.6, 1.0), order=1)
                mine = mine * (1 - 0.30 * Es[..., None] * (1 - E[..., None])) + \
                    t.get("etch_k", 0.32) * Lk * E[..., None]
        elif mat == "clear":  # clear acrylic, the print opaque on it
            behind = blur3(stack, P["cdiffuse"])
            # its thickness: the back edge, a little down and right, seen through the face
            back = np.roll(np.roll(A, int(P["cdepth"]), 0), int(P["cdepth"] * 0.6), 1)
            edges = np.clip(rim(A, 3.0) + 0.6 * rim(back, 2.0) * A, 0, 1)
            gy = np.clip((yy - hw[1]) / 900.0, 0, 1)
            body = P["cR"] * Lk + P["cT"] * behind + P["crim"] * Lk * edges[..., None] * \
                (1.0 - 0.5 * gy)[..., None]
            printed = P["print_"] * I * Lk * tooth
            mine = body * (1 - K[..., None]) + printed * K[..., None]
        elif mat == "plush":  # boucle, embroidered
            mine, A = plush_render(G, t, P, Ls, Lk - Ls, seed)
            G["Af"] = A
        elif mat == "chrome":  # polished metal, its side under it
            Hh = place(g["h"], g["hole"], hw, t["turn"], W, H)
            shine = place(g["shine"], g["hole"], hw, t["turn"], W, H, fill=1.0)
            mine, A = chrome(A, Hh, shine, P, t.get("depth", 8.0), box=t.get("box"),
                             soft_env=bool(t.get("soft_env")))
            mine = mine * Lk / Ln
        elif mat == "enamel":  # a hard enamel charm: metal lines, glossy enamel colors
            mine, A = enamel(G, t, P, Lk, Ln)
        elif mat == "sheet":  # a stainless steel sheet, worn, its letters printed black; its
            # side seen under its face (down and a little left), duller
            mine = steel_sheet(G, t, P, seed) * Lk / Ln
            sd = t.get("side_px", 5.0)
            Aside = np.clip(ndi.shift(A, (sd, -0.4 * sd), order=1) - A, 0, 1)
            side = P["s_side"] * Lk / Ln * np.array(P["s_tint"], np.float32)
            stack = stack * (1 - Aside[..., None]) + side * Aside[..., None]
        else:  # spun steel, engraved
            mine = place(g["face"], g["hole"], hw, t["turn"], W, H) * Lk / Ln
        stack = stack * (1 - A[..., None]) + mine * A[..., None]
        if t.get("grommet"):  # a metal eyelet pressed round the hole
            gw = t["grommet"]
            dd = np.abs(np.hypot(xx - hw[0], yy - hw[1]) - (HOLE_R + gw / 2))
            GA = soft(dd - gw / 2)
            GH = np.sqrt(np.clip((gw / 2) ** 2 - dd * dd, 0, None)) * 1.2
            gm, ga = chrome(GA, ndi.gaussian_filter(GH, 0.6), np.ones_like(GA), P, 1.0)
            stack = stack * (1 - ga[..., None]) + gm * Lk / Ln * ga[..., None]
            A = np.maximum(A, ga)
        covered = np.maximum(covered, A)

    a = to_srgb(stack).astype(np.float32)
    if P.get("zoom", 1.0) > 1.0:  # the camera closer: the frame cut round (frame_x, frame_y),
        # within the frame, and brought back to size
        z = P["zoom"]
        cw, ch = W / z, H / z
        x0 = float(np.clip(P["frame_x"] - cw / 2, 0, W - cw))
        y0 = float(np.clip(P["frame_y"] - ch / 2, 0, H - ch))
        a = np.stack([np.asarray(Image.fromarray(a[..., c].astype(np.float32), "F").resize(
            (W, H), Image.LANCZOS, box=(x0, y0, x0 + cw, y0 + ch))) for c in range(3)], -1)
    a = grade.grain(a, P, seed)
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


if __name__ == "__main__":
    out, srcs = sys.argv[1], [a for a in sys.argv[2:] if not a.startswith("--")]
    P, seed = grade.parse([a for a in sys.argv[2:] if a.startswith("--")], DEFAULTS)
    img = make(srcs, P, seed)
    if out.lower().endswith((".jpg", ".jpeg")):
        img.save(out, quality=90, subsampling=0, optimize=True, progressive=True)
    else:
        img.save(out)
