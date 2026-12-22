// opening.js: before the world. A magpie drawn the way the world is drawn, in facets, its ink laid in level lines like the
// land's contour slices, builds itself on the blank page as she says hello, and flaps. With her second line it glides,
// and its lines run out sideways into long level lines that settle on the horizon as hills, where the land rises through them.

/* ---------- the bird: a few dozen facets, posed each frame ---------- */
// body rings along it: [x, centre y, half height, half width]; each ring has six sides
const MG_RINGS = [[.70, .055, .032, .028], [.62, .07, .075, .068], [.50, .075, .105, .09], [.38, .045, .11, .095], [.20, .005, .15, .13], [0, -.01, .16, .145], [-.2, 0, .12, .11], [-.36, .02, .06, .055]];
const MG_ANG = [0, 1, 2, 3, 4, 5].map((k) => Math.PI / 2 - (k * Math.PI) / 3);
const MG_TAIL = [[-.36, .05], [-.62, .08], [-.9, .1], [-1.12, .108], [-1.28, .09]], MG_TIP = -1.4;
// a wing in its own frame, [out along the span, forward along the chord, up]: the arm to the wrist, then the hand,
// whose four longest primaries stand apart at the tip
const MG_WR = .42; // shoulder to wrist
const MG_ARM = [[0, .11, 0], [MG_WR, .12, .012], [MG_WR, -.2, -.005], [.21, -.26, -.005], [0, -.24, 0], [0, -.04, .02], [MG_WR, -.03, .028]];
const MG_HAND = [[0, .12, .012], [.2, .1, .004], [.4, .065, -.004], [.58, .015, -.01], [.77, -.035, -.016], [.69, -.075, -.014], [.79, -.115, -.018], [.69, -.15, -.016], [.74, -.2, -.018], [.61, -.215, -.015], [.63, -.27, -.016], [.49, -.285, -.013], [.33, -.3, -.011], [.16, -.285, -.009], [0, -.2, -.005]], MG_HC = [.27, -.08, .016];
const MG_HBLK = 9; // the hand's edge is black from the wrist's leading edge round the fingers; white along its trailing edge
const MG_SH = [.16, .085, .105];

