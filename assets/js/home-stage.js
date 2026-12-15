// Home's stage (since 2026-12-14 night, build.py's HOME_STAGE, style.css "Home's stage"; the
// user's ask: "팝! 터지고나서 흰색화면으로 전환된 다음, 오프닝에 있던 까치가 흰 화면 위에서 똑같이 나는
// 걸로, 대신 유저가 흰 화면에서 마우스를 움직이면 까치가 그쪽 방향으로 살짝 당겨지는 느낌으로. 뭔가 아주
// 간단한 게임 인터렉션처럼 재미있는 요소를 넣을 수 있을거같아"): Home's first screen is white, and on
// it the opening film's magpie flies on as it did in the film: the same dots (data-bird,
// tools/opening/stage.py, from the film's own drawing), where the film had it and as big (the
// film fills the window as object-fit: cover does), its wingbeat the film's. On the white its
// black feathers are ink and its white ones light grey. Its dots light up as the film's did, each
// at its own moment, once the page has come out of the film's white (or as Home opens, after).
//
// The pointer pulls it: over the stage, the bird is drawn a little toward it, on a spring a
// little under critical, so it gives a little as it comes and goes; it faces the pointer's side,
// turning to it, leans with how it moves and beats its wings faster when it does. Off the stage
// it goes back.
//
// And it eats (the game the user picked of four, "2번이 좋다!": Feed; Pull, Shy and Perch went):
// the pointer over the stage holds a little persimmon (the film's) in place of the cursor,
// swinging as it moves; a click sets it down, the magpie flies to it and pecks, it swells and
// bursts as the film's did, "Pop!". Up to three wait their turn. A touch: a tap sets one down.
// On trial, how it looks ("비주얼적으로 예쁘고 트랜디하게 해줘. 시안들을 먼저 보여줘"),
// html[data-look], build.py's switch:
//   1 Sticker   "Pop!" on a persimmon-orange sticker, scalloped, white-edged, slapped on aslant
//   2 Halftone  the burst's light as the film's flood, in orange dots: a ring running out
//   3 Big type  a huge "Pop!" in orange dots behind the bird, coming on from its middle out
//   4 Floor     the persimmon drops to a floor and bounces, shadows on it; its dots fall and
//               stay there, a heap that grows with each one eaten
//   5 Flash     the stage flashes persimmon orange, the bird white on it, "Pop!" in white
// Only while the stage is on screen. With reduced motion: the bird still, where the film had it,
// no game.
(() => {
  const stage = document.querySelector(".home-stage");
  const canvas = stage && stage.querySelector(".stage-canvas");
  if (!canvas) return;
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ctx = canvas.getContext("2d");

  const FILM = [1440, 900];   // the film's frame, in the px its dots are placed in
  const PULL = 0.2;           // of the way to the pointer
  const REACH = 0.09;         // the pull's most, of the window's smaller side (soft)
  const SPRING = 0.9;         // s: the spring's period
  const DAMP = 0.72;          // of critical
  const TURN = 0.16;          // s: turning to face the other way
  const LIGHT = [0.42, 0.12]; // s: the dots light up over, each takes (the film's ON)
  const POP = 0.16;           // s: the persimmon swells once pecked, then bursts
  let HELD = 0.22, SET = 0.42;     // the persimmon's size held and set down, of the film's
  const ORANGE = "#fe7b31";   // the film's persimmon, lit
  const GRAVITY = 2600;       // px/s², Floor's
  const LOOKS = { 1: "sticker", 2: "halftone", 3: "type", 4: "floor", 5: "flash" };
  const look = () => LOOKS[root.dataset.look] || "sticker";
  const LOG = /stagelog/.test(location.search) ? (window.__stageLog = []) : null;

  let bird = null;   // its frames, persimmon and points, once loaded
  let W = 1, H = 1, dpr = 1, s = 1, pitch = 4.4, home = { x: 0, y: 0 };

  // -- the dots ----------------------------------------------------------------------------------

  const D = (ch) => parseInt(ch, 36);
  // the film's grey (its light on black) to the page's: black feathers ink, white ones light grey
  const grey = (g) => Math.round(22 + Math.min(1, Math.max(0, (g - 0.17) / 0.55)) * 150);
  const INK = "rgb(22,22,22)";
  const DISPLAY = getComputedStyle(root).getPropertyValue("--font-display").trim() || "Georgia, serif";
  const paths = (str, n, dot, colour) => {
    const step = colour ? 12 : 6, half = (n - 1) / 2, groups = new Map(), pts = [];
    for (let i = 0; i + step <= str.length; i += step) {
      const r = D(str.slice(i, i + 2)), c = D(str.slice(i + 2, i + 4));
      const size = D(str[i + 4]) / 35, g = D(str[i + 5]) / 35;
      let key;
      if (colour) {   // on the white: its flesh lifted toward the lit orange, its cap in the bird's greys
        const hex = str.slice(i + 6, i + 12), [R, G, B] = [0, 2, 4].map((k) => parseInt(hex.slice(k, k + 2), 16));
        if (R > G * 1.3) {
          const m = 0.6 * Math.max(0, 1 - R / 254);
          key = "#" + [R, G, B].map((v, j) => Math.round((v + ([254, 123, 49][j] - v) * m) / 8) * 8)
            .map((v) => Math.min(255, v).toString(16).padStart(2, "0")).join("");
        } else {
          const v = Math.round(grey((R + G + B) / 765) / 12) * 12;
          key = `rgb(${v},${v},${v})`;
        }
      } else {
        const v = Math.round(grey(g) / 12) * 12;
        key = `rgb(${v},${v},${v})`;
      }
      const x = c - half, y = r - half, rad = (dot / 2) * size;
      if (!groups.has(key)) groups.set(key, new Path2D());
      groups.get(key).moveTo(x + rad, y);
      groups.get(key).arc(x, y, rad, 0, Math.PI * 2);
      const h = Math.sin(r * 12.9898 + c * 78.233) * 43758.5453;
      pts.push({ x, y, rad, key, on: (h - Math.floor(h)) * LIGHT[0], h: h - Math.floor(h) });
    }
    return { groups: [...groups], pts };
  };
  const fill = (fig, colour) => {
    for (const [key, p] of fig.groups) {
      ctx.fillStyle = colour || key;
      ctx.fill(p);
    }
  };
  const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  const backOut = (x, k = 1.7) => (x >= 1 ? 1 : 1 + (k + 1) * (x - 1) ** 3 + k * (x - 1) ** 2);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // where the film sets the bird, and how big, in a window W x H (cover)
  const pile = document.createElement("canvas");   // Floor's heap, drawn once as each dot lands
  const pileCtx = pile.getContext("2d");
  const floorY = () => H * 0.8;
  let heap = new Float32Array(1);   // Floor: how high the heap stands, a pitch-wide column each
  const fit = () => {
    const r = stage.getBoundingClientRect();
    W = r.width;
    H = r.height;
    dpr = devicePixelRatio || 1;
    canvas.width = pile.width = Math.round(W * dpr);
    canvas.height = pile.height = Math.round(H * dpr);
    s = Math.max(W / FILM[0], H / FILM[1]);
    if (!bird) return;
    pitch = bird.pitch * s;
    heap = new Float32Array(Math.ceil(W / pitch) + 2);
    home = { x: W / 2 + (bird.center[0] - FILM[0] / 2) * s, y: H / 2 + (bird.center[1] - FILM[1] / 2) * s };
    if (!b.placed) {
      b.x = home.x;
      b.y = home.y;
      b.placed = true;
    }
    if (reduce) draw();
    else wake();
  };

  // -- the bird ----------------------------------------------------------------------------------

  const b = { x: 0, y: 0, vx: 0, vy: 0, face: 1, turn: 1, phase: 0, beat: 1, placed: false };
  const ptr = { x: 0, y: 0, on: false, vx: 0, vy: 0, t: 0, free: false, touch: false };
  const held = { rot: 0, t: -1e9 };   // the persimmon in hand: its swing, when it was last let go
  const fruits = [];   // the persimmons set down, in turn
  const bursts = [];   // their pops
  const bits = [];     // Floor: the burst's dots in the air
  let lit = Infinity;   // when its dots light up: once the page is out of the film's white
  let lastLook = look();
  const light = () => {
    if (lit === Infinity && !root.classList.contains("opening-on")) {
      lit = performance.now() + 120;
      wake();
    }
  };
  new MutationObserver(light).observe(root, { attributes: true, attributeFilter: ["class"] });

  const move = (e) => {
    const r = stage.getBoundingClientRect();
    const now = performance.now();
    const nx = e.clientX - r.left, ny = e.clientY - r.top;
    if (ptr.on && ptr.t) {
      const dt = Math.max(8, now - ptr.t) / 1000;
      ptr.vx += ((nx - ptr.x) / dt - ptr.vx) * 0.35;
      ptr.vy += ((ny - ptr.y) / dt - ptr.vy) * 0.35;
    }
    ptr.x = nx;
    ptr.y = ny;
    ptr.t = now;
    ptr.on = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    ptr.free = e.target === canvas;   // on the stage itself: not the header, the arrow, the switch
    ptr.touch = e.pointerType === "touch";
    wake();
  };
  addEventListener("pointermove", move, { passive: true });
  document.addEventListener("pointerout", (e) => {
    if (!e.relatedTarget) {
      ptr.on = false;
      wake();
    }
  });
  addEventListener("scroll", () => {
    ptr.on = false;
    wake();
  }, { passive: true });
  canvas.addEventListener("pointerdown", (e) => {
    if (reduce || !bird || lit === Infinity) return;
    move(e);
    if (fruits.length >= 3) return;
    const f = { x: ptr.x, y: ptr.y, t0: performance.now(), vy: 0, landed: look() !== "floor", squash: -1e9 };
    if (look() === "floor") f.y = Math.min(f.y, floorY() - bird.kamR * pitch);
    fruits.push(f);
    held.t = f.t0;
    wake();
  });

  // -- each frame --------------------------------------------------------------------------------

  const spring = (dt, tx, ty, period, damp) => {
    const k = (2 * Math.PI / period) ** 2, c = 2 * Math.sqrt(k) * damp;
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) {
      b.vx += (k * (tx - b.x) - c * b.vx) * h;
      b.vy += (k * (ty - b.y) - c * b.vy) * h;
      b.x += b.vx * h;
      b.y += b.vy * h;
    }
  };
  const clampIn = (x, y) => {
    const mx = 30 * pitch * 0.5, my = 18 * pitch * 0.5;
    const top = parseFloat(getComputedStyle(root).getPropertyValue("--header-h")) || 60;
    return [clamp(x, mx, W - mx), clamp(y, top + my, H - my)];
  };
  const pulled = () => {
    if (!ptr.on) return [home.x, home.y];
    const dx = ptr.x - home.x, dy = ptr.y - home.y, d = Math.hypot(dx, dy) || 1;
    const R = REACH * Math.min(W, H), m = R * Math.tanh((d * PULL) / R);
    return [home.x + (dx / d) * m, home.y + (dy / d) * m];
  };

  // a pop: what each look does with it
  const burst = (f, now) => {
    const q = { x: f.x, y: f.y, t0: now, seed: 1 + Math.floor(Math.random() * 1000), look: look() };
    if (q.look === "type") q.type = typeDots();
    if (q.look === "floor") {
      const k = pitch * 1.3;
      let sd = q.seed;
      const rnd = () => ((sd = (sd * 9301 + 49297) % 233280) / 233280);
      for (const d of bird.kam.pts) {
        const a = Math.atan2(d.y, d.x) + (rnd() - 0.5) * 0.8, sp = 20 + rnd() * 110;
        bits.push({
          x: f.x + d.x * k, y: f.y + d.y * k, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 420 - rnd() * 360,
          r: d.rad * k, key: d.key, hops: 0,
        });
      }
    }
    bursts.push(q);
    if (LOG) LOG.push({ e: "pop", t: now });
  };

  let last = 0;
  const step = (dt) => {
    const now = performance.now();
    if (look() !== lastLook) {   // a new look: a clean stage
      lastLook = look();
      fruits.length = bursts.length = bits.length = 0;
      pileCtx.clearRect(0, 0, pile.width, pile.height);
      heap.fill(0);
    }
    let tx, ty, period = SPRING, damp = DAMP, beat = 1, want = null;

    // Floor: the persimmons fall and bounce, the burst's dots fall and stay
    if (look() === "floor") {
      const fy = floorY(), R = bird.kamR * pitch;
      for (const f of fruits) {
        if (f.landed) continue;
        f.vy += GRAVITY * dt;
        f.y += f.vy * dt;
        if (f.y >= fy - R) {
          f.y = fy - R;
          f.squash = now;
          if (f.vy > 260) f.vy = -f.vy * 0.34;
          else {
            f.vy = 0;
            f.landed = true;
          }
        }
      }
      pileCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (let i = bits.length - 1; i >= 0; i--) {
        const d = bits[i];
        d.vy += GRAVITY * dt;
        d.vx *= 1 - Math.min(1, dt * 1.2);
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        const col = clamp(Math.round(d.x / pitch), 0, heap.length - 1), top = fy - heap[col];
        if (d.y + d.r >= top && d.vy > 0) {
          if (d.vy > 420 && !d.hops) {
            d.y = top - d.r;
            d.vy = -d.vy * 0.2;
            d.vx *= 0.5;
            d.hops = 1;
          } else {   // landed: it rolls down the heap's side while that's steep, then stays
            let c = col;
            for (let n = 0; n < 40; n++) {
              const l = c > 0 ? heap[c - 1] : Infinity, r = c < heap.length - 1 ? heap[c + 1] : Infinity;
              if (heap[c] - Math.min(l, r) <= pitch * 1.1) break;
              c += l < r || (l === r && d.vx < 0) ? -1 : 1;
            }
            pileCtx.fillStyle = d.key;
            pileCtx.beginPath();
            pileCtx.arc(c * pitch, fy - heap[c] - d.r * 0.7, d.r, 0, Math.PI * 2);
            pileCtx.fill();
            heap[c] += pitch * 0.6;
            bits.splice(i, 1);
          }
        } else if (d.x < -20 || d.x > W + 20) bits.splice(i, 1);
      }
    }

    if (fruits.length) {
      // to the first persimmon, its beak to it
      const f = fruits[0];
      want = f.hit ? b.face : f.x < b.x ? -1 : 1;
      tx = f.x - b.turn * bird.beak.x * pitch;
      ty = f.y - bird.beak.y * pitch;
      period = 0.75;
      damp = 0.8;
      beat = 1.6;
      const bx = b.x + b.turn * bird.beak.x * pitch, by = b.y + bird.beak.y * pitch;
      if (!f.hit && f.landed && now - f.t0 > 260 && Math.hypot(bx - f.x, by - f.y) < pitch * 3.2 && Math.abs(b.turn) > 0.8) {
        f.hit = now;     // pecked: it swells
        b.vx -= b.turn * 140;   // and the magpie springs back a little
        b.vy -= 160;
        if (LOG) LOG.push({ e: "hit", t: now });
      }
      if (f.hit) {
        [tx, ty] = [b.x, b.y - 4];
        if (now - f.hit > POP * 1000) {
          fruits.shift();
          burst(f, now);
        }
      }
    } else {
      [tx, ty] = pulled();
    }

    [tx, ty] = clampIn(tx, ty);
    spring(dt, tx, ty, period, damp);

    // facing: the pointer's side (or where it goes), turning through edge-on
    if (want === null) {
      if (ptr.on) want = ptr.x < b.x - 40 ? -1 : ptr.x > b.x + 40 ? 1 : b.face;
      else want = Math.abs(b.vx) > 60 ? Math.sign(b.vx) : b.face;
    }
    b.face = want;
    const dir = Math.sign(b.face - b.turn);
    b.turn = Math.abs(b.face - b.turn) < (dt / TURN) * 2 ? b.face : b.turn + dir * (dt / TURN) * 2;

    // the wingbeat: the film's, quicker as it moves
    const speed = Math.hypot(b.vx, b.vy);
    b.beat += (beat * (1 + Math.min(speed / 700, 1)) - b.beat) * Math.min(1, dt * 6);
    b.phase += (dt / bird.beatLen) * b.beat;

    // the persimmon in hand swings with the pointer
    held.rot += (clamp(-ptr.vx * 0.0005, -0.5, 0.5) - held.rot) * Math.min(1, dt * 10);
    ptr.vx *= 1 - Math.min(1, dt * 8);
  };

  // -- the looks' pops -----------------------------------------------------------------------------

  // the spray: the persimmon's dots flying out and fading (all but Floor's, which fall)
  const spray = (q, u, colour) => {
    const e = 1 - (1 - u) ** 3, k = pitch * 1.32;
    let sd = q.seed;
    const rnd = () => ((sd = (sd * 9301 + 49297) % 233280) / 233280);
    ctx.globalAlpha = Math.min(1, 2.2 * (1 - u));
    for (const d of bird.kam.pts) {
      const a = Math.atan2(d.y, d.x) + (rnd() - 0.5) * 0.7, out = (Math.hypot(d.x, d.y) * 0.6 + 6) * (0.6 + rnd() * 1.6);
      ctx.fillStyle = colour || d.key;
      ctx.beginPath();
      ctx.arc(q.x + (d.x + Math.cos(a) * out * e) * k, q.y + (d.y + Math.sin(a) * out * e + 9 * u * u) * k,
        d.rad * k * (1 - 0.6 * u), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  const sticker = (q, t) => {
    const u = t / 1.1;
    if (u >= 1) return false;
    spray(q, Math.min(1, t / 0.65));
    const R = Math.max(36, pitch * 9.5);
    const grow = backOut(Math.min(1, t / 0.22), 2.4), out = ease((u - 0.78) / 0.22);
    const x = clamp(q.x + R * 0.5, R + 8, W - R - 8), y = clamp(q.y - R * 1.15, R + 70, H - R - 8);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.2 + 0.08 * grow + 0.1 * out);
    ctx.scale(grow * (1 - 0.35 * out), grow * (1 - 0.35 * out));
    ctx.globalAlpha = 1 - out;
    const blob = new Path2D();
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2, r = R * (1 + 0.055 * Math.cos(a * 14));
      i ? blob.lineTo(Math.cos(a) * r, Math.sin(a) * r) : blob.moveTo(r, 0);
    }
    ctx.shadowColor = "rgba(22,22,22,0.18)";
    ctx.shadowBlur = R * 0.3;
    ctx.shadowOffsetY = R * 0.08;
    ctx.fillStyle = "#fff";
    ctx.fill(blob);
    ctx.shadowColor = "transparent";
    ctx.scale(0.9, 0.9);
    ctx.fillStyle = ORANGE;
    ctx.fill(blob);
    ctx.fillStyle = "#fff";
    ctx.font = `400 ${Math.round(R * 0.82)}px ${DISPLAY}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Pop!", 0, R * 0.04);
    ctx.restore();
    ctx.globalAlpha = 1;
    return true;
  };

  const halftone = (q, t) => {
    const u = t / 1.0;
    if (u >= 1) return false;
    const G = Math.max(9, pitch * 2.3), Rm = Math.min(W, H) * 0.5, w = Rm * 0.16;
    const r = (1 - (1 - u) ** 2.2) * Rm, fade = (1 - u) ** 1.3;
    const core = Math.max(0, 1 - t / 0.35);
    ctx.fillStyle = ORANGE;
    const reach = r + 2.2 * w;
    for (let gy = Math.floor((q.y - reach) / G) * G; gy <= q.y + reach; gy += G) {
      for (let gx = Math.floor((q.x - reach) / G) * G; gx <= q.x + reach; gx += G) {
        const d = Math.hypot(gx - q.x, gy - q.y);
        const ring = Math.exp(-(((d - r) / w) ** 2)) * fade;
        const glow = core * Math.max(0, 1 - d / (Rm * 0.35));
        const rad = G * 0.48 * Math.min(1, Math.max(ring, glow));
        if (rad < 0.35) continue;
        ctx.beginPath();
        ctx.arc(gx, gy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    spray(q, Math.min(1, t / 0.65));
    label(q, t, 1.0);
    return true;
  };
  // "Pop!" in ink over the burst, rising a little as it goes
  const label = (q, t, len) => {
    const u = t / len;
    if (u >= 1) return;
    ctx.globalAlpha = Math.min(1, t * 10) * (1 - ease((u - 0.6) / 0.4));
    ctx.fillStyle = INK;
    ctx.font = `400 ${Math.round(Math.max(26, pitch * 8))}px ${DISPLAY}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("Pop!", q.x, q.y - pitch * 9 - (1 - (1 - u) ** 2.2) * pitch * 5);
    ctx.globalAlpha = 1;
  };

  // "Pop!" huge, as dots on a grid: sampled once for the window's size
  let typeCache = null;
  const typeDots = () => {
    const F = Math.round(Math.min(W * 0.27, H * 0.46)), G = Math.max(7, pitch * 1.9);
    const key = F + "/" + G;
    if (typeCache && typeCache.key === key) return typeCache;
    const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true });
    x.font = `400 ${F}px ${DISPLAY}`;
    const tw = Math.ceil(x.measureText("Pop!").width), th = Math.ceil(F * 1.1);
    c.width = tw + 20;
    c.height = th;
    x.font = `400 ${F}px ${DISPLAY}`;
    x.textBaseline = "middle";
    x.fillText("Pop!", 10, th / 2);
    const img = x.getImageData(0, 0, c.width, c.height).data, dots = [];
    let far = 1;
    for (let y = G / 2; y < c.height; y += G) {
      for (let X = G / 2; X < c.width; X += G) {
        let a = 0, n = 0;   // the cell's cover
        for (let sy = -G / 3; sy <= G / 3; sy += G / 3) for (let sx = -G / 3; sx <= G / 3; sx += G / 3) {
          const px = Math.round(X + sx), py = Math.round(y + sy);
          if (px >= 0 && py >= 0 && px < c.width && py < c.height) a += img[(py * c.width + px) * 4 + 3] / 255;
          n++;
        }
        a /= n;
        if (a < 0.08) continue;
        const dx = X - c.width / 2, dy = y - c.height / 2;
        far = Math.max(far, Math.hypot(dx, dy));
        dots.push({ x: dx, y: dy, a });
      }
    }
    for (const d of dots) d.d = Math.hypot(d.x, d.y) / far;
    typeCache = { key, dots, G, w: c.width, h: c.height };
    return typeCache;
  };
  const bigType = (q, t) => {   // drawn under the bird
    if (t >= 1.5) return false;
    const T = q.type, cx = clamp(q.x, T.w / 2 + 24, W - T.w / 2 - 24), cy = H * 0.52;
    ctx.fillStyle = ORANGE;
    for (const d of T.dots) {
      const on = ease((t - d.d * 0.28) / 0.18), off = ease((t - 0.85 - d.d * 0.3) / 0.3);
      const rad = T.G * 0.5 * Math.min(1, d.a * 1.15) * on * (1 - off);
      if (rad < 0.3) continue;
      ctx.beginPath();
      ctx.arc(cx + d.x, cy + d.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    return true;
  };

  const flashOf = (t) => (t < 0.04 ? t / 0.04 : t < 0.2 ? 1 : 1 - ease((t - 0.2) / 0.5));
  const flash = (q, t) => {   // the white "Pop!" and spray, over the bird
    if (t >= 0.9) return false;
    const f = flashOf(t);
    spray(q, Math.min(1, t / 0.65), f > 0.3 ? "#fff" : null);
    ctx.globalAlpha = f;
    ctx.fillStyle = "#fff";
    ctx.font = `400 ${Math.round(Math.max(40, pitch * 14))}px ${DISPLAY}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Pop!", clamp(q.x, pitch * 22, W - pitch * 22), clamp(q.y - pitch * 12, 120, H - 60));
    ctx.globalAlpha = 1;
    return true;
  };

  const shadow = (x, y, w, a) => {
    if (a < 0.005) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, w * 0.14);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(22,22,22,${a})`);
    g.addColorStop(1, "rgba(22,22,22,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // -- drawing -----------------------------------------------------------------------------------

  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const now = performance.now(), L = look();

    // Flash: the stage persimmon orange, for a moment
    let flashed = 0;
    for (const q of bursts) if (q.look === "flash") flashed = Math.max(flashed, flashOf((now - q.t0) / 1000));
    if (flashed > 0) {
      ctx.globalAlpha = flashed;
      ctx.fillStyle = ORANGE;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    // Big type: under everything
    for (let i = bursts.length - 1; i >= 0; i--) {
      const q = bursts[i];
      if (q.look === "type" && !bigType(q, (now - q.t0) / 1000)) q.done = true;
    }
    // Floor: the heap and the shadows
    if (L === "floor") {
      ctx.drawImage(pile, 0, 0, W, H);
      const fy = floorY(), hb = clamp((fy - b.y) / (H * 0.7), 0, 1);
      shadow(b.x, fy + pitch, pitch * 16 * (1.1 - 0.4 * hb), 0.16 * (1 - hb) ** 1.5 + 0.03);
      for (const f of fruits) {
        const hf = clamp((fy - f.y) / (H * 0.6), 0, 1);
        shadow(f.x, fy + pitch * 0.6, bird.kamR * pitch * (1.3 - 0.5 * hf), 0.22 * (1 - hf) ** 2);
      }
      for (const d of bits) {
        ctx.fillStyle = d.key;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // the persimmons set down: from the size in hand to their own, with a little overshoot
    for (const f of fruits) {
      const u = Math.min(1, (now - f.t0) / 280);
      let k = HELD / SET + (1 - HELD / SET) * backOut(u, 2.2), sx = 1, sy = 1, jx = 0, jy = 0;
      const sq = (now - f.squash) / 1000;
      if (sq < 0.25) {   // Floor: squashed as it lands
        const v = Math.sin(Math.min(1, sq / 0.25) * Math.PI) * (1 - sq / 0.25);
        sx = 1 + 0.18 * v;
        sy = 1 - 0.18 * v;
      }
      if (f.hit) {   // the swell, trembling (the film's, quick)
        const v = Math.min(1, (now - f.hit) / (POP * 1000));
        k *= 1 + 0.32 * v * v;
        jx = Math.sin(now * 0.11) * v * pitch * 0.5;
        jy = Math.cos(now * 0.13) * v * pitch * 0.4;
      }
      ctx.save();
      ctx.translate(f.x + jx, f.y + jy + (1 - sy) * bird.kamR * pitch * k);
      ctx.scale(pitch * k * sx, pitch * k * sy);
      fill(bird.kam);
      ctx.restore();
    }

    // the pops over the persimmons, under the bird (Flash's over it)
    for (const q of bursts) {
      const t = (now - q.t0) / 1000;
      if (q.look === "sticker" && !sticker(q, t)) q.done = true;
      if (q.look === "halftone" && !halftone(q, t)) q.done = true;
      if (q.look === "type" && t < 0.7) spray(q, t / 0.65);
      if (q.look === "floor") {
        label(q, t, 1.0);
        if (t > 1) q.done = true;
      }
    }

    // the bird
    const fr = bird.frames[Math.floor((((b.phase % 1) + 1) % 1) * bird.frames.length) % bird.frames.length];
    const lean = clamp(b.vy * 0.0005, -0.3, 0.3) * Math.sign(b.turn || 1);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(lean);
    ctx.scale(pitch * (Math.abs(b.turn) < 0.08 ? 0.08 * Math.sign(b.turn || 1) : b.turn), pitch);
    const t = (now - lit) / 1000;
    if (t >= LIGHT[0] + LIGHT[1]) {
      fill(fr);
      if (flashed > 0) {   // white on the orange
        ctx.globalAlpha = flashed;
        fill(fr, "#fff");
        ctx.globalAlpha = 1;
      }
    } else if (t > 0) {   // its dots coming on, each at its own moment
      for (const d of fr.pts) {
        const k = Math.min(1, Math.max(0, (t - d.on) / LIGHT[1]));
        if (!k) continue;
        ctx.fillStyle = d.key;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.rad * k, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    for (const q of bursts) if (q.look === "flash" && !flash(q, (now - q.t0) / 1000)) q.done = true;
    for (let i = bursts.length - 1; i >= 0; i--) if (bursts[i].done) bursts.splice(i, 1);

    // the persimmon in hand, in the cursor's place (none on touch, none past three waiting)
    if (ptr.on && ptr.free && !ptr.touch && t > 0) {
      const g = fruits.length >= 3 ? 0 : backOut(clamp((now - held.t - 260) / 260, 0, 1), 2);
      if (g > 0.01) {
        ctx.save();
        ctx.translate(ptr.x, ptr.y);
        ctx.rotate(held.rot);
        ctx.scale(pitch * g, pitch * g);
        fill(bird.held);
        ctx.restore();
      }
    }
  };

  // -- the loop: only while the stage is on screen ----------------------------------------------

  let raf = 0, seen = true;
  const tick = (t) => {
    raf = 0;
    if (!bird || !seen || lit === Infinity) return;   // (not under the film: light() wakes it)
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 1 / 60);
    last = t;
    step(dt);
    draw();
    raf = requestAnimationFrame(tick);
  };
  function wake() {
    if (!raf && bird && seen && !reduce) {
      last = 0;
      raf = requestAnimationFrame(tick);
    }
  }
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) wake();
  }).observe(stage);

  fetch(canvas.dataset.bird)
    .then((r) => r.json())
    .then((d) => {
      const frames = d.frames.map((str) => paths(str, d.n, d.dot, false));
      const kam = paths(d.persimmon, d.n, d.dot, true), heldFig = paths(d.held, d.n, d.dot, true);
      [SET, HELD] = d.kam;
      // its beak (the dot furthest forward, at the wings-level frame), in grid cells from its
      // middle, and the persimmon's reach below its middle
      const lv = frames[Math.round(d.level * frames.length) % frames.length].pts;
      const beakDot = lv.reduce((a, p) => (p.x > a.x ? p : a), lv[0]);
      bird = {
        frames, kam, held: heldFig, pitch: d.pitch, center: d.center, beatLen: d.beat, level: d.level,
        beak: { x: beakDot.x + 1, y: beakDot.y }, kamR: kam.pts.reduce((a, p) => Math.max(a, p.y + p.rad), 0),
      };
      b.phase = d.level;
      if (reduce) lit = -Infinity;   // lit already: drawn once, still
      fit();
      light();
    })
    .catch(() => {});
  new ResizeObserver(fit).observe(stage);
})();
