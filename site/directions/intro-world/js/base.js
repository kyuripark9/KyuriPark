// base.js: the data, the clock's beats, math, noise, palette and the mesh helpers.
const DATA = /*@DATA*/null;
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const Q = new URLSearchParams(location.search);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SHORT = /*@SHORT*/false; // the five-second intro for the site's front door; the full story is the long one

/* ---------- the clock: every line, key and cue, in seconds ---------- */
// whole sentences on the slip; b starts a new slip (a sentence without one follows on, on the same paper);
// hold: a pause at the sentence's end, in seconds, while the world goes on
const LINES = [
  { at: .4, to: 3.2, text: 'Hi, I’m Kyuri!', b: 1 },
  { at: 3.5, to: 8.6, text: 'I grew up in a town known for magpies, which are thought to bring good luck.', b: 1, hold: .8 },
  { at: 9.0, to: 15.5, text: 'There were persimmon trees we could pick from, but we were always told to leave some for the birds.', b: 1, hold: 1 },
  { at: 15.8, to: 20.2, text: 'A sweet gesture, and a symbol of care, so the magpies remember us.', b: 1, hold: 1 },
  { at: 20.5, to: 25.3, text: 'Now I design with that same care, leaving something sweet for the people who use it.', b: 1, hold: .7 },
];
const SAID = 'I’ll make your products'; // the headline, before its POP!
// the opening: a magpie draws itself on the blank page and flaps; it is whole by her second line, then spreads out into the land
const MAG0 = .5, MAG1 = 2.9, SPREAD0 = 4.6, SPREAD1 = 7.2;
// the world was timed on a build clock of its own: it starts once the magpie has spread, and runs a little quicker than the story
const WT = (t) => (t < 5.6 ? t - 2.7 : t < 11.6 ? 2.9 + (t - 5.6) * 1.3417 : t - .65); // story time -> build time
const TW = (o) => (o < 2.9 ? o + 2.7 : o < 10.95 ? 5.6 + (o - 2.9) / 1.3417 : o + .65); // build time -> story time
const ZOOM0 = 15.5, ZOOM1 = 18.6; // in to the magpie at its persimmon
const P = SHORT ? 2.4 : 26.3;       // POP!
const POPHOLD = SHORT ? 1.5 : 0;    // the short one holds on the word POP!, alone, before the page comes together
const TEMPO = SHORT ? 1.4 : 1;      // how quickly the page comes together then
const END = P + POPHOLD + 3.5 / TEMPO; // the page is built
const tauOf = (t) => (t - P - POPHOLD) * TEMPO; // the page's clock
const burstOf = (t) => t - P;       // the burst's clock: time since POP!
const GRID0 = P - .05;              // the construction grid draws as the page comes together
// as the magpie eats, evening falls: the world dims to blue from the sky and the far hills inward, then its lines light up
// on black, the magpie at its persimmon last. A pause does not stop it.
const NIGHT0 = 16.9, NIGHT1 = 21.4;
const nightAt = (t) => sm(seg(t + since(NIGHT0), NIGHT0, NIGHT1));
// with her last line the drawing goes out, far things first, until only the persimmon is left
const VAN0 = 21.8, VAN1 = 25.6;
const vanAt = (t) => sm(seg(t + since(VAN0), VAN0, VAN1));
// the pauses: at a sentence's end the story waits a beat; the world's own motion (wind, leaves, birds, a magpie eating) goes on
const HOLDAT = LINES.filter((L) => L.hold).map((L) => ({ H: L.to - .34, len: L.hold }));
const HOLDS = []; // each wait: { H: the story's time, d: how long so far }
let HELD = 0, AMB = 0, HW = 0; // all the waiting so far; the ambient clock (story time and waiting); how far into a wait, eased 0..1
const APK = []; // the magpie's pecks while we wait, on the ambient clock
/** The waiting done at or after story time e: it carries on whatever was already under way at e. */
const since = (e) => { let s = 0; for (const h of HOLDS) if (h.H >= e) s += h.d; return s; };
const BEATS = [0, ...LINES.slice(1).filter((L) => L.b).map((L) => L.at), P];