/** How it holds itself at t: wings in a slow flap (a quick downstroke, the hand lagging and folding back on the way up), then a glide. */
function magPose(t) {
  const glide = sm(seg(t, SPREAD0 - .75, SPREAD0 - .05));
  return magFlap(t * 1.08 + .3, lerp(.35, 1, sm(seg(t, MAG0, MAG0 + 1.5))) * (1 - glide), glide);
}
/** A pose at flap phase ph (in beats): amp, how hard it flaps; glide, how far into a glide (wings out, still) it has eased. */
function magFlap(ph, amp, glide, ge = .08) {
  const f = ph - Math.floor(ph), dn = .42;
  const E = (q) => { q -= Math.floor(q); return q < dn ? lerp(.78, -.45, eio(q / dn)) : lerp(-.45, .78, eio((q - dn) / (1 - dn))); };
  const e = lerp(ge, .12 + (E(ph) - .12) * amp, 1 - glide), eh = lerp(.05, (E(ph - .08) - E(ph)) * .8 * amp, 1 - glide);
  const fold = .55 * Math.sin(Math.PI * clamp((f - dn) / (1 - dn))) * amp;
  const w = 2 * Math.PI * ph;
  return { e, eh, fold, bob: -.035 * Math.sin(w - .6) * amp, pitch: .04 * Math.sin(w - 1.2) * amp - .03, tp: .06 * Math.sin(w - 1.8) * amp - .03 };
}
/** Its facets for a pose, in its own frame: { p: [a, b, c], mat: 0 black, 1 white }, always in the same order; corners shared between facets are the same arrays. */
function magTris(ps) {
  const out = [], T = (a, b, c, mat) => out.push({ p: [a, b, c], mat });
  const rv = MG_RINGS.map(([x, cy, ry, rz]) => MG_ANG.map((a) => [x, cy + ry * Math.sin(a), rz * Math.cos(a)]));
  const bill = [.86, .035, 0];
  for (let k = 0; k < 6; k++) T(bill, rv[0][(k + 1) % 6], rv[0][k], 0);
  for (let i = 0; i < rv.length - 1; i++) for (let k = 0; k < 6; k++) {
    const a = rv[i][k], b = rv[i][(k + 1) % 6], c = rv[i + 1][(k + 1) % 6], d = rv[i + 1][k];
    // the white belly and flanks, and the white scapulars on the back between the wings
    const xm = (MG_RINGS[i][0] + MG_RINGS[i + 1][0]) / 2, white = (xm < .26 && xm > -.24 && k >= 1 && k <= 4) || (i === 4 && (k === 0 || k === 5)) ? 1 : 0;
    T(a, b, c, white); T(a, c, d, white);
  }
  const cap = [-.4, .02, 0];
  for (let k = 0; k < 6; k++) T(rv[7][k], rv[7][(k + 1) % 6], cap, 0);
  // the long tail, graduated, a ridge down its middle
  const c = Math.cos(ps.tp), s = Math.sin(ps.tp), tl = (x, y, z) => { const dx = x + .36, dy = y - .02; return [-.36 + dx * c - dy * s, .02 + dx * s + dy * c, z]; };
  const sp = MG_TAIL.map(([x, w]) => { const y = .02 + (x + .36) * .05; return { m: tl(x, y + .012, 0), l: tl(x, y, -w), r: tl(x, y, w) }; });
  for (let j = 0; j < sp.length - 1; j++) { const A = sp[j], B = sp[j + 1]; T(A.m, B.m, B.r, 0); T(A.m, B.r, A.r, 0); T(A.m, A.l, B.l, 0); T(A.m, B.l, B.m, 0); }
  const L = sp[sp.length - 1], tip = tl(MG_TIP, .02 + (MG_TIP + .36) * .05, 0); T(L.m, tip, L.r, 0); T(L.m, L.l, tip, 0);
  // the wings: a black arm; a white hand edged in black, black at the fingers
  for (const sd of [1, -1]) {
    const e = ps.e, e2 = ps.e + ps.eh, ce = Math.cos(e), se = Math.sin(e), c2 = Math.cos(e2), s2 = Math.sin(e2);
    const arm = ([u, v, h]) => [MG_SH[0] + v, MG_SH[1] + u * se + h * ce, sd * (MG_SH[2] + u * ce - h * se)];
    const wr = [MG_SH[0], MG_SH[1] + MG_WR * se, sd * (MG_SH[2] + MG_WR * ce)];
    const hand = ([u, v, h]) => { v -= ps.fold * u * .5; u *= 1 - .3 * ps.fold; return [wr[0] + v, wr[1] + u * s2 + h * c2, wr[2] + sd * (u * c2 - h * s2)]; };
    const [A0, A1, A2, A3, A4, M0, M1] = MG_ARM.map(arm);
    T(A0, A1, M1, 0); T(A0, M1, M0, 0); T(M0, M1, A2, 0); T(M0, A2, A3, 0); T(M0, A3, A4, 0);
    const Bq = MG_HAND.map(hand); Bq[0] = A1; Bq[Bq.length - 1] = A2; // the hand starts where the arm ends
    const C = hand(MG_HC), I = MG_HAND.map((q) => hand(mix3(MG_HC, q, .56)));
    for (let j = 0; j < Bq.length - 1; j++) { const blk = j < MG_HBLK ? 0 : 1; T(Bq[j], Bq[j + 1], I[j + 1], blk); T(Bq[j], I[j + 1], I[j], blk); T(C, I[j], I[j + 1], 1); }
    const n = Bq.length - 1; T(Bq[n], Bq[0], I[0], 0); T(Bq[n], I[0], I[n], 0); T(C, I[n], I[0], 1);
  }
  return out;
}
/** Where it is on the page and how big: above her name as she says it, then lower, nearer the middle, a little larger. */
function magPlace(t) {
  const W = innerWidth, H = innerHeight, pt = W < H, S0 = pt ? Math.min(W * .26, H * .125) : Math.min(W * .13, H * .2);
  const u = eio(seg(t, 3.15, 4.45)), S = S0 * lerp(1, 1.12, u), still = 1 - sm(seg(t, SPREAD0 - .75, SPREAD0));
  return { cx: W / 2 + S * .18 + S * .07 * Math.sin(t * .7) * still, cy: lerp(H * (pt ? .22 : .25), H * (pt ? .36 : .38), u), S, yaw: .9, tilt: .3 };
}
/** A point of the bird on the page: [x, y, depth, view x, view y], with its pose's bob and pitch. */
function magView(p, V, ps) {
  const cp = Math.cos(ps.pitch), sp = Math.sin(ps.pitch);
  const x = p[0] * cp - p[1] * sp, y = p[0] * sp + p[1] * cp + ps.bob, z = -p[2];
  const cy = Math.cos(V.yaw), sy = Math.sin(V.yaw), X = x * cy + z * sy, Z0 = -x * sy + z * cy;
  const ct = Math.cos(V.tilt), st = Math.sin(V.tilt), Y = y * ct + Z0 * st, Z = -y * st + Z0 * ct, k = 4.2 / (4.2 + Z);
  return [V.cx + X * V.S * k, V.cy - Y * V.S * k, Z, X, Y];
}

