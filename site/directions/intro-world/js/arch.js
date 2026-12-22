// arch.js: Korean building, in local coordinates (set m.X to place it): tile roofs hipped or hip-and-gable, with lifted
// corners, white-plastered ridges and painted brackets on the palace; halls on stone bases; thatch; walls, gates, jars.

/** While a building rises, its roof is dropped on a moment after: switch the build stamp, and give back the old one. */
const roofB = (m, dt = .3) => { const b0 = m.B; if (b0[0] >= 100 && b0[0] < 200) m.B = [b0[0] + 100 + dt, b0[1]]; return b0; };
/** A tile roof along x, eaves at y0: corners lifted, the surface sagging; o.gable makes it hip-and-gable. */
function roofK(m, w, d, y0, h, ov, lift, o = {}) {
  const col = o.col || K.roof, under = o.under || K.timber, rc = o.ridge || K.ridge, gable = !!o.gable;
  const A = w / 2 + ov, B = d / 2 + ov, Rr = Math.max(A - B, A * .3), L = 8, Kn = 10, sg = gable ? .5 : 1, Lg = Math.round(sg * L);
  const yAt = (s, c) => y0 + h * s ** 1.5 + lift * (1 - s) ** 2.2 * c - h * .05 * (1 - s) * (1 - c);
  const axAt = (s) => Rr + (A - Rr) * (1 - Math.min(s, sg));
  const per = 4 * A + 4 * B, tl = per / Math.max(8, Math.round(per / .42)) / .42, U = [0, 2 * A, 2 * A + 2 * B, 4 * A + 2 * B].map((v) => v * tl), EL = [2 * A * tl, 2 * B * tl];
  const rings = [];
  for (let l = 0; l <= Lg; l++) {
    const s = l / L, ax = axAt(s), bz = B * (1 - s), ring = [];
    const edges = [[[-ax, bz], [ax, bz]], [[ax, bz], [ax, -bz]], [[ax, -bz], [-ax, -bz]], [[-ax, -bz], [-ax, bz]]];
    edges.forEach(([[x0, z0], [x1, z1]], ei) => { for (let k = 0; k <= Kn; k++) {
      if (k === Kn && ei < 3) continue;
      const e = k / Kn, c = Math.abs(e * 2 - 1) ** 3, x = lerp(x0, x1, e), z = lerp(z0, z1, e);
      ring.push([x, yAt(s, c), z, U[ei] + e * EL[ei % 2]]);
    } });
    rings.push(ring);
  }
  const N = rings[0].length, base = m.n;
  rings.forEach((ring, l) => { for (const [x, y, z, u] of ring) m.p([x, y, z], col, MT.roof, u, l / L); });
  for (let l = 0; l < Lg; l++) for (let k = 0; k < N - 1; k++) { const a = base + l * N + k, b = a + 1; m.quad(a, b, b + N, a + N); }
  const yR = y0 + h, axG = axAt(sg), bzG = B * (1 - sg);
  if (gable) { // the long slopes run on to the ridge; the ends close in painted gables
    for (const sz of [1, -1]) {
      const b0 = m.n, cols = Kn + 1, rows = L - Lg + 1;
      for (let l = Lg; l <= L; l++) { const s = l / L; for (let k = 0; k <= Kn; k++) { const x = lerp(-axG, axG, k / Kn), u = sz > 0 ? (k / Kn) * EL[0] : U[2] + (1 - k / Kn) * EL[0]; m.p([x, yAt(s, 1), sz * B * (1 - s)], col, MT.roof, u, s); } }
      for (let r = 0; r < rows - 1; r++) for (let k = 0; k < cols - 1; k++) { const a = b0 + r * cols + k; m.quad(a, a + 1, a + cols + 1, a + cols); }
    }
    for (const sx of [1, -1]) { const x = sx * axG * .985; m.T3([x, yAt(sg, 1), bzG], [x, yAt(sg, 1), -bzG], [x, yR, 0], o.gableCol || K.wood, MT.paint); }
  }
  // the eaves' edge and the painted soffit beneath
  const th = Math.max(.2, h * .09), b2 = m.n;
  for (const [x, y, z] of rings[0]) m.p([x, y - th, z], under, MT.paint);
  for (let k = 0; k < N - 1; k++) { const a = base + k, b = a + 1; m.quad(a, b, b2 + k + 1, b2 + k); }
  const b3 = m.n;
  for (const [x, , z] of rings[0]) m.p([Math.sign(x) * Math.min(Math.abs(x), w / 2), y0 - th * 1.5, Math.sign(z) * Math.min(Math.abs(z), d / 2)], under, MT.paint);
  for (let k = 0; k < N - 1; k++) { const a = b2 + k, b = a + 1; m.quad(a, b, b3 + k + 1, b3 + k); }
  // ridge, hips and the ridge's upturned ends
  const rw = Math.max(.13, h * .075), ax = gable ? axG : Rr;
  limb(m, [-ax - .3, yR + rw * .6, 0], [ax + .3, yR + rw * .6, 0], rw, rw, rc, MT.paint, 6);
  for (const sx of [1, -1]) limb(m, [sx * (ax + .3), yR + rw * .6, 0], [sx * (ax + .3 + h * .14), yR + h * .16, 0], rw, rw * .5, rc, MT.paint, 5);
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const top = gable ? [sx * axG, yAt(sg, 1), sz * bzG] : [sx * Rr, yR, 0], c0 = [sx * A, yAt(0, 1) + rw * .3, sz * B];
    limb(m, c0, add(top, [0, rw * .4, 0]), rw * .62, rw * .62, rc, MT.paint, 5);
    if (o.figures) for (let k = 1; k <= 3; k++) blob(m, add(mix3(c0, top, .1 + k * .07), [0, rw * 1.1, 0]), rw * .4, rw * .55, rw * .4, K.dark, MT.paint);
  }
  if (o.brackets) for (const sz of [1, -1]) for (let x = -w / 2 + .3; x <= w / 2 - .2; x += .62) { // the painted bracket sets under the eaves
    box(m, x, y0 - th * 1.5 - .34, sz * (d / 2), .3, .3, .55, Math.round(x / .62) % 2 ? K.green : K.blue, MT.paint);
    box(m, x, y0 - th * 1.5 - .44, sz * (d / 2), .12, .1, .62, K.red, MT.paint);
  }
}
/** A hall on a stone base: posts, panelled walls, a roof. o: { base, col, post, gable, brackets, white, roofH, ov } */
function hall(m, w, d, hgt, o = {}) {
  const bh = o.base ?? .6, y0 = bh, post = o.post || K.timber;
  box(m, 0, -2.5, 0, w + 1.2, bh + 2.5, d + 1.2, o.baseCol || K.stone, MT.stone);
  box(m, 0, y0, 0, w - .3, hgt, d - .3, o.wall || K.wall, MT.wall);
  const nb = Math.max(1, Math.round(w / (o.bay || 2.6)));
  for (let i = 0; i <= nb; i++) for (const sz of [1, -1]) { const x = -w / 2 + (i / nb) * w; limb(m, [x, y0, sz * d / 2], [x, y0 + hgt, sz * d / 2], .17, .15, post, MT.paint, 7); }
  for (const sx of [1, -1]) limb(m, [sx * w / 2, y0, 0], [sx * w / 2, y0 + hgt, 0], .17, .15, post, MT.paint, 7);
  if (o.maru) box(m, 0, y0 - .05, d / 2 + .5, w * .7, .22, 1, K.wood, MT.paint);
  const b0 = roofB(m);
  roofK(m, w, d, y0 + hgt, o.roofH ?? Math.max(2, d * .42), o.ov ?? Math.max(1.1, d * .28), o.lift ?? Math.max(.5, d * .1),
    { col: o.roof || K.roof, under: o.under || (o.brackets ? K.green : K.timber), ridge: o.white ? K.plaster : K.ridge, gable: o.gable !== false, brackets: o.brackets, figures: o.white, gableCol: o.white ? K.red : K.wood });
  m.B = b0;
  return y0 + hgt;
}
/** Thatch over mud walls: the roof a soft rounded loaf, its straw in fine lines. */
function choga(m, w, d, hgt = 2.1) {
  box(m, 0, -2.5, 0, w + .8, 2.9, d + .8, K.stone, MT.stone);
  box(m, 0, .4, 0, w, hgt, d, mix3(K.earth, K.wall, .4), MT.wall);
  for (const sx of [1, -1]) for (const sz of [1, -1]) limb(m, [sx * w / 2, .4, sz * d / 2], [sx * w / 2, .4 + hgt, sz * d / 2], .13, .12, K.timber, MT.paint, 5);
  const b0 = roofB(m), A = w / 2 + .85, B = d / 2 + .85, L = 6, S = 22, base = m.n, y0 = .4 + hgt;
  for (let l = 0; l <= L; l++) {
    const ph = (l / L) * Math.PI / 2, c = Math.cos(ph) ** .7, hh = d * .36;
    for (let k = 0; k < S; k++) { const a = (k / S) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); m.p([Math.sign(ca) * Math.abs(ca) ** .5 * A * c, y0 - .15 + hh * Math.sin(ph), Math.sign(sa) * Math.abs(sa) ** .5 * B * c], K.thatch, MT.thatch, 0, hh * Math.sin(ph)); }
  }
  for (let l = 0; l < L; l++) for (let k = 0; k < S; k++) { const a = base + l * S + k, b = base + l * S + ((k + 1) % S); m.quad(a, b, b + S, a + S); }
  limb(m, [-A * .55, y0 + d * .36 - .05, 0], [A * .55, y0 + d * .36 - .05, 0], .16, .16, mix3(K.thatch, K.timber, .3), MT.thatch, 6);
  m.B = b0;
}
/** A stone wall with a little tile roof along its top, from a to b (local x, z). */
function wallK(m, a, b, h = 1.5, tile = true) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), X0 = m.X;
  m.X = mmul(X0 || M4.I(), place((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, yaw));
  box(m, 0, -1.5, 0, L, h + 1.5, .7, tile ? K.stone : mix3(K.earth, K.stone, .5), MT.stone);
  const b0 = roofB(m, .2);
  if (tile) roofK(m, L, .7, h, .3, .25, .05, { gable: false, col: K.roof, under: K.timber });
  else box(m, 0, h, 0, L + .2, .25, .9, K.thatch, MT.thatch);
  m.B = b0;
  m.X = X0;
}
/** Onggi: glazed earthenware jars of three sizes, with lids, on a raised stone platform. */
function jars(m, w, d, R) {
  box(m, 0, 0, 0, w, .45, d, K.stone, MT.stone);
  for (let x = -w / 2 + .6; x < w / 2 - .3; x += .95 + R() * .3) for (let z = -d / 2 + .6; z < d / 2 - .3; z += .95 + R() * .3) {
    if (R() < .15) continue;
    const s = [.32, .42, .5][(R() * 3) | 0], y = .45;
    loftY(m, [[y, s * .55], [y + s * .5, s * .95], [y + s * 1.05, s], [y + s * 1.55, s * .62], [y + s * 1.65, s * .5]], 10, K.onggi, MT.paint, false);
    loftY(m, [[y + s * 1.62, s * .56], [y + s * 1.78, s * .4], [y + s * 1.84, s * .12]], 10, K.lid, MT.paint, true);
  }
}
/** Persimmons drying under the eaves (gotgam): strings of orange beads. */
function gotgam(m, x0, x1, y, z, R) {
  for (let x = x0; x <= x1; x += .32) { const n = 5 + ((R() * 3) | 0); for (let k = 0; k < n; k++) blob(m, [x, y - .22 - k * .2, z], .07, .085, .07, k % 2 ? K.ripe : K.fruit, MT.fruit, null, 0); }
}
/** An open pavilion: a raised floor, posts, a railing, and a roof with lifted corners. */
function pavilion(m, w, d, hgt, o = {}) {
  const y0 = o.floor ?? 1.1, post = o.post || K.red;
  if (o.stilts) for (let x = -w / 2; x <= w / 2 + .01; x += w / 3) for (let z = -d / 2; z <= d / 2 + .01; z += d / 3) box(m, x, -2.5, z, .55, y0 + 2.5, .55, K.stone, MT.stone);
  else box(m, 0, -2.5, 0, w + .8, y0 + 2.5 - .3, d + .8, K.stone, MT.stone);
  box(m, 0, y0 - .3, 0, w + .4, .3, d + .4, K.wood, MT.paint);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1]]) if (x || w > 5) limb(m, [x * w / 2, y0, z * d / 2], [x * w / 2, y0 + hgt, z * d / 2], .16, .14, post, MT.paint, 7);
  for (const sz of [1, -1]) box(m, 0, y0 + .5, sz * d / 2, w, .1, .1, K.wood, MT.paint);
  for (const sx of [1, -1]) box(m, sx * w / 2, y0 + .5, 0, .1, .1, d, K.wood, MT.paint);
  const b0 = roofB(m);
  roofK(m, w, d, y0 + hgt, o.roofH ?? Math.max(1.6, d * .45), o.ov ?? 1.2, o.lift ?? .7, { gable: !!o.gable, under: o.under || K.green, ridge: o.white ? K.plaster : K.ridge, brackets: o.brackets, figures: o.white });
  m.B = b0;
}
/** A gate in a wall: two posts, a little roof; sosul makes the roof stand high. */
function gateK(m, w, h, sosul) {
  for (const s of [1, -1]) limb(m, [s * w / 2, 0, 0], [s * w / 2, h, 0], .14, .12, K.timber, MT.paint, 6);
  box(m, 0, h * .05, 0, w * .95, h * .85, .12, K.wood, MT.paint);
  const b0 = roofB(m, .2); roofK(m, w + .6, 1.6, h + (sosul ? .6 : 0), .9, .55, .2, { gable: true }); m.B = b0;
}
/** A carved village guardian: a pole with a fierce face and a tall hat. */
function jangseung(m, h, col) {
  loftY(m, [[0, .22], [h * .62, .2], [h * .7, .26], [h * .86, .26], [h * .9, .2], [h, .14]], 8, [col, col, K.bw, K.bw, K.dark, K.dark], MT.paint, true);
  box(m, 0, h * .74, .2, .22, .08, .1, K.dark, MT.paint); box(m, 0, h * .8, .22, .26, .06, .08, K.red, MT.paint);
}
/** Firewood stacked against a wall, and a woven mat of chillies drying in the sun. */
function woodpile(m, w, h, R) { for (let y = .12; y < h; y += .22) for (let x = -w / 2 + .1; x < w / 2; x += .23) limb(m, [x + (R() - .5) * .03, y, -.45], [x, y + (R() - .5) * .04, .45], .1, .1, mix3(K.wood, K.timber, R()), MT.wood, 5); }
function chilliMat(m, w, d, R) { box(m, 0, .03, 0, w, .06, d, K.straw, MT.thatch); for (let i = 0; i < w * d * 9; i++) box(m, (R() - .5) * (w - .2), .09, (R() - .5) * (d - .2), .08, .05, .16, R() < .8 ? K.chilli : K.ripe, MT.paint); }