/* ---------- math ---------- */
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const sm = (t) => t * t * (3 - 2 * t);
const eo = (t) => 1 - (1 - t) ** 3;
const eio = (t) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);
const eback = (t) => { const c = 1.7; return t >= 1 ? 1 : 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
const bump = (t, c, w) => Math.exp(-(((t - c) / w) ** 2));
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function rng(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash1 = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* gradient noise, fbm and ridged */
const PERM = new Uint8Array(512);
{ const r = rng(7), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; }
const GX = new Float32Array(256), GY = new Float32Array(256);
for (let i = 0; i < 256; i++) { GX[i] = Math.cos(i * 2.399963); GY[i] = Math.sin(i * 2.399963); }
function noise(x, y) {
  const X = Math.floor(x), Y = Math.floor(y); x -= X; y -= Y;
  const xi = X & 255, yi = Y & 255;
  const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10);
  const g = (h, dx, dy) => GX[h] * dx + GY[h] * dy;
  const aa = PERM[PERM[xi] + yi], ab = PERM[PERM[xi] + yi + 1], ba = PERM[PERM[xi + 1] + yi], bb = PERM[PERM[xi + 1] + yi + 1];
  return lerp(lerp(g(aa, x, y), g(ba, x - 1, y), u), lerp(g(ab, x, y - 1), g(bb, x - 1, y - 1), u), v);
}
function fbm(x, y, o = 4) { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * noise(x * f, y * f); f *= 2.03; a *= .5; } return s; }
function ridged(x, y, o = 5) { let s = 0, a = .5, f = 1, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(noise(x * f, y * f) * 1.45); n *= n; s += a * n * w; w = clamp(n * 1.25); f *= 2.1; a *= .5; } return s; }

/* 4x4 matrices, column-major */
const M4 = {
  I: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  T: (x, y, z) => { const m = M4.I(); m[12] = x; m[13] = y; m[14] = z; return m; },
  S: (s, t = s, u = s) => { const m = M4.I(); m[0] = s; m[5] = t; m[10] = u; return m; },
  Rx: (a) => { const c = Math.cos(a), s = Math.sin(a), m = M4.I(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; },
  Ry: (a) => { const c = Math.cos(a), s = Math.sin(a), m = M4.I(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; },
  Rz: (a) => { const c = Math.cos(a), s = Math.sin(a), m = M4.I(); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; },
};
function mmul(a, b) { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
const mm = (...ms) => ms.reduce(mmul);
function persp(fovy, asp, n, f) { const t = 1 / Math.tan(fovy / 2), m = new Float32Array(16); m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = (2 * f * n) / (n - f); return m; }
function lookAt(e, c, up) { const z = norm(sub(e, c)), x = norm(cross(up, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); }
function inv4(m) {
  const a = m, o = new Float32Array(16);
  const b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4], b03 = a[1] * a[6] - a[2] * a[5];
  const b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6], b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12];
  const b08 = a[8] * a[15] - a[11] * a[12], b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14];
  const d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
  o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * d; o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * d; o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * d; o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * d;
  o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * d; o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * d; o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * d; o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * d;
  o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * d; o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * d; o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * d; o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * d;
  o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * d; o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * d; o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * d; o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * d;
  return o;
}