/* ---------- drawing it ---------- */
const MG_LIGHT = norm([-.45, .75, -.5]), MG_FILL = [249, 248, 244], MG_BG = [238, 237, 238], MG_NIGHT = [5, 5, 5], MG_LINE = [222, 220, 212];
let MGO = null, MGS = null;
const MGID = new Map(); let mgid = 0;
const vid = (v) => { let i = MGID.get(v); if (i == null) MGID.set(v, (i = mgid++)); return i; };
/** The level lines through a facet: one every `pitch` px down the page, [k, x0, x1]. */
function hatch(q, pitch, yMax, out) {
  const y0 = Math.min(q[0][1], q[1][1], q[2][1]), y1 = Math.min(Math.max(q[0][1], q[1][1], q[2][1]), yMax);
  for (let k = Math.ceil(y0 / pitch); k * pitch <= y1; k++) {
    const y = k * pitch; let a = 1e9, b = -1e9;
    for (let i = 0; i < 3; i++) { const P0 = q[i], P1 = q[(i + 1) % 3]; if ((P0[1] - y) * (P1[1] - y) <= 0 && P0[1] !== P1[1]) { const x = P0[0] + ((P1[0] - P0[0]) * (y - P0[1])) / (P1[1] - P0[1]); if (x < a) a = x; if (x > b) b = x; } }
    if (b > a) out.push(k, a, b);
  }
}
/** The facets on the page, far ones first, each with its tone, and which of its edges stay drawn once it is built:
 * the outline, the folds, and where black meets white. */
