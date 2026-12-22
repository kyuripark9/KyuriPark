// world.js: the land, built once: Korea's old, rounded mountains, granite crowns, the fortress wall along their ridges,
// pines, autumn maples, the palace, the village and the tree.
const PAL = { x: -4, z: -132 };
const TREE = { x: 34, z: -500 };
const VH = [[560, 42], [300, 34], [190, 32], [120, 58], [40, 92], [-80, 100], [-200, 96], [-238, 66], [-440, 58], [-480, 86], [-560, 104], [-720, 80], [-2200, 70]];
// Korea's mountains are old and worn: broad massifs joined by saddles, rounded, pine-clad, with bare granite at their crowns.
// One ridge closes the valley: a granite hill (as Inwangsan's), a notch where the river comes through, and a full guardian peak
// with the moon over it (as Bugaksan stands behind Gyeongbokgung). Far behind it to the right, a crown of granite domes on a
// high ridge (as Bukhansan's). Round the village, low hills.
// A ridge: [x, z, height, half-width] along it.
const RIDGES = [
  [[164, 34, 56, 54], [116, 84, 66, 56], [80, 120, 80, 60], [42, 132, 46, 48], [10, 136, 8, 30], [-28, 137, 48, 46], [-70, 130, 92, 72], [-112, 112, 72, 62], [-152, 78, 64, 56], [-198, 36, 60, 56]],
  [[-196, 452, 96, 92], [-268, 392, 138, 112], [-330, 402, 150, 112], [-404, 352, 108, 100]],
];
// [x, z, height, radius, form]: 0 a rounded hill, the higher ground kept; 1 a peak, 2 a granite dome, both set on what is there
const MASS = [
  [-70, 130, 40, 72, 1], [-56, 122, 10, 18, 2], [-86, 140, 9, 16, 2], [-66, 150, 8, 14, 2],
  [86, 110, 24, 30, 2], [102, 92, 16, 22, 2], [64, 126, 14, 20, 2], [114, 72, 12, 18, 2],
  [-272, 372, 70, 82, 2], [-318, 410, 84, 66, 2], [-238, 422, 52, 58, 2], [-358, 366, 46, 52, 2],
  [30, 400, 150, 170, 0], [176, 70, 92, 130, 0],
  [178, -352, 76, 112, 0], [-128, -424, 82, 130, 0], [-102, -240, 66, 96, 0],
  [70, -780, 150, 170, 0], [-90, -860, 170, 180, 0], [182, -640, 110, 150, 0], [-212, -560, 120, 160, 0], [0, -1060, 200, 260, 0],
];
const massF = (d, f) => (f === 2 ? (1 - d ** 3) ** 1.2 : f === 1 ? (1 - d ** 1.6) ** 2.2 : (1 - d * d) ** 2);
/** Bare granite: the domes, and the crown of the peak. */
const rockAt = (x, z) => MASS.some(([sx, sz, , sr, f]) => f && Math.hypot(x - sx, z - sz) < sr * (f === 2 ? .95 : .5));
const smax = (a, b, k = 140) => (a + b + Math.sqrt((a - b) ** 2 + k)) / 2;
function ridgeH(x, z, L) {
  let h = 0;
  for (let i = 0; i < L.length - 1; i++) {
    const [ax, az, ah, aw] = L[i], [bx, bz, bh, bw] = L[i + 1], dx = bx - ax, dz = bz - az;
    const u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), su = sm(u), d = Math.hypot(x - ax - dx * u, z - az - dz * u) / lerp(aw, bw, su);
    if (d < 1) h = smax(h, lerp(ah, bh, su) * (1 - d * d) ** 1.6, 60);
  }
  return h;
}
/** Ridged noise with its crests rounded, as worn hills have them. */
function ridgedS(x, y, o = 5) { let s = 0, a = .5, f = 1, w = 1; for (let i = 0; i < o; i++) { const v = noise(x * f, y * f) * 1.45; let n = 1 - Math.sqrt(v * v + .012); n *= n; s += a * n * w; w = clamp(n * 1.25); f *= 2.1; a *= .5; } return s; }
function pw(tab, z) {
  if (z >= tab[0][0]) return tab[0][1];
  for (let i = 0; i < tab.length - 1; i++) { const [z0, a] = tab[i], [z1, b] = tab[i + 1]; if (z <= z0 && z >= z1) return lerp(a, b, sm((z0 - z) / (z0 - z1))); }
  return tab[tab.length - 1][1];
}
const vCenter = (z) => (z > -430 ? Math.sin(z * .0065) * 7 : lerp(Math.sin(-430 * .0065) * 7, 40, sm(clamp((-430 - z) / 260))));
const padF = (x, z, x0, x1, z0, z1, f) => { const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1); return 1 - sm(clamp(Math.hypot(dx, dz) / f)); };
function H(x, z) {
  const c = vCenter(z), hw = pw(VH, z), dx = Math.abs(x - c);
  const mtn = sm(clamp((dx - hw) / 110));
  const r = ridgedS(x * .0058 + 3.1, z * .0058 - 1.7, 5), roll = clamp(.5 + fbm(x * .0032 - 2.3, z * .0032 + 5.1, 3) * 1.2);
  let h = mtn * (16 + 58 * roll + 96 * r * r * (.4 + .6 * roll)) * (.55 + .45 * mtn);
  h += fbm(x * .018, z * .018, 3) * 7 * (.35 + mtn);
  // the massifs, furrowed: spurs running down from their crowns, gullies between
  const gul = .8 + .36 * ridgedS(x * .017 + 11, z * .017 - 4, 3);
  for (const L of RIDGES) { const v = ridgeH(x, z, L); if (v > 0) h = smax(h, v * gul); }
  for (const [sx, sz, sh, sr, f] of MASS) {
    const dx = x - sx, dz = z - sz, dd = Math.hypot(dx, dz); if (dd >= sr * 1.3) continue;
    const sp = f === 2 ? 1 : 1 + .3 * noise(dx / (dd + 1e-3) * 1.7 + sx * .013, dz / (dd + 1e-3) * 1.7 + sz * .013), d = dd / (sr * sp); if (d >= 1) continue;
    const v = sh * massF(d, f) * (f === 2 ? 1 : gul);
    h = f === 0 ? smax(h, v) : h + v;
  }
  { const dz = z - TREE.z; h += 13 * Math.exp(-((x - TREE.x) ** 2 + dz * dz) / lerp(900, 230, sm(clamp((dz + 5) / 7)))); } // the knoll: gentle behind us, falling away in front
  const p = Math.max(padF(x, z, -70, 76, -206, -58, 26), padF(x, z, -40, 38, -446, -236, 22));
  h = lerp(h, 0, p);
  const rd = riverD(x, z), cv = 1 - sm(clamp((rd - 3.2) / 6.5));
  return cv > 0 ? lerp(h, Math.min(h, -2.6), cv) : h;
}
/* the river: it rises between the mountains, runs past the palace and the village, and turns under the path to the tree */
const RIVER = [[10, 262], [14, 230], [6, 150], [16, 60], [36, 0], [62, -70], [66, -150], [56, -224], [48, -300], [50, -380], [34, -452], [14, -476], [-16, -512], [-30, -600], [-14, -700]];
const RLEN = (() => { const L = [0]; for (let i = 1; i < RIVER.length; i++) L.push(L[i - 1] + Math.hypot(RIVER[i][0] - RIVER[i - 1][0], RIVER[i][1] - RIVER[i - 1][1])); return L; })();
function riverD(x, z) {
  let best = 1e9;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, az] = RIVER[i], [bx, bz] = RIVER[i + 1];
    if (z > Math.max(az, bz) + 14 || z < Math.min(az, bz) - 14) continue;
    const dx = bx - ax, dz = bz - az, u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), d = Math.hypot(x - ax - dx * u, z - az - dz * u);
    if (d < best) best = d;
  }
  return best;
}

