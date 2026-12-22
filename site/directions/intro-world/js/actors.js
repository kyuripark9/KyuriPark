// actors.js: everything that moves, as a pure function of time: the camera, the flock, people, fruit, petals and leaves.

/* ---------- the dynamic buffer ---------- */
const DMAX = 220000, DYN = new Float32Array(VF * DMAX);
let dn = 0;
/** Draw a part through matrix M; sway bends a skirt's hem, glow lights a fruit. */
function emit(part, M, sway = 0, glow = 0) {
  const P = part.pos, C = part.col, Nn = part.nrm, Mt = part.mat, n = part.n;
  if (dn + n > DMAX) return;
  for (let i = 0; i < n; i++) {
    let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    if (sway && y < 1.05) x += sway * (1.05 - y);
    const a = Nn[i * 3], b = Nn[i * 3 + 1], c = Nn[i * 3 + 2], o = dn * VF;
    DYN[o] = M[0] * x + M[4] * y + M[8] * z + M[12]; DYN[o + 1] = M[1] * x + M[5] * y + M[9] * z + M[13]; DYN[o + 2] = M[2] * x + M[6] * y + M[10] * z + M[14];
    DYN[o + 3] = C[i * 3]; DYN[o + 4] = C[i * 3 + 1]; DYN[o + 5] = C[i * 3 + 2]; DYN[o + 6] = Mt[i]; DYN[o + 7] = glow; DYN[o + 8] = 0;
    let nx = M[0] * a + M[4] * b + M[8] * c, ny = M[1] * a + M[5] * b + M[9] * c, nz = M[2] * a + M[6] * b + M[10] * c; const nl = Math.hypot(nx, ny, nz);
    if (nl > 1e-9) { nx /= nl; ny /= nl; nz /= nl; }
    DYN[o + 9] = nx; DYN[o + 10] = ny; DYN[o + 11] = nz; DYN[o + 12] = 0; DYN[o + 13] = 0;
    dn++;
  }
}
/** One triangle straight into the frame's buffer, through matrix M; flat unless normals are given. */
function emitTri(M, a, b, c, col, mat, na, nb, nc) {
  if (dn + 3 > DMAX) return;
  const ps = [a, b, c], ns = [na, nb, nc];
  for (let k = 0; k < 3; k++) {
    const q = ps[k], nr = ns[k], o = dn * VF, x = q[0], y = q[1], z = q[2];
    DYN[o] = M[0] * x + M[4] * y + M[8] * z + M[12]; DYN[o + 1] = M[1] * x + M[5] * y + M[9] * z + M[13]; DYN[o + 2] = M[2] * x + M[6] * y + M[10] * z + M[14];
    DYN[o + 3] = col[0]; DYN[o + 4] = col[1]; DYN[o + 5] = col[2]; DYN[o + 6] = mat; DYN[o + 7] = 0; DYN[o + 8] = 0;
    if (nr) { DYN[o + 9] = M[0] * nr[0] + M[4] * nr[1] + M[8] * nr[2]; DYN[o + 10] = M[1] * nr[0] + M[5] * nr[1] + M[9] * nr[2]; DYN[o + 11] = M[2] * nr[0] + M[6] * nr[1] + M[10] * nr[2]; }
    else { DYN[o + 9] = 0; DYN[o + 10] = 0; DYN[o + 11] = 0; }
    DYN[o + 12] = 0; DYN[o + 13] = 0;
    dn++;
  }
}

