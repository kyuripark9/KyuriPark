"""The four-leaf clover as a solid, built and lit as tools/opening/solid.py's magpie and persimmon are:
heart leaves folded along their middle, lying flat (up is y) as the persimmon's sepals do."""
import math
import numpy as np


def clover(solid, reach=18., look="pied", fold=.36, stem=True):
    W, B = np.asarray(solid.WHITE_C, np.float32), np.asarray(solid.BLACK_C, np.float32)
    parts = [(np.zeros(3, np.float32), None, "centre", "centre")]
    ts = np.linspace(-1, 1, 41); us = np.linspace(.05, 1, 25)
    end = np.interp(abs(ts), (0, .08, .22, .40, .58, .74, .87, .95, 1), (.84, .87, .945, .995, 1., .97, .89, .78, .64))   # a heart, from its point
    for k in range(4):
        a0 = math.radians(45 + 90 * k)
        G = np.zeros((len(us), len(ts), 3), np.float32)
        for j, t in enumerate(ts):
            a = a0 + math.radians(36) * t; r = us * end[j] * reach
            G[:, j] = np.stack([r * math.cos(a), reach * (fold * abs(t) * us ** 1.1 * .62 + .10 * us - .16 * us ** 3), r * math.sin(a)], -1)
        tris = solid.grid_tris(G)
        T, U = np.meshgrid(ts, us); C = solid.grid_tris(np.stack([T, U, 0 * T], -1)).mean(1); t, u = C[:, 0], C[:, 1]
        col = np.tile(W, (len(tris), 1))
        if look == "pied": col[t > 0] = B * 1.15                              # one half white, one black, as the magpie
        if look == "calyx": col[:] = np.where((t > 0)[:, None], B, B + (W - B) * .4)   # one half the persimmon's calyx's gray, one between it and white
        if look == "mark":
            m = abs(u - .56 + .16 * abs(t)) < .085; col[m] = B * 1.1
        if look == "orange": col[:] = (255, 124, 50)
        if look not in ("pied", "calyx"): col[abs(t) < .05] *= .55
        parts.append((tris, col, None, ("leaf", k)))
    if stem:
        q = np.linspace(0, 1, 26)[:, None]
        p = (1 - q) ** 2 * np.array((0, 0, 0)) + 2 * q * (1 - q) * np.array((.02, -.25, .55)) * reach + q * q * np.array((.34, -.30, 1.42)) * reach
        ph = np.linspace(0, 2 * math.pi, 9); w = .042 * reach
        G = np.stack([np.stack([c[0] + w * np.cos(ph), c[1] + w * np.sin(ph), np.full_like(ph, c[2])], -1) for c in p]).astype(np.float32)
        parts.append((solid.grid_tris(G), np.tile(B, (2 * 25 * 8, 1)), None, "stem"))
    return parts