/* ---------- terrain ---------- */
/** The ground as drawn: the height of the terrain's own triangles here (H is the smooth one they are cut from). */
let TG = null;
function Hm(x, z) {
  const { XS, G, NX } = TG, j = clamp(Math.floor((560 - z) / 4), 0, 313);
  let lo = 0, hi = NX - 1; while (hi - lo > 1) { const md = (lo + hi) >> 1; if (XS[md] <= x) lo = md; else hi = md; }
  const u = clamp((x - XS[lo]) / (XS[lo + 1] - XS[lo])), v = clamp((560 - 4 * j - z) / 4), a = j * NX + lo;
  const h00 = G[a], h10 = G[a + 1], h01 = G[a + NX], h11 = G[a + NX + 1];
  return u >= v ? h00 + u * (h10 - h00) + v * (h11 - h10) : h00 + v * (h01 - h00) + u * (h11 - h01);
}
function terrain(m) {
  const XS = [], ZS = [];
  for (let i = 0; i < 241; i++) { const u = (i / 240) * 2 - 1; XS.push(470 * u + 1030 * u ** 5); }
  for (let z = 560; z >= -700; z -= 4) ZS.push(z);
  for (let k = 1; k <= 26; k++) ZS.push(-700 - 1500 * (k / 26) ** 1.6);
  const NX = XS.length, NZ = ZS.length, G = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) G[j * NX + i] = H(XS[i], ZS[j]);
  TG = { XS, G, NX };
  const base = m.n;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = XS[i], z = ZS[j], y = G[j * NX + i];
    const i1 = Math.min(i + 1, NX - 1), j1 = Math.min(j + 1, NZ - 1);
    const sx = (G[j * NX + i1] - y) / Math.max(XS[i1] - x, 1e-3), sz = (G[j1 * NX + i] - y) / Math.max(Math.abs(ZS[j1] - z), 1e-3);
    const slope = Math.min(1, Math.hypot(sx, sz) * .8);
    const aut = sm(clamp((-190 - z) / 130));
    const p = fbm(x * .028 + 7, z * .028 - 3, 3);
    let c = [.975, .972, .962];
    if (slope < .5 && p > .03) c = mix3(c, mix3([.885, .935, .89], p > .15 ? [.955, .835, .72] : [.968, .895, .75], aut), clamp((p - .03) * 6) * (1 - slope));
    if (y < 2.5 && Math.abs(x - vCenter(z)) < pw(VH, z) + 8) c = mix3(c, mix3([.9, .935, .885], [.965, .905, .78], aut), .55);
    if (slope > .62) c = rockAt(x, z) ? [.98, .98, .988] : [.982, .98, .975];
    const d = Math.hypot(x - RIG.E[0], z - RIG.E[2]);
    m.B = [bcode('land', 2.9 + 2.5 * (1 - clamp((d - 40) / 760)) ** 1.3 + noise(x * .012, z * .012) * .35), 0];
    m.p([x, y, z], c, MT.terr);
  }
  for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = base + j * NX + i; m.quad(a, a + 1, a + NX + 1, a + NX); }
}
/** Far ridges, one behind another, each paler than the last: soft crests and notched saddles, the way Korea's hills recede. */
function curtains(m) {
  const R = rng(31);
  [[700, 70, 120], [900, 110, 150], [1150, 160, 180], [1450, 220, 210], [1800, 290, 240], [2200, 370, 270]].forEach(([z, base, amp], k) => {
    const b = m.n; m.B = [bcode('land', 2.9 + (5 - k) * .08), -30];
    for (let x = -3200; x <= 3200; x += 24) {
      const v = fbm(x * .0012 + k * 3.7, k * 1.9 + 4.4, 4), top = base + amp * (.25 + Math.sqrt(v * v + .0016) * 1.9) + fbm(x * .006, k * 2.3, 2) * 14;
      m.p([x, -30, z + (R() - .5) * 40], [.975, .975, .985], MT.terr);
      m.p([x, top, z + (R() - .5) * 10], [.975, .975, .985], MT.terr);
    }
    const n = (m.n - b) / 2;
    for (let i = 0; i < n - 1; i++) m.quad(b + i * 2, b + i * 2 + 2, b + i * 2 + 3, b + i * 2 + 1);
  });
}
/* ---------- placing things ---------- */
/** Build f in local coordinates, placed at (x, ground, z) turned by yaw. */
function at(m, x, z, yaw, f, dy = 0) {
  const X0 = m.X, B0 = m.B;
  if (!X0 && B0[0] >= 100 && B0[0] < 300) m.B = [B0[0], H(x, z) + dy];
  m.X = mmul(X0 || M4.I(), place(x, (X0 ? 0 : H(x, z)) + dy, z, yaw)); f(); m.X = X0; m.B = B0;
}
/** Set how what comes next is drawn in. */
const stamp = (m, mode, tb, y0 = 0) => { m.B = [bcode(mode, tb), y0]; };
const distE = (x, z) => Math.hypot(x - RIG.E[0], z - RIG.E[2]);
const smoothPath = (pts, step = 2) => { const P = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) P.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); } P.push(pts[pts.length - 1]); return P; };
/** A strip along a path: y(x, z) its height, w its width; u runs along it, v across (-1 to 1). */
function ribbon(m, pts, w, col, mat, y = (x, z) => H(x, z) + .14, wAt = null) {
  const P = smoothPath(pts), base = m.n; let dist = 0;
  P.forEach((p, i) => {
    const a = P[Math.max(i - 1, 0)], b = P[Math.min(i + 1, P.length - 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1;
    if (i) dist += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]);
    const nx = -tz / l, nz = tx / l, ww = wAt ? wAt(i / (P.length - 1), dist) : w;
    for (const s of [-1, 1]) { const x = p[0] + nx * s * ww / 2, z = p[1] + nz * s * ww / 2; m.p([x, y(x, z), z], col, mat, dist, s, [0, 1, 0]); }
  });
  for (let i = 0; i < P.length - 1; i++) m.quad(base + i * 2, base + i * 2 + 1, base + i * 2 + 3, base + i * 2 + 2);
  return P;
}
/** Golden rice terraces on the gentle slopes: each paddy level, held by a low earth bank; some cut, with straw stacks. */
function paddies(m, x0, x1, z0, z1, R, cut = .3) {
  for (let z = z0; z > z1; z -= 7 + R() * 3) for (let x = x0; x < x1; x += 8 + R() * 4) {
    const cx = x + 4, cz = z - 3.5, g = H(cx, cz);
    if (g < .2 || g > 22 || riverD(cx, cz) < 10) continue;
    const sl = Math.abs(H(cx + 4, cz) - H(cx - 4, cz)) + Math.abs(H(cx, cz + 4) - H(cx, cz - 4)); if (sl > 5) continue;
    const y = Math.ceil(g / .6) * .6 + .12, w = 7.4 + R() * 3, d = 6 + R() * 2.5, yaw = (R() - .5) * .25, harvested = R() < cut;
    stamp(m, 'rise', 7.9 + (1 - clamp((distE(cx, cz) - 60) / 240)) * 1.5 + R() * .25);
    at(m, cx, cz, yaw, () => {
      box(m, 0, -3, 0, w, y - .18 + 3, d, mix3([.97, .96, .94], K.paddy, .3), MT.earth);
      box(m, 0, y - .18, 0, w - .5, .16, d - .5, harvested ? mix3(K.paddy, K.straw, .7) : K.paddy, MT.paddy);
      if (harvested) for (let i = 0; i < 3; i++) loftY(m, [[y, .42], [y + .7, .38], [y + 1.05, .12]], 7, K.straw, MT.thatch, true);
    }, -H(cx, cz));
  }
}
/** Clouds: flattened lumps drawn in contour, gathered into banks. */
function cloudBank(m, c, n, s, R, tb = 4, flat = 1) {
  stamp(m, 'ink', tb);
  for (let i = 0; i < n * 2; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * s * 1.2, top = 1 - r / (s * 1.3); blob(m, [c[0] + Math.cos(a) * r * 1.4, c[1] + (top * s * .16 + R() * s * .05) * flat, c[2] + Math.sin(a) * r * .6], s * (.3 + R() * .3) * (2 - flat), s * (.06 + .07 * top) * flat, s * (.24 + R() * .2), K.cloud, MT.cloud, null, 2, true); }
}

