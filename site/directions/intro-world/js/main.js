// main.js: the words, the clock, the controls and sound; then start.
const SUBS = LINES.map((L, i) => { const el = document.createElement('p'); el.className = i ? 'sub' : 'sub first'; $('.hint').before(el); return el; });
SUBS.forEach((el, i) => { el.textContent = LINES[i].text; });
for (const b of BEATS.slice(1, -1)) { const i = document.createElement('i'); i.style.left = (b / P) * 100 + '%'; $('.bar').appendChild(i); }

function looks(t) {
  const tau = t - P;
  return {
    reveal: sm(seg(t, TW(3.6), TW(5.8))), lines: 1 + .7 * sm(seg(t, NIGHT0, NIGHT0 + 2.5)), edge: 1 + .3 * sm(seg(t, NIGHT0, NIGHT0 + 2.5)),
    warm: sm(seg(t, TW(7.6), TW(10.4))) * (1 - .55 * sm(seg(t, NIGHT0 - .2, NIGHT0 + 2))),
    night: nightAt(t), van: vanAt(t), flash: Math.max(tau >= 0 ? .62 * Math.exp(-tau * 15) : 0, skipFlash(t)), fade: sm(seg(tau, .45, 1.1)),
  };
}
let skipAt = -9;
const skipFlash = (t) => (t >= skipAt && t < skipAt + .6 ? .95 * Math.exp(-(t - skipAt) * 7) : 0);

/* ---------- the slip: one strip of paper under each sentence ---------- */
// it wipes in from the left as a sentence starts, eases to the width of each phrase, and is pulled away to the right,
// taking the sentence's last words with it; her last sentence stays on its paper through the POP, and goes as the page comes
const SENT = [];
LINES.forEach((L, i) => { if (!i) return; if (L.b || !SENT.length) SENT.push([i, i]); else SENT[SENT.length - 1][1] = i; });
const SLIP = $('#slip');
const SW0 = .62, SW1 = .95; // after the POP, the paper under her last line goes
const FIN = LINES.length - 1;
const ieio = (y) => { let a = 0, b = 1; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (eio(m) < y) a = m; else b = m; } return (a + b) / 2; };
let BOX = null, BOXK = '';
function boxes() {
  const k = innerWidth + 'x' + innerHeight + ':' + document.fonts.status;
  if (k === BOXK) return BOX;
  // a wrapped phrase's box is as wide as its longest line, not its column
  const lines = (el) => { const rg = document.createRange(), er = el.getBoundingClientRect(); rg.selectNodeContents(el); let a = 1e9, b = -1e9; for (const r of rg.getClientRects()) if (r.width) { a = Math.min(a, r.left - er.left); b = Math.max(b, r.right - er.left); } return a < b ? [a, b] : [0, el.offsetWidth]; };
  BOX = { sub: SUBS.map((el) => { const [a, b] = lines(el); return { x0: el.offsetLeft + a, y0: el.offsetTop, x1: el.offsetLeft + b, y1: el.offsetTop + el.offsetHeight, l: el.offsetLeft, r: el.offsetLeft + el.offsetWidth }; }), em: parseFloat(getComputedStyle(SUBS[1]).fontSize) || 30 };
  BOXK = k; return BOX;
}
const mixBox = (a, b, u) => ({ x0: lerp(a.x0, b.x0, u), y0: lerp(a.y0, b.y0, u), x1: lerp(a.x1, b.x1, u), y1: lerp(a.y1, b.y1, u) });
function slipState(t, tau) {
  const B = boxes(), px = B.em * .62, py = B.em * .3;
  let st = null;
  for (const [i0, i1] of SENT) {
    const A = LINES[i0].at, Z = LINES[i1].to, fin = i1 === FIN;
    if (t < A - .2 || (fin ? tau > SW1 + .05 : t > Z + .2)) continue;
    let k = i0; while (k < i1 && t > LINES[k].to - .05) k++;
    const bx = k > i0 ? mixBox(B.sub[k - 1], B.sub[k], eio(seg(t, LINES[k - 1].to - .05, LINES[k].at + .2))) : B.sub[k];
    st = { bx, win: eio(seg(t, A - .15, A + .32)), wout: fin ? eio(seg(tau, SW0, SW1)) : eio(seg(t, Z - .28, Z + .14)), op: 1, fin };
  }
  let vis = [0, 0];
  if (st && st.op > 0) {
    const b = st.bx, x0 = b.x0 - px, x1 = b.x1 + px, w = x1 - x0;
    vis = [x0 + st.wout * w, x1 - (1 - st.win) * w];
    css(SLIP, 'opacity', st.op.toFixed(3));
    css(SLIP, 'transform', `translate(${x0.toFixed(1)}px,${(b.y0 - py).toFixed(1)}px)`);
    css(SLIP, 'width', w.toFixed(1) + 'px'); css(SLIP, 'height', (b.y1 - b.y0 + 2 * py).toFixed(1) + 'px');
    css(SLIP, 'clipPath', `inset(-40px ${((1 - st.win) * w).toFixed(1)}px -40px ${(st.wout * w).toFixed(1)}px)`);
  } else css(SLIP, 'opacity', '0');
  SUBS.forEach((el, i) => {
    const L = LINES[i];
    if (!i) { const a = eo(seg(t, L.at, L.at + .45)), b = sm(seg(t, L.to - .32, L.to)); css(el, 'opacity', (a * (1 - b)).toFixed(3)); css(el, 'transform', `translate(-50%,${((1 - a) * 12 - b * 8).toFixed(1)}px)`); return; }
    const first = L.b, last = i === LINES.length - 1 || LINES[i + 1].b, d = first ? .14 : 0;
    const a = eo(seg(t, L.at + d, L.at + d + .36)), b = last ? 0 : sm(seg(t, L.to - .2, L.to)), on = t >= L.at - .2 && (i === FIN ? tau < SW1 + .05 : t <= L.to + .2);
    const op = on ? a * (1 - b) : 0;
    css(el, 'opacity', op.toFixed(3));
    if (op <= 0) return;
    css(el, 'transform', `translateX(${((1 - a) * -10 + b * 6).toFixed(1)}px)`);
    // the words go where the paper goes
    const bx = B.sub[i];
    css(el, 'clipPath', `inset(-20px ${Math.max(0, bx.r - vis[1]).toFixed(1)}px -20px ${Math.max(0, vis[0] - bx.l).toFixed(1)}px)`); // the element's box, which a wrapped line may not fill
  });
}