/* ---------- palette (sRGB 0..1) ---------- */
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const K = {
  bark: hex('#575170'), bark2: hex('#6a5f77'), pine: hex('#5b68a6'), pine2: hex('#7682bb'),
  blossom: hex('#f2b9c8'), blossomW: hex('#fbe8ee'), roof: hex('#6d7598'), ridge: hex('#454d72'), wall: hex('#faf8f3'), timber: hex('#8a7a76'),
  stone: hex('#e6e4e0'), dark: hex('#3e4466'), red: hex('#c36a5c'), green: hex('#86ae9f'), thatch: hex('#dccb9f'), earth: hex('#efe6d3'),
  fruit: hex('#ff7c32'), ripe: hex('#ea561f'), calyx: hex('#3d4b33'), leaf1: hex('#e8a95a'), leaf2: hex('#d9794b'), leaf3: hex('#efc779'),
  bk: hex('#151a2f'), bw: hex('#f8f7f3'), skin: hex('#f2e1d1'), hair: hex('#1b1d2c'), gat: hex('#1a1c28'), bamboo: hex('#c9b27a'),
  pink: hex('#f3c3ca'), jade: hex('#cde2d8'), white: hex('#f6f3ea'), indigo: hex('#7d88bd'), gold: hex('#efd798'), mauve: hex('#d8b3c9'), crimson: hex('#c95f6a'), navy: hex('#4c5687'), jar: hex('#5d4b4c'),
};
const SAEK = [K.crimson, K.gold, K.jade, K.indigo, K.pink];
const HOR = hex('#e8eaf2'), ZEN = hex('#f8f7f3');
let MOON = norm([-.36, .34, -1]);
const MT = { terr: 0, fol: 1, wood: 2, roof: 3, wall: 4, stone: 5, fruit: 6, blos: 7, bk: 8, bw: 9, cloth: 10, earth: 11, paint: 12, thatch: 13, grass: 14, leaf: 15, water: 16, paddy: 17, cloud: 18, smoke: 19, skin: 20 };
Object.assign(K, {
  plaster: hex('#fbfaf6'), pineBark: hex('#8e6f7c'), leafRed: hex('#d0553b'), plume: hex('#efe6d6'), blade: hex('#c9bf9a'), water: hex('#dfe5f1'),
  paddy: hex('#ead08a'), straw: hex('#dcc690'), onggi: hex('#5b4747'), blue: hex('#5e8ea6'), chilli: hex('#c9442f'), cloud: hex('#f7f6f9'),
  tail: hex('#132428'), lid: hex('#4a3a3b'), wood: hex('#9b8580'), paper: hex('#f4efe4'),
  maple1: hex('#d98f78'), maple2: hex('#e2a982'), maple3: hex('#c97d74'),
});