function magFaces(V, ps, dark = false) {
  const tris = magTris(ps);
  if (!MGO) { // the order it draws itself in: from its middle outward, to the wingtips and the end of the tail
    const d = tris.map((T) => { const c = mix3(mix3(T.p[0], T.p[1], .5), T.p[2], 1 / 3); return Math.hypot(c[0] - .12, c[1] * 1.4, c[2] * 1.15); });
    const mx = Math.max(...d); MGO = d.map((v, i) => clamp((v / mx) * .92 + hash1(i * 7.7) * .08));
  }
  MGID.clear(); mgid = 0;
  const F = tris.map((T, i) => {
    const q = T.p.map((p) => magView(p, V, ps)), a = [q[0][3], q[0][4], q[0][2]], b = [q[1][3], q[1][4], q[1][2]], c = [q[2][3], q[2][4], q[2][2]];
    const n0 = norm(cross(sub(b, a), sub(c, a))), n = n0[2] > 0 ? mul(n0, -1) : n0;
    const lam = Math.max(0, dot(n, MG_LIGHT)), tone = dark ? (T.mat ? .42 + .4 * lam : .03 + .26 * lam * lam) : T.mat ? .02 + .36 * (1 - lam) ** 1.7 : .5 + .3 * (1 - lam);
    return { i, q, z: (q[0][2] + q[1][2] + q[2][2]) / 3, tone, mat: T.mat, n0, ids: T.p.map(vid), keep: [1, 1, 1] };
  });
  const E = new Map();
  for (const f of F) for (let k = 0; k < 3; k++) { const a = f.ids[k], b = f.ids[(k + 1) % 3], key = a < b ? a * 4096 + b : b * 4096 + a; let L = E.get(key); if (!L) E.set(key, (L = [])); L.push([f, k]); }
  for (const L of E.values()) if (L.length === 2) {
    const [[f, k], [g, j]] = L, fold = dot(f.n0, g.n0) * (Math.sign(f.n0[2]) === Math.sign(g.n0[2]) ? 1 : -1);
    const keep = f.mat !== g.mat || Math.sign(f.n0[2]) !== Math.sign(g.n0[2]) || Math.abs(fold) < .55 ? 1 : 0;
    f.keep[k] = keep; g.keep[j] = keep;
  }
  F.sort((a, b) => b.z - a.z);
  return F;
}
/** The lines you can see on each row as it is now (nearer facets cover farther ones): row k -> [[x0, x1, width]...]. */
function magRows(F, pitch) {
  const rows = new Map(), seg3 = [];
  for (const f of F) {
    seg3.length = 0; hatch(f.q, pitch, 1e9, seg3);
    const w = f.tone * pitch;
    for (let j = 0; j < seg3.length; j += 3) {
      const k = seg3[j], a = seg3[j + 1], b = seg3[j + 2], L = rows.get(k) || [], keep = [];
      for (const s of L) { if (s[1] <= a || s[0] >= b) keep.push(s); else { if (s[0] < a) keep.push([s[0], a, s[2]]); if (s[1] > b) keep.push([b, s[1], s[2]]); } }
      keep.push([a, b, w]); rows.set(k, keep);
    }
  }
  for (const [k, L] of rows) rows.set(k, L.filter((s) => s[2] > .35 && s[1] - s[0] > .5));
  return rows;
}
function drawOpening(t) {
  if (t < MAG0 || t > SPREAD1 + .5) { MGS = null; return; }
  const V = magPlace(t), ps = magPose(t), F = magFaces(V, ps), pitch = clamp(V.S * .026, 3, 4.6), u = seg(t, SPREAD0, SPREAD1);
  if (u <= 0) MGS = null;
  drawMagpie(F, V, ps, t, { s0: MAG0, span: 1.7, edgeA: 1 - sm(seg(u, 0, .28)), fillA: 1 - sm(seg(u, .03, .3)), hatch: u <= 0, pitch });
  if (u > 0) spreadLines(t, u, V, F, pitch);
}
/** The magpie, facet by facet, far ones first: o = { s0, span: when it starts to draw itself and over how long (s),
 * edgeA, fillA: how much of its edges and paper are left, hatch: draw its lines, pitch, dark: light lines on the dark }. */
