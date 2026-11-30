"""Turn an Archive image's flat gray, grained backdrop black, keeping everything laid on it.

    python3 tools/archive-grade/blackbg.py SRC OUT

Archive 011 (Palette's screens), since 2026-11-30, the user's ask ("이 이미지의 배경을 블랙으로
바꿔줘"), made from ~/Documents/Portfolio/Archive/New archive/Palette/011.webp (kept as it was):

    python3 tools/archive-grade/blackbg.py ".../Palette/011.webp" assets/images/archive/011.webp
    sips -s format jpeg -Z 800 assets/images/archive/011.webp --out assets/images/archive/011-small.jpg

How: the backdrop is one neutral gray (BACKDROP, 51) under a fine grain. Every gray pixel near
it that joins the image's edges is backdrop and goes to black. A thin band round what sits on
it (the phones' frames, the panels, the purple callouts and their hairlines) is unmixed from
the gray, as if laid over black instead; faint hairlines (the light rims of the filter sheet
the Matching Profiles cards sit in, and the strips between those cards, the app's own) are
kept. The two panels that fade out into the gray (Hall b's,
under the Co House phone, and Keywords', at the foot) fade into black: each row's share of
gray is read off the panel's plain fill and taken out, so their faded words fade the same way.
Needs numpy, Pillow and scipy (`python3 -m pip install --user numpy pillow scipy`).
"""

import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

BACKDROP = 51.0   # the backdrop's gray (its grain runs about 7 either side)

# Panels that fade out into the backdrop: (x0, x1) the panel's sides, (y0, y1) the rows of its
# fade, `plain` the columns of plain fill to read the fade off, `fill` that fill's gray, and the first row of anything below it
# (a phone) that the fade must stop at, found as a bright frame from `stop_from` down.
FADES = [
    dict(name="Hall b", x0=882, x1=1175, y0=1040, y1=1222, plain=[(1090, 1150)], fill=1,
         stop_from=1176),
    dict(name="Keywords", x0=811, x1=1093, y0=1896, y1=2048, plain=[(813, 823), (1083, 1091)], fill=17,
         stop_from=None),
]


def unmix(p, floor, ceil):
    """Pixels p (H, W, 3) partly over the backdrop, shown over black instead. `floor` and
    `ceil` are the darkest and lightest colors nearby: what an edge is mixing with the gray."""
    up = (p - BACKDROP) / np.maximum(ceil - BACKDROP, 1.0)
    down = (BACKDROP - p) / np.maximum(BACKDROP - floor, 1.0)
    alpha = np.where(p > BACKDROP, up, np.where(p < BACKDROP, down, 0.0))
    alpha = np.clip(alpha.max(axis=2, keepdims=True), 0.0, 1.0)
    return np.clip(p - (1.0 - alpha) * BACKDROP, 0.0, 255.0)


