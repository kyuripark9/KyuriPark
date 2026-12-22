// fx.js: the overlay and the page's assembly: the construction grid, the burst, POP!, the hand-off of every dot and letter.
const fx = $('#fx'), cx = fx.getContext('2d');
const PAPER = [250, 249, 246], INK = [31, 39, 90], PERS = [255, 124, 50];
const HAND = 1.0; // when the headline's letters start to come in
let LAY = null, BURST = null, FACE = null;
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function sizeFx() { const d = Math.min(devicePixelRatio || 1, 2); fx.width = innerWidth * d; fx.height = innerHeight * d; cx.setTransform(d, 0, 0, d, 0, 0); }
function viewProj(cam) { const asp = innerWidth / innerHeight; return mmul(persp(cam.fov * (asp < 1 ? 1.32 : 1), asp, cam.near, FAR), lookAt(cam.p, add(cam.p, cam.f), cam.u)); }
function projectWith(m, p) { const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [((x / w + 1) / 2) * innerWidth, ((1 - y / w) / 2) * innerHeight]; }

/* ---------- where everything on the page stands ---------- */
const BUILD = new Map(); // element -> the time (after POP) it comes in
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** A portrait dot's colour on the dark: kind 0 the white; 1 her hair (and 3, her eyes), greys, lighter where it shines; 2 the denim. */
const faceCol = (k, t) => (k === 1 || k === 3 ? lerp3([76, 76, 76], [156, 156, 154], t) : k === 2 ? lerp3([74, 100, 148], [140, 166, 212], t) : PAPER);
function measure() {
  const r = (el) => el.getBoundingClientRect();
  const hero = $('.hero'), cs = getComputedStyle(hero), hr = r(hero);
  const cols = cs.gridTemplateColumns.split(' ').map(parseFloat), gap = parseFloat(cs.columnGap) || 0;
  let x = hr.left + parseFloat(cs.paddingLeft); const vx = [];
  cols.forEach((w) => { vx.push(x); x += w; vx.push(x); x += gap; });
  const h1 = r($('h1')), proof = r($('.proof')), cta = r($('.cta')), pic = r($('#face')), hd = r($('.hd')), work = r($('.work h2'));
  const hy = [hd.bottom, h1.top, h1.bottom, proof.top, cta.bottom, work.top].map((v) => Math.round(v) + .5);
  const n = 24, map = new Map(), used = new Set();
  for (const y of hy) { let best = -1, bd = 1e9; for (let i = 0; i < n; i++) { const d = Math.abs((innerHeight * (i + .5)) / n - y); if (!used.has(i) && d < bd) { bd = d; best = i; } } used.add(best); map.set(best, y); }
  const ps = r($('.pop')), sc = ps.height / 16;
  const pop = DATA.pop.cells.map(([c, rw, s]) => ({ c, x: ps.left + (c + .5) * sc, y: ps.top + (rw + .5) * sc, r: s * DATA.pop.dot * .5 * sc, s }));
  const ls = r($('.logo svg')), lsc = ls.width / 20;
  const logo = DATA.logo.filter(([, y]) => y >= 1).map(([lx, ly]) => ({ x: ls.left + lx * lsc, y: ls.top + (ly - 1) * lsc, r: .44 * lsc }));
  const cell = pic.width / DATA.kyuri.cols;
  const face = DATA.kyuri.cells.filter(([c, rw]) => c % 2 === 0 && rw % 2 === 0).map(([c, rw, s, k, t]) => ({ x: pic.left + (c + .5) * cell, y: pic.top + (rw + .5) * cell, r: Math.max(s, .5) * DATA.kyuri.dot * .5 * cell * 1.75, lx: (c + .5) * cell, ly: (rw + .5) * cell, col: faceCol(k, t) }));
  const boxes = [...BUILD.keys()].filter((el) => !el.closest('.hd')).map((el) => ({ b: r(el), a: BUILD.get(el) }));
  boxes.push({ b: h1, a: HAND + .4 }, { b: pic, a: 1.6 }, ...$$('.ph').map((el, i) => ({ b: r(el), a: 2.2 + i * .14 })));
  LAY = { vx, hy, map, pop, logo, face, boxes, pic, cell };
}

