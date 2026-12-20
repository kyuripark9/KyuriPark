// Home's snow (since 2026-12-15, build.py's HOME_SNOW, style.css "Home's snow"; the user's pick of
// three drafts laid over Home after meliketurgut.com's gummies under powdered sugar, "스노우 버전
// 좋다", each one of Clack's materials: this is its Squeaky Snow; then "배경에 work 섹션은 스크롤을
// 내리면 있는걸로 섹션을 구분해줘"): Home's first screen, a window tall under the clear header, is a
// field of fresh snow drawn in the site's dots (the header logo's, PITCH), and the work is the next
// section down. The site's name ("snowName" in site.json's "home") is pressed into it, the snow
// heaped up round its letters, and lies under it in ink on a light grey ground, so it shows where
// the snow is pressed away.
//
// The pointer brushes it: the snow in its way is pushed out to both sides and ahead of it, into
// ridges, which slump where they stand too steep (TALUS). A press leaves a print, crunching as
// Clack's Squeaky Snow does (its sound, from Clack's own code), and from then on a stroke through
// the snow squeaks too. Flakes keep falling, dots or little crosses of dots, and settle where they
// land; what was brushed away fills back in, slowly, up to how it lay. The switch at the foot,
// "Snow on", melts it all away and brings it back (a flurry).
//
// Drawn on the GPU: the snow's depth a cell of CS px, its dots a pitch apart, each as big as the
// snow is deep there, merging where it is deep; lit from the upper left by its slope, shadowing the
// ground below and right of it. Only while the section is on screen. With reduced motion: no
// flakes, no glints, nothing filling back in (the pointer still brushes). Without WebGL: the name
// as text on the ground (.is-flat).
(() => {
  const box = document.querySelector(".home-snow");
  const canvas = box && box.querySelector(".snow-canvas");
  const sky = box && box.querySelector(".snow-flakes");
  const nameEl = box && box.querySelector(".snow-name");
  if (!canvas || !sky || !nameEl) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl) { box.classList.add("is-flat"); return; }
  const fx = sky.getContext("2d");
  const NAME = nameEl.textContent.trim();

  const CS = 5;           // css px a cell of the snow's depth
  const R = 30;           // the brush's reach, css px
  const PRINT = 17;       // a press's, css px
  const PITCH = 10 / 3;   // the dots' pitch: the header logo's dot (one dot across the site)
  const TALUS = 0.16;     // the steepest a heap stands, depth a cell
  const FILL = 0.0075;    // depth a second the snow fills back in where it was brushed
  const FLAKES = 80;
  const DPR = () => Math.min(2, window.devicePixelRatio || 1);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // -- the GPU ----------------------------------------------------------------------------------

  const FS = `#version 300 es
  precision highp float;
  uniform sampler2D uF;      // the snow's depth
  uniform sampler2D uName;   // the name, its alpha
  uniform vec2 uRes, uSize;
  uniform float uDpr, uP, uT, uGlint;
  uniform vec3 uGround, uInk;
  out vec4 o;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float H(vec2 q) { return texture(uF, q / uSize).r * 2.55; }
  void main() {
    vec2 q = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
    // the ground, a little grain in it, and the name lying on it
    vec3 col = uGround * (.985 + .03 * hash(floor(q * uDpr)));
    col = mix(col, uInk, texture(uName, q / uSize).a);
    // the snow's shadow on it, away from the light (upper left)
    float h = H(q);
    float sa = clamp(H(q - vec2(3., 4.)) - h, 0., 1.) * .22 + clamp(h, 0., 1.) * .04;
    col = mix(col, vec3(.16, .17, .21), sa);
    // the snow's dots, each as big as it is deep at its middle, lit by the slope
    vec2 id = floor(q / uP), c = (id + .5) * uP;
    float hc = H(c);
    float e = 4.;
    vec2 g = vec2(H(q + vec2(e, 0.)) - H(q - vec2(e, 0.)), H(q + vec2(0., e)) - H(q - vec2(0., e))) / (2. * e);
    vec3 n = normalize(vec3(-g * 20., 1.));
    float lit = dot(n, normalize(vec3(-.55, -.75, 1.)));
    float shade = clamp(.96 + (lit - .733) * 2.1, 0., 1.);
    vec3 snow = mix(vec3(.66, .69, .76), vec3(1.), shade);
    float cov = clamp(hc, 0., 1.);
    float j = hash(id);
    float r = uP * .74 * sqrt(cov) * (.9 + .2 * j);
    float aa = .8 / uDpr;
    float a = cov < .03 ? 0. : 1. - smoothstep(r - aa, r + aa, length(q - c));
    // a glint now and then where it lies deep
    snow = mix(snow, vec3(1.), uGlint * step(.9965, hash(id + floor(uT * 1.5 + j * 7.))) * step(.8, hc));
    o = vec4(mix(col, snow, a), 1.);
  }`;
  const VS = `#version 300 es
  in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  try {
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
  } catch (err) { box.classList.add("is-flat"); return; }
  gl.bindAttribLocation(prog, 0, "p");
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { box.classList.add("is-flat"); return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const U = {};
  for (let i = 0, n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i < n; i++) {
    const name = gl.getActiveUniform(prog, i).name;
    U[name] = gl.getUniformLocation(prog, name);
  }
  const texture = (unit) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const depthTex = texture(0), nameTex = texture(1);
  gl.uniform1i(U.uF, 0);
  gl.uniform1i(U.uName, 1);
  gl.uniform1f(U.uP, PITCH);
  gl.uniform1f(U.uGlint, reduce ? 0 : 1);

  // the ground's and the ink's colors, from style.css (--snow-ground, --snow-ink)
  const rgb = (css) => {
    const c = document.createElement("canvas").getContext("2d");
    c.fillStyle = css.trim() || "#fff";
    const hex = c.fillStyle;
    return hex[0] === "#" ? [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) : [1, 1, 1];
  };
  const colors = () => {
    const cs = getComputedStyle(box);
    gl.uniform3f(U.uGround, ...rgb(cs.getPropertyValue("--snow-ground")));
    gl.uniform3f(U.uInk, ...rgb(cs.getPropertyValue("--snow-ink")));
  };

  // a smooth value noise, 0..1
  const noise = (() => {
    const P = new Float32Array(1 << 16);
    for (let i = 0; i < P.length; i++) P[i] = Math.random();
    const g = (a, b) => P[((a & 255) << 8) | (b & 255)];
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const a = g(xi, yi), b = g(xi + 1, yi), c = g(xi, yi + 1), d = g(xi + 1, yi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
  })();

  // -- the snow ---------------------------------------------------------------------------------

  let W = 0, H = 0, cols = 0, rows = 0, h = null, goal = null, u8 = null;
  let on = true, boost = 0, dirty = null, dirtyT = 0, travel = 0;

  function boxBlur(src, rad) {
    const a = new Float32Array(src.length), b = new Float32Array(src.length), n = 2 * rad + 1;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      let s = 0;
      for (let d = -rad; d <= rad; d++) s += src[clamp(i + d, 0, cols - 1) + j * cols];
      a[i + j * cols] = s / n;
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      let s = 0;
      for (let d = -rad; d <= rad; d++) s += a[i + clamp(j + d, 0, rows - 1) * cols];
      b[i + j * cols] = s / n;
    }
    return b;
  }

  // the name's size and place in the field: most of its width, a little over its middle
  function setName(ctx, scale) {
    ctx.font = `400 100px "DM Serif Display"`;
    const w = ctx.measureText(NAME).width || 1;
    const size = Math.min((0.62 * W) / w, (0.44 * H) / 72) * 100;
    ctx.font = `400 ${size * scale}px "DM Serif Display"`;
    ctx.textAlign = "center";
    const m = ctx.measureText(NAME);
    const base = H * 0.47 * scale + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    ctx.fillText(NAME, (W / 2) * scale, base);
  }

  function build() {
    const r = box.getBoundingClientRect();
    W = r.width; H = r.height;
    cols = Math.ceil(W / CS); rows = Math.ceil(H / CS);
    h = new Float32Array(cols * rows);
    u8 = new Uint8Array(cols * rows);
    // drifts, and ripples the wind left in them (ridged noise, sharp along their crests)
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = (i + 0.5) * CS, y = (j + 0.5) * CS;
      const n = 0.6 * noise(x / 260, y / 260) + 0.4 * noise(x / 90 + 9, y / 90 + 3);
      const ridge = 1 - Math.abs(2 * noise(x / 150 + 31, y / 70 + 17) - 1);
      h[i + j * cols] = 0.5 + 0.8 * n * n + 0.17 * ridge * ridge * ridge;
    }
    // the name, pressed in: what was pressed out heaps up round its letters
    const k = 2, oc = document.createElement("canvas");
    oc.width = cols * k; oc.height = rows * k;
    const x = oc.getContext("2d");
    x.save(); x.scale(k / CS, k / CS); setName(x, 1); x.restore();
    const px = x.getImageData(0, 0, oc.width, oc.height).data;
    const mask = new Float32Array(cols * rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      let s = 0;
      for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) s += px[((j * k + b) * oc.width + i * k + a) * 4 + 3];
      mask[i + j * cols] = s / (255 * k * k);
    }
    const blur = boxBlur(boxBlur(mask, 2), 2);
    for (let q = 0; q < h.length; q++) {
      const rim = Math.max(0, blur[q] - mask[q]);
      h[q] = h[q] * (1 - 0.97 * mask[q]) + 1.25 * rim;
    }
    goal = h.slice();
    // the name in ink under it, sharp, at the screen's own pixels
    const d = DPR(), nc = document.createElement("canvas");
    nc.width = Math.round(W * d); nc.height = Math.round(H * d);
    const n2 = nc.getContext("2d");
    n2.fillStyle = "#000";
    setName(n2, d);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, nameTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nc);
    colors();
    if (!reduce) flakes.forEach((f) => spawn(f, false));
  }

  function deposit(x, y, amt) {
    const fx_ = x / CS - 0.5, fy = y / CS - 0.5, i = Math.floor(fx_), j = Math.floor(fy), u = fx_ - i, v = fy - j;
    const put = (a, b, w) => { if (a >= 0 && b >= 0 && a < cols && b < rows) h[a + b * cols] += amt * w; };
    put(i, j, (1 - u) * (1 - v)); put(i + 1, j, u * (1 - v)); put(i, j + 1, (1 - u) * v); put(i + 1, j + 1, u * v);
  }

  // from a to b, the snow in reach pushed out of the way, to both sides and ahead (a press: all round)
  function brush(ax, ay, bx, by, reach) {
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-6, L = Math.sqrt(L2);
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach) / CS)), i1 = Math.min(cols - 1, Math.ceil((Math.max(ax, bx) + reach) / CS));
    const j0 = Math.max(0, Math.floor((Math.min(ay, by) - reach) / CS)), j1 = Math.min(rows - 1, Math.ceil((Math.max(ay, by) + reach) / CS));
    if (i0 > i1 || j0 > j1) return 0;
    let moved = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = (i + 0.5) * CS, py = (j + 0.5) * CS;
      const t = clamp(((px - ax) * dx + (py - ay) * dy) / L2, 0, 1);
      const cx = ax + t * dx, cy = ay + t * dy, ex = px - cx, ey = py - cy, d = Math.hypot(ex, ey);
      if (d >= reach) continue;
      const k = i + j * cols;
      const f = d < reach * 0.7 ? 0.94 : 0.94 * (1 - (d - reach * 0.7) / (reach * 0.3));
      const amt = h[k] * f;
      if (amt < 1e-4) continue;
      h[k] -= amt;
      moved += amt;
      let nx, ny;
      if (d > 1e-3) { nx = ex / d; ny = ey / d; } else { nx = -dy / L; ny = dx / L; }
      const push = reach + CS * (0.5 + Math.random() * 1.8);
      deposit(cx + nx * push, cy + ny * push, amt * 0.985);
    }
    const b = [i0 - 8, j0 - 8, i1 + 8, j1 + 8];
    dirty = dirty ? [Math.min(dirty[0], b[0]), Math.min(dirty[1], b[1]), Math.max(dirty[2], b[2]), Math.max(dirty[3], b[3])] : b;
    dirtyT = 2.5;
    wake();
    return moved;
  }

  // heaps steeper than TALUS slump, only where it was just brushed (so the name keeps its edges)
  function relax() {
    const i0 = Math.max(0, dirty[0]), j0 = Math.max(0, dirty[1]), i1 = Math.min(cols - 2, dirty[2]), j1 = Math.min(rows - 2, dirty[3]);
    for (let pass = 0; pass < 2; pass++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = i + j * cols;
      for (const n of [k + 1, k + cols]) {
        const d = h[k] - h[n];
        if (d > TALUS) { const m = 0.22 * (d - TALUS); h[k] -= m; h[n] += m; }
        else if (d < -TALUS) { const m = 0.22 * (-d - TALUS); h[k] += m; h[n] -= m; }
      }
    }
  }

  // -- the flakes ---------------------------------------------------------------------------------

  const flakes = reduce ? [] : Array.from({ length: FLAKES }, () => ({}));
  function spawn(f, top) {
    f.x = Math.random() * W;
    f.y = top ? -10 - Math.random() * 40 : Math.random() * H;
    f.vy = 22 + Math.random() * 34;
    f.sw = 8 + Math.random() * 18;
    f.ph = Math.random() * 6.28;
    f.big = Math.random() < 0.35;
    f.land = H * (0.2 + Math.random() * 0.85);
    return f;
  }
  const dot = (x, y, r) => { fx.moveTo(x + r, y); fx.arc(x, y, r, 0, 6.2832); };
  function drawFlakes(dt, t) {
    const d = DPR(), cw = Math.round(W * d), ch = Math.round(H * d);
    if (sky.width !== cw || sky.height !== ch) { sky.width = cw; sky.height = ch; }
    fx.setTransform(d, 0, 0, d, 0, 0);
    fx.clearRect(0, 0, W, H);
    if (!on && boost <= 0) return;
    fx.beginPath();
    for (const f of flakes) {
      f.y += f.vy * dt;
      f.x += Math.sin(t * 0.9 + f.ph) * f.sw * dt;
      if (f.y > f.land) {
        if (on) deposit(f.x, f.y, f.big ? 0.9 : 0.45);
        spawn(f, true);
      }
      const x = Math.round(f.x / PITCH) * PITCH, y = f.y;
      if (f.big) { dot(x, y, 1.3); dot(x - PITCH, y, 1.2); dot(x + PITCH, y, 1.2); dot(x, y - PITCH, 1.2); dot(x, y + PITCH, 1.2); }
      else dot(x, y, 1.35);
    }
    fx.save();
    fx.translate(0.6, 0.8);
    fx.fillStyle = "rgba(70, 82, 110, 0.35)";
    fx.fill();
    fx.restore();
    fx.fillStyle = "#fff";
    fx.fill();
  }

  // -- sound: Clack's Squeaky Snow (assets/prototypes/clack/clack.js), after a press on the snow ---

  const A = { ctx: null };
  function initAudio() {
    if (A.ctx) { if (A.ctx.state === "suspended") A.ctx.resume(); return; }
    const C = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
    A.ctx = C;
    const master = C.createGain(); master.gain.value = 0.55;
    const comp = C.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = 0.002; comp.release.value = 0.15;
    A.dry = C.createGain(); A.dry.gain.value = 1.9; A.dry.connect(comp);
    A.wet = C.createGain(); A.wet.gain.value = 1.1;
    const verb = C.createConvolver(), len = Math.floor(C.sampleRate * 2.4), b = C.createBuffer(2, len, C.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.4); }
    verb.buffer = b;
    A.wet.connect(verb); verb.connect(comp);
    const soft = C.createBiquadFilter(); soft.type = "lowpass"; soft.frequency.value = 10500; soft.Q.value = 0.5;
    comp.connect(soft); soft.connect(master); master.connect(C.destination);
    const n = C.createBuffer(1, C.sampleRate, C.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    A.noise = n;
  }
  const rand = (a, b) => a + Math.random() * (b - a);
  function hiss(t, o) {
    const { type = "bandpass", f = 2000, q = 1, a = 0.001, d = 0.03, g = 0.5, wet = 0 } = o;
    const C = A.ctx, s = C.createBufferSource(), fl = C.createBiquadFilter(), v = C.createGain();
    s.buffer = A.noise; s.playbackRate.value = 0.9 + Math.random() * 0.2;
    fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    v.gain.setValueAtTime(0.0001, t);
    v.gain.exponentialRampToValueAtTime(g, t + a);
    v.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    s.connect(fl); fl.connect(v); v.connect(A.dry);
    if (wet) { const w = C.createGain(); w.gain.value = wet; v.connect(w); w.connect(A.wet); }
    s.start(t, Math.random() * 0.5); s.stop(t + a + d + 0.05);
  }
  // a soft hush as it gives, the fine creak of crystals packing together (뽀드득), a breath of cold air
  function squeak(g) {
    if (!A.ctx || A.ctx.state !== "running") return;
    try {
      const t = A.ctx.currentTime + 0.002 + rand(0, 0.02), j = 0.96 + Math.random() * 0.08;
      hiss(t, { type: "lowpass", f: 1300 * j, q: 0.6, a: 0.03, d: 0.12, g: 0.16 * g, wet: 0.06 });
      const n = 16 + Math.floor(Math.random() * 6);
      for (let i = 0; i < n; i++) {
        const at = t + 0.015 + Math.pow(Math.random(), 1.6) * 0.18;
        hiss(at, { f: rand(900, 3200), q: 1.2, a: 0.0025, d: rand(0.0033, 0.01), g: rand(0.4, 1) * 0.1 * g * (1 - (at - t) / 0.18 * 0.6) });
      }
      hiss(t + 0.01, { type: "highpass", f: 5500, q: 0.5, a: 0.04, d: 0.09, g: 0.03 * g });
    } catch (e) { /* a sound missed */ }
  }

  // -- the pointer ----------------------------------------------------------------------------------

  let last = null;   // the pointer's last place, in the window
  addEventListener("pointermove", (e) => {
    const r = box.getBoundingClientRect();
    if (last && on && h) {
      // both ends where the section is now, so a scroll under a still pointer is no stroke
      const ax = last[0] - r.left, ay = last[1] - r.top, bx = e.clientX - r.left, by = e.clientY - r.top;
      const inside = (x, y) => x > -R && y > -R && x < W + R && y < H + R;
      if (inside(ax, ay) || inside(bx, by)) {
        const moved = brush(ax, ay, bx, by, R);
        if (moved > 0.4) {
          travel += Math.hypot(bx - ax, by - ay);
          if (travel > 34) { travel = 0; squeak(clamp(moved / 30, 0.35, 1.2)); }
        }
      }
    }
    last = [e.clientX, e.clientY];
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { last = null; });
  canvas.addEventListener("pointerdown", (e) => {
    initAudio();
    if (!on || !h) return;
    const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    brush(x, y, x + 0.01, y, PRINT);
    squeak(1);
  });

  // the switch at the foot: melt it away, or let it snow again
  const toggle = box.querySelector(".snow-switch");
  if (toggle) toggle.addEventListener("click", () => {
    on = !on;
    toggle.setAttribute("aria-pressed", String(on));
    const state = toggle.querySelector(".snow-state");
    if (state) state.textContent = on ? "on" : "off";
    if (on) { boost = reduce ? 0 : 3.5; if (reduce) h.set(goal); flakes.forEach((f) => spawn(f, false)); }
    wake();
  });

  // -- the frames -----------------------------------------------------------------------------------

  let raf = 0, seen = true, lastT = 0, still = 0;
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, lastT ? (now - lastT) / 1000 : 0.016), t = now / 1000;
    lastT = now;
    let busy = !reduce || !!dirty || !on;
    if (on && !reduce) {
      const rate = FILL + (boost > 0 ? 0.32 : 0);
      boost = Math.max(0, boost - dt);
      for (let k = 0; k < h.length; k++) if (h[k] < goal[k]) h[k] = Math.min(goal[k], h[k] + rate * dt * (0.6 + 0.8 * (k % 7) / 7));
    } else if (!on) {
      const m = Math.exp(-dt * 2.6);
      for (let k = 0; k < h.length; k++) h[k] *= m;
      still += dt;
      if (still > 4) busy = false;   // melted
    }
    if (dirty) { relax(); dirtyT -= dt; if (dirtyT <= 0) dirty = null; }
    if (!reduce) drawFlakes(dt, t);
    for (let k = 0; k < h.length; k++) u8[k] = Math.min(255, h[k] * 100);
    const d = DPR(), cw = Math.round(W * d), ch = Math.round(H * d);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    gl.viewport(0, 0, cw, ch);
    gl.uniform2f(U.uRes, cw, ch);
    gl.uniform2f(U.uSize, W, H);
    gl.uniform1f(U.uDpr, d);
    gl.uniform1f(U.uT, t);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, depthTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, cols, rows, 0, gl.RED, gl.UNSIGNED_BYTE, u8);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    box.classList.add("is-drawn");
    if (busy && seen && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function wake() {
    if (!on) still = 0;
    if (!raf && seen && !document.hidden && h) { lastT = 0; raf = requestAnimationFrame(frame); }
  }

  new IntersectionObserver(([en]) => { seen = en.isIntersecting; if (seen) wake(); }).observe(box);
  document.addEventListener("visibilitychange", wake);

  let size = [0, 0], again = 0;
  const fit = () => {
    const r = box.getBoundingClientRect();
    // (the section is 100svh, so a phone's bars coming and going don't change it; any other change
    // makes the snow anew at the new size, as a canvas stretched to it would blur its dots)
    if (Math.abs(r.width - size[0]) < 1 && Math.abs(r.height - size[1]) < 1) return;
    size = [r.width, r.height];
    build();
    wake();
  };
  addEventListener("resize", () => { clearTimeout(again); again = setTimeout(fit, 150); });
  const start = () => fit();
  document.fonts.load('400 100px "DM Serif Display"').then(start, start);
})();