def main(src, out):
    im = Image.open(src).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    lum = im.convert("L")
    L = np.asarray(lum).astype(np.float32)
    soft = np.asarray(lum.filter(ImageFilter.GaussianBlur(1))).astype(np.float32)
    calm = np.asarray(lum.filter(ImageFilter.MedianFilter(5))).astype(np.float32)
    sat = a.max(axis=2) - a.min(axis=2)

    # The backdrop: gray near BACKDROP, grain and all, reaching the image's edges ...
    near = (np.abs(soft - BACKDROP) <= 14) & (np.abs(calm - BACKDROP) <= 11) & (sat <= 30)
    lab, _ = ndi.label(near)
    edge_labels = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    core = np.isin(lab, edge_labels[edge_labels > 0])
    # ... then out from it pixel by pixel, into the thin gaps between stacked panels and up to
    # the edges of things, as far as a pixel is within the grain's run of that gray
    grain = (np.abs(L - BACKDROP) <= 15) & (sat <= 30)
    # but not a faint hairline (the rims of Palette's filter sheet): a pixel lighter, all along
    # a line, than the pixels a few steps to either side of that line
    down = ndi.uniform_filter1d(L, 15, axis=0)
    across = ndi.uniform_filter1d(L, 15, axis=1)
    rim_v = down - np.maximum(np.roll(down, 3, axis=1), np.roll(down, -3, axis=1))
    rim_h = across - np.maximum(np.roll(across, 3, axis=0), np.roll(across, -3, axis=0))
    grain &= (rim_v < 8) & (rim_h < 8)
    core &= (rim_v < 8) & (rim_h < 8)
    lab, _ = ndi.label(grain | core)
    bg = np.isin(lab, np.unique(lab[core]))
    # grain outliers left as specks inside it
    holes, n = ndi.label(~bg)
    sizes = ndi.sum(np.ones_like(L), holes, np.arange(1, n + 1))
    speck = np.zeros(n + 1, bool)
    speck[1:] = sizes < 12
    bg |= speck[holes]

    res = a.copy()
    res[bg] = 0.0

    # The band where things meet the backdrop: unmixed. A lone pixel in it, backdrop all round
    # (or all but one), is a grain speck, not a thing: black too.
    band = ndi.binary_dilation(bg, iterations=3) & ~bg
    around = ndi.convolve(bg.astype(np.uint8), np.ones((3, 3), np.uint8), mode="nearest")
    band_speck = band & (around >= 7) & (sat <= 30)
    floor = np.stack([ndi.minimum_filter(a[..., c], size=9) for c in range(3)], axis=2)
    ceil = np.stack([ndi.maximum_filter(a[..., c], size=9) for c in range(3)], axis=2)
    mixed = unmix(a, floor, ceil)
    res[band] = mixed[band]
    res[band_speck] = 0.0

    # The fading panels: fade into black.
    rows = np.arange(a.shape[0])
    for f in FADES:
        y0, y1, x0, x1 = f["y0"], f["y1"], f["x0"], f["x1"]
        cols = np.concatenate([L[y0:y1, c0:c1] for c0, c1 in f["plain"]], axis=1)
        prof = np.median(cols, axis=1)
        prof = ndi.uniform_filter1d(prof, 25, mode="nearest")
        prof = np.maximum.accumulate(prof)
        fill = f["fill"]
        alpha = np.clip((BACKDROP - prof) / (BACKDROP - fill), 0.0, 1.0)
        # its last tenth is lost in the grain: let it end there
        alpha = np.clip((alpha - 0.1) / 0.9, 0.0, 1.0)
        # the fade stops where a phone below it begins (its frame, from `stop_from` down)
        m = 8   # and its sides' rims, just outside it, fade with it
        stop = np.full(x1 - x0 + 2 * m, y1)
        if f["stop_from"] is not None:
            for i, x in enumerate(range(x0 - m, x1 + m)):
                hit = np.nonzero(L[f["stop_from"]:y1, x] > 100)[0]
                if hit.size:
                    stop[i] = f["stop_from"] + hit[0] - 2
        yy = rows[y0:y1, None]
        inside_all = yy < stop[None, :]
        for xs, ins in ((slice(x0 - m, x0), inside_all[:, :m]), (slice(x1, x1 + m), inside_all[:, -m:])):
            side = res[y0:y1, xs]
            side[ins] = (side * alpha[:, None, None])[ins]
        inside = inside_all[:, m:-m]
        block = a[y0:y1, x0:x1]
        # the grain the fade let through, smoothed away as the panel fades (its words and chips
        # kept sharp while they still read)
        smooth = np.stack([ndi.median_filter(block[..., c], size=5) for c in range(3)], axis=2)
        w = np.clip((0.7 - alpha) / 0.4, 0.0, 1.0)[:, None, None]
        block = w * smooth + (1.0 - w) * block
        faded = np.clip(block - (1.0 - alpha)[:, None, None] * (BACKDROP + 6.0), 0.0, 255.0)
        target = res[y0:y1, x0:x1]
        target[inside] = faded[inside]
        print(f'{f["name"]}: fill {fill:.0f}, fade rows {y0}-{y1}', file=sys.stderr)

    Image.fromarray(np.round(res).astype(np.uint8)).save(out, quality=92, method=6) \
        if out.endswith(".webp") else Image.fromarray(np.round(res).astype(np.uint8)).save(out, quality=92)
    print(f"backdrop {bg.mean():.0%} of the image, band {band.mean():.1%}", file=sys.stderr)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
