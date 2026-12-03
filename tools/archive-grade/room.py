"""Make a generated still of a room in low sun sit with Archive's graded images, as a photo taken
at dawn: the olive cast of its walls and shadows taken out; the sun's candy color calmed;
grade.py's tone, gently (the lamps' blue-white a plain white, a soft curve, a little lens
falloff round the product, a little softening so the hard, clean edges read as a lens's); the
hour turned from sunset to the hour before sunrise (a dim room in blue-green grays and slate
blue, the sun's warm light a dusty pink); an old film's look (the light hanging milky in the
air, the blacks faded); the lamps shining, their light spreading out bright round them; and a
grain, as in a photo taken in little light.

    python3 tools/archive-grade/room.py SRC OUT [--name=value ...] [--seed=N]

Archive 033 (SLIND, the sterilizing blind, in a bedroom), since 2026-12-04, the user's ask
("이 이미지를 이 이미지로 바꾸고 대신 아카이브와 어울리게 수정해줘", Archive 021's render of SLIND
in a dark room, then this): the user's Midjourney image of SLIND in a bedroom at sunset, from
rounds that began with their render of SLIND (Archive 021's source, ~/Documents/Portfolio/
Archive/New archive/3D/slind7.jpg) as an image prompt, kept as it came, ~/Documents/Portfolio/Archive/New archive/3D/033.png (2544 x 1904,
4:3), scaled to 2048 first, as 021's render was:

    sips -Z 2048 ".../3D/033.png" --out /tmp/slind-room.png
    python3 tools/archive-grade/room.py /tmp/slind-room.png assets/images/archive/033.jpg
    sips -Z 800 assets/images/archive/033.jpg --out assets/images/archive/033-small.jpg

A first, stronger grade (--neutral=0.8 --wall_r=1.07 --wall_b=0.86 --sun_sat=0.85 --sat=0.95
--bloom=0.7 --black=0.02 --pivot=0.42) took the walls to a cool gray and the hills' color down;
the room lost the sun's warmth, and the halo round the bars read as an effect laid on. Asked
which was better, I said the source, and the user asked for one between ("그러면 중간 버전으로
보여줘"): the walls a warm brown (only the olive out), the room's tone kept (no black crushed,
pivot .38), the sun's and the hills' color nearly as they came, half the bloom:

    --shine=0 --dawn=0 --split=0.3 --cool=0 --sat=1.0 --sun_sat=0.92 --soften=0.45 \
        --grain=0.04 --mist=0 --fade=0 --mute=1

Then ("좀 더 빈티지한 느낌이면 좋겠어", with a film still: a woman's profile seen through a window
and a sheer curtain, a Paris street behind, soft, milky, its blacks faded to a cool gray, its
color muted toward gray-green): steps (3b) and (3c), the mist (.4, from the parts above .45),
the blacks faded to .09 a cool gray (.8 / 1 / 1), the whites held at .93, the color muted (.8),
grade.py's split tone back (.5: the shadows cool, the whites only a little cream; the user found
cream whites yellow before), the sun's color .85, a softer lens (.9), the grain .045. Three
strengths were compared; the strongest lost the hills in the window to the mist, so the middle
one was used. Its darkest percent was about .10 / .12 / .12; the walls a gray
(.23 / .22 / .19), the sunlit floor a muted peach (.76 / .59 / .53):

    --shine=0 --dawn=0 --mist=0.4 --mist_from=0.45 --fade=0.09 --fade_r=0.8 --fade_g=1 \
        --fade_b=1 --cap=0.93 --cap_b=0.97 --mute=0.8 --soften=0.9 --grain=0.045

Then ("이렇게 새벽 감성 나게 해주", with a photo of a lake before sunrise: dim, a slate-blue sky,
one dusty pink cloud and its pale reflection, the water and the far shore a murky blue-green
gray, a soft, noisy grain): step (3a), the room dimmer (gamma 1.35 under .85), its colors by
brightness a dark blue-green gray, a slate blue, a pale gray; the sun's warm light (the floor's
stripes, the glass, the hills) a dusty pink (.8), the less warm sky above the hills bluer; the
bars a plain white (.95), the lamps lighting the room; the mist lighter (.25, from .5), the blacks
faded to .1 a blue-green gray, the whites held at .9, a softer lens (1.0), more grain (.06), as a
photo taken in little light. Three strengths of the dimming were compared (gamma 1.1, 1.25,
1.5), then the pink at .55 and .8; the middle dimming and the stronger pink are used. In 033.jpg
the walls were about .14 / .16 / .17, the floor's light .49 / .43 / .45, the bars .74, the
darkest percent .08 / .10 / .10 (this alone: --shine=0).

Then ("좋아. 그리고 조명 부분은 환하게 빛이 퍼져나오는 효과를 더해줘"): step (3d), last, so the
dimming, the mist and the fade don't hold it down: the bars' faces brought up toward white (.8,
as a screen, their shading kept) and their light spreading out bright round them, near, wider
and far over the wall, the sill and the floor (2.2), a soft white (1 / .97 / .93). Four strengths
were compared (.8, 1.4, 2.2, 3.2); at 3.2 the leaning bar's rounded ends melted into the glow,
so 2.2 is used: the lamps clearly the room's light, SLIND's shape still whole.

The defaults are the values used. Measured in the source (at 2048): the walls a dark olive
(about .20 / .17 / .08, their blue less than half their red), the darkest percent green (.01 /
.02 / .00); the sunlit floor a strong salmon (.86 / .47 / .39); the bars a cool blue-white
(.91 / .95 / .99) against the warm room; no grain, every edge hard. The cell's 18:25 cuts the
4:3 at the sides, round "focus" in archive.json, so the window, the bars and the loose bar
leaning on the wall are whole in it; the lightbox shows the whole room.

Steps: (1) the dark and middle pixels of low color (the walls, the shadows, the throw; not the
sun's strong colors) moved toward a warm brown at their own brightness (--neutral, its color
--wall_r, --wall_b against green's 1); (2) the strong warm colors (the sun on the floor and the
glass, the rainbow's edge) brought to --sun_sat of their color; (3) grade.py's tone with the
values below (--blue: the bars' blue-white a plain white; split .5: the whites only a little
cream, the shadows cool; halation; no fringing); then the bloom, the bars' light spreading out
into the room, a near-white, from the bars alone (found in the source by their cool white), so
the sunlit glass and the hills beyond keep their layers; and the falloff centered on the
product (--cx) instead of the frame; (3a) dawn (--dawn and its --dawn_*); (3b) the mist
(--mist); (3c) the fade (--fade, --cap) and the muted color (--mute); (3d) the lamps shining
(--shine and its --shine_*); (4) its grain.

Needs numpy and Pillow, and grade.py next to it (lum, blur, tone, grain, parse, to_image).
"""
import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grade  # noqa: E402

