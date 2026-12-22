// birds.js: the magpie. A smooth body and head; wings with three joints and separate feathers; a fanned tail;
// all posed each frame: a quick downstroke and a folding upstroke, the glide, the braking landing, the perch.
const BS = 1.35;
const MAGPIE = (() => {
  const loft = (rings, S, paint) => {
    const m = new Mesh();
    rings.forEach(([z, cy, rx, ry]) => { for (let k = 0; k < S; k++) { const a = (k / S) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), [c, t] = paint(z, sa); m.p([ca * rx, cy + sa * ry, z], c, t); } });
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < S; k++) { const a = i * S + k, b = i * S + ((k + 1) % S); m.quad(a, b, b + S, a + S); }
    for (const i of [0, rings.length - 1]) { const [z, cy] = rings[i], [c, t] = paint(z, 0), e = m.p([0, cy, z + (i ? .003 : -.003)], c, t); for (let k = 0; k < S; k++) m.tri(i * S + k, i * S + ((k + 1) % S), e); }
    smooth(m);
    return partFrom(m);
  };
  // white belly and flanks between a black breast and a black vent
  const body = loft([
    [-.128, .014, .009, .008], [-.115, .014, .02, .016], [-.095, .013, .031, .027], [-.065, .011, .042, .041], [-.03, .009, .049, .05],
    [.005, .01, .051, .053], [.04, .015, .048, .05], [.07, .024, .04, .042], [.095, .035, .031, .032], [.118, .045, .025, .026],
  ], 14, (z, sa) => (sa < (z > .03 ? -.35 : z < -.07 ? -.2 : .3) && z > -.088 && z < .05 ? [K.bw, MT.bw] : [K.bk, MT.bk]));
  // a round crown, a steep brow, then a short stout bill, a touch hooked
  const head = loft([
    [-.032, -.002, .02, .022], [-.018, .002, .027, .028], [-.002, .006, .031, .031], [.016, .009, .031, .03], [.031, .009, .027, .026],
    [.043, .006, .0195, .0175], [.051, .003, .0125, .0108], [.064, .001, .0095, .0082], [.078, -.0015, .0066, .0056], [.092, -.0036, .0036, .003], [.102, -.0056, .0012, .001],
  ], 12, () => [K.bk, MT.bk]);
  return { body, head };
})();
const NECK = [0, .046, .108];