/* ---------- the burst ---------- */
/** The persimmon as ~1700 dots, ready to burst: src = { c: its middle on the screen, Rs: its radius, sx, sy: its shape, ct: its top }. */
function makeBurst(src) {
  const { c, Rs, sx, sy } = src;
  const N = 1700, pitch = Math.max(src.minPitch || 5.5, Math.sqrt((Math.PI * Rs * Rs * sx * sy) / N)), R = rng(77), dots = [];
  let row = 0;
  for (let gy = -Rs * sy; gy <= Rs * sy; gy += pitch * .866, row++) for (let gx = -Rs * sx + (row % 2) * pitch * .5; gx <= Rs * sx; gx += pitch) {
    const nx = gx / (Rs * sx), ny = gy / (Rs * sy); if (nx * nx + ny * ny > 1) continue;
    const x = c[0] + gx + (R() - .5) * pitch * .25, y = c[1] + gy + (R() - .5) * pitch * .25;
    // the fruit's own light: lit from above left, a highlight, the deep side ripe red
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), lt = clamp(.55 + .45 * (-nx * .45 - ny * .55 + nz * .7) - .35);
    let col = mixc([214, 62, 22], [255, 128, 52], sm(clamp(lt * 1.4)));
    col = mixc(col, [255, 196, 140], Math.pow(clamp(1 - Math.hypot(nx + .38, ny + .42) / .3), 2) * .8);
    const lum = (col[0] * .3 + col[1] * .59 + col[2] * .11) / 255;
    // the outer dots go first and fastest, the middle ones a moment later: it opens from its skin
    const l = Math.hypot(gx, gy) || 1, rr = Math.hypot(nx, ny), sp = (1150 + R() * 700) * (.62 + .38 * rr), wob = (R() - .5) * .5;
    const ux = gx / l, uy = gy / l, ca = Math.cos(wob), sa = Math.sin(wob);
    dots.push({ x0: x, y0: y, col, r0: pitch * (.34 + .16 * Math.sqrt(lum)), vx: (ux * ca - uy * sa) * sp, vy: (ux * sa + uy * ca) * sp - 140, j: R(), d0: (1 - rr) * .045, rr, kind: 'fall' });
  }
  for (let i = dots.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [dots[i], dots[j]] = [dots[j], dots[i]]; }
  // the big word: by default in the middle of the page; src.wordC, src.wordW put it elsewhere, at another size
  const bw = src.wordW || Math.min(innerWidth * (innerWidth < 700 ? .74 : .52), 760), bc = bw / 48, bx = src.wordC ? src.wordC[0] : innerWidth / 2, by = src.wordC ? src.wordC[1] : innerHeight * .43;
  let k = 0;
  for (const p of LAY.pop) { const d = dots[k++]; if (!d) break; Object.assign(d, { kind: 'pop', big: [bx + (p.c + .5 - 24) * bc, by + (DATA.pop.cells[k - 1][1] + .5 - 8) * bc], bigR: p.s * DATA.pop.dot * .5 * bc, small: [p.x, p.y], smallR: p.r, cd: (p.c / 48) * .14 }); }
  if (!src.wordOnly) { // the short one sends every other dot away with the burst, so the word holds alone
    for (const p of LAY.logo) { const d = dots[k++]; if (!d) break; Object.assign(d, { kind: 'logo', to: [p.x, p.y], tr: p.r }); }
    for (const p of LAY.face) { const d = dots[k++]; if (!d) break; Object.assign(d, { kind: 'face', to: [p.x, p.y], tr: p.r, tcol: p.col }); }
  }
  // the calyx: its four sepals and the stalk, thrown up off the top, turning as they fall
  const ct = src.ct, cal = [];
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .62 + (R() - .5) * .3, v = 620 + R() * 320; cal.push({ x: ct[0] + (i - 2) * Rs * .08, y: ct[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v - 200, w: (R() - .5) * 18, a0: R() * 6.28, L: Rs * (i === 2 ? .13 : .22), stalk: i === 2 }); }
  return { dots, c, Rs, cal, bc: [bx, by], zf: 1, instant: !!src.instant };
}
function bpos(d, tau) { tau -= d.d0 || 0; if (tau <= 0) return [d.x0, d.y0]; const k = 3.1, e = 1 - Math.exp(-k * tau); return [d.x0 + (d.vx * e) / k, d.y0 + (d.vy * e) / k + (420 / k) * (tau - e / k)]; }
/** A dot at tau (the burst's clock; pt, the page's, which the word waits on before it goes to the headline): where, how big, what colour, how solid; null when it is gone. */
function dotAt(d, tau, pt = tau) {
  let p = bpos(d, tau), r = d.r0, col = d.col, a = 1;
  if (tau < 0) a = seg(tau, -.14, -.03);
  else if (d.kind === 'pop') {
    // instant: the word is there the moment the fruit goes, snapping to its size with a little overshoot, hot for an instant
    const ins = BURST.instant, z = BURST.zf * (ins ? 1 - .28 * Math.exp(-9 * tau) * Math.cos(16 * tau) : 1), bg = [BURST.bc[0] + (d.big[0] - BURST.bc[0]) * z, BURST.bc[1] + (d.big[1] - BURST.bc[1]) * z];
    const u = ins ? 1 : eio(seg(tau, .18 + d.j * .14, .8 + d.j * .14)); p = [lerp(p[0], bg[0], u), lerp(p[1], bg[1], u)]; r = lerp(r, d.bigR * z, u);
    col = ins ? mixc(PERS, [255, 214, 170], .7 * Math.exp(-tau * 9)) : mixc(col, PERS, u);
    const v = eio(seg(pt, 1.12 + d.cd, 1.6 + d.cd)); p = [lerp(p[0], d.small[0], v), lerp(p[1], d.small[1], v)]; r = lerp(r, d.smallR, v);
    if (pt > 1.76) return null;
  } else if (d.kind === 'logo') {
    const u = eio(seg(tau, .62 + d.j * .3, 1.3 + d.j * .3)); p = [lerp(p[0], d.to[0], u), lerp(p[1], d.to[1], u)]; r = lerp(r, d.tr, u); col = mixc(col, PAPER, u);
    if (tau > 1.7) return null;
  } else if (d.kind === 'face') {
    const u = eio(seg(tau, .72 + d.j * .36, 1.42 + d.j * .36)); p = [lerp(p[0], d.to[0], u), lerp(p[1], d.to[1], u)]; r = lerp(r, d.tr, u); col = mixc(col, d.tcol, sm(u));
    if (tau > 1.84) return null;
  } else { a = 1 - sm(seg(tau, .45 + d.j * .3, 1.0 + d.j * .4)); if (a <= 0) return null; }
  return { p, r, col, a };
}
function drawBurst(tau, pt = tau) {
  if (!BURST || tau < (BURST.pre ? 0 : -.14) || pt > 1.9) return;
  const B = BURST;
  // the ring of air it makes as it goes
  if (tau > 0 && tau < .55) for (const [dl, w0, k, col] of [[0, 5, .9, PERS], [.05, 2, .5, PAPER]]) {
    const v = seg(tau, dl, .55), g = eo(v); if (v <= 0 || v >= 1) continue;
    cx.strokeStyle = rgb(col, k * (1 - v) ** 1.6); cx.lineWidth = lerp(w0, .6, g); cx.beginPath(); cx.arc(B.c[0], B.c[1], B.Rs * (1.05 + 2.7 * g), 0, 6.2832); cx.stroke();
  }
  // each dot; in the first instants, fast ones are drawn as short streaks along their way
  cx.lineCap = 'round';
  const late = []; // an instant word is drawn last, over the spray
  for (const d of B.dots) {
    if (B.instant && d.kind === 'pop') { late.push(d); continue; }
    const q = dotAt(d, tau, pt); if (!q) continue;
    const r = Math.max(.3, q.r);
    if (tau > 0 && tau < .16 && !(B.instant && d.kind === 'pop')) {
      const q0 = dotAt(d, tau - .009, pt - .009), dx = q0 ? q.p[0] - q0.p[0] : 0, dy = q0 ? q.p[1] - q0.p[1] : 0;
      if (dx * dx + dy * dy > r * r * .6) { cx.strokeStyle = rgb(q.col, q.a); cx.lineWidth = 2 * r; cx.beginPath(); cx.moveTo(q.p[0] - dx, q.p[1] - dy); cx.lineTo(q.p[0], q.p[1]); cx.stroke(); continue; }
    }
    cx.fillStyle = rgb(q.col, q.a); cx.beginPath(); cx.arc(q.p[0], q.p[1], r, 0, 6.2832); cx.fill();
  }
  for (const d of late) { const q = dotAt(d, tau, pt); if (!q) continue; cx.fillStyle = rgb(q.col, q.a); cx.beginPath(); cx.arc(q.p[0], q.p[1], Math.max(.3, q.r), 0, 6.2832); cx.fill(); }
  // the calyx
  if (tau > 0 && tau < .8) {
    const a = 1 - sm(seg(tau, .35, .75)), k = 2.6, e = 1 - Math.exp(-k * tau);
    for (const c of B.cal) {
      const x = c.x + (c.vx * e) / k, y = c.y + (c.vy * e) / k + (1300 / k) * (tau - e / k), an = c.a0 + c.w * e / 2, ca = Math.cos(an), sa = Math.sin(an);
      cx.fillStyle = rgb([98, 118, 84], a); cx.beginPath();
      if (c.stalk) { const L = c.L, w = L * .18; cx.moveTo(x - ca * L / 2 - sa * w, y - sa * L / 2 + ca * w); cx.lineTo(x + ca * L / 2 - sa * w, y + sa * L / 2 + ca * w); cx.lineTo(x + ca * L / 2 + sa * w, y + sa * L / 2 - ca * w); cx.lineTo(x - ca * L / 2 + sa * w, y - sa * L / 2 - ca * w); }
      else { const L = c.L, w = L * .42; cx.moveTo(x - ca * L / 2, y - sa * L / 2); cx.quadraticCurveTo(x - sa * w, y + ca * w, x + ca * L / 2, y + sa * L / 2); cx.quadraticCurveTo(x + sa * w, y - ca * w, x - ca * L / 2, y - sa * L / 2); }
      cx.fill();
    }
  }
  cx.lineCap = 'butt';
}

