// short.js: the five-second intro for the site's front door. On the dark, a persimmon hangs from a twig drawn in light;
// a magpie draws itself in the same lines as it flies to it, pecks twice, and the fruit shivers, squats and goes POP!
// Then the page comes together, as at the end of the long story.
document.body.classList.add('short');
for (const el of $$('.bar,.hint,.place,#slip,#snd,#gl')) el.style.display = 'none';
$('.ft p').textContent = 'Preview of the five-second intro for the front page. The full story is the long preview, for About.';

const PK = [1.76, 2.02]; // its two pecks
const SAGE = [104, 124, 88];
let SF = null; // the picture's layout: the fruit, its twig, the bird's size

/** Lays the picture out for this window, and readies the fruit's dots (needs the page measured). */
function layShort() {
  const W = innerWidth, H = innerHeight, pt = W < H;
  const Rs = pt ? Math.min(W * .19, H * .09) : Math.min(W * .085, H * .13); // its radius at the moment it goes
  const c = [W * (pt ? .64 : .55), H * (pt ? .46 : .5)], sx = 1.04 * 1.07, sy = .84 * .89; // squat, and squashed as it goes
  SF = { c, Rs, sx, sy, pt, S: Rs * (pt ? 1.42 : 2.05), base: [c[0] + Rs * (pt ? -.3 : 1.9), -Rs * .4] };
  BURST = makeBurst({ c, Rs, sx, sy, ct: [c[0], c[1] - Rs * .8 * .89], minPitch: 3.1, wordOnly: true, instant: true, wordC: c, wordW: pt ? W * .6 : Math.min(W * .36, 520) });
  BURST.pre = true; // before POP! the fruit is drawn here; the burst takes over at it
}
const kick = (t, a, up, down) => { const u = t - a; return u < -up || u > down ? 0 : u < 0 ? eo(1 + u / up) : 1 - eio(u / down); };
const peck = (t) => Math.max(...PK.map((p) => kick(t, p, .07, .12)));

/** The fruit at t: its nudge from the pecks, its shiver, its swell and its squat (k = 1 at POP!, when the dots' own shape holds). */
function fruitAt(t) {
  const { Rs } = SF;
  let nx = 0, ny = 0;
  for (const p of PK) { const d = t - p; if (d > 0) { const e = Math.exp(-d * 6.5) * Math.sin(d * 30); nx += Rs * .05 * e; ny -= Rs * .015 * e; } }
  const tr = sm(seg(t, 1.98, 2.3)) * (1 - sm(seg(t, 2.33, 2.39)));
  nx += Rs * .022 * tr * Math.sin(t * 97); ny += Rs * .016 * tr * Math.sin(t * 131 + 1);
  const k = sm(seg(t, P - .24, P - .02)), sc = (1 + .1 * eio(seg(t, 1.9, 2.22))) / 1.1;
  return { n: [nx, ny], qx: ((1 + .07 * k) / 1.07) * sc, qy: ((1 - .11 * k) / .89) * sc, tr, top: Rs * .84 * (1 - .11 * k) * sc };
}
const qbez = (a, b, c, s) => [lerp(lerp(a[0], b[0], s), lerp(b[0], c[0], s), s), lerp(lerp(a[1], b[1], s), lerp(b[1], c[1], s), s)];