/* ---------- parts ---------- */
function fruitPart(subs, col) {
  const m = new Mesh(), { v, f } = SPH[subs], b = m.n;
  for (const q of v) { const a = Math.atan2(q[2], q[0]), sq = 1 + .07 * Math.cos(4 * a) * (1 - Math.abs(q[1])); m.p([q[0] * sq, q[1] * .84 - .03 * q[1] * q[1], q[2] * sq], col, MT.fruit); }
  for (const [a, bb, c] of f) m.tri(b + a, b + bb, b + c);
  smooth(m);
  for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + .4, ca = Math.cos(a), sa = Math.sin(a), ca2 = Math.cos(a + .55), sa2 = Math.sin(a + .55), ca3 = Math.cos(a - .55), sa3 = Math.sin(a - .55);
    m.T3([0, .86, 0], [ca2 * .32, .8, sa2 * .32], [ca * .62, .74, sa * .62], K.calyx, MT.paint); m.T3([0, .86, 0], [ca * .62, .74, sa * .62], [ca3 * .32, .8, sa3 * .32], K.calyx, MT.paint); }
  limb(m, [0, .82, 0], [.02, 1.12, 0], .06, .045, K.bark, MT.wood, 4);
  return partFrom(m);
}
const FRUIT = { top: fruitPart(3, K.fruit), hi: fruitPart(2, K.fruit), lo: [fruitPart(1, K.fruit), fruitPart(1, K.ripe), fruitPart(1, mix3(K.fruit, K.leaf3, .25))] };


function personParts(kind, A, B, opt = {}) {
  const m = new Mesh(), kid = kind.startsWith('kid'), f = kind === 'woman' || kind === 'kidg', s = kid ? .7 : 1, legs = [];
  if (f) {
    loftY(m, [[.02, .42 * s], [.25 * s, .4 * s], [.62 * s, .32 * s], [1.0 * s, .23 * s], [1.17 * s, .15 * s]], 10, B, MT.cloth);
    loftY(m, [[1.1 * s, .2 * s], [1.3 * s, .19 * s], [1.36 * s, .12 * s]], 8, A, MT.cloth);
    box(m, 0, 1.06 * s, .19 * s, .05 * s, .22 * s, .03 * s, K.crimson, MT.cloth);
  } else {
    for (const sx of [-1, 1]) { const l = new Mesh(); limb(l, [sx * .09 * s, .55 * s, 0], [sx * .09 * s, .04 * s, 0], .075 * s, .07 * s, K.white, MT.cloth, 5); legs.push(partFrom(l)); }
    loftY(m, [[.36 * s, .29 * s], [.8 * s, .24 * s], [1.2 * s, .2 * s], [1.34 * s, .14 * s]], 8, A, MT.cloth);
  }
  for (const sx of [-1, 1]) {
    const sh = [sx * .17 * s, 1.28 * s, 0], hand = [sx * .24 * s, .95 * s, .07 * s];
    if (kid) for (let i = 0; i < 5; i++) limb(m, mix3(sh, hand, i / 5), mix3(sh, hand, (i + 1) / 5), .06 * s, .058 * s, SAEK[i], MT.cloth, 6);
    else limb(m, sh, hand, .065 * s, .055 * s, A, MT.cloth, 6);
    blob(m, add(hand, [0, -.04 * s, .01]), .035 * s, .035 * s, .035 * s, K.skin, MT.cloth);
  }
  blob(m, [0, 1.47 * s, .01], .105 * s, .12 * s, .11 * s, K.skin, MT.cloth, null, 1);
  blob(m, [0, 1.52 * s, -.025 * s], .113 * s, .1 * s, .115 * s, K.hair, MT.cloth, null, 1);
  if (f) blob(m, [0, 1.43 * s, -.12 * s], .06 * s, .05 * s, .05 * s, K.hair, MT.cloth);
  if (kind === 'man') { loftY(m, [[1.585, .34], [1.6, .34]], 14, K.gat, MT.bk); loftY(m, [[1.6, .12], [1.78, .11]], 10, K.gat, MT.bk); }
  if (opt.head) { loftY(m, [[1.6 * s, .16 * s], [1.74 * s, .28 * s]], 10, K.gold, MT.cloth); for (let k = 0; k < 4; k++) blob(m, [Math.cos(k * 1.6) * .1, 1.8 * s, Math.sin(k * 1.6) * .1], .07, .06, .07, K.fruit, MT.fruit); }
  if (opt.basket) { loftY(m, [[.72 * s, .11 * s, .11 * s, 0, .24 * s], [.94 * s, .17 * s, .17 * s, 0, .24 * s]], 8, K.gold, MT.cloth); for (let k = 0; k < 3; k++) blob(m, [(k - 1) * .07, .96 * s, .24 * s], .06, .05, .06, K.fruit, MT.fruit); }
  return { body: partFrom(m), legs, s };
}
// a persimmon leaf: an oval with a drawn-out tip, folded along its midrib
const LEAVES = [K.leaf1, K.leaf2, K.leaf3].map((c) => {
  const m = new Mesh(), rib = [[0, 0, -1], [0, .02, -.45], [0, .03, .15], [0, .02, .7], [0, 0, 1.25]], edge = [[.2, .1, -.72], [.36, .14, -.2], [.38, .13, .3], [.25, .09, .78]];
  for (const sd of [1, -1]) { const E = edge.map(([x, y, z]) => [x * sd, y, z]), cc = sd > 0 ? c : mix3(c, [1, 1, 1], .12);
    for (let i = 0; i < 4; i++) { m.T3(rib[i], E[i], rib[i + 1], cc, MT.fol); if (i < 3) m.T3(rib[i + 1], E[i], E[i + 1], cc, MT.fol); }
    m.T3(rib[3], E[3], rib[4], cc, MT.fol); }
  return partFrom(m);
});