/* ---------- feathers, written straight into the frame ---------- */
const FS_ = [0, .3, .62, .86, 1], FWL = [.45, 1, 1, .72, 0], FWT = [.35, 1, 1, .7, .05];
/** One feather: a shaft from A along dir in the plane with normal nrm; a narrow leading vane, a broad trailing one. */
function feather(em, A, dir, nrm, L, wl, wt, lift, rootCol, rootMat, tipCol, tipMat, split = 0, bend = .08) {
  const side = norm(cross(nrm, dir)), C = [], Le = [], Tr = [];
  for (let j = 0; j < 5; j++) {
    const s = FS_[j], c = add(add(A, mul(dir, L * s)), mul(nrm, lift - L * bend * s * s));
    C.push(c); Le.push(sub(c, mul(side, wl * FWL[j]))); Tr.push(add(c, mul(side, wt * FWT[j])));
  }
  for (let j = 0; j < 4; j++) {
    em(C[j], C[j + 1], Le[j + 1], tipCol, tipMat); em(C[j], Le[j + 1], Le[j], tipCol, tipMat);
    const root = FS_[j + 1] <= split, col = root ? rootCol : tipCol, mat = root ? rootMat : tipMat;
    em(C[j], Tr[j], Tr[j + 1], col, mat); em(C[j], Tr[j + 1], C[j + 1], col, mat);
  }
}
const PRIM = [.083, .09, .098, .106, .114, .12, .122, .116, .102];
const FOLDED = norm([.16, .06, -1]);
/** A wing for side sd (1 right, -1 left): w = { el, l1, l2, F, spread }. */
function wing(M, sd, w) {
  const X = (q) => (sd > 0 ? q : [-q[0], q[1], q[2]]);
  const em = (a, b, c, col, mat) => emitTri(M, X(a), X(b), X(c), col, mat);
  const F = clamp(w.F), h = lerp(.12, 1.0, F), a2 = h + lerp(-.14, -2.6, F), a3 = a2 + lerp(.3, 3.0, F);
  const e1 = w.el, e2 = w.el + w.l1, e3 = w.el + w.l2;
  const D = (a, e) => [Math.cos(a) * Math.cos(e), Math.cos(a) * Math.sin(e), -Math.sin(a)], Nn = (e) => [-Math.sin(e), Math.cos(e), 0];
  const S0 = [.03, .04, .045], E = add(S0, mul(D(h, e1), .056)), Wr = add(E, mul(D(a2, e2), .07)), Tp = add(Wr, mul(D(a3, e3), .06));
  const n1 = Nn(e1), n2 = Nn(e2), n3 = Nn(e3), hd = D(a3, e3), fd = D(a2, e2), b2 = norm(cross(n2, fd)), b3 = norm(cross(n3, hd)), b1 = norm(cross(n1, D(h, e1)));
  const fold = (d) => norm(mix3(d, FOLDED, F ** .7));
  // primaries: white inner vanes with black tips, fanned open in flight, stacked along the back when folded
  const pd = [];
  for (let i = 0; i < 9; i++) {
    const u = i / 8, A = mix3(Wr, Tp, .1 + .9 * u), fan = lerp(lerp(1.12, .05, u ** .85) * w.spread, lerp(.08, 0, u), F);
    const dir = norm(add(mul(hd, Math.cos(fan)), mul(b3, Math.sin(fan)))); pd.push(dir);
    feather(em, A, dir, n3, PRIM[i], .0075, .019, -.0012 * i, F > .6 ? K.bk : K.bw, F > .6 ? MT.bk : MT.bw, K.bk, MT.bk, .7, .07);
  }
  // secondaries, glossy black, along the forearm
  const sdr = [];
  for (let j = 0; j < 9; j++) {
    const u = (j + .5) / 9, A = mix3(E, Wr, u), be = lerp(0, .32, u);
    const dir = fold(norm(add(mul(b2, Math.cos(be)), mul(fd, Math.sin(be))))); sdr.push(dir);
    feather(em, A, dir, n2, lerp(.082, .09, u), .007, .019, .0009 * j - .004, K.bk, MT.bk, K.bk, MT.bk, 0, .06);
  }
  // tertials by the body
  const td = fold(b1);
  for (let k = 0; k < 3; k++) feather(em, mix3(S0, E, .3 + .25 * k), td, n1, .07, .007, .017, .002, K.bk, MT.bk, K.bk, MT.bk, 0, .05);
  // coverts over the feather roots, white at the shoulder (the scapulars), and a rounded leading edge
  const LE = [S0, mix3(S0, E, .5), E, mix3(E, Wr, .5), Wr, mix3(Wr, Tp, .5), Tp];
  const dirs = [td, td, sdr[0], sdr[4], pd[0], pd[4], pd[8]], ns = [n1, n1, n2, n2, n3, n3, n3], dep = [.05, .054, .054, .05, .042, .034, .02];
  const TE = LE.map((q, k) => add(add(q, mul(dirs[k], dep[k])), mul(ns[k], .003))), LB = LE.map((q, k) => add(add(q, mul(dirs[k], dep[k] * .4)), mul(ns[k], -.006)));
  for (let k = 0; k < 6; k++) {
    const white = k < 2, c = white ? K.bw : K.bk, mt = white ? MT.bw : MT.bk;
    em(LE[k], LE[k + 1], TE[k + 1], c, mt); em(LE[k], TE[k + 1], TE[k], c, mt);
    em(LE[k], LB[k + 1], LE[k + 1], K.bk, MT.bk); em(LE[k], LB[k], LB[k + 1], K.bk, MT.bk);
  }
}
/** The tail: ten graduated feathers, iridescent; spread fans them, pitch lifts them. */
function tailFan(M, spread, pitch) {
  // folded, the feathers lie in a shallow V (a keel), so the tail still has body seen from the side
  const em = (a, b, c, col, mat) => emitTri(M, a, b, c, col, mat), cp = Math.cos(pitch), spn = Math.sin(pitch), keel = .55 * (1 - clamp(spread / .9));
  for (let j = 0; j < 10; j++) {
    const s = (j - 4.5) / 4.5, a = Math.abs(j - 4.5), th = s * spread * .5, L = .228 - (a - .5) * .024, rl = s * keel;
    const d0 = [Math.sin(th), 0, -Math.cos(th)], dir = [d0[0], -d0[2] * spn, d0[2] * cp];
    const n0 = [Math.sin(rl), Math.cos(rl), 0], nrm = [n0[0], n0[1] * cp, n0[1] * spn];
    feather(em, [s * .009, .016 - a * .0035 * (keel + .3), -.118], dir, nrm, L, .0105, .0105, 0, K.tail, MT.bk, K.tail, MT.bk, 0, .07);
  }
}
function emitLimb(M, a, b, ra, rb, col, mat) {
  const d = norm(sub(b, a)), t1 = perp(d), t2 = cross(d, t1), R = [];
  for (let k = 0; k < 6; k++) { const an = (k / 6) * Math.PI * 2; R.push(add(mul(t1, Math.cos(an)), mul(t2, Math.sin(an)))); }
  for (let k = 0; k < 6; k++) { const r0 = R[k], r1 = R[(k + 1) % 6], A0 = add(a, mul(r0, ra)), A1 = add(a, mul(r1, ra)), B0 = add(b, mul(r0, rb)), B1 = add(b, mul(r1, rb)); emitTri(M, A0, A1, B1, col, mat, r0, r1, r1); emitTri(M, A0, B1, B0, col, mat, r0, r1, r0); }
}
function legs(M, out) {
  for (const s of [-1, 1]) {
    const hip = [s * .014, -.026, .012], foot = mix3([s * .012, -.03, -.065], [s * .017, -.085, .02], out);
    emitLimb(M, hip, foot, .0055, .0035, K.bk, MT.bk);
    if (out > .4) for (const [dx, dz] of [[-.01, .028], [0, .032], [.01, .028], [0, -.022]]) emitLimb(M, foot, add(foot, [s * dx, -.004, dz * out]), .003, .0015, K.bk, MT.bk);
  }
}