function drawShort(t) {
  const { c, Rs, S, pt } = SF, d = t - P, pre = t < P, f = pre ? fruitAt(t) : fruitAt(P), cc = [c[0] + f.n[0], c[1] + f.n[1]];
  const bloom = sm(seg(t, .1, .75));
  // its warm glow on the dark, and at POP! a flash of the same warmth
  cx.globalCompositeOperation = 'lighter';
  const glow = (r, a, col0) => { const g = cx.createRadialGradient(c[0], c[1], 0, c[0], c[1], r); g.addColorStop(0, rgb(col0, a)); g.addColorStop(1, rgb(PERS, 0)); cx.fillStyle = g; cx.fillRect(c[0] - r, c[1] - r, 2 * r, 2 * r); };
  if (pre) glow(Rs * 2.6, .16 * bloom * (1 + .8 * f.tr), PERS);
  else if (d < .4) glow(Rs * 3.4, .6 * (1 - sm(seg(d, 0, .4))), [255, 170, 100]);
  cx.globalCompositeOperation = 'source-over';

  // the twig it hangs from, drawn in from above; at POP! it springs up, lighter, and fades
  const spring = pre ? 0 : Rs * .34 * (1 - Math.exp(-d * 5) * Math.cos(d * 19)), ta = pre ? 1 : 1 - sm(seg(d, .2, .8));
  const tip = [cc[0] + Rs * .03, cc[1] - f.top - Rs * .2 - spring], B = SF.base, C = [B[0] - Rs * .25, tip[1] - Rs * .55];
  const tw = eo(seg(t, 0, .6));
  if (ta > 0 && tw > 0) {
    cx.lineCap = 'round'; cx.strokeStyle = rgb(MG_LINE, .62 * ta);
    let p0 = B;
    for (let i = 1; i <= 26; i++) { const s = (i / 26) * tw, p = qbez(B, C, tip, s); cx.lineWidth = lerp(Rs * .055, Rs * .022, s); cx.beginPath(); cx.moveTo(p0[0], p0[1]); cx.lineTo(p[0], p[1]); cx.stroke(); p0 = p; }
    // a leaf off the twig, opening as the twig reaches it
    const lq = eo(seg(t, .32, .85));
    if (lq > 0) {
      const A = qbez(B, C, tip, .52), ang = pt ? 2.5 : 2.62, L = Rs * 1.05 * lq, w = L * .36, dx = Math.cos(ang), dy = Math.sin(ang), T = [A[0] + dx * L, A[1] + dy * L];
      cx.strokeStyle = rgb(MG_LINE, .5 * ta); cx.lineWidth = .9; cx.beginPath();
      cx.moveTo(A[0], A[1]); cx.quadraticCurveTo(A[0] + dx * L * .5 - dy * w, A[1] + dy * L * .5 + dx * w, T[0], T[1]);
      cx.quadraticCurveTo(A[0] + dx * L * .5 + dy * w, A[1] + dy * L * .5 - dx * w, A[0], A[1]); cx.stroke();
      cx.strokeStyle = rgb(MG_LINE, .34 * ta); cx.beginPath(); cx.moveTo(A[0], A[1]); cx.lineTo(T[0], T[1]);
      for (const s of [.3, .5, .7]) { const m = [A[0] + dx * L * s, A[1] + dy * L * s], v = w * .55 * Math.sin(Math.PI * s); for (const sd of [1, -1]) { cx.moveTo(m[0], m[1]); cx.lineTo(m[0] + dx * L * .14 - sd * dy * v, m[1] + dy * L * .14 + sd * dx * v); } }
      cx.stroke();
    }
    cx.lineCap = 'butt';
  }

  // the fruit, in dots, coming up from its middle outward; it is the burst's own dots, held still
  if (pre && BURST) {
    for (const p of BURST.dots) {
      const g = eo(seg(t, .12 + p.rr * .42, .5 + p.rr * .42)); if (g <= 0) continue;
      const x = cc[0] + (p.x0 - c[0]) * f.qx, y = cc[1] + (p.y0 - c[1]) * f.qy;
      cx.fillStyle = rgb(p.col); cx.beginPath(); cx.arc(x, y, Math.max(.3, p.r0 * g), 0, 6.2832); cx.fill();
    }
    // its calyx: four sepals splayed on its shoulders, and the stalk up to the twig
    const cb = [cc[0], cc[1] - f.top + Rs * .05], ga = sm(seg(t, .55, .9));
    if (ga > 0) {
      cx.fillStyle = rgb(SAGE, ga);
      for (const a of [-.12, .3, Math.PI - .3, Math.PI + .12]) {
        const L = Rs * .27 * ga, w = L * .42, dx = Math.cos(a), dy = Math.sin(a) * .7, T = [cb[0] + dx * L, cb[1] + dy * L - L * .08];
        cx.beginPath(); cx.moveTo(cb[0], cb[1]); cx.quadraticCurveTo(cb[0] + dx * L * .5 - dy * w, cb[1] + dy * L * .5 + dx * w * .6, T[0], T[1]); cx.quadraticCurveTo(cb[0] + dx * L * .5 + dy * w, cb[1] + dy * L * .5 - dx * w * .6, cb[0], cb[1]); cx.fill();
      }
      cx.strokeStyle = rgb(SAGE, ga); cx.lineWidth = Rs * .06; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(cb[0], cb[1]); cx.lineTo(tip[0], tip[1]); cx.stroke(); cx.lineCap = 'butt';
    }
  }

  // the magpie: it draws itself as it flies in, beating steadily; it flares to brake, wings held up, pecks twice;
  // at POP! it beats hard and lifts away over the burst, its lines going out
  const ba = pre ? 1 : 1 - sm(seg(d, .12, .7)); if (ba <= 0) return;
  const flare = sm(seg(t, 1.28, 1.6)) * (1 - sm(seg(t, P - .04, P + .12))), pk = peck(t);
  const ps = magFlap(t * 1.5 + .25 + Math.max(0, d) * 1.4, 1 - .85 * flare, flare, .6);
  ps.pitch += .1 * flare - .2 * pk;
  const touch = [c[0] - Rs * .86, c[1] - Rs * .27], dir = norm([c[0] - touch[0], c[1] - touch[1], 0]);
  const rest = [touch[0] - dir[0] * S * .07, touch[1] - dir[1] * S * .07], off = pt ? [-.9, -2.1] : [-2.7, -1.3];
  const u = seg(t, 0, 1.62), eu = 1 - (1 - u) ** 2.3, away = eo(seg(d, 0, 1));
  const at = [lerp(rest[0] + off[0] * Rs, rest[0], eu) + dir[0] * S * .075 * pk + Rs * 1.5 * away, lerp(rest[1] + off[1] * Rs, rest[1], eu) + Rs * .45 * Math.sin(Math.PI * eu) + dir[1] * S * .075 * pk - Rs * 2.3 * away];
  const V = { cx: 0, cy: 0, S: S * lerp(.86, 1, eu) * (1 - .2 * away), yaw: .9 - .3 * away, tilt: .3 };
  const b = magView([.86, .035, 0], V, ps); V.cx = at[0] - b[0]; V.cy = at[1] - b[1];
  cx.globalAlpha = ba;
  drawMagpie(magFaces(V, ps, true), V, ps, t, { s0: .04, span: .5, dur: .62, hatch: true, pitch: clamp(V.S * .026, 3, 4.6), dark: true });
  cx.globalAlpha = 1;
}