/** A point through matrix M. */
const xf = (M, q) => [M[0] * q[0] + M[4] * q[1] + M[8] * q[2] + M[12], M[1] * q[0] + M[5] * q[1] + M[9] * q[2] + M[13], M[2] * q[0] + M[6] * q[1] + M[10] * q[2] + M[14]];
/** Rotate v about the unit axis k by a. */
const rotA = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a); return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c))); };

/* ---------- the camera: one place to stand, on the knoll; it hardly moves ---------- */
const R3 = (q) => add(mul(RIG.Rt, q[0]), add([0, q[1], 0], mul(RIG.Fw, q[2])));
const RP = (q) => add(RIG.E, R3(q));
const portrait = () => innerWidth < innerHeight;
let FOCUS = null;
const FG = 6.2; // the picked fruit fall a little slower than they would, as in a picture book
function camAt(t) {
  const { E, Fw } = RIG, up = [0, 1, 0];
  // look up a little at the blank page, settle as the land comes up, up a touch for the magpies coming in
  const pitch = .075 - .095 * sm(seg(t, TW(2.4), TW(8.2))) + .028 * sm(seg(t, 13.2, 15.4));
  // on a phone the picture is narrow: it holds the village, turns to the tree for the picking, and settles between them
  const yaw = portrait() ? .1 + .17 * sm(seg(t, TW(9.6), 12.05)) - .09 * sm(seg(t, 14.4, 16.6)) : .03 * sm(seg(t, TW(9), 12.05)) - .03 * sm(seg(t, 14, 16.4));
  const f0 = rotA(Fw, up, -yaw);
  let f = norm(add(mul(f0, Math.cos(pitch)), mul(up, Math.sin(pitch)))), p = add(E, mul(Fw, .22 * sm(seg(t, 0, ZOOM0)))), fov = 50;
  // slowly in to the magpie at its persimmon as she says why they leave some; it creeps on as evening falls
  const z = .93 * eio(seg(t, ZOOM0, ZOOM1)) + .07 * sm(seg(t, ZOOM1 - .2, VAN0)), lock = sm(seg(t, ZOOM0 - .2, ZOOM0 + 2.2));
  if (FOCUS && lock > 0) {
    const pt = portrait(), Fc = pt ? FOCUS.p : FOCUS.d, D = pt ? .95 : .86;
    const end = sub(Fc, mul(norm(sub(Fc, p)), D)), aim = sub(Fc, [0, D * (pt ? .02 : .085) * z, 0]);
    p = mix3(p, end, z); f = norm(mix3(f, norm(sub(aim, p)), lock)); fov = lerp(50, pt ? 40 : 34, z);
  }
  // as the drawing goes out, the persimmon comes to the middle of the picture, a little nearer
  const cz = eio(seg(t, VAN0 - .4, VAN1 + .2));
  if (FOCUS && cz > 0) {
    const pt = portrait(), fc = KEEP[1].c, D = pt ? .86 : .76;
    p = mix3(p, sub(fc, mul(norm(sub(fc, p)), D)), cz); f = norm(mix3(f, norm(sub(fc, p)), cz)); fov = lerp(fov, pt ? 38 : 31, cz);
  }
  const r = norm(cross(f, up));
  return { p, f, r, u: cross(r, f), fov: (fov * Math.PI) / 180, near: .2, speed: 0 };
}