/* ---------- motion ---------- */
const flapEl = (phi) => { const d = .42, f = phi - Math.floor(phi); return f < d ? lerp(.98, -.6, eio(f / d)) : lerp(-.6, .98, eio((f - d) / (1 - d))); };
function flapPose(phi, amp) {
  const ev = (q) => .19 + (flapEl(q) - .19) * amp, el = ev(phi), f = phi - Math.floor(phi);
  const F = .55 * bump(f, .72, .15) * amp;
  return { el, l1: ev(phi - .035) - el, l2: ev(phi - .075) - el, F, spread: 1 - .4 * F };
}
const GLIDE = { el: .14, l1: .03, l2: .1, F: .05, spread: .92 };
const PERCH = { el: -1.2, l1: 0, l2: 0, F: 1, spread: 0 };
const mixPose = (a, b, u) => ({ el: lerp(a.el, b.el, u), l1: lerp(a.l1, b.l1, u), l2: lerp(a.l2, b.l2, u), F: lerp(a.F, b.F, u), spread: lerp(a.spread, b.spread, u) });

/* ---------- the perched bird: its feet hold the twig, and everything else moves about them ---------- */
const FOOT = [0, -.085, .02], HIPL = [.014, -.026, .012], BEAK = [0, -.0056, .102], EYE = [.0298, .0135, .021];
const PITCH0 = .2, PITCHL = .34; // at rest; the moment it lands
const rotOf = (yaw, pitch, roll = 0) => mm(M4.Ry(yaw), M4.Rx(-pitch), M4.Rz(roll));
const xv = (M, v) => [M[0] * v[0] + M[4] * v[1] + M[8] * v[2], M[1] * v[0] + M[5] * v[1] + M[9] * v[2], M[2] * v[0] + M[6] * v[1] + M[10] * v[2]];
/** The body's middle, for a bird whose feet grip F. */
const onFeet = (F, yaw, pitch) => sub(F, mul(xv(rotOf(yaw, pitch), FOOT), BS));
const headM = (st) => mm(M4.T(...st.p), rotOf(st.yaw, st.pitch, st.roll), M4.S(BS), M4.T(...NECK), M4.Ry(st.hy), M4.Rx(st.hp), M4.Rz(st.hr || 0));
const beakOf = (st) => xf(headM(st), BEAK);
const headOf = (st) => xf(headM(st), [0, .006, .004]);
const wrapA = (a) => (a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a);
/** Where it is looking: quick turns of the head, held, as a bird does; some held looks are set (b.looks). */
function headAt(b, t) {
  const L = b.looks; let i = 0; while (i + 1 < L.length && L[i + 1].t <= t) i++;
  const a = L[Math.max(i - 1, 0)], c = L[i], u = eio(seg(t, c.t, c.t + (c.slow || .11)));
  return [lerp(a.hy, c.hy, u), lerp(a.hp, c.hp, u), lerp(a.hr, c.hr, u)];
}
/** While the story waits a bird still looks about: a turn of the head every second or so, held. */
function idleLook(b, A) {
  const per = .95 + hash1(b.ph * 31) * .6, x = A / per + b.ph * 1.37, k = Math.floor(x), u = eio(clamp(((x - k) * per) / .12));
  const h = (n, s) => hash1(n * 17.3 + s * 5.1 + b.ph * 3.7) - .5, at = (n) => [h(n, 1) * 1.5, h(n, 2) * .35 + .03, h(n, 3) * .3];
  const a = at(k - 1), c = at(k);
  return [lerp(a[0], c[0], u), lerp(a[1], c[1], u), lerp(a[2], c[2], u)];
}
function perched(b, t) {
  const st = { p: null, yaw: b.yaw, pitch: PITCH0, roll: 0, w: null, ts: .06, tp: -.08, legs: 1, hy: 0, hp: 0, hr: 0, foot: null };
  const a = t - b.land;
  let F = b.F, dip = .016 * bump(a, .1, .12);
  if (b.hop) { const h = Math.sin(Math.PI * clamp((t - b.hop + .14) / .28)); F = add(F, [0, .085 * h, 0]); st.yaw = b.yaw + b.turn * eio(seg(t, b.hop - .12, b.hop + .12)); }
  if (b.off) dip += .02 * sm(seg(t, b.off - .3, b.off));
  const pk = Math.max(b.pecks ? Math.max(0, ...b.pecks.map((c) => bump(t, c, .075))) : 0, b.pecker ? Math.max(0, ...APK.map((c) => bump(AMB, c, .075))) : 0);
  let [hy, hp, hr] = headAt(b, t);
  if (HW > 0) { const q = idleLook(b, AMB), w = HW * (b.pecker ? .45 : 1); hy = lerp(hy, q[0], w); hp = lerp(hp, q[1], w); hr = lerp(hr, q[2], w); }
  st.pitch = PITCH0 + (PITCHL - PITCH0) * (1 - sm(seg(a, 0, .45))) - .5 * pk - (b.off ? .12 * sm(seg(t, b.off - .3, b.off)) : 0);
  st.p = add(onFeet(F, st.yaw, st.pitch), [0, -dip, 0]); st.foot = F;
  st.hy = hy * (1 - pk); st.hp = hp * (1 - pk) + .95 * pk; st.hr = hr * (1 - pk);
  const settle = sm(seg(a, 0, .5));
  st.w = mixPose(flapPose(t * 6.5 + b.ph, 1.05), PERCH, settle); st.w.F = lerp(st.w.F, 1, settle);
  if (b.hop) st.w = mixPose(st.w, GLIDE, bump(t, b.hop, .09) * .7);
  // the tail: it flicks up as it lands, and now and then after, the way a magpie's does
  const flick = Math.max(bump(a, .32, .07), b.flicks ? Math.max(0, ...b.flicks.map((c) => bump(t, c, .06))) : 0, HW * bump((AMB + b.ph * 1.9) % 4.3, 2.1, .06));
  st.tp = lerp(-.22, -.12, sm(seg(a, 0, .3))) + .42 * flick; st.ts = lerp(.7, .2, settle) + .2 * flick;
  return st;
}

