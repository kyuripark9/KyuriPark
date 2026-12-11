"""Filling part of a print with the print's own texture, patch by patch (image quilting), for
plates.py (what was behind the letters) and extend.py (the prints carried out to 16:9)."""
import numpy as np


def quilt(img, boxes, holes, own, spread, PW=150, PH=110, O=36, TRIES=260, guide=None,
          src=None, seed=7, reuse=0.0):
    """img with `holes` (inside `boxes`) filled patch by patch, rows of patches down, patches
    across: each from where `own` (the print's own) at about the same height (spread(y) px up
    or down), the best of TRIES at meeting what's filled to its left and above (over the overlap
    O) and, given a `guide` (what it should be like, blurred), at being like that; joined to what's
    there softly. Patches come from `src` (default img itself, in the same coordinates); with
    `reuse`, a patch from where one came before costs that much more (so nothing comes twice
    side by side)."""
    rng = np.random.default_rng(seed)
    src = img if src is None else src
    used = np.zeros(own.shape, np.float32)
    H, W, _ = img.shape
    fill = img.copy()
    done = ~holes.copy()
    for x0, y0, x1, y1 in boxes:
        for py in range(y0 - O, y1, PH - O):
            for px in range(x0 - O, x1, PW - O):
                ty0, tx0 = max(py, 0), max(px, 0)
                ty1, tx1 = min(py + PH, H), min(px + PW, W)
                th, tw = ty1 - ty0, tx1 - tx0
                if not holes[ty0:ty1, tx0:tx1].any():
                    continue
                best, best_err = None, np.inf
                sp = spread(ty0)          # px up or down; or (top, bottom): the rows to take from
                for _ in range(TRIES):
                    if isinstance(sp, tuple):
                        sy = int(np.clip(rng.integers(sp[0], sp[1]), 0, src.shape[0] - th))
                    else:
                        sy = int(np.clip(ty0 + rng.integers(-sp, sp + 1), 0, src.shape[0] - th))
                    sx = int(rng.integers(0, src.shape[1] - tw))
                    if not own[sy:sy + th, sx:sx + tw].all():
                        continue
                    cand = src[sy:sy + th, sx:sx + tw]
                    known = done[ty0:ty1, tx0:tx1]
                    err = 0.0
                    if known.any():
                        err = (((cand - fill[ty0:ty1, tx0:tx1]) ** 2).sum(2) * known).sum() / known.sum()
                    if guide is not None:
                        err += 5.0 * ((cand.mean((0, 1)) - guide[ty0:ty1, tx0:tx1].mean((0, 1))) ** 2).sum()
                    if not isinstance(sp, tuple):  # nearer its own height, a little better
                        err += 0.002 * abs(sy - ty0) / sp
                    if reuse:
                        err += reuse * used[sy + th // 2, sx + tw // 2]
                    if err < best_err:
                        best, best_err, at = cand, err, (sy, sx, th, tw)
                if best is None:
                    continue
                # over the overlap at its left and top, faded in over what's there (a patch, or
                # the print round the box)
                wx = np.clip((np.arange(tw) + (tx0 - px)) / O, 0, 1)
                wy = np.clip((np.arange(th) + (ty0 - py)) / O, 0, 1)
                a = np.minimum(wy[:, None], wx[None, :])
                known = done[ty0:ty1, tx0:tx1]
                a = np.where(known, a, 1.0)[..., None]
                fill[ty0:ty1, tx0:tx1] = fill[ty0:ty1, tx0:tx1] * (1 - a) + best * a
                done[ty0:ty1, tx0:tx1] = True
                sy, sx, th_, tw_ = at
                used[max(sy - th_, 0):sy + 2 * th_, max(sx - tw_, 0):sx + 2 * tw_] += 1
    return fill