/* ---------- the cast ---------- */
let W, FP = null, KEEP = [], HERO = [], LANE = [], FLOCK = [], PEOPLE = [], PICKED = [];
function setup(world) {
  W = world;
  const hero = W.hero, R = rng(5);
  FP = { c: hero.FP.c, r: .058, part: FRUIT.top, bloom: TW(8.95), spin: .4 };
  KEEP = hero.KEEP.map((k, i) => ({ c: k.c, r: .06, part: FRUIT.top, bloom: TW(9.05 + i * .09), spin: 1.3 + i, keep: true }));
  // the rest of the tree's fruit, at the ends of twigs, each clear of the others
  const slots = hero.basket.slots, avoid = [FP.c, ...KEEP.map((k) => k.c)], rest = [];
  // only fruit we can see as they are picked, and none behind the words
  const vw = innerWidth, vh = innerHeight, pt = vw < vh, cv = camAt(TW(12.4)), ty = Math.tan((cv.fov * (pt ? 1.32 : 1)) / 2), tx = (ty * vw) / vh;
  const scr = (q) => { const d = sub(q, cv.p), z = dot(d, cv.f); return [(dot(d, cv.r) / z / tx + 1) / 2, (1 - dot(d, cv.u) / z / ty) / 2]; };
  const seen = ([x, y]) => (pt ? x > .08 && x < .92 && y > .1 && y < .62 : x > .5 && x < .96 && y > .07 && y < .6 && !(x < .56 && y < .4));
  const tips = hero.tips.filter((q) => { const v = hero.toRig(q.p); return v[2] > 2.1 && v[2] < 9 && seen(scr(add(q.p, [0, -.068, 0]))); }).map((q) => ({ ...q, c: add(q.p, [0, -.068, 0]) }));
  for (let i = 0; i < tips.length; i++) { const j = (hash1(i * 3.7) * tips.length) | 0; [tips[i], tips[j]] = [tips[j], tips[i]]; }
  for (const q of tips) if (rest.length < slots.length - 1 && avoid.every((a) => len(sub(a, q.c)) > .45) && rest.every((a) => len(sub(a.c, q.c)) > .42)) rest.push(q);
  rest.sort((a, b) => scr(a.c)[0] - scr(b.c)[0]); // picked in a sweep across the tree
  const restF = rest.map((q) => ({ c: q.c, r: .056 + R() * .008, part: FRUIT.hi, bloom: TW(7.6 + 1.6 * q.fr / 1.1 + .12 + R() * .2), spin: R() * 6.28 }));
  // picking: the near one first, then the rest, lowest first; each lets go of its twig and drops into the basket
  PICKED = [FP, ...restF];
  // the near one first, alone; then the rest in a run, like notes, quick and then slower
  PICKED.forEach((f, i) => {
    f.pick = i ? TW(11.75) + (i - 1) * .17 + .07 * Math.sin(i * 2.3) + (i > 8 ? (i - 8) * .06 : 0) : TW(10.95); f.slot = slots[i];
    const d = len(sub(f.c, f.slot)); f.fly = .55 + .16 * Math.sqrt(d); f.land = f.pick + f.fly;
    f.v0 = add(mul(sub(f.slot, f.c), 1 / f.fly), [0, .5 * FG * f.fly, 0]);
    f.sv = (R() - .5) * 5; f.tw = (R() - .5) * 1.2;
  });
  HERO = [...KEEP, ...PICKED];
  // the lane's trees fruit as they finish growing
  LANE = W.laneTips.map((q, i) => ({ c: add(q.tip, [0, -.2, 0]), bloom: TW(q.tb), part: FRUIT.lo[i % 3], spin: R() * 6.28 }));
  // the magpies: a pair and one far off cross the valley; later four come to the tree
  const path = (keys, w = (t) => t) => keys.map(([t, q]) => ({ t: w(t), q: RP(q) })), up = [0, 1, 0];
  // the one who eats: on a twig of its own, to the right of the nearest kept fruit, side on to us; its bill just reaches it
  const pf = KEEP[1], pyaw = yawOf(mul(RIG.Rt, -1));
  const at0 = (F, pitch, hp) => ({ p: onFeet(F, pyaw, pitch), yaw: pyaw, pitch, roll: 0, hy: 0, hp, hr: 0 });
  const tgt = add(pf.c, mul(norm(add(RIG.Rt, [0, .45, 0])), pf.r * 1.0)), PF = sub(tgt, beakOf(at0([0, 0, 0], PITCH0 - .5, .95)));
  { // its twig runs away from us under its feet, from the near limb
    const f = hero.toRig(PF), q = (x, y, z, rr) => [RP([f[0] + x, f[1] + y, f[2] + z]), rr];
    // a smooth bend from the limb down to its feet, then a short end past them
    const A = RP([1.3, .655, 2.85]), C = RP([f[0] + .08, f[1] + .02, f[2] + .34]), B = RP([f[0], f[1] - .0125, f[2]]), pts = [], rads = [];
    for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(add(add(mul(A, (1 - u) ** 2), mul(C, 2 * u * (1 - u))), mul(B, u * u))); rads.push(lerp(.03, .0125, u ** .8)); }
    pts.push(RP([f[0] - .006, f[1] - .0145, f[2] - .05]), RP([f[0] - .014, f[1] - .021, f[2] - .1]), RP([f[0] - .024, f[1] - .031, f[2] - .145])); rads.push(.0108, .0078, .0045);
    hero.twig(pts, rads, [], true);
  }
  const sit = at0(PF, PITCH0, 0);
  FOCUS = { d: mix3(pf.c, sit.p, .5), p: mix3(pf.c, headOf(sit), .6) };
  // the others on the near limb, across it, each looking its own way
  const near = (q) => hero.spots.filter((sp) => sp.r > .02 && sp.r < .075).reduce((b, sp) => (len(sub(sp.p, RP(q))) < len(sub(b.p, RP(q))) ? sp : b));
  const across = (sp, s) => { const d = sp.d, a = norm([d[2] * s, 0, -d[0] * s]); return yawOf(a); };
  const chosen = [near([1.5, .72, 3.0]), near([2.4, .9, 4.15]), near([3.1, 2.5, 7.7])];
  const land = (b) => { // flight keys that bring the bird in from behind, low on the left, under the words, to its twig
    const pr = hero.toRig(onFeet(b.F, b.yaw, PITCHL));
    return path([[b.land - 2.6, [pr[0] - 15, pr[1] - .5, pr[2] + 13]], [b.land - 1.9, [pr[0] - 8, pr[1] - .4, pr[2] + 6.5]], [b.land - 1.15, [pr[0] - 3, pr[1] - .3, pr[2] + 2.1]], [b.land - .6, [pr[0] - 1.1, pr[1] - .12, pr[2] + .6]]]);
  };
  FLOCK = [
    // the pair and the far one cross the valley just after the land comes up (on the build clock, then mapped to the story's)
    { keys: path([[3.4, [-15, 1.5, 14]], [4.7, [-5, 2.0, 15.5]], [5.9, [5, 2.6, 16.5]], [7.2, [15, 3.1, 16]]], TW), ph: .3, t0: TW(3.4), t1: TW(7.2) },
    { keys: path([[3.75, [-16, .8, 12.5]], [5.05, [-6, 1.3, 14]], [6.25, [4, 1.9, 15]], [7.55, [14.5, 2.4, 14.6]]], TW), ph: 2.1, t0: TW(3.75), t1: TW(7.55) },
    { keys: path([[3.9, [-42, 7, 60]], [6, [-8, 8.5, 66]], [8.1, [30, 9.5, 70]]], TW), ph: 4.0, t0: TW(3.9), t1: TW(8.1) },
    // as the picking ends, four come to the tree; the one at the fruit eats as evening falls, until the drawing goes out
    { pecker: true, land: 14.6, F: PF, yaw: pyaw, ph: 0, pecks: [18.25, 18.8, 19.1, 19.9, 20.5, 21.25, 21.6, 22.45, 23.1, 23.45], flicks: [19.4, 22.0], off: P + .06 },
    { land: 14.95, F: chosen[0].p, yaw: across(chosen[0], -1), ph: 1.7, hop: 18.5, turn: Math.PI, flicks: [20.0] },
    { land: 15.3, F: chosen[1].p, yaw: across(chosen[1], 1), ph: 3.1, off: 21.2 },
    { land: 15.65, F: chosen[2].p, yaw: across(chosen[2], -1), ph: 4.4, flicks: [20.7] },
  ];
  for (const b of FLOCK) if (b.F) {
    b.keys = land(b); b.t0 = b.keys[0].t; b.t1 = b.off ? b.off + 2.4 : 99;
    if (b.off && !b.pecker) b.offDir = norm(R3([1, .5, .7]));
    // where it looks: a glance this way, a glance that, held a while
    const Rb = rng(b.ph * 100 + 7), L = [{ t: 0, hy: 0, hp: 0, hr: 0 }];
    for (let k = b.land + .55; k < 40; k += .7 + Rb() * 1.1) L.push({ t: k, hy: (Rb() - .5) * 1.5, hp: (Rb() - .45) * .35, hr: (Rb() - .5) * .3 });
    b.looks = L;
  }
  { // the one at the fruit: eyes on it while it eats; as we come close it turns its head to look at us, then back to the fruit
    const LK = 16.3, b = FLOCK[3], L = b.looks.filter((l) => l.t < LK - .7);
    const cam = camAt(LK + .9), st = at0(PF, PITCH0, 0), hd = sub(cam.p, headOf(st)), M = rotOf(pyaw, PITCH0), dl = [dot(hd, [M[0], M[1], M[2]]), dot(hd, [M[4], M[5], M[6]]), dot(hd, [M[8], M[9], M[10]])];
    const hy = Math.atan2(dl[0], dl[2]) * .62, hp = -Math.atan2(dl[1], Math.hypot(dl[0], dl[2])) * .5;
    L.push({ t: LK - .7, hy: 0, hp: .12, hr: 0 }, { t: LK + .45, hy, hp, hr: .38 * Math.sign(hy), slow: .2 }, { t: LK + 1.2, hy: hy * .92, hp, hr: -.18 * Math.sign(hy), slow: .14 }, { t: LK + 1.8, hy: 0, hp: .2, hr: 0, slow: .16 });
    b.looks = L; b.offDir = norm(R3([-.4, .6, .9]));
  }
  // people in the village lane, once it is there
  const lane = (z0, z1, dx) => { const P = []; for (let z = z0; Math.sign(z1 - z0) * (z1 - z) > 0; z += Math.sign(z1 - z0) * 6) P.push([laneX(z) + dx, z]); P.push([laneX(z1) + dx, z1]); return P; };
  PEOPLE = [
    { ...personParts('woman', K.white, K.indigo, { head: true }), path: lane(-300, -380, -.8), t0: TW(9.4), sp: .9 },
    { ...personParts('man', K.white), path: lane(-372, -300, .9), t0: TW(9.6), sp: 1.0 },
    { ...personParts('kid', K.jade), path: lane(-330, -410, .3), t0: TW(9.8), sp: 2.2, run: true },
    { ...personParts('kidg', K.pink, K.crimson), path: lane(-326, -406, -.5), t0: TW(9.9), sp: 2.1, run: true },
    { ...personParts('man', K.navy), path: lane(-420, -350, -.6), t0: TW(9.5), sp: .85 },
    { ...personParts('woman', K.pink, K.crimson), path: lane(-262, -310, .6), t0: TW(9.2), sp: .8 },
  ];
  for (const pp of PEOPLE) pp.show = Math.max(pp.t0 - .4, TW(VT(pp.path[0][0], pp.path[0][1]) + .9));
}
const yawOf = (v) => Math.atan2(v[0], v[2]);