/* ---------- the fortress wall: stone, its parapet capped in tile, along the ridges (as Seoul's wall runs over its mountains) ---------- */
/** Snap a line's points to the crest: each moved across the line to the highest ground near it, then smoothed. */
function crest(pts, reach = 14) {
  const P = smoothPath(pts, 3), out = P.map((p, i) => {
    const a = P[Math.max(i - 1, 0)], b = P[Math.min(i + 1, P.length - 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l;
    let best = 0, bh = -1e9; for (let s = -reach; s <= reach; s += 1) { const h = H(p[0] + nx * s, p[1] + nz * s) - Math.abs(s) * .08; if (h > bh) { bh = h; best = s; } }
    return [best, nx, nz];
  });
  return P.map((p, i) => { let s = 0, w = 0; for (let k = -3; k <= 3; k++) { const q = out[clamp(i + k, 0, P.length - 1)], g = 4 - Math.abs(k); s += q[0] * g; w += g; } const [, nx, nz] = out[i]; return [p[0] + nx * s / w, p[1] + nz * s / w]; });
}
/** The wall along a path: a stone body, a darker tile cap; it rises along its length, from t0 to t1. */
function cityWall(m, pts, h, w, t0, t1) {
  const P = pts, n = P.length, base = m.n, sec = [];
  let L = 0; const cum = [0]; for (let i = 1; i < n; i++) cum.push(L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  P.forEach((p, i) => {
    const a = P[Math.max(i - 1, 0)], b = P[Math.min(i + 1, n - 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1, nx = -tz / l * w / 2, nz = tx / l * w / 2;
    const g = Math.min(Hm(p[0] + nx, p[1] + nz), Hm(p[0] - nx, p[1] - nz), Hm(p[0], p[1]));
    m.B = [bcode('rise', lerp(t0, t1, cum[i] / L)), g - 3];
    sec.push(m.n);
    m.p([p[0] + nx, g - 3, p[1] + nz], K.stone, MT.stone); m.p([p[0] + nx, g + h, p[1] + nz], K.stone, MT.stone);
    m.p([p[0] - nx, g + h, p[1] - nz], K.stone, MT.stone); m.p([p[0] - nx, g - 3, p[1] - nz], K.stone, MT.stone);
    m.p([p[0] + nx * 1.25, g + h, p[1] + nz * 1.25], K.ridge, MT.paint); m.p([p[0], g + h + w * .45, p[1]], K.ridge, MT.paint); m.p([p[0] - nx * 1.25, g + h, p[1] - nz * 1.25], K.ridge, MT.paint);
  });
  for (let i = 0; i < n - 1; i++) { const a = sec[i], b = sec[i + 1]; m.quad(a, b, b + 1, a + 1); m.quad(a + 2, b + 2, b + 3, a + 3); m.quad(a + 1, b + 1, b + 2, a + 2); m.quad(a + 4, b + 4, b + 5, a + 5); m.quad(a + 5, b + 5, b + 6, a + 6); }
  m.B = [0, 0];
}
/** The wall over the granite hill, down to the river's gate, up over the guardian peak, and down its far shoulder. */
function fortress(m) {
  const W = crest([[156, 40], [122, 78], [100, 100], [82, 118], [60, 128], [34, 134]]);
  const E2 = crest([[-14, 137], [-40, 136], [-70, 130], [-100, 118], [-130, 98], [-160, 72], [-192, 40]]);
  const gate = [10, 136], all = [...W, gate, ...E2];
  cityWall(m, all, 6, 3.2, 5.6, 6.9);
  // pavilions on the wall, where it tops a rise: their roofs against the sky
  for (const [P, i, tb] of [[W, Math.round(W.length * .42), 6.3], [E2, Math.round(E2.length * .62), 6.8]]) {
    const p = P[i], q = P[i + 1], y = Math.max(...[-2, 0, 2].map((s) => Hm(p[0] + s, p[1]))) + 4.4;
    stamp(m, 'rise', tb, y - 10);
    at(m, p[0], p[1], Math.atan2(-(q[1] - p[1]), q[0] - p[0]), () => { box(m, 0, -10, 0, 11, 10, 6.4, K.stone, MT.stone); pavilion(m, 9, 4.6, 3, { floor: .6, white: true, roofH: 2.4, ov: 1.6, lift: 1, gable: true }); }, y - H(p[0], p[1]));
  }
  // the gate where the wall crosses the river: a granite base, an arch for the water, a pavilion above
  const a = W[W.length - 1], b = E2[0], yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  stamp(m, 'rise', 6.2);
  at(m, gate[0], gate[1], yaw, () => {
    box(m, 0, -3, 0, 15, 8.6, 6.5, K.stone, MT.stone);
    for (const s of [1, -1]) { box(m, 0, -.5, s * 3.27, 5, 4.4, .1, K.dark, MT.paint); }
    m.X = mmul(m.X, M4.T(0, 5.6, 0));
    hall(m, 9, 4, 2.4, { base: .1, post: K.red, white: true, roofH: 2.2, ov: 1.6, lift: .9, bay: 3 });
  }, 0);
}

/* ---------- the palace ---------- */
function palace(m, R) {
  const X = PAL.x, F = -76, Bk = -200, L = -54, Rt = 46;
  // it builds from its main gate inward, toward us
  const T = (z) => 4.7 + clamp((F - z) / (F - Bk)) * 1.5, P = (x, z, yaw, f) => { stamp(m, 'rise', T(z)); at(m, x, z, yaw, f); };
  stamp(m, 'ink', 4.5);
  box(m, (L + Rt) / 2, -.2, (F + Bk) / 2, Rt - L, .26, F - Bk, [.955, .95, .945], MT.stone);
  // the royal way: three lanes of granite, the middle one raised
  box(m, X, -.1, (F + Bk) / 2 + 6, 9, .3, F - Bk - 12, [.92, .915, .91], MT.stone); box(m, X, .1, (F + Bk) / 2 + 6, 3.4, .22, F - Bk - 12, [.89, .885, .885], MT.stone);
  // walls all round, tile-capped, with a gate in each side
  stamp(m, 'rise', 4.75);
  for (const [a, b] of [[[L, F], [X - 16, F]], [[X + 16, F], [Rt, F]], [[L, Bk], [Rt, Bk]], [[L, F], [L, -130]], [[L, -142], [L, Bk]], [[Rt, F], [Rt, -130]], [[Rt, -142], [Rt, Bk]]]) wallK(m, a, b, 4.2);
  for (const x of [L, Rt]) P(x, -136, Math.PI / 2, () => gateK(m, 6, 4.4, true));
  // the main gate: a granite base with three arched passages, a two-storey pavilion above
  P(X, F, 0, () => {
    box(m, 0, 0, 0, 32, 7.6, 9.5, K.stone, MT.stone);
    for (const o of [-8, 0, 8]) for (const s of [1, -1]) { const w = o ? 3.4 : 4.2, h = o ? 4.2 : 5.2; box(m, o, 0, s * 4.76, w, h, .1, K.dark, MT.paint); limb(m, [o - w / 2, h, s * 4.8], [o + w / 2, h, s * 4.8], .1, .1, K.ridge, MT.paint, 4); }
    m.X = mmul(m.X, M4.T(0, 7.6, 0)); hall(m, 20, 7, 3.6, { base: .25, post: K.red, white: true, brackets: true, roofH: 2.4, ov: 2, lift: 1, wall: K.red, bay: 2.5 });
    m.X = mmul(m.X, M4.T(0, 3.9 + 1.5, 0)); hall(m, 14, 4.6, 2.2, { base: .1, post: K.red, white: true, brackets: true, roofH: 2.6, ov: 2, lift: 1, wall: K.red, bay: 2.3 });
  });
  for (const s of [-1, 1]) P(X + s * 19, F + 7, 0, () => { loftY(m, [[0, 1.1], [.4, 1.1], [.4, .7], [2.6, .6], [3.0, .9]], 8, K.stone, MT.stone, true); blob(m, [0, 3.6, .2], .8, .7, 1.1, K.stone, MT.stone, null, 1, true); }); // haetae on guard
  // the forbidden stream inside the gate, and the stone bridge over it
  stamp(m, 'ink', 5.2);
  ribbon(m, [[L + 1, -92], [X - 6, -93], [X + 6, -93], [Rt - 1, -92]], 3.6, K.water, MT.water, () => -.55);
  for (const s of [1, -1]) ribbon(m, [[L + 1, -92 + s * 2.1], [Rt - 1, -92 + s * 2.1]], .6, K.stone, MT.stone, () => .05);
  P(X, -92.6, 0, () => {
    box(m, 0, .1, 0, 9, .45, 8, K.stone, MT.stone);
    for (const s of [1, -1]) for (let z = -3.6; z <= 3.61; z += 1.2) { limb(m, [s * 4.3, .55, z], [s * 4.3, 1.25, z], .1, .09, K.stone, MT.stone, 5); }
    for (const s of [1, -1]) box(m, s * 4.3, 1.0, 0, .12, .14, 7.4, K.stone, MT.stone);
    for (const o of [-2.2, 2.2]) loftY(m, [[-.6, 1.2, .5], [.1, .95, .4]], 8, K.dark, MT.paint, false);
  });
  // the second gate, and the colonnade that closes the throne court
  const C0 = -108, C1 = -186, CW = 30;
  P(X, C0, 0, () => hall(m, 16, 6, 4.4, { base: 1, post: K.red, white: true, brackets: true, roofH: 2.8, ov: 2, lift: 1, bay: 2.6 }));
  for (const s of [-1, 1]) {
    P(X + s * (CW + 3) / 2 + s * 8.5, C0, 0, () => hall(m, (CW - 16) / 2 + 17 - 2, 4, 3.4, { base: .5, post: K.red, roofH: 1.6, ov: 1.2, lift: .4, bay: 2.4 }));
    P(X + s * (CW + 10), (C0 + C1) / 2, Math.PI / 2, () => hall(m, C0 - C1, 4, 3.4, { base: .5, post: K.red, roofH: 1.6, ov: 1.2, lift: .4, bay: 2.6 }));
  }
  P(X, C1, 0, () => hall(m, 2 * CW + 24, 4, 3.4, { base: .5, post: K.red, roofH: 1.6, ov: 1.2, lift: .4, bay: 2.6 }));
  // the rank stones along the royal way
  for (let z = -116; z > -136; z -= 2.6) for (const s of [-1, 1]) P(X + s * 5.5, z, 0, () => { box(m, 0, 0, 0, .6, .7, .4, K.stone, MT.stone); box(m, 0, .7, 0, .42, .3, .3, K.stone, MT.stone); });
  // the throne hall: two terraces with balustrades, a two-roofed hall, painted brackets, plaster ridges, guardian figures
  const Z = -156;
  P(X, Z, 0, () => {
    for (const [w, d, y, h] of [[48, 34, 0, 1.7], [40, 26, 1.7, 1.7]]) {
      box(m, 0, y, 0, w, h, d, K.stone, MT.stone);
      for (let x = -w / 2; x <= w / 2 + .01; x += 2) for (const s of [1, -1]) limb(m, [x, y + h, s * d / 2], [x, y + h + .9, s * d / 2], .12, .1, K.stone, MT.stone, 5);
      for (let z = -d / 2; z <= d / 2 + .01; z += 2) for (const s of [1, -1]) limb(m, [s * w / 2, y + h, z], [s * w / 2, y + h + .9, z], .12, .1, K.stone, MT.stone, 5);
      for (const s of [1, -1]) { box(m, 0, y + h + .7, s * d / 2, w, .14, .16, K.stone, MT.stone); box(m, s * w / 2, y + h + .7, 0, .16, .14, d, K.stone, MT.stone); }
      box(m, 0, y, d / 2 + 1.2, 6, h * .6, 2.4, K.stone, MT.stone);
    }
    m.X = mmul(m.X, M4.T(0, 3.4, 0));
    hall(m, 30, 15, 6.4, { base: .3, post: K.red, white: true, brackets: true, roofH: 3.6, ov: 3.4, lift: 1.7, bay: 3.75 });
    m.X = mmul(m.X, M4.T(0, 7.2 + 1.9, 0));
    hall(m, 22, 9, 3.2, { base: .1, post: K.red, white: true, brackets: true, roofH: 4.6, ov: 3.2, lift: 1.6, wall: K.red, bay: 2.75 });
  });
  // the hall of daily life behind it, and the side halls
  P(X, -192, 0, () => hall(m, 22, 8, 4.4, { base: 1.1, post: K.red, white: true, brackets: true, roofH: 3, ov: 2.2, lift: 1.1, bay: 2.75 }));
  for (const [x, z, w] of [[L + 10, -112, 12], [L + 10, -170, 14], [Rt - 9, -175, 11]]) P(x, z, Math.PI / 2, () => hall(m, w, 6, 3.6, { base: .8, post: K.red, roofH: 2.4, ov: 1.6, lift: .8, bay: 2.4 }));
  // the lotus pond and its pavilion on stone pillars
  const PX = Rt - 13, PZ = -116;
  stamp(m, 'ink', 5.5);
  box(m, PX, -.9, PZ, 18, .9, 16, K.stone, MT.stone); box(m, PX, -.55, PZ, 16.6, .1, 14.6, K.water, MT.water);
  P(PX, PZ, 0, () => { pavilion(m, 8, 6, 3.2, { floor: 2.2, stilts: true, white: true, brackets: true, roofH: 2.4, ov: 1.8, lift: 1, gable: true }); });
  P(PX - 4.6, PZ + 7.4, 0, () => box(m, 0, -.2, 0, 1.6, .6, 3.2, K.stone, MT.stone));
  // trees in the courts: maples in the corners, a pine by the pond, a persimmon by the rear hall
  m.growTb = 5.8;
  for (const [x, z] of [[L + 8, F - 8], [X - 22, F - 9], [X + 20, -198 + 7], [L + 7, Bk + 7]]) maple(m, [x, 0, z], 5.4 + R() * 1.6, R);
  pine(m, [PX - 9, 0, PZ - 7], 9, R); pine(m, [PX + 8, 0, PZ + 8], 7, R);
  persimmonTree(m, [X - 18, 0, -198 + 6], 7, R, 4, .4);
  m.growTb = null;
}

/* ---------- the village: a lane, a stream, compounds of tile and thatch, and the persimmon trees ---------- */
const laneX = (z) => 1.2 * Math.sin((z + 236) * .028) - .8 * Math.sin((z + 236) * .061);
const STREAM = (() => { const P = []; for (let z = -226; z >= -452; z -= 6) P.push([laneX(z) + 4.6 + .9 * Math.sin(z * .09), z]); return P; })();
const PATH = (() => { const P = []; for (let z = -236; z >= -440; z -= 12) P.push([laneX(z), z]); return [...P, [5, -448], [14, -468], [24, -486], [31.5, -494.5]]; })();
/** One farmstead: a yard in a wall, a main house (ㅡ or ㄱ), perhaps a second, jars, a tree, the season's work. */
/** When a part of the village is drawn in: from its far end, toward us. */
const VT = (x, z) => 7.6 + (1 - clamp((distE(x, z) - 60) / 220)) * 1.7;
function compound(m, x, z, yaw, R, o) {
  const tile = o.tile, W = o.w, D = o.d, tips = [], tb = VT(x, z);
  stamp(m, 'rise', tb);
  at(m, x, z, yaw, () => {
    // the wall, open at the front for the gate
    const wall = (a, b) => wallK(m, a, b, tile ? 1.5 : 1.25, tile);
    wall([-W / 2, D / 2], [-1.6, D / 2]); wall([1.6, D / 2], [W / 2, D / 2]); wall([W / 2, D / 2], [W / 2, -D / 2]); wall([W / 2, -D / 2], [-W / 2, -D / 2]); wall([-W / 2, -D / 2], [-W / 2, D / 2]);
    { const X0 = m.X; m.X = mmul(X0, M4.T(0, 0, D / 2)); gateK(m, 3.2, tile ? 2.5 : 2.1, tile && o.big); m.X = X0; }
    box(m, 0, .02, 0, W - .8, .06, D - .8, mix3(K.earth, K.wall, .35), MT.earth);
    // the main house at the back of the yard, facing the gate
    const hw = Math.min(W - 4, 8 + R() * 4), hd = 4.4 + R() * .6, hz = -D / 2 + hd / 2 + 1.4;
    const house = (w, d) => (tile ? hall(m, w, d, 2.3, { base: .7, post: K.timber, maru: true, roofH: 2, ov: 1.25, lift: .7, bay: 2.2 }) : choga(m, w, d, 2.0));
    { const X0 = m.X; m.X = mmul(X0, M4.T(0, 0, hz)); house(hw, hd); if (tile && R() < .7) gotgam(m, -hw / 2 + .6, -hw / 2 + 2.4, 2.9, hd / 2 + .45, R); m.X = X0; }
    if (o.wing) { const ww = 5 + R() * 2; const X0 = m.X; m.X = mmul(X0, mmul(M4.T(o.wing * (hw / 2 - 2.2), 0, hz + hd / 2 + ww / 2 - .4), M4.Ry(Math.PI / 2))); house(ww, 4.2); m.X = X0; }
    // the side building: a barn or a kitchen, sometimes thatch even in a tile house
    if (o.barn) { const X0 = m.X; m.X = mmul(X0, mmul(M4.T(o.barn * (W / 2 - 3), 0, D / 2 - 3.6), M4.Ry(Math.PI / 2))); choga(m, 4.6, 3.6, 1.8); m.X = X0; }
    // the jar terrace, the woodpile, chillies on a mat
    { const X0 = m.X, sx = o.wing ? -o.wing : (R() < .5 ? -1 : 1); m.X = mmul(X0, M4.T(sx * (W / 2 - 2.4), 0, hz - .2)); jars(m, 2.6, 3.2, R); m.X = X0; }
    if (R() < .7) { const X0 = m.X; m.X = mmul(X0, mmul(M4.T(-W / 2 + .9, 0, -D / 2 + 2.4 + R() * 3), M4.Ry(Math.PI / 2))); woodpile(m, 2.4, 1.1, R); m.X = X0; }
    if (R() < .6) { const X0 = m.X; m.X = mmul(X0, mmul(M4.T((R() - .5) * 3, 0, D / 2 - 3.2), M4.Ry(R()))); chilliMat(m, 2.2, 1.6, R); m.X = X0; }
    // the yard's persimmon, heavy with fruit
    if (o.tree) { const X0 = m.X, B0 = m.B, tx = o.tree * (W / 2 - 2.4), tz = D / 2 - 2.6; m.X = mmul(X0, M4.T(tx, 0, tz)); m.growTb = tb + .45; const t = persimmonTree(m, [0, -.1, 0], 5.6 + R() * 1.4, R, 4, .4); growB(m, 1); for (const tip of t.tips) if (tip[1] > 2.2 && R() < .5) blob(m, add(tip, [0, -.18, 0]), .15, .14, .15, R() < .7 ? K.fruit : K.ripe, MT.fruit, null, 1, true); m.growTb = null; m.B = B0; m.X = X0; }
  });
  return tips;
}
function village(m, R, fruitTips) {
  stamp(m, 'ink', 7.5);
  ribbon(m, PATH, 3.4, K.earth, MT.earth, (x, z) => Math.max(H(x, z), z < -455 && z > -478 ? .45 : -9) + .14, (u) => (u > .8 ? 2.3 : 3.4));
  stamp(m, 'ink', 7.9);
  ribbon(m, STREAM, 1.9, K.water, MT.water, () => .07);
  for (const s of [-1, 1]) { const P = smoothPath(STREAM); ribbon(m, P.map((p, i) => { const q = P[Math.min(i + 1, P.length - 1)], r = P[Math.max(i - 1, 0)], dx = q[0] - r[0], dz = q[1] - r[1], l = Math.hypot(dx, dz) || 1; return [p[0] - dz / l * s * 1.2, p[1] + dx / l * s * 1.2]; }), .55, K.stone, MT.stone, () => .24); }
  stamp(m, 'rise', 8.1);
  for (const p of STREAM) if (R() < .7) for (const s of [-1, 1]) blob(m, [p[0] + s * 1.6, .05, p[1] + (R() - .5) * 4], .35 + R() * .25, .22, .4 + R() * .25, mix3(K.stone, K.wall, R() * .5), MT.stone, R, 0);
  // slab bridges to the gates on the stream's side
  for (let z = -262; z > -440; z -= 33) at(m, laneX(z) + 4.6 + .9 * Math.sin(z * .09), z, 0, () => box(m, 0, .02, 0, 3.4, .34, 1.6, K.stone, MT.stone));
  // the village's guardians at its entrance, and the great zelkova with its platform and pavilion
  stamp(m, 'rise', 7.7);
  for (const s of [-1, 1]) at(m, laneX(-238) + s * 2.6, -238, s * .3, () => jangseung(m, 3.1, s > 0 ? K.red : K.wall));
  { const zx = -13, zz = -300, g = grow(R, { base: [zx, 0, zz], dir: [0, 1, 0], len: 6, depth: 4, rTip: .05, pipe: .5, flare: 1.7, seg: (d) => [.5, .7, 1, 1.3, 1.6][d], wander: .3, kids: (d) => (d === 4 ? 5 : 3), from: (d) => (d === 4 ? .8 : .3), angle: (d) => (d === 4 ? .85 : .6), ratio: (d) => (d === 4 ? 1.5 : .6), lift: (d) => (d >= 3 ? .07 : .02), out: () => .08, cx: zx, cz: zz });
    m.growTb = VT(zx, zz) - .2; treeMesh(m, g, BARK);
    for (const br of g.all) if (br.depth <= 1) for (let i = 1; i < br.pts.length; i++) if (R() < .7) { const e = br.pts[i]; growB(m, br.fr[i]); blob(m, add(e, [(R() - .5) * .8, .25, (R() - .5) * .8]), .7 + R() * .45, .45 + R() * .2, .7 + R() * .45, [K.leaf2, K.leaf1, K.leaf3, K.gold, K.leaf1][(R() * 5) | 0], MT.fol, R, 1); }
    m.growTb = null; stamp(m, 'rise', VT(zx, zz) + .4);
    at(m, zx + 5.5, zz - 2, .2, () => { box(m, 0, .4, 0, 4, .2, 3, K.wood, MT.paint); for (const [a, b] of [[-1.8, -1.3], [1.8, -1.3], [1.8, 1.3], [-1.8, 1.3]]) box(m, a, 0, b, .2, .4, .2, K.wood, MT.paint); });
    at(m, zx - 7, zz + 6, .5, () => pavilion(m, 4.4, 4.4, 2.6, { floor: 1.2, white: false, roofH: 1.8, ov: 1.3, lift: .8 }));
  }
  // the farmsteads on both sides of the lane
  for (let z = -252, i = 0; z > -440; i++) {
    const w = 14 + R() * 5, d = 13 + R() * 4;
    for (const s of [-1, 1]) {
      if ((s < 0 && z < -288 && z > -318) || R() < .1) continue;
      const lx = laneX(z) + s * (s > 0 ? 7.6 : 3.4) + s * d / 2, tile = R() < .62;
      compound(m, lx, z + (R() - .5) * 3, s > 0 ? -Math.PI / 2 : Math.PI / 2, R, { tile, w, d, wing: R() < .45 ? (R() < .5 ? -1 : 1) : 0, barn: R() < .5 ? (R() < .5 ? -1 : 1) : 0, tree: R() < .45 ? (R() < .5 ? -1 : 1) : 0, big: R() < .2 });
    }
    z -= w + 2 + R() * 3;
  }
  // the lane's own persimmons, whose fruit ripens as we pass
  for (let row = 0; row < 11; row++) {
    const z = -256 - row * 16.5, side = row % 2 ? 1 : -1, tx = laneX(z - 8.2) + side * (side > 0 ? 5.6 : 7.8) + (side < 0 ? laneX(z - 8.2) * 0 : 0), tz = z - 8.2;
    if (side > 0 && Math.abs(tx - (laneX(tz) + 4.6)) < 1.5) continue;
    const bx = side < 0 ? -7.8 + laneX(tz) * .2 : tx, tb = VT(bx, tz) + .35;
    m.growTb = tb; const t = persimmonTree(m, [bx, -.2, tz], 6.4 + R() * 1.2, R, 4, .35); m.growTb = null;
    for (const tip of t.tips) if (tip[1] > 2.6 && R() < .62) fruitTips.push({ tip, tb: tb + 1.25 + R() * .4 });
  }
  // farther out: farmsteads on the slopes, terraced paddies, silver grass by the stream and the path
  for (let k = 0; k < 14; k++) {
    const s = k % 2 ? 1 : -1, z = -250 - k * 14 - R() * 6, x = s * (34 + R() * 22), g = H(x, z);
    if (g > 9 || riverD(x, z) < 12) continue;
    compound(m, x, z, s > 0 ? -Math.PI / 2 + (R() - .5) * .4 : Math.PI / 2 + (R() - .5) * .4, R, { tile: R() < .4, w: 13 + R() * 3, d: 12 + R() * 3, wing: R() < .3 ? 1 : 0, barn: R() < .5 ? -1 : 0, tree: R() < .5 ? 1 : 0 });
  }
  paddies(m, -92, -40, -230, -430, R, .35); paddies(m, 56, 100, -230, -440, R, .35); paddies(m, -40, 40, -200, -232, R, .5);
  for (let i = 0; i < 70; i++) { const p = STREAM[(R() * STREAM.length) | 0], s = R() < .5 ? -1 : 1, c = [p[0] + s * (1.8 + R() * 1.2), -.1, p[1] + (R() - .5) * 6]; stamp(m, 'rise', VT(c[0], c[2]) + .5, c[1]); grassClump(m, c, 1.3 + R() * .6, R); }
  for (let i = 0; i < 60; i++) { const k = 8 + ((R() * (PATH.length - 9)) | 0), a = PATH[Math.min(k, PATH.length - 2)], b = PATH[Math.min(k + 1, PATH.length - 1)], u = R(), s = R() < .5 ? -1 : 1, x = lerp(a[0], b[0], u) + s * (2.2 + R() * 3), z = lerp(a[1], b[1], u); stamp(m, 'rise', 9.2 + R() * .5, H(x, z) - .1); grassClump(m, [x, H(x, z) - .1, z], 1.4 + R() * .7, R); }
  // the stone bridge where the path crosses the river
  stamp(m, 'rise', 6.4);
  at(m, 21, -466, Math.atan2(10, 20), () => {
    box(m, 0, -.6, 0, 2.8, .5, 13, K.stone, MT.stone); for (const s of [-1, 1]) box(m, s * 1.35, -.1, 0, .2, .5, 13, K.stone, MT.stone);
    for (const z of [-3.2, 0, 3.2]) box(m, 0, -3.5, z, 2.6, 2.9, .9, K.stone, MT.stone);
  }, 0);
}
/** The river, a ribbon down its carved bed, edged with stones near the village. */
function river(m, R) {
  stamp(m, 'ink', 5.6);
  ribbon(m, RIVER, 7.4, K.water, MT.water, () => -1.6);
  stamp(m, 'rise', 6.0);
  for (let i = 0; i < 160; i++) { const k = (R() * (RIVER.length - 1)) | 0, u = R(), a = RIVER[k], b = RIVER[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), s = R() < .5 ? -1 : 1, x = lerp(a[0], b[0], u) - dz / l * s * (3.9 + R() * .8), z = lerp(a[1], b[1], u) + dx / l * s * (3.9 + R() * .8); blob(m, [x, H(x, z) + .05, z], .5 + R() * .5, .3 + R() * .2, .5 + R() * .5, mix3(K.stone, K.wall, R() * .5), MT.stone, R, 0); }
}

/* ---------- the whole world ---------- */
/* ---------- the persimmon tree by us: its limbs placed by hand, so the picture is composed; its twigs grown ---------- */
/** A smooth curve through points (Catmull-Rom), n steps a span; values carried along with it. */
function catmull(pts, vals, n = 4) {
  const P = [], V = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
    for (let k = 0; k < n; k++) {
      const u = k / n, u2 = u * u, u3 = u2 * u;
      P.push([0, 1, 2].map((c) => .5 * (2 * p1[c] + (-p0[c] + p2[c]) * u + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * u3)));
      V.push(lerp(vals[i], vals[i + 1], u));
    }
  }
  P.push(pts[pts.length - 1]); V.push(vals[vals.length - 1]);
  return { P, V };
}
function heroTree(m) {
  const R = rng(23), { E, Fw, Rt } = RIG, TB = 7.6;
  const W = (q) => add(E, add(mul(Rt, q[0]), add([0, q[1], 0], mul(Fw, q[2]))));
  const toRig = (p) => { const d = sub(p, E); return [dot(d, Rt), d[1], dot(d, Fw)]; };
  const [br, ub, bf] = toRig([TREE.x, H(TREE.x, TREE.z) - .25, TREE.z]), fork = [br - .42, ub + 2.05, bf + .1];
  const LIMBS = [
    { q: [[br, ub, bf], [br - .12, ub + .9, bf + .04], [br - .3, ub + 1.6, bf + .08], fork], r: [.27, .185, .16, .145], f0: 0 },
    { q: [fork, [br - 1.0, ub + 2.1, bf - 1.5], [2.05, .76, 3.75], [1.3, .66, 2.85], [.75, .62, 2.25], [.2, .66, 1.95]], r: [.14, .1, .066, .045, .028, .013], f0: .22, near: true },
    { q: [fork, [br + .6, ub + 3.4, bf + .4], [br + 1.2, ub + 4.9, bf + 1.1], [br + 1.4, ub + 6.4, bf + 1.5]], r: [.17, .12, .08, .04], f0: .22 },
    { q: [fork, [br - .9, ub + 3.5, bf + 1.2], [br - 1.7, ub + 4.9, bf + 2.1], [br - 2.2, ub + 6.3, bf + 2.6]], r: [.16, .11, .07, .035], f0: .22 },
    { q: [[br - .2, ub + 1.15, bf + .05], [br + 1.0, ub + 1.85, bf - .6], [br + 2.2, ub + 2.25, bf - 1.0]], r: [.1, .06, .03], f0: .12 },
  ];
  const TOT = 9.5, out = { segs: [], tips: [], spots: [] };
  const clear = (q) => { const v = toRig(q); return v[0] > .1 && v[0] < 1.1 && v[1] > .05 && v[1] < .9 && v[2] > 1.5 && v[2] < 2.8; }; // where the magpie eats
  m.growTb = TB;
  for (const L of LIMBS) {
    if (L !== LIMBS[0]) { // every limb thins out to a twig, rather than stopping
      const n = L.q.length, a = L.q[n - 2], b = L.q[n - 1], d = norm(sub(b, a));
      L.q = [...L.q, add(b, add(mul(d, .3), [0, .04, 0]))]; L.r = [...L.r, .0055];
    }
    const { P, V } = catmull(L.q.map(W), L.r, 5), cum = [0];
    for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + len(sub(P[i], P[i - 1])));
    const fr = cum.map((c) => L.f0 + c / TOT);
    tube(m, P, V, BARK(3, 0), MT.wood, L === LIMBS[0] ? 14 : 11, true, (u) => BARK(3 - u * 2, u), (i) => { m.B = [bcode('grow', TB), fr[i]]; });
    for (let i = 0; i < P.length - 1; i++) if (Math.abs(norm(sub(P[i + 1], P[i]))[1]) < .5) out.spots.push({ p: add(P[i], [0, V[i] * .92, 0]), r: V[i], fr: fr[i], d: norm(sub(P[i + 1], P[i])) });
    if (L === LIMBS[0]) continue;
    // twigs along the limb, zigzag, the shorter the nearer they are to us
    for (let i = 3; i < P.length - 1; i += 2) {
      const q = P[i], rq = toRig(q), near = rq[2] < 3.2, d0 = norm(sub(P[i + 1], P[i - 1]));
      const side = norm(cross(d0, [0, 1, 0])), dir = norm(add(add(mul(side, (R() < .5 ? -1 : 1) * (.6 + R() * .5)), [0, .55 + R() * .5, 0]), mul(d0, .4)));
      const g = grow(R, { base: q, dir, len: near ? .28 + R() * .2 : .55 + R() * .55, depth: 2, rTip: .0062, pipe: .5, flare: 1, seg: (d) => [.06, .1, .15][d], wander: .5, zig: .32,
        kids: (d, R) => 2 + (R() < .4 ? 1 : 0), from: () => .35, angle: () => .72, ratio: () => .62, lift: () => .03 });
      const f0 = fr[i]; m.growMap = (f) => f0 + .12 * f;
      const t = treeMesh(m, g, BARK, MT.wood, true);
      for (const sgm of t.segs) out.segs.push(sgm);
      for (const b of g.all) if (b.depth === 0) { const e = b.pts[b.pts.length - 1]; out.tips.push({ p: e, fr: f0 + .12 }); if (R() < .3 && !clear(e)) { growB(m, 1); for (let k = 0; k < 2; k++) leafAt(m, e, norm([(R() - .5) * 1.4, -.5 - R() * .5, (R() - .5) * 1.4]), .15 + R() * .05, [K.leaf2, K.leafRed, K.leaf1][(R() * 3) | 0], R); } }
      m.growMap = null;
    }
  }
  // the fruit we will pick, and the three left for the magpies, each on its own short twig
  const twig = (pts, rads) => { growB(m, .9); tube(m, pts.map(W), rads, BARK(1, 1), MT.wood, 7, true); };
  twig([[1.06, .615, 2.55], [.98, .49, 2.24], [.9, .35, 1.95], [.845, .295, 1.8]], [.017, .013, .0095, .0075]);
  out.FP = { c: W([.835, .225, 1.775]) };
  twig([[2.52, 1.0, 4.38], [2.48, .92, 4.35], [2.455, .85, 4.325]], [.018, .013, .009]);
  twig([[.27, .655, 1.97], [.255, .5, 1.99], [.245, .39, 2.0], [.24, .335, 2.0]], [.012, .009, .0075, .0065]);
  twig([[3.12, 2.42, 7.68], [3.09, 2.34, 7.66], [3.08, 2.27, 7.65]], [.02, .015, .011]);
  out.KEEP = [{ c: W([2.45, .78, 4.32]) }, { c: W([.24, .27, 2.0]) }, { c: W([3.08, 2.2, 7.65]) }];
  m.growTb = null; m.B = [0, 0];
  // a twig added later (a perch), growing with the rest, with a leaf or two near its end
  out.twig = (pts, rads, leaves = [], raw = false) => {
    const { P, V } = raw ? { P: pts, V: rads } : catmull(pts, rads, 4);
    m.B = [bcode('grow', TB), .86]; tube(m, P, V, BARK(1, 1), MT.wood, 9, true);
    for (const [q, d, s, c] of leaves) leafAt(m, q, norm(d), s, c, R);
    m.B = [0, 0];
  };
  // the basket at the tree's foot, which the picked fruit drop into: woven bamboo, a heaped mound of places
  {
    const g0 = W([2.3, 0, 5.15]), gy = Hm(g0[0], g0[2]) - .015, c = [g0[0], gy, g0[2]], up = [0, 1, 0];
    stamp(m, 'rise', 10.15, gy);
    // woven bands round a flared bowl, open at the top; inside, the shade of its mouth
    const out_ = [[0, .148], [.008, .158], [.03, .171], [.054, .183], [.078, .194], [.102, .203], [.126, .211], [.15, .217], [.168, .221]];
    const dk = mix3(K.bamboo, K.wood, .45), lt = mix3(K.bamboo, [1, .96, .86], .12);
    loftY(m, out_.map(([y, r]) => [c[1] + y, r, r, c[0], c[2]]), 24, out_.map((_, i) => (i % 2 ? dk : lt)), MT.wood, false);
    loftY(m, [[.168, .208], [.14, .2], [.11, .19]].map(([y, r]) => [c[1] + y, r, r, c[0], c[2]]), 24, mix3(K.bamboo, [0, 0, 0], .5), MT.wood, false);
    loftY(m, [[.11, .19], [.112, .002]].map(([y, r]) => [c[1] + y, r, r, c[0], c[2]]), 24, mix3(K.bamboo, [0, 0, 0], .58), MT.wood, false);
    const rim = []; for (let k = 0; k <= 24; k++) { const a = (k / 24) * Math.PI * 2; rim.push(add(c, [Math.cos(a) * .216, .17, Math.sin(a) * .216])); }
    tube(m, rim, rim.map(() => .012), mix3(K.bamboo, K.wood, .3), MT.wood, 6, false);
    m.B = [0, 0];
    const slots = [], L = (n, r, y, a0) => { for (let k = 0; k < n; k++) { const a = a0 + (k / n) * Math.PI * 2; slots.push(add(c, [Math.cos(a) * r, y, Math.sin(a) * r])); } };
    slots.push(add(c, [0, .19, 0])); L(6, .125, .185, .3); L(5, .085, .262, .9); L(2, .04, .33, .2); slots.push(add(c, [.01, .385, -.005]));
    out.basket = { c, slots };
  }
  out.W = W; out.toRig = toRig;
  return out;
}

/* ---------- the whole world ---------- */
let RIG = null;
function buildWorld() {
  const m = new Mesh(), R = rng(11), out = {};
  // the view: from the knoll by the persimmon tree, up the lane, over the village to the palace and the stone peaks
  const Fw = norm([2 - TREE.x, 0, -330 - TREE.z]), Rt = norm(cross(Fw, [0, 1, 0]));
  const e2 = sub(sub([TREE.x, 0, TREE.z], mul(Rt, 4)), mul(Fw, 6.5));
  RIG = { Fw, Rt, E: [e2[0], H(e2[0], e2[2]) + 1.62, e2[2]] };
  MOON = norm(add(add(Fw, mul(Rt, -.015)), [0, .355, 0]));
  terrain(m); curtains(m);
  // pines over the slopes, thick on the guardian peak and the granite hill below their bare crowns; none on the rock
  const landTb = (x, z) => 2.9 + 2.5 * (1 - clamp((distE(x, z) - 40) / 760)) ** 1.3 + .35;
  const pineAt = (x, z, h, rich) => {
    const y = H(x, z); if (Math.abs(H(x + 3, z) - y) + Math.abs(H(x, z + 3) - y) > 6) return false;
    m.growTb = Math.max(4.5 + (1 - clamp((distE(x, z) - 80) / 700)) * 1.8, landTb(x, z) + 2.1) + R() * .25;
    pine(m, [x, y - .5, z], h, R, rich); return true;
  };
  for (let n = 0, tries = 0; n < 120 && tries < 9000; tries++) {
    const z = lerp(-680, 470, R()), side = R() < .5 ? -1 : 1, x = vCenter(z) + side * (pw(VH, z) + 6 + R() * 140), y = H(x, z);
    if (y < 4 || y > 210) continue;
    if (pineAt(x, z, 6 + R() * 6, false)) n++;
  }
  for (const [cx, cz, cr, top, k] of [[-70, 130, 100, 106, 70], [80, 120, 88, 74, 34], [-170, 60, 90, 70, 20], [175, 70, 110, 76, 20]]) for (let n = 0, tries = 0; n < k && tries < 2000; tries++) {
    const a = R() * 6.28, rr = cr * (.3 + .7 * Math.sqrt(R())), x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr, y = H(x, z);
    if (y < 6 || y > top || riverD(x, z) < 12) continue;
    if (pineAt(x, z, 7 + R() * 6, R() < .3)) n++;
  }
  // autumn maples here and there among them, in muted reds and golds
  for (let n = 0, tries = 0; n < 22 && tries < 3000; tries++) {
    const z = lerp(-40, 300, R()), side = R() < .5 ? -1 : 1, x = vCenter(z) + side * (pw(VH, z) - 14 + R() * 70), y = H(x, z);
    if (y > 70 || riverD(x, z) < 10 || Math.abs(H(x + 3, z) - y) + Math.abs(H(x, z + 3) - y) > 5) continue;
    m.growTb = Math.max(4.8, landTb(x, z) + 2) + R() * .4;
    maple(m, [x, y - .3, z], 6 + R() * 3, R); n++;
  }
  m.growTb = null;
  river(m, R);
  fortress(m);
  // mist lying low in the folds, at the mountains' feet and between the far ridges
  [[-40, 16, 70, 12, 30], [60, 14, 50, 10, 26], [-150, 22, 110, 10, 34], [150, 18, 30, 9, 30], [10, 26, 200, 10, 40], [-200, 34, 300, 10, 46], [120, 30, 260, 9, 42], [-60, 40, 470, 10, 56], [160, 46, 520, 10, 60], [-110, 14, -20, 7, 22]]
    .forEach(([x, y, z, n, sc], i) => cloudBank(m, [x, y, z], n, sc, R, 3.5 + ((i * 7) % 12) * .12, .62));
  palace(m, R);
  out.laneTips = [];
  village(m, R, out.laneTips);
  // the knoll we stand on: silver grass round our feet
  for (let n = 0, k = 0; n < 34 && k < 400; k++) {
    const d = 6.5 + R() * 16, sd = (R() - .5) * 2.2 * d * .75, x = RIG.E[0] + Fw[0] * d + Rt[0] * sd, z = RIG.E[2] + Fw[2] * d + Rt[2] * sd, g = H(x, z) - .06;
    if (Math.abs(sd) < 3 && d < 9) continue;
    stamp(m, 'rise', 6.4 + d * .03 + R() * .5, g); grassClump(m, [x, g, z], .55 + R() * .45, R); n++;
  }
  { // the knoll underfoot: a footpath worn to the tree, short grass, the tree's fallen leaves
    const g = (q) => { const p = RP2(q); return [p[0], Hm(p[0], p[2]) + .02, p[2]]; }, RP2 = (q) => add(RIG.E, add(mul(Rt, q[0]), mul(Fw, q[1])));
    stamp(m, 'ink', 7.0);
    ribbon(m, [[-3.2, -.5], [-2.4, 2.5], [-.6, 4.6], [1.6, 5.9], [3.2, 6.4]].map((q) => { const p = RP2(q); return [p[0], p[2]]; }), .85, mix3(K.earth, K.wall, .25), MT.earth, (x, z) => Hm(x, z) + .035, (u) => lerp(1.05, .6, u));
    for (let n = 0; n < 90; n++) {
      const d = 3 + R() * 9, sd = (R() - .5) * 2 * d * .8, p = g([sd, d]);
      stamp(m, 'rise', 6.6 + R() * .7, p[1]); grassClump(m, add(p, [0, -.05, 0]), .22 + R() * .22, R);
    }
    for (let n = 0; n < 70; n++) {
      const a = R() * 6.28, rr = Math.sqrt(R()) * 3.4, q = [4 + Math.cos(a) * rr * 1.3, 6.5 + Math.sin(a) * rr], p = g(q);
      stamp(m, 'ink', 10.4 + R() * .6); leafAt(m, add(p, [0, .015, 0]), norm([Math.cos(a * 3), -.05, Math.sin(a * 3)]), .13 + R() * .05, [K.leafRed, K.leaf2, K.leaf3, K.leafRed][(R() * 4) | 0], R);
    }
  }
  out.hero = heroTree(m);
  out.mesh = m;
  return out;
}
