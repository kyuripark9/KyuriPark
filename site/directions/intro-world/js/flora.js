// flora.js: trees grown branch by branch as continuous tubes, thick where they carry many twigs (the pipe model);
// the persimmon, the Korean red pine in cloud-pruned pads, the autumn maple, and silver grass that moves in the wind.

/** Grow a branching structure. o gives, per depth: seg length, kids, where kids start, angle, length ratio, lift. */
function grow(R, o) {
  const all = [];
  const rec = (p0, d0, L, depth, at) => {
    const n = Math.max(2, Math.round(L / o.seg(depth))), pts = [p0];
    let d = d0, zs = R() < .5 ? 1 : -1;
    for (let i = 1; i <= n; i++) {
      let nd = add(d, [(R() - .5) * o.wander, (R() - .5) * o.wander * .6, (R() - .5) * o.wander]);
      nd = add(nd, [0, o.lift(depth), 0]);
      if (o.out) { const q = pts[i - 1], r = [q[0] - o.cx, 0, q[2] - o.cz]; if (len(r) > .01) nd = add(nd, mul(norm(r), o.out(depth))); }
      if (o.zig && depth <= 1) { const s = cross(d, [0, 1, 0]); if (len(s) > .1) nd = add(nd, mul(norm(s), o.zig * zs)); zs = -zs; }
      d = norm(nd); pts.push(add(pts[i - 1], mul(d, L / n)));
    }
    const br = { pts, depth, kids: [], at };
    all.push(br);
    if (depth > 0) {
      const nk = o.kids(depth, R); let phy = R() * 6.28;
      for (let k = 0; k < nk; k++) {
        const f = lerp(o.from(depth), .96, (k + .25 + R() * .5) / nk), idx = clamp(Math.round(f * n), 1, n);
        const pd = norm(sub(pts[idx], pts[idx - 1])), q1 = perp(pd), q2 = cross(pd, q1); phy += 2.4;
        const ax = add(mul(q1, Math.cos(phy)), mul(q2, Math.sin(phy))), ang = o.angle(depth) * (.75 + R() * .5);
        br.kids.push(rec(pts[idx], norm(add(mul(pd, Math.cos(ang)), mul(ax, Math.sin(ang)))), L * o.ratio(depth) * (.8 + R() * .4) * (1 - f * (o.shorten ? o.shorten(depth) : .3)), depth - 1, idx));
      }
    }
    return br;
  };
  const root = rec(o.base, o.dir, o.len, o.depth, 0);
  const count = (b) => (b.tipN = 1 + b.kids.reduce((s, k) => s + count(k), 0));
  count(root);
  for (const b of all) {
    const n = b.pts.length, raw = b.pts.map((_, i) => { let c = 1; for (const k of b.kids) if (k.at > i) c += k.tipN; return o.rTip * c ** o.pipe; });
    b.rad = raw.map((r, i) => (i === n - 1 ? o.rTip * .45 : (raw[Math.max(0, i - 1)] + r * 2 + raw[Math.min(n - 1, i + 1)]) / 4) * (1 - .18 * i / (n - 1)));
  }
  root.rad[0] *= o.flare || 1.4; root.rad[1] *= 1 + ((o.flare || 1.4) - 1) * .35;
  return { all, root };
}
/** How far along the tree each point is, 0 at the root to 1 at the farthest twig: the order it grows in. */
function treeFrac(g) {
  let top = 0;
  const walk = (b, c0) => { b.cum = [c0]; for (let i = 1; i < b.pts.length; i++) b.cum.push(b.cum[i - 1] + len(sub(b.pts[i], b.pts[i - 1]))); top = Math.max(top, b.cum[b.cum.length - 1]); for (const k of b.kids) walk(k, b.cum[k.at]); };
  walk(g.root, 0);
  for (const b of g.all) b.fr = b.cum.map((c) => c / top);
}
/** While m.growTb is set, what is added grows in at that time, along the tree. */
const growB = (m, fr) => { if (m.growTb != null) m.B = [bcode('grow', m.growTb), m.growMap ? m.growMap(fr) : fr]; };
/** Tubes for a grown tree; returns its twigs' ends and its segments. */
function treeMesh(m, g, colAt, mat = MT.wood, hi = false) {
  const out = { segs: [], tips: [] };
  treeFrac(g);
  for (const b of g.all) {
    const r0 = b.rad[0], sides = hi ? (r0 > .15 ? 12 : r0 > .06 ? 10 : r0 > .025 ? 8 : 6) : r0 > .15 ? 9 : r0 > .06 ? 7 : r0 > .025 ? 5 : 4, pts = b.pts.slice();
    if (b.at) pts[0] = sub(pts[0], mul(norm(sub(pts[1], pts[0])), r0 * .8)); // start inside the parent
    tube(m, pts, b.rad, colAt(b.depth, 0), mat, sides, true, (u) => colAt(b.depth, u), (i) => growB(m, b.fr[i]));
    for (let i = 0; i < b.pts.length - 1; i++) out.segs.push([b.pts[i], b.pts[i + 1], b.depth, b.rad[i]]);
    if (b.depth <= 1) out.tips.push(b.pts[b.pts.length - 1]);
  }
  return out;
}
/** Persimmon leaves in late autumn: a few at the ends of twigs, folded, drooping, trembling. */
function leafAt(m, p, dir, size, col, R) {
  const up = Math.abs(dir[1]) > .9 ? [1, 0, 0] : [0, 1, 0], sd = norm(cross(dir, up)), u = cross(sd, dir), ph = R() * 6.28, fold = .2 + R() * .15, curl = .12 + R() * .1;
  const YS = [0, .1, .26, .45, .64, .8, .92, 1], WS = [0, .3, .44, .5, .45, .33, .17, 0];
  const at2 = (x, y) => add(p, add(mul(dir, y * size), add(mul(sd, x * size * .5), mul(u, (Math.abs(x) * fold - curl * y * y) * size))));
  const c2 = mix3(col, [.95, .8, .5], R() * .15), mid = [], L = [], Rt = [];
  for (let i = 0; i < YS.length; i++) { const y = YS[i], w = .2 + .5 * y; mid.push(m.p(at2(0, y), c2, MT.leaf, ph, w)); L.push(m.p(at2(-WS[i], y), col, MT.leaf, ph, w)); Rt.push(m.p(at2(WS[i], y), col, MT.leaf, ph, w)); }
  for (let i = 0; i < YS.length - 1; i++) { m.quad(mid[i], L[i], L[i + 1], mid[i + 1]); m.quad(mid[i], mid[i + 1], Rt[i + 1], Rt[i]); }
  limb(m, sub(p, mul(dir, size * .14)), p, size * .025, size * .02, K.bark2, MT.wood, 4);
}
const BARK = (depth, u) => mix3(mix3(K.bark, [.3, .28, .36], .25), K.bark2, clamp((5 - depth + u) / 6));
/** A persimmon tree: a short trunk, broad scaffold limbs, a crown of zigzag twigs; leaves on a share of them. */
function persimmonTree(m, b, h, R, depth = 4, leaves = .3) {
  const s = h / 12, top = depth >= 5;
  const g = grow(R, {
    base: b, dir: norm([(R() - .5) * .2, 1, (R() - .5) * .2]), len: 3.0 * s, depth, rTip: .026 * s, pipe: .42, flare: 1.6, shorten: (d) => (d === depth ? 0 : .3),
    seg: (d) => [.2, .3, .45, .6, .8, 1][d] * s, wander: .3, zig: .32, cx: b[0], cz: b[2],
    kids: (d, R) => (d === depth ? 4 : d >= 3 ? 4 : d === 2 ? 3 : 2 + (R() < .4 ? 1 : 0)),
    from: (d) => (d === depth ? .9 : .25), angle: (d) => (d === depth ? .88 : d >= 3 ? .6 : .76),
    ratio: (d) => (d === depth ? 1.75 : .6), lift: (d) => (d >= 4 ? .06 : d >= 2 ? -.03 : .07), out: (d) => (d === depth - 1 ? .22 : d >= 2 ? .06 : 0),
  });
  const out = treeMesh(m, g, BARK, MT.wood, top);
  if (leaves > 0) for (const br of g.all) if (br.depth === 0 && R() < leaves) {
    const n = br.pts.length, e = br.pts[n - 1], d = norm(sub(e, br.pts[n - 2])), k = 2 + ((R() * 3) | 0);
    growB(m, br.fr[n - 1]);
    for (let i = 0; i < k; i++) { const ld = norm(add(add(d, [(R() - .5) * 1.6, -.5 - R() * .6, (R() - .5) * 1.6]), [0, 0, 0])); leafAt(m, mix3(br.pts[n - 2], e, .5 + R() * .5), ld, (.17 + R() * .07) * Math.max(s, .7), [K.leaf1, K.leaf2, K.leaf3, K.leafRed, K.leafRed][(R() * 5) | 0], R); }
  }
  out.top = top; out.g = g;
  return out;
}
/** The Korean red pine: a leaning, twisting trunk, red-brown above, branches held out level, foliage in cloud pads. */
function pine(m, b, h, R, rich = false) {
  const g = grow(R, {
    base: b, dir: norm([(R() - .5) * .7, 1, (R() - .5) * .7]), len: h, depth: 2, rTip: .045 * h / 10, pipe: .5, flare: 1.3,
    seg: (d) => [.5, .8, 1.3][d] * h / 10, wander: .45,
    kids: (d, R) => (d === 2 ? 4 + ((R() * 3) | 0) : 2 + (R() < .5 ? 1 : 0)), from: (d) => (d === 2 ? .42 : .4),
    angle: (d) => (d === 2 ? 1.15 : .6), ratio: (d) => (d === 2 ? .42 : .55), lift: (d) => (d === 2 ? .12 : d === 1 ? -.02 : .05),
  });
  treeMesh(m, g, (d, u) => (d === 2 ? mix3(K.bark, K.pineBark, clamp(u * 1.4 - .1)) : K.pineBark));
  for (const br of g.all) if (br.depth === 1 || br === g.root || (rich && br.depth === 0 && R() < .5)) {
    const e = br.pts[br.pts.length - 1], rp = h * (br === g.root ? .17 : br.depth === 1 ? .15 : .1), n = rich ? 3 + ((R() * 2) | 0) : 2 + ((R() * 2) | 0);
    growB(m, br.fr[br.fr.length - 1]);
    for (let i = 0; i < n; i++) {
      const a = R() * 6.28, rr = R() * rp * .55, c = add(e, [Math.cos(a) * rr, rp * (.05 + R() * .12), Math.sin(a) * rr]);
      blob(m, c, rp * (.5 + R() * .35), rp * (.16 + R() * .06), rp * (.45 + R() * .3), R() < .55 ? K.pine : K.pine2, MT.fol, R, 1);
    }
  }
}
/** A maple in autumn: a rounded crown on a short, forking trunk, its leaves in muted reds and golds. */
function maple(m, b, h, R) {
  const g = grow(R, {
    base: b, dir: norm([(R() - .5) * .3, 1, (R() - .5) * .3]), len: h * .3, depth: 3, rTip: .03 * h / 8, pipe: .5, flare: 1.4,
    seg: (d) => [.4, .6, .8, 1][d] * h / 8, wander: .35, kids: (d, R) => (d === 3 ? 4 : 2 + (R() < .5 ? 1 : 0)), from: (d) => (d === 3 ? .7 : .4),
    angle: (d) => (d === 3 ? .75 : .6), ratio: (d) => (d === 3 ? 1.3 : .62), lift: () => .06, out: () => .07, cx: b[0], cz: b[2],
  });
  treeMesh(m, g, () => mix3(K.bark2, [.3, .27, .32], .3));
  const C = [K.maple1, K.maple2, K.maple3, K.maple1, K.gold];
  for (const br of g.all) if (br.depth <= 1) for (let i = 1; i < br.pts.length; i++) if (R() < .75) {
    growB(m, br.fr[i]); const r = h * (.075 + R() * .05);
    blob(m, add(br.pts[i], [(R() - .5) * r, r * .35, (R() - .5) * r]), r * 1.15, r * .8, r * 1.15, C[(R() * C.length) | 0], MT.fol, R, 1);
  }
}
/** Silver grass: a clump of arching blades, most with a pale, drooping plume. */
function grassClump(m, c, h, R) {
  const n = 8 + ((R() * 8) | 0);
  for (let i = 0; i < n; i++) {
    const a = R() * 6.28, lean = .12 + R() * .45, L = h * (.6 + R() * .5), ph = R() * 6.28, w0 = .022 * h * (.7 + R() * .6);
    let d = norm([Math.cos(a) * lean, 1, Math.sin(a) * lean]), p = add(c, [(R() - .5) * .3 * h, 0, (R() - .5) * .3 * h]);
    const side = norm([-Math.sin(a), 0, Math.cos(a)]), col = mix3(K.blade, K.straw, R() * .5), pts = [p];
    for (let j = 0; j < 4; j++) { p = add(p, mul(d, L / 4)); d = norm(add(d, [Math.cos(a) * .22, -.1, Math.sin(a) * .22])); pts.push(p); }
    const base = m.n;
    pts.forEach((q, j) => { const w = w0 * (1 - j / 4), f = j / 4; m.p(add(q, mul(side, -w)), col, MT.grass, ph, f); m.p(add(q, mul(side, w)), col, MT.grass, ph, f); });
    for (let j = 0; j < 4; j++) m.quad(base + j * 2, base + j * 2 + 1, base + j * 2 + 3, base + j * 2 + 2);
    if (R() < .6) { // the plume: strands falling from the tip
      const tip = pts[4], pd = norm(add(d, [0, .35, 0]));
      for (let k = 0; k < 5; k++) {
        const sa = a + (k - 2) * .35, sd = norm(add(pd, [Math.cos(sa) * .5, -.15 - k * .05, Math.sin(sa) * .5])), e = add(tip, mul(sd, h * (.16 + R() * .08))), ss = norm(cross(sd, [0, 1, 0]));
        const q0 = m.p(add(tip, mul(ss, -.02 * h)), K.plume, MT.grass, ph, 1), q1 = m.p(add(tip, mul(ss, .02 * h)), K.plume, MT.grass, ph, 1), q2 = m.p(e, K.plume, MT.grass, ph + .3, 1.15);
        m.tri(q0, q1, q2);
      }
    }
  }
}