/* ---------- the grid, the contours flattening into it, and the boxes ---------- */
function drawGrid(tau) {
  if (tau < -.05 || tau > 3.3 || !LAY) return;
  const g = seg(tau, 0, 2.1), post = sm(seg(tau, 0, .2)), out = 1 - sm(seg(tau, 2.5, 3.3));
  const col = PAPER, a = (.2 - .07 * post) * out;
  cx.lineWidth = 1;
  LAY.vx.forEach((x, i) => { const u = eo(seg(g * 1.7 - (i % 2) * .05 - i * .025, 0, 1)); if (u <= 0) return; cx.strokeStyle = rgb(col, a * (i % 2 ? .55 : 1)); cx.beginPath(); cx.moveTo(Math.round(x) + .5, 0); cx.lineTo(Math.round(x) + .5, innerHeight * u); cx.stroke(); });
  LAY.hy.forEach((y, i) => { const u = eo(seg(g * 1.7 - .35 - i * .06, 0, 1)); if (u <= 0) return; cx.strokeStyle = rgb(col, a * .9); cx.beginPath(); cx.moveTo(0, y); cx.lineTo(innerWidth * u, y); cx.stroke(); });
  const pa = a * 1.2 * sm(seg(g, .6, 1));
  if (pa > 0) { cx.strokeStyle = rgb(col, Math.min(1, pa)); cx.beginPath(); for (let i = 0; i < LAY.vx.length; i += 2) for (const y of LAY.hy) { const x = Math.round(LAY.vx[i]) + .5; cx.moveTo(x - 5, y); cx.lineTo(x + 5, y); cx.moveTo(x, y - 5); cx.lineTo(x, y + 5); } cx.stroke(); }
}
function drawContours(tau) {
  if (!LAY || tau < .06 || tau > 2) return;
  const n = 24, flat = eio(seg(tau, .3, 1.15)), amp = (1 - flat) * innerHeight * .042;
  cx.lineWidth = 1;
  for (let i = 0; i < n; i++) {
    const y0 = (innerHeight * (i + .5)) / n, tgt = LAY.map.get(i);
    if (tgt == null && i % 2) continue;
    const a = .3 * sm(seg(tau, .06, .22)) * (tgt != null ? 1 - .85 * sm(seg(tau, 1.3, 2)) : 1 - sm(seg(tau, .75, 1.2)));
    if (a <= .005) continue;
    const yc = tgt != null ? lerp(y0, tgt, flat) : y0;
    cx.strokeStyle = rgb(PAPER, a); cx.beginPath();
    for (let x = -10; x <= innerWidth + 20; x += 18) { const y = yc + amp * noise(x * .0042 + 3, i * 1.37) * 1.7; x < 0 ? cx.moveTo(x, y) : cx.lineTo(x, y); }
    cx.stroke();
  }
}
function drawBoxes(tau) {
  if (!LAY || tau < .5 || tau > 3.4) return;
  cx.lineWidth = 1;
  for (const { b, a } of LAY.boxes) {
    const al = .26 * eo(seg(tau, a - .65, a - .2)) * (1 - sm(seg(tau, a + .15, a + .6)));
    if (al <= .005) continue;
    cx.strokeStyle = rgb(PAPER, al); cx.setLineDash([3, 4]); cx.strokeRect(Math.round(b.left) + .5, Math.round(b.top) + .5, Math.round(b.width), Math.round(b.height)); cx.setLineDash([]);
    cx.strokeStyle = rgb(PAPER, Math.min(1, al * 1.6)); cx.beginPath();
    for (const [x, y, sx, sy] of [[b.left, b.top, 1, 1], [b.right, b.top, -1, 1], [b.left, b.bottom, 1, -1], [b.right, b.bottom, -1, -1]]) { const X = Math.round(x) + .5, Y = Math.round(y) + .5; cx.moveTo(X + sx * 9, Y); cx.lineTo(X, Y); cx.lineTo(X, Y + sy * 9); }
    cx.stroke();
  }
}
let fxDirty = true;
/** The overlay at story time t: pre(t) draws what comes before POP! while preLive; then the burst and the page's construction lines. */
function drawFx(t, preLive, pre) {
  // the overlay is empty when there is nothing on it; leave it alone then, so the page composites nothing extra
  const bt = burstOf(t), tau = tauOf(t), live = LAY && (preLive || (bt >= -.2 && tau <= 3.4));
  if (fxDirty || live) cx.clearRect(0, 0, innerWidth, innerHeight);
  fxDirty = !!live;
  if (!live) return;
  if (preLive) pre(t);
  drawGrid(tau); drawContours(tau); drawBoxes(tau); drawBurst(bt, tau);
}