/** Where a bird is in flight: a smooth curve through its keys (time, place), carried on past either end; a lazy rise and fall on top. */
function flightPos(b, t) {
  const Kk = b.keys, n = Kk.length;
  let p;
  if (t <= Kk[0].t) p = add(Kk[0].q, mul(sub(Kk[1].q, Kk[0].q), (t - Kk[0].t) / (Kk[1].t - Kk[0].t)));
  else if (t >= Kk[n - 1].t) p = add(Kk[n - 1].q, mul(sub(Kk[n - 1].q, Kk[n - 2].q), (t - Kk[n - 1].t) / (Kk[n - 1].t - Kk[n - 2].t)));
  else {
    let i = 0; while (t > Kk[i + 1].t) i++;
    const A = Kk[i], B = Kk[i + 1], dt = B.t - A.t, u = (t - A.t) / dt;
    const tan = (j) => { const a = Kk[Math.max(j - 1, 0)], c = Kk[Math.min(j + 1, n - 1)]; return mul(sub(c.q, a.q), dt / (c.t - a.t)); };
    const h00 = 2 * u ** 3 - 3 * u * u + 1, h10 = u ** 3 - 2 * u * u + u, h01 = -2 * u ** 3 + 3 * u * u, h11 = u ** 3 - u * u;
    p = add(add(mul(A.q, h00), mul(tan(i), h10)), add(mul(B.q, h01), mul(tan(i + 1), h11)));
  }
  const k = b.F ? 1 - sm(seg(t, b.land - 2.4, b.land - 1.3)) : 1;
  return add(p, [0, .12 * Math.sin(t * 1.3 + b.ph) * k, 0]);
}
const LANDT = 1.0;
/** The last second before it lands: one smooth curve from its flight onto its feet, slowing, rising a little, braking. */
function landPos(b, t) {
  const T0 = b.land - LANDT, u = clamp((t - T0) / LANDT), p0 = flightPos(b, T0), v0 = mul(sub(flightPos(b, T0 + .01), flightPos(b, T0 - .01)), 1 / .02);
  const end = onFeet(b.F, b.yaw, PITCHL), hd = norm([end[0] - p0[0], 0, end[2] - p0[2]]);
  const m0 = mul(v0, LANDT), m1 = add(mul(hd, .3), [0, .16, 0]);
  const h00 = 2 * u ** 3 - 3 * u * u + 1, h10 = u ** 3 - 2 * u * u + u, h01 = -2 * u ** 3 + 3 * u * u, h11 = u ** 3 - u * u;
  return add(add(mul(p0, h00), mul(m0, h10)), add(mul(end, h01), mul(m1, h11)));
}
function birdAt(b, t) {
  const st = { p: null, yaw: 0, pitch: 0, roll: 0, w: null, ts: .08, tp: 0, legs: 0, hy: 0, hp: 0, hr: 0 };
  const T1 = b.land ?? 1e9, T0 = T1 - LANDT, hz = 3.3;
  const phi = t * hz + b.ph * .37, amp = .7 + .3 * sm(clamp(.5 + .9 * Math.sin(t * .9 + b.ph)));
  const g = sm(clamp(Math.sin(t * .55 + b.ph * 1.7) * 1.8 - .5)) * .9;
  const fly = () => mixPose(flapPose(phi, amp), GLIDE, g);
  if (b.off && t >= b.off) {
    // away: a spring off the twig, a few deep beats, out of the picture
    const s0 = perched(b, b.off), a = t - b.off, dir = b.offDir, hd = norm([dir[0], 0, dir[2]]);
    const v0 = add(mul(hd, .9), [0, 1.3, 0]), acc = add(mul(dir, 3.2), [0, .2, 0]);
    st.p = add(s0.p, add(mul(v0, a), mul(acc, .5 * a * a)));
    const v = add(v0, mul(acc, a)), fp = Math.atan2(v[1], Math.hypot(v[0], v[2])) * .6;
    st.yaw = s0.yaw + wrapA(yawOf(dir) - s0.yaw) * sm(seg(a, 0, .4)); st.pitch = lerp(s0.pitch, fp, sm(seg(a, 0, .18)));
    st.w = mixPose(PERCH, flapPose(t * 4.6 + b.ph, 1), sm(seg(a, 0, .1))); st.ts = lerp(.2, .4, sm(seg(a, 0, .2))); st.tp = -.1 * sm(seg(a, 0, .2));
    st.legs = 1 - sm(seg(a, .05, .35)); st.hy = s0.hy * (1 - sm(seg(a, 0, .15)));
    return st;
  }
  if (t >= T1) return perched(b, t);
  if (t < T0) {
    const p0 = flightPos(b, t), bob = -.012 * Math.cos(2 * Math.PI * (phi - .2)) * amp * (1 - g) * BS;
    st.p = add(p0, [0, bob, 0]);
    const v = sub(flightPos(b, t + .03), flightPos(b, t - .03)), v2 = sub(flightPos(b, t + .15), flightPos(b, t + .09)), v1 = sub(flightPos(b, t - .09), flightPos(b, t - .15));
    st.yaw = yawOf(v); st.pitch = Math.atan2(v[1], Math.hypot(v[0], v[2])) * .7 - .05 * Math.sin(2 * Math.PI * phi) * (1 - g);
    st.roll = clamp(-wrapA(yawOf(v2) - yawOf(v1)) * 2.2, -.6, .6);
    st.w = fly(); st.ts = .1 + .25 * g; st.tp = .04 * Math.sin(2 * Math.PI * (phi - .3));
    return st;
  }
  // landing
  const u = (t - T0) / LANDT, flare = sm(seg(u, .45, .9)), last = sm(seg(u, .86, 1));
  st.p = landPos(b, t);
  const v = sub(landPos(b, Math.min(t + .02, T1)), landPos(b, Math.min(t, T1 - .02))), hv = Math.hypot(v[0], v[2]);
  const yv = hv > 1e-5 ? yawOf(v) : b.yaw;
  st.yaw = yv + wrapA(b.yaw - yv) * flare;
  st.pitch = lerp(lerp(Math.atan2(v[1], hv) * .7, .5, flare), PITCHL, last);
  st.roll = clamp(-wrapA(b.yaw - yv) * .25 * bump(u, .45, .2), -.3, .3);
  const brake = flapPose(t * 6.5 + b.ph, 1.05); brake.el += .2;
  st.w = mixPose(fly(), brake, flare); st.ts = lerp(.15, .7, flare); st.tp = lerp(0, -.22, flare); st.legs = sm(seg(u, .5, .88));
  return st;
}
function emitBird(st) {
  const M = mm(M4.T(...st.p), rotOf(st.yaw, st.pitch, st.roll), M4.S(BS)), Mh = mm(M, M4.T(...NECK), M4.Ry(st.hy), M4.Rx(st.hp), M4.Rz(st.hr || 0));
  emit(MAGPIE.body, M);
  emit(MAGPIE.head, Mh);
  // the eyes: a dark bead with a point of light in it
  for (const sd of [-1, 1]) {
    const e = [EYE[0] * sd, EYE[1], EYE[2]], n = [sd, 0, 0], r = .006, q = .0023;
    const ring = (rr, dy, dz, c, mt, k) => { const o = add(e, [sd * (c[0] > .9 ? .0014 : .0006), dy, dz]); for (let i = 0; i < k; i++) { const a0 = (i / k) * 6.283, a1 = ((i + 1) / k) * 6.283, P0 = add(o, [0, Math.sin(a0) * rr, Math.cos(a0) * rr]), P1 = add(o, [0, Math.sin(a1) * rr, Math.cos(a1) * rr]); emitTri(Mh, o, P0, P1, c, mt, n, n, n); emitTri(Mh, o, P1, P0, c, mt, n, n, n); } };
    ring(r, 0, 0, K.eye || [.04, .035, .05], MT.paint, 10);
    ring(q, .0018, .0012, [1, 1, 1], MT.paint, 6); // (drawn after, so it sits on the bead)
  }
  wing(M, 1, st.w); wing(M, -1, st.w);
  tailFan(M, st.ts, st.tp);
  if (st.foot) footHold(M, st); else legs(M, st.legs);
}
/** Legs from the hips down to feet that hold the twig, wherever the body leans. */
function footHold(M, st) {
  const I = M4.I(), fw = [Math.sin(st.yaw), 0, Math.cos(st.yaw)], rt = [Math.cos(st.yaw), 0, -Math.sin(st.yaw)];
  for (const s of [-1, 1]) {
    const hip = xf(M, [HIPL[0] * s, HIPL[1], HIPL[2]]), foot = add(st.foot, mul(rt, s * .017 * BS)), knee = add(mix3(hip, foot, .45), mul(fw, -.012 * BS));
    emitLimb(I, hip, knee, .0075 * BS, .0055 * BS, K.bk, MT.bk); emitLimb(I, knee, foot, .0048 * BS, .0036 * BS, K.bk, MT.bk);
    // three toes forward round the twig, one back
    for (const [dx, dz] of [[-.008, .024], [0, .027], [.008, .024], [0, -.019]]) {
      const k1 = add(foot, add(mul(rt, s * dx * BS * .7), add(mul(fw, dz * BS * .6), [0, -.002 * BS, 0]))), k2 = add(foot, add(mul(rt, s * dx * BS), add(mul(fw, dz * BS * .85), [0, -.011 * BS, 0])));
      emitLimb(I, foot, k1, .0032 * BS, .0026 * BS, K.bk, MT.bk); emitLimb(I, k1, k2, .0026 * BS, .0012 * BS, K.bk, MT.bk);
    }
  }
}
