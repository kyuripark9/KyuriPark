// 029 (the meerkat): its green and blue laid back over its red, so the glow has no colored fringes.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const sharp = createRequire(new URL('../../site/', import.meta.url))('sharp');
const from = fileURLToPath(new URL('../../assets/images/archive/029.jpg', import.meta.url));
const { data: d, info: { width: W, height: H } } = await sharp(from).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const at = (c, x, y) => d[(y * W + x) * 3 + c];
/** How far a channel lies from the red around a place: the shift whose edges agree best. */
function shift(c, cx, cy, half = 170, far = 14) {
  let best = [-2, 0, 0];
  const edge = (k, x, y) => at(k, x + 2, y) - at(k, x - 2, y), rise = (k, x, y) => at(k, x, y + 2) - at(k, x, y - 2);
  for (let sy = -far; sy <= far; sy++) for (let sx = -far; sx <= far; sx++) {
    let ab = 0, aa = 0, bb = 0;
    for (let y = cy - half; y < cy + half; y += 5) for (let x = cx - half; x < cx + half; x += 5) {
      if (x < 20 || y < 20 || x >= W - 20 || y >= H - 20) continue;
      const a = edge(0, x, y), b = edge(c, x + sx, y + sy), e = rise(0, x, y), f = rise(c, x + sx, y + sy);
      ab += a * b + e * f; aa += a * a + e * e; bb += b * b + f * f;
    }
    const r = ab / Math.sqrt(aa * bb + 1);
    if (r > best[0]) best = [r, sx, sy];
  }
  return best;
}
// Only the glow is out of line, not the body's own edge: measured where the glow is, and moved only there.
const glow = new Uint8Array(W * H).map((_, n) => { const r = d[n * 3], g = d[n * 3 + 1], b = d[n * 3 + 2], hi = Math.max(r, g, b), lo = Math.min(r, g, b); return hi > 50 && (hi - lo) / hi > 0.3 ? 255 : 0; });
const places = [];
for (let y = 460; y < 1950; y += 110) for (let x = 330; x < 1000; x += 110) {
  let n = 0; for (let b = -90; b < 90; b += 6) for (let a = -90; a < 90; a += 6) if (glow[Math.min(H - 1, y + b) * W + x + a]) n++;
  if (n > 190) places.push([x, y]);
}
const found = [1, 2].map((c) => places.map(([x, y]) => [x, y, ...shift(c, x, y, 110, 24)]).filter((p) => p[2] > 0.6));
/** The shift as a plane over the picture (least squares, the odd ones left out). */
function plane(pts, k) {
  let use = pts, w = [0, 0, 0];
  for (let t = 0; t < 4; t++) {
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], B = [0, 0, 0];
    for (const p of use) { const v = [1, p[0] / 1000, p[1] / 1000]; for (let i = 0; i < 3; i++) { B[i] += v[i] * p[k]; for (let j = 0; j < 3; j++) A[i][j] += v[i] * v[j]; } }
    const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const D = det(A); w = [0, 1, 2].map((c) => det(A.map((r, i) => r.map((v, j) => (j === c ? B[i] : v)))) / D);
    use = pts.filter((p) => Math.abs(w[0] + w[1] * p[0] / 1000 + w[2] * p[1] / 1000 - p[k]) < 3.5);
  }
  console.log(pts.length, use.length, w.map((v) => v.toFixed(1)).join(' ')); return (x, y) => w[0] + w[1] * x / 1000 + w[2] * y / 1000;
}
const mask = await sharp(Buffer.from(glow), { raw: { width: W, height: H, channels: 1 } }).blur(14).toColourspace('b-w').raw().toBuffer();
// The white ground, from the picture's sides in: the body's edge against it stays as it was.
const ground = new Uint8Array(W * H), todo = [];
const see = (n) => { if (!ground[n] && Math.min(d[n * 3], d[n * 3 + 1], d[n * 3 + 2]) > 120) { ground[n] = 255; todo.push(n); } };
for (let y = 0; y < H; y++) { see(y * W); see(y * W + W - 1); }
for (let x = 0; x < W; x++) { see(x); see((H - 1) * W + x); }
for (let y = 1040; y < 1130; y += 6) for (let x = 250; x < 370; x += 6) see(y * W + x); // the gap under the arm
while (todo.length) { const n = todo.pop(), x = n % W; if (x) see(n - 1); if (x < W - 1) see(n + 1); if (n >= W) see(n - W); if (n < W * (H - 1)) see(n + W); }
const near = await sharp(Buffer.from(ground), { raw: { width: W, height: H, channels: 1 } }).blur(16).toColourspace('b-w').raw().toBuffer();
const pick = (c, x, y) => { x = Math.min(W - 2, Math.max(0, x)); y = Math.min(H - 2, Math.max(0, y)); const X = x | 0, Y = y | 0, a = x - X, b = y - Y; return at(c, X, Y) * (1 - a) * (1 - b) + at(c, X + 1, Y) * a * (1 - b) + at(c, X, Y + 1) * (1 - a) * b + at(c, X + 1, Y + 1) * a * b; };
const out = Buffer.from(d);
[1, 2].forEach((c, i) => {
  const fx = plane(found[i], 3), fy = plane(found[i], 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const n = y * W + x, k = Math.min(1, mask[n] / 26) * Math.max(0, 1 - near[n] / 14) * (x > 1000 ? 0 : 1); /* the tail is in line already */ if (k) out[(y * W + x) * 3 + c] = at(c, x, y) * (1 - k) + pick(c, x + fx(x, y), y + fy(x, y)) * k; }
});
await sharp(out, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 92, chromaSubsampling: '4:4:4' }).toFile(fileURLToPath(new URL('../../assets/images/archive/029-clean.jpg', import.meta.url)));