DEFAULTS = dict(
    neutral=0.7, wall_r=1.18, wall_b=0.78,  # (1) the olive cast: how much, toward which brown
    sun_sat=0.85,                             # (2) the sun's color
    # (3) grade.py's tone: a soft curve, whites near neutral, the bars' light spreading out
    blue=1, black=0.0, white=1.0, contrast=3.6, pivot=0.38, sat=0.85, split=0.5, cool=1,
    halation=0.3, bloom=0.35, bloom_g=0.95, bloom_b=0.9,
    vignette=0.0, falloff=0.2, cx=0.6,
    fringe=0.0, soften=1.0,
    dawn=1, dawn_gamma=1.35, dawn_cap=0.85, dawn_pink=0.8, dawn_bars=0.95,  # (3a) dawn
    mist=0.25, mist_from=0.5,                 # (3b) the light hanging milky in the air
    fade=0.1, fade_r=0.85, fade_g=1.0, fade_b=1.03, cap=0.9, cap_b=1.0,  # (3c) faded
    mute=1.0,                                 # (3c) the color as it is
    shine=2.2, shine_core=0.8, shine_g=0.97, shine_b=0.93,  # (3d) the lamps' light spreading
    grain=0.06,                               # (4)
)


def room(img, P, seed=7):
    """The whole grade, an image in, an RGB image out."""
    a = np.asarray(img.convert('RGB')).astype(np.float32) / 255
    h, w, _ = a.shape
    L = grade.lum(a)
    chroma = a.max(-1) - a.min(-1)
    # the lit bars, found in the source by their cool white (blue at or above red, and bright):
    # the bloom in (3) comes from them alone, so the sunlit glass and the view keep their detail
    bars = np.clip((a[..., 2] - a[..., 0] + 0.03) / 0.05, 0, 1) * np.clip((L - 0.8) / 0.1, 0, 1)

    # (1) the olive cast: toward a warm gray of the same brightness
    dark = np.clip((0.6 - L) / 0.25, 0, 1)
    low = np.clip((0.3 - chroma) / 0.12, 0, 1)
    k = (P['neutral'] * dark * low)[..., None]
    c = np.array([P['wall_r'], 1.0, P['wall_b']], np.float32)
    c = c / float(c @ np.array([0.2126, 0.7152, 0.0722], np.float32))
    a = a * (1 - k) + L[..., None] * c * k

    # (2) the sun's color: strong warm colors (red above blue) brought down
    L = grade.lum(a)
    chroma = a.max(-1) - a.min(-1)
    warm = np.clip((a[..., 0] - a[..., 2]) / 0.2, 0, 1) * np.clip((chroma - 0.15) / 0.15, 0, 1)
    s = (1 - (1 - P['sun_sat']) * grade.blur(warm, 2))[..., None]
    a = L[..., None] + (a - L[..., None]) * s

    # (3) grade.py's tone (its own bloom and falloff off), then the bars' bloom (--bloom, its
    # color --bloom_g, --bloom_b, laid on as a screen) and the falloff round the product at --cx
    t = grade.tone(grade.to_image(a), dict(P, bloom=0, vignette=0))
    if P.get('bloom', 0) > 0:
        m = max(w, h)
        wide = (grade.blur(bars, m * 0.012) * 0.45 + grade.blur(bars, m * 0.035) * 0.35
                + grade.blur(bars, m * 0.08) * 0.2)
        # round the bars, not on them: their faces keep their own shading and edges
        add = np.clip(P['bloom'] * (wide * (1 - bars))[..., None]
                      * np.array([1.0, P['bloom_g'], P['bloom_b']], np.float32), 0, 1)
        t = 1 - (1 - np.clip(t, 0, 1)) * (1 - add)
    if P.get('falloff', 0) > 0:
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        r = np.sqrt(((xx - w * P['cx']) / (w * 0.62)) ** 2 + ((yy - h * 0.48) / (h * 0.75)) ** 2)
        t = t * (1 - P['falloff'] * np.clip(r - 0.35, 0, None) ** 1.6)[..., None]

    # (3a) dawn (--dawn, 0 by default, up to 1): the hour before sunrise instead of the sunset.
    # The whole frame darker (its brightness to the power --dawn_gamma, under --dawn_cap); the
    # colors by brightness: a dark blue-green gray low, a slate blue in the middle, a pale gray
    # high; where the sun fell warm (red well above blue: the floor, the glass, the hills), a
    # dusty pink instead, that much (--dawn_pink); the lit bars a plain white, a little brighter
    # than the rest (--dawn_bars), so the lamps are the room's light
    if P.get('dawn', 0) > 0:
        def hue(*c):
            c = np.array(c, np.float32)
            return c / float(c @ np.array([0.2126, 0.7152, 0.0722], np.float32))
        t = np.clip(t, 0, 1)
        L = grade.lum(t)
        L2 = P['dawn_cap'] * L ** P['dawn_gamma']
        wl = np.clip((0.3 - L2) / 0.3, 0, 1)[..., None]
        wh = np.clip((L2 - 0.4) / 0.35, 0, 1)[..., None]
        wm = np.clip(1 - wl - wh, 0, 1)
        tint = (wl * hue(0.82, 1.0, 0.97) + wm * hue(0.9, 0.97, 1.2)
                + wh * hue(1.0, 0.98, 1.04))
        d = L2[..., None] * tint
        warm = (np.clip((t[..., 0] - t[..., 2] - 0.08) / 0.25, 0, 1)
                * np.clip((L - 0.2) / 0.2, 0, 1))
        warm = grade.blur(warm, 2)[..., None] * P['dawn_pink']
        d = d * (1 - warm) + L2[..., None] * hue(1.22, 0.95, 0.95) * warm
        lamp = grade.blur(bars, 1.5)[..., None]
        d = d * (1 - lamp) + np.minimum(L * P['dawn_bars'], 1)[..., None] * lamp
        t = t * (1 - P['dawn']) + d * P['dawn']

    # (3b) a mist (--mist, 0 by default): the lit parts' light, blurred near and wide, laid over
    # the whole frame as a screen, as through a diffusion filter or an old lens: the light hangs
    # milky in the air round the window and the bars, the dark beside it lifted, every edge
    # softer; from the parts brighter than --mist_from
    if P.get('mist', 0) > 0:
        m = max(w, h)
        t = np.clip(t, 0, 1)
        lit = np.clip((grade.lum(t) - P['mist_from']) / (1 - P['mist_from']), 0, 1)[..., None] * t
        haze = grade.blur(lit, m * 0.008) * 0.4 + grade.blur(lit, m * 0.03) * 0.6
        t = 1 - (1 - t) * (1 - P['mist'] * haze)

    # (3c) faded (--fade, 0 by default): the blacks lifted to a gray of --fade, tinted
    # (--fade_r, --fade_g, --fade_b), the whites held a little under white (--cap, a cream:
    # --cap_b), as a print that has sat in the light; and the color muted again after (--mute,
    # 1 by default: as it was)
    if P.get('fade', 0) > 0:
        lo = P['fade'] * np.array([P['fade_r'], P['fade_g'], P['fade_b']], np.float32)
        hi = P['cap'] * np.array([1.0, 1.0, P['cap_b']], np.float32)
        t = lo + np.clip(t, 0, 1) * (hi - lo)
    if P.get('mute', 1) != 1:
        L = grade.lum(t)[..., None]
        t = L + (t - L) * P['mute']

    # (3d) the lamps shining (--shine, 0 by default): last, so the dawn, the mist and the fade
    # don't hold it down. The bars' faces brought up toward white (--shine_core, as a screen, so
    # their shading stays), and their light spreading out bright round them, near, wider and far
    # over the wall, the sill and the floor, laid on as a screen in a soft white (--shine_g,
    # --shine_b against red's 1)
    if P.get('shine', 0) > 0:
        m = max(w, h)
        t = np.clip(t, 0, 1)
        core = grade.blur(bars, 1.2)[..., None]
        t = 1 - (1 - t) * (1 - P['shine_core'] * core)
        spread = (grade.blur(bars, m * 0.004) * 0.35 + grade.blur(bars, m * 0.015) * 0.35
                  + grade.blur(bars, m * 0.05) * 0.3)
        add = np.clip(P['shine'] * spread[..., None]
                      * np.array([1.0, P['shine_g'], P['shine_b']], np.float32), 0, 1)
        t = 1 - (1 - t) * (1 - add)

    # (4)
    return grade.to_image(grade.grain(t, P, seed))


if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    P, seed = grade.parse(sys.argv[3:], DEFAULTS)
    room(Image.open(src), P, seed).save(
        out, quality=90, subsampling=0, optimize=True, progressive=True)
    print(out)