/* ---------- people ---------- */
function along(path, d) {
  for (let i = 0; i < path.length - 1; i++) { const a = path[i], b = path[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= L || i === path.length - 2) { const u = clamp(d / L); return { x: lerp(a[0], b[0], u), z: lerp(a[1], b[1], u), yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), end: d >= L && i === path.length - 2 }; } d -= L; }
}
function emitPerson(pp, t) {
  if (t < pp.show) return;
  const dist = Math.max(0, t + since(pp.t0) - pp.t0) * pp.sp, a = along(pp.path, dist), walking = t > pp.t0 && !a.end, x = a.x, z = a.z, yaw = a.yaw;
  const y = H(x, z) + .02, ph = dist * (pp.run ? 2.2 : 3.4), g = eback(seg(t, pp.show, pp.show + .4));
  const bob = walking ? Math.abs(Math.sin(ph)) * (pp.run ? .07 : .03) : 0;
  const M = mm(M4.T(x, y + bob, z), M4.Ry(yaw), M4.Rz(walking ? Math.sin(ph) * .03 : 0), M4.S(1, g, 1));
  emit(pp.body, M, walking ? Math.sin(ph) * .05 : .01 * Math.sin(t * 2));
  pp.legs.forEach((l, i) => { const sw = walking ? Math.sin(ph + i * Math.PI) * .45 : 0; emit(l, mm(M, M4.T(0, .55 * pp.s, 0), M4.Rx(sw), M4.T(0, -.55 * pp.s, 0))); });
}