function domState(t) {
  const tau = t - P;
  slipState(t, tau);
  css($('.place'), 'opacity', (sm(seg(t, 5.7, 6.3)) * (1 - sm(seg(t, 13.4, 14)))).toFixed(3));
  { const ffw = SPD > .04, hn = $('.hint'); css(hn, 'opacity', (ffw ? .85 * SPD : .75 * sm(seg(t, 3.8, 4.4)) * (1 - sm(seg(t, 9.4, 10)))).toFixed(3)); if (hn.textContent !== (ffw ? 'Fast-forward ››' : 'Hold to fast-forward')) hn.textContent = ffw ? 'Fast-forward ››' : 'Hold to fast-forward'; }
  css($('.bar b'), 'width', (clamp(t / P) * 100).toFixed(2) + '%');
  { const c = rgb(mixc(INK, [214, 212, 205], nightAt(t))); css($('.bar'), 'color', c); css($('.hint'), 'color', c); }
  css($('.bar'), 'opacity', (1 - sm(seg(tau, 0, .3))).toFixed(3));
  pageState(tau);
}

/* ---------- sound (off until asked for) ---------- */
let AC = null, SOUND = false, windG = null, NOISE = null;
function audio() {
  if (AC) return;
  AC = new (window.AudioContext || window.webkitAudioContext)();
  NOISE = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = AC.createBufferSource(); src.buffer = NOISE; src.loop = true;
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
  windG = AC.createGain(); windG.gain.value = 0; src.connect(lp).connect(windG).connect(AC.destination); src.start();
}
function burstNoise(at, dur, f0, f1, peak, q = 1.2) {
  const s = AC.createBufferSource(); s.buffer = NOISE; const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
  bp.frequency.setValueAtTime(f0, at); bp.frequency.exponentialRampToValueAtTime(f1, at + dur);
  const g = AC.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + dur * .3); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
  s.connect(bp).connect(g).connect(AC.destination); s.start(at, Math.random()); s.stop(at + dur + .05);
}
function chatter(at) { for (let i = 0; i < 5; i++) { const o = AC.createOscillator(), g = AC.createGain(), bp = AC.createBiquadFilter(), t0 = at + i * .115; o.type = 'square'; o.frequency.setValueAtTime(1350 + (i % 2) * 140, t0); o.frequency.exponentialRampToValueAtTime(900, t0 + .06); bp.type = 'bandpass'; bp.frequency.value = 2300; bp.Q.value = 2.5; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.05, t0 + .008); g.gain.exponentialRampToValueAtTime(.0001, t0 + .07); o.connect(bp).connect(g).connect(AC.destination); o.start(t0); o.stop(t0 + .09); burstNoise(t0, .06, 2600, 1800, .03, 4); } }
function popSound(at) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(520, at); o.frequency.exponentialRampToValueAtTime(170, at + .07); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.16, at + .006); g.gain.exponentialRampToValueAtTime(.0001, at + .13); o.connect(g).connect(AC.destination); o.start(at); o.stop(at + .15); }
const tock = (at, f = 260) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * .6, at + .08); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.05, at + .005); g.gain.exponentialRampToValueAtTime(.0001, at + .12); o.connect(g).connect(AC.destination); o.start(at); o.stop(at + .14); };
const CUES = [[1.2, () => burstNoise(AC.currentTime, .5, 700, 1800, .03, 1.5)], [5.2, () => burstNoise(AC.currentTime, 1.6, 180, 900, .07, .8)], [TW(4.4), () => chatter(AC.currentTime)], [14.3, () => burstNoise(AC.currentTime, .35, 900, 2400, .05, 2)], [15.2, () => burstNoise(AC.currentTime, .3, 1100, 2600, .04, 2)], [17.4, () => chatter(AC.currentTime)], [P, () => popSound(AC.currentTime)]];
function sound(t, prev, cam) {
  const rush = SPD > .5;
  for (const f of PICKED) { const on = fruitT(f, t) >= f.land; if (on && !f.sd && SOUND && AC && !warp && !rush) tock(AC.currentTime, 190 + 150 * hash1(f.land * 3.1)); f.sd = on ? 1 : 0; }
  if (!SOUND || !AC) return;
  windG.gain.setTargetAtTime(t < P ? (.014 + .01 * sm(seg(t, 5, 8))) * (1 - .8 * vanAt(t)) : 0, AC.currentTime, .25);
  if (warp || rush) return;
  for (const [at, fn] of CUES) if (prev < at && t >= at) fn();
}

