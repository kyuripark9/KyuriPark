// alive.js: once her portrait has drawn itself, it stays alive. By itself it breathes: the dots at its sides and its
// lower left, where the figure meets the dark and the frame cuts her off, slowly grow and shrink, fading in and out, so it
// sits softly on the page; her face stays still. Her hair sways a little, her shoulders rise and fall. Swipe or move a pointer through it and the dots part and are swept along, warming
// to persimmon for a moment; a click or a tap sends a ripple out through them. For anyone who asks for less motion, it stays still.
const AL = { on: false, raf: 0, dots: null, groups: null, W: 0, T: 0, T0: 0, last: 0, vis: true, p: null, rips: [] };

/** The dots, at rest, for the portrait's size now; grouped by colour so a frame is a few fills, not thousands. Each at the
 * sides and the lower left has its own slow swell, deepest at the edge (fading almost out and back); inside, none. */
function aliveDots() {
  const W2 = LAY.pic.width, N = DATA.kyuri.cols, cell = W2 / N, unit = DATA.kyuri.dot * .5 * cell, groups = new Map(), dots = [];
  // how far each cell is from the dark round the figure, in cells (the page's edges count as dark)
  const far = new Float32Array(N * N).fill(9), q = [];
  const full = new Uint8Array(N * N); for (const [c, rw] of DATA.kyuri.cells) full[rw * N + c] = 1;
  for (let rw = 0; rw < N; rw++) for (let c = 0; c < N; c++) {
    const i = rw * N + c; if (!full[i]) continue;
    if (c === 0 || rw === 0 || c === N - 1 || rw === N - 1 || !full[i - 1] || !full[i + 1] || !full[i - N] || !full[i + N]) { far[i] = 1; q.push(i); }
  }
  for (let h = 0; h < q.length; h++) { const i = q[h], c = i % N; for (const j of [c > 0 ? i - 1 : -1, c < N - 1 ? i + 1 : -1, i - N, i + N]) if (j >= 0 && j < N * N && full[j] && far[j] > far[i] + 1) { far[j] = far[i] + 1; q.push(j); } }
  for (const [c, rw, s, k, t] of DATA.kyuri.cells) {
    const qt = k === 0 ? 1 : Math.round(t * 8) / 8, key = k === 0 ? 'w' : (k === 2 ? 'd' : 'h') + qt;
    if (!groups.has(key)) groups.set(key, { col: rgb(faceCol(k, qt)), list: [] });
    const d = { x0: (c + .5) * cell, y0: (rw + .5) * cell, r: s * unit, k, rw, c, base: faceCol(k, t), dx: 0, dy: 0, vx: 0, vy: 0, h: 0, x: 0, y: 0, rr: 0 };
    d.body = sm(seg(rw, 44, 52)); d.hairEnd = clamp((rw - 18) / 34);
    // the fringe: near the dark, at her sides more than at the crown of her head; and the lower left, where the frame cuts her off
    const fr = clamp(1 - (far[rw * N + c] - 1) / 3.5), side = lerp(.25, 1, clamp(Math.abs(c - 37) / 14)), h2 = hash1(c * 3.7 + rw * 19.1);
    const bl = Math.max(sm(seg(rw, 52, N - 1)) * (1 - .25 * clamp(c / 60)), sm(seg(c, 16, 0)) * sm(seg(rw, 40, 56)));
    d.amp = d.k === 0 && rw < 50 && !fr ? 0 : Math.min(.92, Math.max(.85 * fr ** 1.3 * side, .9 * bl) * (.6 + .4 * h2));
    d.per = 3.4 + 4.2 * hash1(c * 5.3 + rw * 2.9); d.ph = 6.2832 * hash1(c * 9.1 + rw * 4.4);
    dots.push(d); groups.get(key).list.push(d);
  }
  AL.dots = dots; AL.groups = [...groups.values()]; AL.W = W2;
}

function aliveStart() {
  if (RM || AL.on || !faceDone || !LAY) return;
  AL.on = true; AL.last = 0; AL.dots = null; AL.T0 = AL.T;
  if (!AL.raf) AL.raf = requestAnimationFrame(aliveTick);
}
function aliveTick(now) {
  AL.raf = 0;
  if (!AL.on || !faceDone || !LAY) { AL.on = false; return; } // the portrait is drawing itself again: leave it be
  if (!AL.vis || document.hidden) { AL.last = 0; return; }    // off screen: rest; it starts again when it is seen
  const dt = AL.last ? Math.min((now - AL.last) / 1000, 1 / 30) : 0; AL.last = now; AL.T += dt;
  if (!AL.dots || AL.W !== LAY.pic.width) aliveDots();
  aliveStep(dt); aliveDraw();
  AL.raf = requestAnimationFrame(aliveTick);
}