function drawMagpie(F, V, ps, t, o) {
  const dark = !!o.dark, fill = dark ? MG_NIGHT : MG_FILL, line = dark ? MG_LINE : INK, pitch = o.pitch, edgeA = o.edgeA ?? 1, fillA = o.fillA ?? 1, d = o.dur || 1;
  cx.lineCap = 'butt'; cx.lineJoin = 'round';
  // the facets: paper, their lines, their edges, each as it comes; while it is building, every edge shows
  for (const f of F) {
    const s0 = o.s0 + MGO[f.i] * o.span, fe = eo(seg(t, s0, s0 + .4 * d)), ff = sm(seg(t, s0 + .12 * d, s0 + .42 * d)) * fillA, fh = eio(seg(t, s0 + .18 * d, s0 + .65 * d)), built = sm(seg(t, s0 + .55 * d, s0 + 1.1 * d));
    const q = f.q;
    if (ff > 0) { cx.fillStyle = rgb(fill, ff); cx.beginPath(); cx.moveTo(q[0][0], q[0][1]); cx.lineTo(q[1][0], q[1][1]); cx.lineTo(q[2][0], q[2][1]); cx.closePath(); cx.fill(); }
    if (o.hatch && fh > 0) {
      const w = f.tone * pitch;
      if (w > .35) {
        const y0 = Math.min(q[0][1], q[1][1], q[2][1]), y1 = Math.max(q[0][1], q[1][1], q[2][1]), out = [];
        hatch(q, pitch, y0 + (y1 - y0) * fh + .01, out);
        cx.strokeStyle = rgb(line); cx.lineWidth = w; cx.beginPath();
        for (let j = 0; j < out.length; j += 3) { const y = out[j] * pitch; cx.moveTo(out[j + 1], y); cx.lineTo(out[j + 2], y); }
        cx.stroke();
      }
    }
    if (fe > 0 && edgeA > 0) for (let k = 0; k < 3; k++) {
      const a = q[k], b = q[(k + 1) % 3], al = (f.keep[k] ? (dark ? .8 : .62) : .42 * (1 - built)) * edgeA;
      if (al <= .01) continue;
      cx.strokeStyle = rgb(line, al); cx.lineWidth = f.keep[k] ? .9 : .6; cx.beginPath(); cx.moveTo(a[0], a[1]); cx.lineTo(lerp(a[0], b[0], fe), lerp(a[1], b[1], fe)); cx.stroke();
    }
  }
  // its eye, a bead with a point of light
  const e = magView([.605, .1, .066], V, ps), g = sm(seg(t, o.s0 + .5 * d, o.s0 + .9 * d)) * edgeA;
  if (g > 0) {
    if (dark) { cx.fillStyle = rgb(MG_LINE, g); cx.beginPath(); cx.arc(e[0] + V.S * .003, e[1], V.S * .012, 0, 6.2832); cx.fill(); }
    else { cx.fillStyle = rgb(MG_FILL, g); cx.beginPath(); cx.arc(e[0], e[1], V.S * .019, 0, 6.2832); cx.fill(); cx.fillStyle = rgb(INK, g); cx.beginPath(); cx.arc(e[0] + V.S * .003, e[1], V.S * .011, 0, 6.2832); cx.fill(); }
  }
}
/** The spread: every row of the bird runs out to the page's edges; one row in three goes on, down to the horizon, as hills. */
function spreadLines(t, u, V, F, pitch) {
  if (!MGS) {
    const rows = magRows(F, pitch), ks = [...rows.keys()].filter((k) => rows.get(k).length).sort((a, b) => a - b);
    const ys = ks.map((k) => k * pitch), yc = (ys[0] + ys[ys.length - 1]) / 2, hh = (ys[ys.length - 1] - ys[0]) / 2 || 1;
    // the horizon, where the world will be
    const cam = camAt(SPREAD1 + .5), M = viewProj(cam), hz = projectWith(M, add(RIG.E, [RIG.Fw[0] * 4000, -RIG.E[1], RIG.Fw[2] * 4000]))[1];
    const keep = ks.filter((k, i) => i % 3 === 1), ns = keep.length;
    MGS = { rows, ks, yc, hh, hz, keep: new Map(keep.map((k, i) => [k, i])), ns };
  }
  const W = innerWidth, H = innerHeight, S = MGS, fade = 1 - sm(seg(t, SPREAD1 - .85, SPREAD1 + .4));
  const m = eio(seg(u, .28, .9)), wl = sm(seg(u, .08, .5));
  for (const k of S.ks) {
    const y = k * pitch, r = clamp(Math.abs(y - S.yc) / S.hh), e = eio(seg(u, .08 + .22 * r, .56 + .22 * r));
    const i = S.keep.get(k), on = i != null;
    const a = (on ? 1 : 1 - sm(seg(u, .16, .48))) * fade; if (a <= .01) continue;
    // where this row lies at the end: a level line on the horizon, the upper ones lifted into hills
    const v = on ? i / Math.max(1, S.ns - 1) : 0, Yb = S.hz + H * (.012 + .15 * v ** 1.45), A = H * .06 * (1 - v) ** 1.6;
    const Y = (x) => (on ? Yb - A * (.3 + .7 * clamp(.5 + .95 * noise(x * .0031 + 1.3, v * 1.6 + .4))) : y);
    cx.strokeStyle = rgb(mixc(MG_BG, INK, a));
    for (const s of S.rows.get(k)) {
      const x0 = lerp(s[0], -30, e), x1 = lerp(s[1], W + 30, e), n = Math.max(1, Math.ceil((x1 - x0) / 16));
      cx.lineWidth = lerp(s[2], on ? 1.15 : .8, wl); cx.beginPath();
      for (let j = 0; j <= n; j++) { const x = lerp(x0, x1, j / n), yy = lerp(y, Y(x), m); j ? cx.lineTo(x, yy) : cx.moveTo(x, yy); }
      cx.stroke();
    }
  }
}