/* ---------- the clock ---------- */
let t = 0, last = 0, warp = null, running = false, paused = Q.has('still'), ok = false, prevT = 0;
const ft = [];
function frame(t) {
  const tau = t - P, look = looks(t);
  let cam = null;
  if (ok && look.fade < 1) {
    sizeGL($('#gl'));
    cam = camAt(t);
    drawWorld(t, cam, look);
  }
  if (!BURST && LAY && tau >= -.14) BURST = makeBurst(popScreen());
  drawFx(t, t >= MAG0 && t <= SPREAD1 + .5, drawOpening); domState(t); drawFace(tau); drawTiles(tau); if (faceDone) aliveStart();
  sound(t, prevT, cam); prevT = t;
}
let hold = null, HWr = 0, nextAP = 0, prevA = 0;
let FF = false, SPD = 0; // held down: fast-forward, eased in and out (0..1); four times as fast at full
function wait(h) { hold = { H: h.H, len: h.len, d: 0 }; HOLDS.push(hold); }
function release() { hold = null; }
function tick(now) {
  if (!running) return;
  const rdt = last ? Math.min((now - last) / 1000, .05) : 0; last = now;
  // fast-forward stops short of the POP: that, and the page coming together, play at their own pace
  SPD = clamp(SPD + ((FF && (t < P - .3 || hold)) ? rdt / .25 : -rdt / .2));
  const dt = rdt * (1 + 3 * sm(SPD));
  if (hold) { hold.d += dt; HELD += dt; if (hold.d >= hold.len) release(); }
  else if (!paused) { const nt = t + dt, h = skipAt < 0 ? HOLDAT.find((x) => x.H > t && x.H <= nt) : null; if (h) { t = h.H; wait(h); } else t = nt; }
  HWr = clamp(HWr + (hold ? dt / .6 : -dt / .4)); HW = sm(HWr);
  AMB = t + HELD;
  // while we wait, the magpie at the fruit eats: a peck, sometimes two, then a look about
  const pb = FLOCK && FLOCK[3];
  if (hold && pb && t >= pb.land + .6 && t < P && HW > .5) { if (AMB >= nextAP) { const c = AMB + .14; APK.push(c); nextAP = c + (hash1(c * 9.1) < .4 ? .3 : .85 + hash1(c * 3.7) * .9); } }
  else nextAP = Math.max(nextAP, AMB + .25);
  while (APK.length && AMB - APK[0] > 3) APK.shift();
  if (SOUND && AC) for (const c of APK) if (prevA < c && AMB >= c) tock(AC.currentTime, 1250);
  prevA = AMB;
  if (t >= END) { finish(); return; }
  frame(t);
  window.__t = t; window.__hold = !!hold; window.__ready = true;
  // if frames run long, draw the world a little smaller: smooth motion matters more than the last pixel
  if (!paused && dt) { ft.push(dt); if (ft.length > 30) { const avg = ft.reduce((a, b) => a + b) / ft.length; ft.length = 0; if (avg > .0185 && SCALE > .6) { SCALE *= .88; RW = 0; } } }
  requestAnimationFrame(tick);
}
/** The persimmon on the screen just before POP!, for the burst: its middle, its size and its squat. */
function popScreen() {
  const cam = camAt(P - .02), M = viewProj(cam), o = popAt(P - .02), c = projectWith(M, o.c), top = projectWith(M, add(o.c, mul(cam.u, o.r)));
  const Rs = Math.min(Math.hypot(top[0] - c[0], top[1] - c[1]), Math.max(innerWidth, innerHeight) * .8);
  return { c, Rs, sx: 1.04 * o.sq[0], sy: .84 * o.sq[1], ct: projectWith(M, add(o.c, mul(cam.u, o.r * .8 * o.sq[1]))) };
}
function finish() {
  running = false; t = END; hold = null; HWr = HW = 0; FF = false; SPD = 0;
  document.body.classList.remove('film');
  domState(END + 1); FACE = FACE || null; drawFace(9); drawTiles(9); aliveStart();
  cx.clearRect(0, 0, innerWidth, innerHeight); fxDirty = false;
  if (windG) windG.gain.setTargetAtTime(0, AC.currentTime, .2);
  window.__t = t; window.__ready = true;
}
function play(from = 0) {
  t = from; warp = null; last = 0; BURST = null; faceDone = false; prevT = from; FF = false; SPD = 0;
  hold = null; HOLDS.length = 0; HELD = 0; APK.length = 0; HWr = HW = 0; skipAt = -9; AMB = prevA = from; nextAP = 0; for (const f of PICKED) f.sd = 0;
  document.body.classList.add('film'); scrollTo(0, 0);
  if (!running) { running = true; requestAnimationFrame(tick); }
}
function skip() { if (t < P - .7) { t = P - .7; skipAt = t; warp = null; release(); FF = false; } }

