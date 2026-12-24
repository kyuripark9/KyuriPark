// The a of About's sentence (components/about/Letter.astro) and what it turns into: the same letter in
// Amibes Display, made in TypeLab, and in three of TypeLab's own fonts. Writes site/src/data/letter.json:
//   d       the letter at rest, its true outline
//   steps   from one letter to the next and round to the first: two outlines of as many points each, paired
//           so that a point travels to the same part of the next letter (dynamic time warping)
// Run from site/, where fontkitten is: TYPELAB=path/to/TypeLab node ../tools/about/words/letter.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const W = 480, H = 440, FOOT = 374, TALL = 308, WIDE = 330; // the drawing, and the letter's room in it
const OTHERS = ['Bulwark-700', 'Gumdrop-700', 'Cathedral-400'];
const N = 110; // points round a contour before pairing

/** Contours of cubic segments: [p0, c1, c2, p1]. */
const amibes = await (async () => {
  const { create } = await import(createRequire(join(process.cwd(), 'package.json')).resolve('fontkitten'));
  const font = create(readFileSync(new URL('../../../assets/fonts/amibes-display-400.woff2', import.meta.url)));
  const contours = [];
  let at, first, now;
  for (const { command, args: a } of font.glyphForCodePoint(97).path.commands) {
    if (command === 'moveTo') { contours.push((now = [])); at = first = a; }
    if (command === 'lineTo') { now.push([at, at, a, a]); at = a; }
    if (command === 'bezierCurveTo') { now.push([at, a.slice(0, 2), a.slice(2, 4), a.slice(4)]); at = a.slice(4); }
    if (command === 'quadraticCurveTo') {
      const [q, p] = [a.slice(0, 2), a.slice(2)];
      now.push([at, at.map((v, i) => v + (2 / 3) * (q[i] - v)), p.map((v, i) => v + (2 / 3) * (q[i] - v)), p]);
      at = p;
    }
    if (command === 'closePath' && Math.hypot(at[0] - first[0], at[1] - first[1]) > 0.01) now.push([at, at, first, first]);
  }
  return contours;
})();
const own = (name) =>
  JSON.parse(readFileSync(join(process.env.TYPELAB, 'fonts', `${name}.json`), 'utf8')).glyphs.a[1].map((c) =>
    c.map((p, i) => {
      const q = c[(i + 1) % c.length];
      return [[p[0], p[1]], [p[4] ?? p[0], p[5] ?? p[1]], [q[2] ?? q[0], q[3] ?? q[1]], [q[0], q[1]]];
    }));

const cubic = ([a, b, c, d], t) => [0, 1].map((i) => (1 - t) ** 3 * a[i] + 3 * (1 - t) ** 2 * t * b[i] + 3 * (1 - t) * t * t * c[i] + t ** 3 * d[i]);
/** A contour as many points, its corners among them. */
const flat = (contour) => contour.flatMap((s) => Array.from({ length: 24 }, (_, i) => cubic(s, i / 24)));
const area = (p) => p.reduce((sum, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return sum + x * v - u * y; }, 0) / 2;

/** Into the drawing: on its foot, as large as its room lets it. */
function fit(contours) {
  const all = contours.flatMap(flat);
  const [x0, x1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))];
  const [y0, y1] = [Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
  const k = Math.min(TALL / (y1 - y0), WIDE / (x1 - x0));
  const put = ([x, y]) => [W / 2 + (x - (x0 + x1) / 2) * k, FOOT - (y - y0) * k - (TALL - (y1 - y0) * k) / 2];
  const placed = contours.map((c) => c.map((s) => s.map(put)));
  return placed.sort((a, b) => Math.abs(area(flat(b))) - Math.abs(area(flat(a)))); // the outside first
}
/** N points at even steps along a contour, all contours turning the same way. */
function even(contour) {
  let p = flat(contour);
  if (area(p) < 0) p = p.reverse();
  const run = [0];
  p.forEach((a, i) => { const b = p[(i + 1) % p.length]; run.push(run[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); });
  const total = run.at(-1);
  let i = 0;
  return Array.from({ length: N }, (_, n) => {
    const at = (n / N) * total;
    while (run[i + 1] < at) i += 1;
    const [a, b] = [p[i], p[(i + 1) % p.length]];
    const t = (at - run[i]) / (run[i + 1] - run[i] || 1);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  });
}
/** Points of two contours paired in order round both, by where they are and which way they head. */
function pair(A, B) {
  const way = (p, i) => { const [a, b] = [p[(i + N - 2) % N], p[(i + 2) % N]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const wa = A.map((_, i) => way(A, i));
  const wb = B.map((_, i) => way(B, i));
  const cost = (i, j) => Math.hypot(A[i][0] - B[j][0], A[i][1] - B[j][1]) + 70 * (1 - wa[i][0] * wb[j][0] - wa[i][1] * wb[j][1]);
  let best = { c: Infinity };
  for (let turn = 0; turn < N; turn += 2) {
    const D = Array.from({ length: N + 1 }, () => new Float64Array(N + 1).fill(Infinity));
    D[0][0] = cost(0, turn);
    for (let i = 0; i <= N; i += 1) for (let j = 0; j <= N; j += 1) {
      if (!i && !j) continue;
      const c = cost(i % N, (j + turn) % N);
      D[i][j] = Math.min(i && j ? D[i - 1][j - 1] + c : Infinity, i ? D[i - 1][j] + c * 1.15 : Infinity, j ? D[i][j - 1] + c * 1.15 : Infinity);
    }
    if (D[N][N] < best.c) best = { c: D[N][N], D, turn };
  }
  const out = [];
  for (let i = N, j = N; i || j; ) {
    out.push([A[i % N], B[(j + best.turn) % N]]);
    const [a, b, c] = [i && j ? best.D[i - 1][j - 1] : Infinity, i ? best.D[i - 1][j] : Infinity, j ? best.D[i][j - 1] : Infinity];
    if (a <= b && a <= c) { i -= 1; j -= 1; } else if (b <= c) i -= 1; else j -= 1;
  }
  return out;
}

const letters = [amibes, ...OTHERS.map(own)].map(fit);
const round = (p) => p.flatMap((v) => v.map(Math.round));
const steps = letters.map((from, n) => {
  const to = letters[(n + 1) % letters.length];
  return from.map((contour, i) => {
    const both = pair(even(contour), even(to[i]));
    return [round(both.map((p) => p[0])), round(both.map((p) => p[1]))];
  });
});
const s = (p) => p.map((v) => +v.toFixed(1)).join(' ');
const d = letters[0].map((c) => `M${s(c[0][0])}${c.map((q) => `C${s(q[1])} ${s(q[2])} ${s(q[3])}`).join('')}Z`).join('');
writeFileSync(new URL('../../../site/src/data/letter.json', import.meta.url), `${JSON.stringify({ d, steps })}\n`);