/* ---------- the portrait: coarse dots land, then the detail fills in ---------- */
const faceC = $('#face'), fcx = faceC.getContext('2d');
let faceDone = false;
function drawFace(tau) {
  if (!LAY) return;
  const d = Math.min(devicePixelRatio || 1, 2), W2 = LAY.pic.width;
  if (faceC.width !== Math.round(W2 * d)) { faceC.width = Math.round(W2 * d); faceC.height = Math.round(W2 * d); faceDone = false; }
  if (tau >= 2.9 && faceDone) return;
  fcx.setTransform(d, 0, 0, d, 0, 0); fcx.clearRect(0, 0, W2, W2);
  const f0 = SHORT ? 1.5 : 1.84; // with no dots flying to it, the short one's portrait fades in where they would have landed
  if (tau < f0) { faceDone = false; return; }
  if (!FACE) {
    const cs = DATA.kyuri.cells, R = rng(3);
    FACE = cs.map(([c, rw, s, kd, lt]) => ({ c, rw, s, col: rgb(faceCol(kd, lt)), k: Math.hypot(c - 36, rw - 30) + R() * 14 })).sort((a, b) => a.k - b.k);
  }
  const cell = W2 / DATA.kyuri.cols, ca = (1 - sm(seg(tau, 1.95, 2.7))) * (SHORT ? sm(seg(tau, f0, 1.9)) : 1);
  if (ca > 0) for (const p of LAY.face) { fcx.fillStyle = rgb(p.col, ca); fcx.beginPath(); fcx.arc(p.lx, p.ly, p.r, 0, 6.2832); fcx.fill(); }
  const cnt = eo(seg(tau, 1.86, 2.85)) * FACE.length;
  for (let i = 0; i < cnt; i++) { const p = FACE[i], g = clamp((cnt - i) / 120); fcx.fillStyle = p.col; fcx.beginPath(); fcx.arc((p.c + .5) * cell, (p.rw + .5) * cell, p.s * DATA.kyuri.dot * .5 * cell * g, 0, 6.2832); fcx.fill(); }
  faceDone = tau >= 2.9;
}