/* ---------- meshes: 14 floats a vertex (position, colour, material, uv, normal, build); a zero normal means a flat facet ---------- */
// build: [how and when it is drawn in (mode × 100 + seconds), and its ground height or its place along a growing tree]
const VF = 14;
const BM = { none: 0, rise: 1, drop: 2, grow: 3, ink: 4, land: 5 };
const bcode = (mode, tb) => BM[mode] * 100 + clamp(tb, 0, 99);
class Mesh {
  constructor() { this.v = []; this.ix = []; this.n = 0; this.X = null; this.B = [0, 0]; }
  /** A vertex; while X (a matrix) is set, everything added is placed by it. */
  p(q, c, m, u = 0, w = 0, nr) {
    let x = q[0], y = q[1], z = q[2], a = 0, b = 0, d = 0;
    if (nr) { a = nr[0]; b = nr[1]; d = nr[2]; }
    const X = this.X;
    if (X) {
      const x2 = X[0] * x + X[4] * y + X[8] * z + X[12], y2 = X[1] * x + X[5] * y + X[9] * z + X[13], z2 = X[2] * x + X[6] * y + X[10] * z + X[14];
      x = x2; y = y2; z = z2;
      if (nr) { const a2 = X[0] * a + X[4] * b + X[8] * d, b2 = X[1] * a + X[5] * b + X[9] * d, d2 = X[2] * a + X[6] * b + X[10] * d; a = a2; b = b2; d = d2; }
    }
    this.v.push(x, y, z, c[0], c[1], c[2], m, u, w, a, b, d, this.B[0], this.B[1]); return this.n++;
  }
  tri(a, b, c) { this.ix.push(a, b, c); }
  quad(a, b, c, d) { this.ix.push(a, b, c, a, c, d); }
  T3(a, b, c, col, mat) { this.p(a, col, mat); this.p(b, col, mat); this.p(c, col, mat); this.ix.push(this.n - 3, this.n - 2, this.n - 1); }
}
const place = (x, y, z, yaw = 0) => mmul(M4.T(x, y, z), M4.Ry(yaw));
/** Smooth normals for the vertices from v0 on, from the triangles from index i0 on. */
function smooth(m, v0 = 0, i0 = 0) {
  const V = m.v, acc = new Float32Array((m.n - v0) * 3);
  for (let i = i0; i < m.ix.length; i += 3) {
    const a = m.ix[i], b = m.ix[i + 1], c = m.ix[i + 2];
    if (a < v0 || b < v0 || c < v0) continue;
    const A = a * VF, B = b * VF, C = c * VF;
    const ux = V[B] - V[A], uy = V[B + 1] - V[A + 1], uz = V[B + 2] - V[A + 2], vx = V[C] - V[A], vy = V[C + 1] - V[A + 1], vz = V[C + 2] - V[A + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) { const o = (k - v0) * 3; acc[o] += nx; acc[o + 1] += ny; acc[o + 2] += nz; }
  }
  for (let k = v0; k < m.n; k++) { const o = (k - v0) * 3, l = Math.hypot(acc[o], acc[o + 1], acc[o + 2]) || 1; V[k * VF + 9] = acc[o] / l; V[k * VF + 10] = acc[o + 1] / l; V[k * VF + 11] = acc[o + 2] / l; }
}
/** A mesh as loose triangles, for things that move: drawn by emit() each frame. */
function partFrom(m) {
  const n = m.ix.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), nrm = new Float32Array(n * 3), mat = new Float32Array(n);
  for (let i = 0; i < n; i++) { const v = m.ix[i] * VF; for (let k = 0; k < 3; k++) { pos[i * 3 + k] = m.v[v + k]; col[i * 3 + k] = m.v[v + 3 + k]; nrm[i * 3 + k] = m.v[v + 9 + k]; } mat[i] = m.v[v + 6]; }
  return { pos, col, nrm, mat, n };
}
const mirror = (p) => ({ pos: p.pos.map((v, i) => (i % 3 === 0 ? -v : v)), col: p.col, nrm: p.nrm.map((v, i) => (i % 3 === 0 ? -v : v)), mat: p.mat, n: p.n });