/* ---------- fruit ---------- */
const farK = (c, cam) => Math.min(2.3, Math.max(1, (len(sub(c, cam.p)) / 16) ** .7));
const fruitM = (c, spin, s, tilt = 0) => mm(M4.T(...c), M4.Ry(spin), M4.Rz(tilt), M4.S(s));
/** The fruit the magpie eats: it swings a little from each peck, swells at the last, and is gone at the POP. */
function popAt(t) {
  const f = KEEP[1], pk = FLOCK[3].pecks;
  let sw = 0; for (const c of pk) if (t > c) { const a = t - c; sw += Math.exp(-a * 3.2) * Math.sin(a * 11) * .32; }
  for (const c of APK) if (AMB > c) { const a = AMB - c; sw += Math.exp(-a * 3.2) * Math.sin(a * 11) * .32; }
  // alone at the last, it trembles, more and more, as if something were about to burst out of it
  const tr = sm(seg(t, P - 1.0, P)) ** 2, jit = [Math.sin(t * 71) + Math.sin(t * 43.7), Math.sin(t * 59.3 + 1) + Math.sin(t * 37.1), Math.sin(t * 66.1 + 2)];
  const c = add(add(f.c, add(mul(RIG.Rt, -.07 * sw), [0, .07 * (1 - Math.cos(sw)), 0])), mul(jit, f.r * .035 * tr));
  const r = f.r * (1 + pk.reduce((a, c) => a + .05 * bump(t, c + .04, .06), 0) + APK.reduce((a, c) => a + .05 * bump(AMB, c + .04, .06), 0) + .12 * eio(seg(t, P - 1.1, P - .2)));
  // and in the last moment it draws in its breath: a little squat, a little wide
  const k = sm(seg(t, P - .26, P - .03)), sq = [1 + .07 * k, 1 - .11 * k];
  return { c, r, tilt: sw * .7, sq };
}
function emitFruit(t, cam) {
  for (const f of KEEP) {
    const g = eback(seg(t, f.bloom, f.bloom + .5)); if (g <= 0) continue;
    const glow = .75 * sm(seg(t, 13.9, 15.4)) * (1 - sm(seg(t, 19.6, 20.8)));
    if (f === KEEP[1]) { if (t >= P) continue; const q = popAt(t), s = q.r * g; emit(f.part, mm(M4.T(...q.c), mm(M4.Rz(q.tilt), mm(M4.Ry(f.spin), M4.S(s * q.sq[0], s * q.sq[1], s * q.sq[0])))), 0, Math.max(glow, .25 + .55 * sm(seg(t, VAN0, P)))); continue; }
    emit(f.part, fruitM(f.c, f.spin, f.r * g), 0, glow);
  }
  // the picking: each fruit shivers, lets go, and drops in an arc into the basket
  for (const f of PICKED) {
    const g = eback(seg(t, f.bloom, f.bloom + .5)); if (g <= 0) continue;
    let c = f.c, tilt = 0, spin = f.spin, s = f.r * g;
    const ft = fruitT(f, t);
    if (ft < f.pick) tilt = .14 * Math.sin(t * 42) * bump(t, f.pick - .14, .1);
    else if (ft < f.land) {
      const a = ft - f.pick; c = add(add(f.c, mul(f.v0, a)), [0, -.5 * FG * a * a, 0]);
      tilt = f.tw * Math.sin(Math.PI * a / f.fly); spin += f.sv * a;
    } else {
      const a = ft - f.land; c = add(f.slot, [0, .03 * Math.exp(-a * 9) * Math.abs(Math.sin(a * 15)), 0]); spin += f.sv * f.fly;
      s *= 1 + .1 * bump(a, .03, .04) * (a < .03 ? -1 : 1);
    }
    emit(f.part, fruitM(c, spin, s, tilt));
  }
  for (const f of LANE) {
    const g = eback(seg(t, f.bloom, f.bloom + .55)); if (g <= 0) continue;
    emit(f.part, mm(M4.T(...f.c), M4.Ry(f.spin), M4.S(.11 * g * farK(f.c, cam))));
  }
}