/* ---------- the work: each cover develops out of halftone ---------- */
const TILES = $$('.ph').map((ph, i) => ({ ph, img: ph.querySelector('img'), cv: ph.querySelector('canvas'), i, px: null, done: false }));
function sampleTile(T) {
  if (T.px || !T.img.complete || !T.img.naturalWidth) return;
  const c = document.createElement('canvas'); c.width = 96; c.height = 72;
  const g = c.getContext('2d'), iw = T.img.naturalWidth, ih = T.img.naturalHeight, s = Math.max(96 / iw, 72 / ih);
  g.drawImage(T.img, (96 - iw * s) / 2, (72 - ih * s) / 2, iw * s, ih * s);
  T.px = g.getImageData(0, 0, 96, 72).data;
}
function drawTiles(tau) {
  for (const T of TILES) {
    const u = seg(tau, 2.15 + T.i * .14, 2.95 + T.i * .14);
    css(T.ph, 'opacity', sm(seg(u, 0, .2)).toFixed(3));
    css(T.img, 'opacity', sm(seg(u, .7, 1)).toFixed(3));
    css(T.cv, 'opacity', (1 - sm(seg(u, .82, 1))).toFixed(3));
    if (u >= 1) { if (!T.done) { T.cv.getContext('2d').clearRect(0, 0, T.cv.width, T.cv.height); T.done = true; } continue; }
    T.done = false;
    const w = T.ph.clientWidth, h = T.ph.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
    if (T.cv.width !== Math.round(w * d)) { T.cv.width = Math.round(w * d); T.cv.height = Math.round(h * d); }
    const g = T.cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    if (u <= 0) continue;
    sampleTile(T); if (!T.px) continue;
    const pitch = lerp(26, 6.5, eo(u)), grow = sm(seg(u, 0, .25));
    for (let y = pitch / 2; y < h; y += pitch) for (let x = pitch / 2; x < w; x += pitch) {
      const i = (Math.min(71, (y / h) * 72 | 0) * 96 + Math.min(95, (x / w) * 96 | 0)) * 4, R0 = T.px[i], G0 = T.px[i + 1], B0 = T.px[i + 2];
      const lum = (R0 * .3 + G0 * .59 + B0 * .11) / 255, r = pitch * .5 * Math.sqrt(Math.max(lum, .04)) * 1.08 * grow;
      g.fillStyle = `rgb(${R0},${G0},${B0})`; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
    }
  }
}

/* ---------- the page's elements, as a function of time ---------- */
const SET = new Map();
function css(el, prop, val) { let m = SET.get(el); if (!m) SET.set(el, (m = {})); if (m[prop] === val) return; m[prop] = val; el.style[prop] = val; }
function rise(el, tau, a, d = .5, dy = 12) { const u = eo(seg(tau, a, a + d)); css(el, 'opacity', u.toFixed(3)); css(el, 'transform', u < 1 ? `translateY(${((1 - u) * dy).toFixed(1)}px)` : 'none'); }