/* ---------- the clock ---------- */
let t = 0, last = 0, running = false;
const paused = Q.has('still');
function frame(t) {
  const tau = tauOf(t), bt = burstOf(t);
  // while POP! holds, it leans in a little, very slowly, with a warmth behind it
  if (BURST) BURST.zf = 1 + .035 * sm(seg(bt, .7, POPHOLD + .9));
  drawFx(t, t < P + 1, drawShort);
  if (LAY && BURST && bt > .3 && tau < 1.7) {
    const a = .13 * sm(seg(bt, .3, 1.2)) * (1 - sm(seg(tau, .7, 1.5))), [x, y] = BURST.bc, r = Math.min(innerWidth * .55, 640);
    if (a > 0) { const g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgb(PERS, a)); g.addColorStop(1, rgb(PERS, 0)); cx.globalCompositeOperation = 'destination-over'; cx.fillStyle = g; cx.fillRect(x - r, y - r, 2 * r, 2 * r); cx.globalCompositeOperation = 'source-over'; }
  }
  pageState(tau); drawFace(tau); drawTiles(tau); if (faceDone) aliveStart();
}
function tick(now) {
  if (!running) return;
  const dt = last ? Math.min((now - last) / 1000, .05) : 0; last = now;
  if (!paused) t += dt;
  if (t >= END) { finish(); return; }
  frame(t);
  window.__t = t; window.__ready = true;
  requestAnimationFrame(tick);
}
function finish() {
  running = false; t = END;
  document.body.classList.remove('film');
  pageState(9); drawFace(9); drawTiles(9); aliveStart();
  cx.clearRect(0, 0, innerWidth, innerHeight); fxDirty = false;
  window.__t = t; window.__ready = true;
}
function play(from = 0) {
  t = from; last = 0; faceDone = false; layShort();
  document.body.classList.add('film'); scrollTo(0, 0);
  if (!running) { running = true; requestAnimationFrame(tick); }
}
const film = () => document.body.classList.contains('film');
$('#skip').addEventListener('click', finish);
addEventListener('keydown', (e) => { if (film() && e.key === 'Escape') finish(); });
$('#again').addEventListener('click', () => play(0));
addEventListener('resize', () => { sizeFx(); fxDirty = true; measure(); faceDone = false; AL.dots = null; if (running) layShort(); else { pageState(9); drawFace(9); aliveStart(); } });

/* ---------- start ---------- */
sizeFx();
requestAnimationFrame(() => setTimeout(() => {
  const go = () => {
    measure();
    if (RM && !Q.has('t')) { finish(); $('#again').firstChild.textContent = 'Play the intro '; return; }
    play(Q.has('t') ? clamp(parseFloat(Q.get('t')) || 0, 0, END) : 0);
  };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(go, go);
}, 30));