// press and hold (mouse, finger, or Space / Enter / the right arrow) to fast-forward; let go to play on
const film = () => document.body.classList.contains('film');
addEventListener('pointerdown', (e) => { if (!film() || e.button > 0 || e.target.closest('button,a')) return; FF = true; });
for (const ev of ['pointerup', 'pointercancel', 'blur']) addEventListener(ev, () => { FF = false; });
addEventListener('contextmenu', (e) => { if (film()) e.preventDefault(); });
const FFK = new Set([' ', 'Enter', 'ArrowRight']);
addEventListener('keydown', (e) => {
  if (!film()) return;
  if (FFK.has(e.key)) { if (e.target.closest && e.target.closest('button')) return; e.preventDefault(); FF = true; }
  if (e.key === 'Escape') skip();
});
addEventListener('keyup', (e) => { if (FFK.has(e.key)) FF = false; });
$('#skip').addEventListener('click', skip);
$('#snd').addEventListener('click', (e) => { try { audio(); SOUND = !SOUND; if (AC.state === 'suspended') AC.resume(); } catch { SOUND = false; } e.currentTarget.textContent = SOUND ? 'Sound on' : 'Sound off'; e.currentTarget.setAttribute('aria-pressed', String(SOUND)); });
$('#again').addEventListener('click', () => play(0));
addEventListener('resize', () => { sizeFx(); fxDirty = true; RW = 0; measure(); BURST = null; faceDone = false; AL.dots = null; if (!running) { domState(END + 1); drawFace(9); aliveStart(); } });

/* ---------- start ---------- */
sizeFx();
requestAnimationFrame(() => setTimeout(() => {
  try { const tb = performance.now(), world = buildWorld(); setup(world); for (const c of FLOCK[3].pecks) CUES.push([c, () => tock(AC.currentTime, 1250)]); window.__stats = { verts: world.mesh.n, tris: world.mesh.ix.length / 3, build: Math.round(performance.now() - tb) }; ok = initGL($('#gl'), world.mesh); if (Q.has('dbg')) window.__dbg = { FLOCK, birdAt, camAt, popAt, PICKED, RIG, KEEP, FP, FOCUS }; } catch (err) { console.error(err); ok = false; }
  const go = () => {
    measure();
    if (RM && !Q.has('t')) { finish(); $('#again').firstChild.textContent = 'Play the intro '; return; }
    play(Q.has('t') ? clamp(parseFloat(Q.get('t')) || 0, 0, END) : 0);
  };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(go, go);
}, 30));