/* ---------- leaves on the wind ---------- */
function emitDrift(t, cam) {
  const amt = sm(seg(t, TW(13.2), TW(15.2))) * (1 - seg(t, VAN0, VAN0 + 2));
  if (amt <= 0) return;
  const n = 70, box = 20, wind = [.55, -.62, .18], T = t; t = AMB;
  for (let i = 0; i < n; i++) {
    const h1 = hash1(i + 500), h2 = hash1(i * 7.1 + 503), h3 = hash1(i * 13.7 + 509), h4 = hash1(i * 3.3 + 1);
    const q = [h1 * box + wind[0] * t + Math.sin(t * 1.1 + i) * .5, h2 * box + wind[1] * t + Math.sin(t * .8 + i * 1.7) * .3, h3 * box + wind[2] * t + Math.cos(t * .9 + i) * .5];
    const rel = q.map((v, k) => { const w = ((v - cam.p[k] + box / 2) % box + box) % box; return w - box / 2; });
    const edge = 1 - Math.max(...rel.map((v) => (Math.abs(v) / (box / 2)) ** 4)), near = smoothK(len(rel), 1.2, 2.4);
    const s = .1 * (.7 + .6 * h4) * amt * edge * near; if (s <= .002 || dot(rel, cam.f) < 0) continue;
    emit(LEAVES[i % 3], mm(M4.T(...add(cam.p, rel)), M4.Ry(t * (.7 + h1 * 1.4) + i), M4.Rx(t * (1 + h2 * 1.5) + i * 2), M4.S(s)));
  }
  t = T;
}
const smoothK = (x, a, b) => sm(clamp((x - a) / (b - a)));
/** A bird's own clock: in the air it flies on through a wait, to its twig, and there waits for the story to catch up. */
function birdT(b, t) {
  if (!b.F) return t + since(b.t0);
  if (b.off && t >= b.off) return t + since(b.off);
  const s = b.land + .6; return t < s ? Math.min(t + since(b.t0), s) : t;
}
/** A picked fruit's: once it lets go, it lands, wait or no wait. */
const fruitT = (f, t) => (t >= f.pick ? t + since(f.pick) : t);
function buildDynamic(t, cam) {
  dn = 0;
  for (const b of FLOCK) { const bt = birdT(b, t); if (bt >= b.t0 && bt <= b.t1) emitBird(birdAt(b, bt)); }
  for (const pp of PEOPLE) emitPerson(pp, t);
  emitFruit(t, cam);
  emitDrift(t, cam);
  return dn;
}