/** One step of the dots' springs: the pointer's push and sweep, the ripples, and their warmth cooling. */
function aliveStep(dt) {
  if (!dt) return;
  const T = AL.T, p = AL.p, R = AL.W * .17, cool = Math.exp(-dt / .8);
  if (p) { const k = Math.exp(-dt / .08); p.vx *= k; p.vy *= k; }
  AL.rips = AL.rips.filter((r) => T - r.t0 < 1.3);
  const live = (p && p.in) || AL.rips.length;
  for (const d of AL.dots) {
    if (!live && d.h < .004 && Math.abs(d.dx) + Math.abs(d.dy) + Math.abs(d.vx) + Math.abs(d.vy) < .02) { d.dx = d.dy = d.vx = d.vy = d.h = 0; continue; }
    let fx = 0, fy = 0;
    const X = d.x0 + d.dx, Y = d.y0 + d.dy;
    if (p && p.in) {
      const ex = X - p.x, ey = Y - p.y, dist = Math.hypot(ex, ey);
      if (dist < R) {
        // only a moving pointer parts them: they make way for it and are swept along; at rest, it leaves them be
        const f = (1 - dist / R) ** 2, ux = dist > .01 ? ex / dist : 0, uy = dist > .01 ? ey / dist : 0, sp = Math.hypot(p.vx, p.vy), m = clamp(sp / 350);
        fx += ux * 750 * f * m + p.vx * 2.6 * f; fy += uy * 750 * f * m + p.vy * 2.6 * f;
        d.h = Math.min(1, d.h + f * clamp(sp / 600) * dt * 10);
      }
    }
    for (const r of AL.rips) {
      const age = T - r.t0, ex = X - r.x, ey = Y - r.y, dist = Math.hypot(ex, ey) || 1, band = Math.exp(-(((dist - 6 - age * 400) / 14) ** 2)), amp = (1 - age / 1.3) ** 2;
      if (band * amp < .01) continue;
      fx += (ex / dist) * 3400 * band * amp; fy += (ey / dist) * 3400 * band * amp;
      d.h = Math.min(1, d.h + band * amp * dt * 2.6);
    }
    d.vx += (-140 * d.dx - 10 * d.vx + fx) * dt; d.vy += (-140 * d.dy - 10 * d.vy + fy) * dt;
    d.dx += d.vx * dt; d.dy += d.vy * dt; d.h *= cool;
  }
}

/** Draws them: where they rest, where the springs have them, and the stirring of their own. */
function aliveDraw() {
  const T = AL.T, dpr = Math.min(devicePixelRatio || 1, 2), W2 = AL.W;
  const breath = Math.sin((T * 2 * Math.PI) / 4.4), gust = .65 + .35 * Math.sin(T * .37), into = sm(seg(T - AL.T0, 0, 2.5));
  fcx.setTransform(dpr, 0, 0, dpr, 0, 0); fcx.clearRect(0, 0, W2, W2);
  const hot = [];
  const place = (d) => {
    let ix = 0, iy = -.3 * breath - .45 * breath * d.body; // the breath: her shoulders most
    if (d.k === 1 || d.k === 3) { const a = (.3 + .9 * d.hairEnd) * gust; ix += a * Math.sin(T * 1.25 - d.y0 * .035 + d.x0 * .012); iy += .3 * a * Math.cos(T * .9 + d.x0 * .05); }
    else if (d.k === 2) { ix += .45 * Math.sin(T * 2.1 + d.y0 * .08); iy += .25 * Math.cos(T * 1.7 + d.x0 * .06); }
    d.x = d.x0 + d.dx + ix; d.y = d.y0 + d.dy + iy;
    // its own swell, slow and smooth, from whole to (at the fringe) almost nothing and back
    const sw = d.amp ? 1 - d.amp * into * (.5 - .5 * Math.cos((T * 6.2832) / d.per + d.ph)) : 1, v = Math.hypot(d.vx, d.vy);
    d.rr = d.r * sw * (1 + .22 * d.h) * (1 + .15 * Math.min(1, v / 250));
  };
  for (const G of AL.groups) {
    fcx.fillStyle = G.col; fcx.beginPath();
    for (const d of G.list) { place(d); if (d.h > .03) { hot.push(d); continue; } if (d.rr < .15) continue; fcx.moveTo(d.x + d.rr, d.y); fcx.arc(d.x, d.y, d.rr, 0, 6.2832); }
    fcx.fill();
  }
  // the ones the pointer or a ripple has warmed
  for (const d of hot) { fcx.fillStyle = rgb(mixc(d.base, PERS, .9 * d.h)); fcx.beginPath(); fcx.arc(d.x, d.y, Math.max(.15, d.rr), 0, 6.2832); fcx.fill(); }
}

// the pointer: a mouse passing over, or a finger swiping across (a vertical swipe still scrolls the page)
{
  const at = (e) => { const b = faceC.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  faceC.addEventListener('pointermove', (e) => {
    const [x, y] = at(e), p = AL.p;
    if (p && p.in) { const dt = Math.max(.008, (e.timeStamp - p.ts) / 1000); p.vx = lerp(p.vx, clamp((x - p.x) / dt, -4000, 4000), .5); p.vy = lerp(p.vy, clamp((y - p.y) / dt, -4000, 4000), .5); p.x = x; p.y = y; p.ts = e.timeStamp; }
    else AL.p = { x, y, vx: 0, vy: 0, ts: e.timeStamp, in: true };
  });
  for (const ev of ['pointerleave', 'pointercancel']) faceC.addEventListener(ev, () => { if (AL.p) AL.p.in = false; });
  faceC.addEventListener('pointerdown', (e) => { const [x, y] = at(e); AL.rips.push({ x, y, t0: AL.T }); if (AL.rips.length > 4) AL.rips.shift(); });
  new IntersectionObserver((es) => { AL.vis = es[0].isIntersecting; if (AL.vis && AL.on && !AL.raf) AL.raf = requestAnimationFrame(aliveTick); }).observe(faceC);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && AL.on && !AL.raf) AL.raf = requestAnimationFrame(aliveTick); });
}