const ICO = (() => {
  const t = (1 + Math.sqrt(5)) / 2;
  const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
  const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  return { v, f };
})();
function sphere(subs) {
  let v = ICO.v.slice(), f = ICO.f;
  for (let s = 0; s < subs; s++) {
    const cache = new Map(), nf = [];
    const mid = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (!cache.has(k)) { v.push(norm(mul(add(v[a], v[b]), .5))); cache.set(k, v.length - 1); } return cache.get(k); };
    for (const [a, b, c] of f) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); nf.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); }
    f = nf;
  }
  return { v, f };
}
const SPH = [sphere(0), sphere(1), sphere(2), sphere(3)];
const jit = (c, R, k = .07) => (R ? c.map((x) => clamp(x * (1 + (R() - .5) * k))) : c);
/** An ellipsoid; lumpy when R is given; smooth-shaded when soft. */
function blob(m, c, rx, ry, rz, col, mat, R, subs = 0, soft = false) {
  const { v, f } = SPH[subs], b = m.n, cc = jit(col, R);
  for (const q of v) { const j = R ? 1 + (R() - .5) * .3 : 1; m.p([c[0] + q[0] * rx * j, c[1] + q[1] * ry * j, c[2] + q[2] * rz * j], R && !soft ? jit(col, R) : cc, mat, 0, 0, soft ? norm([q[0] / rx, q[1] / ry, q[2] / rz]) : null); }
  for (const [a, bb, cc2] of f) m.tri(b + a, b + bb, b + cc2);
}
const perp = (d) => norm(cross(d, Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0]));
/** A tapered, smooth-sided prism from a to b. */
function limb(m, a, b, ra, rb, col, mat, sides = 5) {
  const d = norm(sub(b, a)), t1 = perp(d), t2 = cross(d, t1), base = m.n;
  for (let k = 0; k < sides; k++) {
    const an = (k / sides) * Math.PI * 2, cs = Math.cos(an), sn = Math.sin(an), r = add(mul(t1, cs), mul(t2, sn));
    m.p(add(a, mul(r, ra)), col, mat, 0, 0, r);
    m.p(add(b, mul(r, rb)), col, mat, 0, 0, r);
  }
  for (let k = 0; k < sides; k++) { const i = base + k * 2, j = base + ((k + 1) % sides) * 2; m.quad(i, j, j + 1, i + 1); }
}
/** A smooth tube through pts with radii rads; frames carried along so it never twists; a point closes the end. */
function tube(m, pts, rads, col, mat, sides = 6, cap = true, colAt = null, onRing = null) {
  const n = pts.length, base = m.n;
  let T = norm(sub(pts[1], pts[0])), N = perp(T);
  for (let i = 0; i < n; i++) {
    if (onRing) onRing(i);
    const Ti = i < n - 1 ? norm(sub(pts[i + 1], pts[i])) : T, tg = i === 0 ? Ti : norm(add(T, Ti));
    N = norm(sub(N, mul(tg, dot(N, tg)))); const B = cross(tg, N), c = colAt ? colAt(i / (n - 1)) : col;
    for (let k = 0; k < sides; k++) { const a = (k / sides) * Math.PI * 2, r = add(mul(N, Math.cos(a)), mul(B, Math.sin(a))); m.p(add(pts[i], mul(r, rads[i])), c, mat, 0, 0, r); }
    T = Ti;
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) { const a = base + i * sides + k, b = base + i * sides + ((k + 1) % sides); m.quad(a, b, b + sides, a + sides); }
  if (cap) { const e = m.p(add(pts[n - 1], mul(T, rads[n - 1] * 1.2)), colAt ? colAt(1) : col, mat, 0, 0, T); for (let k = 0; k < sides; k++) m.tri(base + (n - 1) * sides + k, base + (n - 1) * sides + ((k + 1) % sides), e); }
}
/** Rings around the y axis: [y, rx, rz?, ox?, oz?]; cols per ring (the band under a ring takes its colour). */
function loftY(m, rings, sides, cols, mat, caps = true) {
  const base = m.n, many = Array.isArray(cols[0]);
  rings.forEach((r, i) => {
    const [y, rx, rz = rx, ox = 0, oz = 0] = r, col = many ? cols[Math.min(i, cols.length - 1)] : cols;
    for (let k = 0; k < sides; k++) { const a = (k / sides) * Math.PI * 2; m.p([ox + Math.cos(a) * rx, y, oz + Math.sin(a) * rz], col, mat, a, y, [Math.cos(a), 0, Math.sin(a)]); }
  });
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sides; k++) { const a = base + i * sides + k, b = base + i * sides + ((k + 1) % sides); m.quad(a, b, b + sides, a + sides); }
  if (caps) for (const i of [0, rings.length - 1]) {
    const [y, , , ox = 0, oz = 0] = rings[i], c = m.p([ox, y, oz], many ? cols[Math.min(i, cols.length - 1)] : cols, mat);
    for (let k = 0; k < sides; k++) m.tri(base + i * sides + k, base + i * sides + ((k + 1) % sides), c);
  }
}
function box(m, cx, y0, cz, sx, sy, sz, col, mat) {
  const x0 = cx - sx / 2, x1 = cx + sx / 2, z0 = cz - sz / 2, z1 = cz + sz / 2, y1 = y0 + sy;
  const F = (a, b, c, d, u0, u1, h) => { const i = m.n; m.p(a, col, mat, u0, 0); m.p(b, col, mat, u1, 0); m.p(c, col, mat, u1, h); m.p(d, col, mat, u0, h); m.quad(i, i + 1, i + 2, i + 3); };
  F([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], x0, x1, sy);
  F([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], x1, x0, sy);
  F([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], z1, z0, sy);
  F([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], z0, z1, sy);
  F([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 0, 0, 0);
  F([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 0, 0, 0);
}
