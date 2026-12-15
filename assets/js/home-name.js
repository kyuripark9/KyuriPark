// Home's name (since 2026-12-14, build.py's HOME_NAME, style.css "Home's name" and "Home's first
// screen"; the user's pick of four drafts, B, and of six layouts tried on the page, 2): the
// site's name in the display face, gutter to gutter, low on the first screen, the first row of
// Work's tiles rising under its lower half, rising in once (after Home's opening, when it plays).
// Its letters are ink on the paper and white (--name-light) where they cross the pictures.
//
// Its magpie (the user's asks: "이름에 까치와 픽셀 연관된 인터렉션을 넣어줘"; the push in dots,
// their pick of four, looked rough, "그래도 까치로 인터렉션 하는 아이디어는 귀여운거같은데,,, 그저
// 안이쁠뿐"; of three drafts drawn over the page, "3번째꺼 마음에 들어"): the header's logo is where
// it lives. When the pointer comes over the name's box, the logo's magpie, the same dots on 28
// columns (build.py's HOME_NAME_BIRD, its wingbeat), takes off, growing to its size (CELL of the
// name's size a column), and flies with the pointer, a little behind it, anywhere it is whole in
// the canvas (the name's box and the header's height over it), beating its wings, faster when
// fast, facing the way it goes, ink on the paper and white over the pictures, as the letters.
// The letters stay whole and bend aside round it: in the rows it spans each one slides away from
// its middle, a gap at its middle that closes to nothing a little way off, less above and below
// it (the warp, below, on the GPU); the gap opens and closes on a spring, so the letters spring
// back behind it with a little give. When the pointer leaves, it flies back, shrinking, folds
// its wings as the logo's are, and the logo takes its place again. So that the name says what
// it does before the pointer comes: once a tab (sessionStorage, ?demo again), when the name has
// risen, the magpie flies out across the name and back. On a touch screen a tap on the name's
// paper sends it across so (a tap on a tile under it opens the tile: the name lets clicks
// through). With reduced motion: the letters drawn as at rest, no rise, no magpie. Without
// WebGL: the page's letters as they are, the tiles put back under the name (.is-flat).
//
// Its letters are drawn on the warp canvas from the first (each where the page sets it, as its
// range measures, rising with the page's own as their transform moves, clipped by its box), over
// the page's, which are cleared (.is-warped), so the two never differ while it bends; the page's
// stay the text, for selection and screen readers.
(() => {
  const box = document.querySelector(".home-name");
  if (!box) return;
  const root = document.documentElement;
  const text = box.querySelector(".home-name-text");
  const word = text && text.firstElementChild;
  const canvas = box.querySelector(".home-name-dots");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  if (!word) return;

  let raf = 0, tick = null;
  const wake = () => {
    if (!raf && tick) raf = requestAnimationFrame(tick);
  };
  let demo = () => {};

  // rising in, once: after the opening's film, as the page develops, or at once
  const fontOf = (px) => {
    const cs = getComputedStyle(text);
    return `${cs.fontStyle} ${cs.fontWeight} ${px}px ${cs.fontFamily}`;
  };
  const fonts = Promise.race([document.fonts.load(fontOf(100)),
    new Promise((ok) => setTimeout(ok, 1500))]);
  let risen = reduce.matches;
  const rise = () => requestAnimationFrame(() => requestAnimationFrame(() => {
    box.classList.add("is-risen");
    wake();
    setTimeout(() => {
      risen = true;
      demo();
      wake();
    }, 1100);
  }));
  fonts.then(() => {
    const go = () => !root.classList.contains("opening-on") || root.classList.contains("opening-developing");
    if (go()) return rise();
    const watch = new MutationObserver(() => {
      if (!go()) return;
      watch.disconnect();
      rise();
    });
    watch.observe(root, { attributes: true, attributeFilter: ["class"] });
  });

  const flat = () => box.classList.add("is-flat");   // (the page's letters, the tiles under them)
  if (!canvas) return flat();
  const still = reduce.matches;
  let data;
  try {
    data = JSON.parse(canvas.dataset.bird);
  } catch {
    return flat();
  }

  // the warp: the name on a texture, each pixel drawn from where the bend puts it -------------
  const warp = document.createElement("canvas");
  warp.className = "home-name-warp";
  warp.setAttribute("aria-hidden", "true");
  box.insertBefore(warp, canvas);
  const gl = warp.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return flat();
  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER,
    "attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }"));
  // p: the pixel, in CSS px from the box's top left; b: the gap's middle; g: the gap at its
  // middle row; sig: how fast it falls off above and below (a bell); at a row, the gap gr there
  // and, l = 2.6 gr off, nothing: a letter's pixel u from the middle comes from u - gr (1 - u/l)^2,
  // which runs from -gr (paper) at the middle to u at l, smoothly
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, `
    precision highp float;
    uniform sampler2D t;
    uniform vec2 size;
    uniform float dpr;
    uniform vec2 b;
    uniform float g, sig;
    uniform vec3 ink, light;
    uniform vec4 r[6];
    uniform int n;
    uniform float rise, clipB;
    void main() {
      vec2 p = vec2(gl_FragCoord.x, size.y * dpr - gl_FragCoord.y) / dpr;
      float dy = (p.y - b.y) / sig;
      float gr = g * exp(-dy * dy);
      float x = p.x;
      if (gr > 0.05) {
        float l = 2.6 * gr, u = abs(p.x - b.x);
        if (u < l) {
          float v = u - gr * (1.0 - u / l) * (1.0 - u / l);
          if (v < 0.0) { gl_FragColor = vec4(0.0); return; }
          x = b.x + sign(p.x - b.x) * v;
        }
      }
      float a = p.y < clipB ? texture2D(t, vec2(x / size.x, (p.y - rise) / size.y)).a : 0.0;
      vec3 c = ink;   // over a picture (r: its left, top, right, bottom), light
      for (int i = 0; i < 6; i++) {
        if (i < n && p.x >= r[i].x && p.x < r[i].z && p.y >= r[i].y && p.y < r[i].w) c = light;
      }
      gl_FragColor = vec4(c * a, a);
    }`));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return flat();
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aLoc = gl.getAttribLocation(prog, "a");
  gl.enableVertexAttribArray(aLoc);
  gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const U = {};
  for (const n of ["size", "dpr", "b", "g", "sig", "ink", "light", "r", "n", "rise", "clipB"]) U[n] = gl.getUniformLocation(prog, n);
  // a color as r g b, 0 to 1
  const probe = document.createElement("canvas").getContext("2d");
  const rgb = (c) => {
    probe.fillStyle = "#000";
    probe.fillStyle = c;
    const h = probe.fillStyle;
    if (h[0] === "#") return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    return (h.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map((v) => v / 255);
  };

  const CELL = 0.041;     // the bird's dots a column, of the name's size (12px at 1440)
  const ANCHOR = [14, 7]; // the bird's middle, in its columns and rows (28 by 14)
  const BODY = [15.5, 9]; // its body's, where the letters part
  const GAP = 11.2;       // the gap at its middle row, in its columns (0.4 of its 28)
  const SIG = 7.2;        // the bell's width above and below, in its rows
  const FOLLOW = 110, RETURN = 150, AUTO = 150, GROWS = 150;   // ms: its lags, its size's
  const FADE = 120;       // ms: the logo and the bird crossing over, NEAR px from the logo
  const NEAR = 10;
  const K = 0.00016, DAMP = 0.011;   // the gap's spring (a little under critical: some give)

  let frames = [];
  const ctx = canvas.getContext("2d");
  const logo = document.querySelector(".site-header .identity .site-logo");
  let W = 1, H = 1, dpr = 1, cell = 12, top = 0, nameMid = 0;
  let ink = "#161616", light = "", rects = [];
  let ok = false, drawn = false, drawnAt = 0, moved = false;
  // the Work tiles under the name, in its box's px (up to 6), for the shader and the bird's clip;
  // again on every scroll, as a name that stays put (sticky) has them pass under it
  const tiles = (br) => {
    rects = !light ? [] : [...document.querySelectorAll(".work-media")].map((m) => m.getBoundingClientRect())
      .filter((m) => m.bottom > br.top && m.top < br.bottom).slice(0, 6)
      .map((m) => [m.left - br.left, m.top - br.top, m.right - br.left, m.bottom - br.top]);
    const flat = new Float32Array(24);
    rects.forEach((m, i) => flat.set(m, i * 4));
    gl.uniform4fv(U.r, flat);
    gl.uniform1i(U.n, rects.length);
  };

  const fit = () => {
    const rect = canvas.getBoundingClientRect(), br = box.getBoundingClientRect();
    if (!rect.width || !br.width) return;
    W = rect.width;
    H = rect.height;
    dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ink = getComputedStyle(canvas).color || ink;
    const css = getComputedStyle(text);
    const size = parseFloat(css.fontSize);
    cell = size * CELL;
    top = br.top - rect.top;   // the box's top in the canvas (the header's height)
    // the name, each letter where the page sets it, on a canvas the box's size
    warp.width = Math.round(br.width * dpr);
    warp.height = Math.round(br.height * dpr);
    const off = document.createElement("canvas");
    off.width = warp.width;
    off.height = warp.height;
    const o = off.getContext("2d");
    o.scale(dpr, dpr);
    o.font = fontOf(size);
    const bs = getComputedStyle(box);
    ink = bs.getPropertyValue("--name-ink").trim() || ink;   // (the letters' own, if set)
    // --name-light: the letters' color where they cross the Work tiles' pictures (else none)
    light = bs.getPropertyValue("--name-light").trim();
    o.fillStyle = "#fff";
    const met = o.measureText(word.textContent);
    const lh = parseFloat(css.lineHeight) || size;
    const base = word.offsetTop + (lh - (met.fontBoundingBoxAscent + met.fontBoundingBoxDescent)) / 2
      + met.fontBoundingBoxAscent;
    nameMid = top + base - (met.actualBoundingBoxAscent || 0.7 * size) / 2;
    const node = word.firstChild, range = document.createRange();
    for (let i = 0; node && i < node.length; i++) {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const r = range.getBoundingClientRect();
      o.fillText(node.data[i], r.left - br.left, base);
    }
    gl.viewport(0, 0, warp.width, warp.height);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off);
    gl.uniform2f(U.size, br.width, br.height);
    gl.uniform1f(U.dpr, dpr);
    gl.uniform3fv(U.ink, rgb(ink));
    gl.uniform3fv(U.light, rgb(light || ink));
    tiles(br);
    gl.uniform1f(U.clipB, text.offsetTop + text.offsetHeight);   // (the text's box clips, as the page's)
    ok = true;
    drawn = false;
    wake();
  };

  // the pointer (anywhere on the page; the name's box decides), and the bird -------------------
  const ptr = { x: 0, y: 0, has: false };
  // mode: home (the logo shows), out (with the pointer, or on a flight), back (to the logo)
  const bird = { x: 0, y: 0, vx: 0, vy: 0, s: 1, face: 1, ft: 0, alpha: 0, mode: "home" };
  const gap = { g: 0, v: 0 };   // the gap's opening, 0 to 1, on its spring, and its speed
  let flight = null;   // the demo's or a tap's: {t0, dur}

  addEventListener("pointermove", (ev) => {
    if (ev.pointerType === "touch") return;
    ptr.x = ev.clientX;
    ptr.y = ev.clientY;
    ptr.has = true;
    wake();
  }, { passive: true });
  document.addEventListener("pointerout", (ev) => {
    if (!ev.relatedTarget) {
      ptr.has = false;
      wake();
    }
  });
  addEventListener("scroll", () => {
    moved = !!light;
    wake();
  }, { passive: true });
  const fly = () => {
    if (!ok) return;
    flight = { t0: performance.now(), dur: 2800 };
    wake();
  };
  // a tap on the name's paper (the box lets clicks through, so the page's; not on a tile)
  let touch = false;
  addEventListener("pointerdown", (ev) => { touch = ev.pointerType === "touch"; }, { passive: true });
  addEventListener("click", (ev) => {
    if (!touch || still) return;
    const r = box.getBoundingClientRect();
    if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) return;
    if (ev.target.closest && ev.target.closest("a, button, .work-media")) return;
    fly();
  });
  demo = () => {
    if (still) return;
    const again = new URLSearchParams(location.search).has("demo");
    try {
      if (sessionStorage.getItem("name-demo") === "1" && !again) return;
      sessionStorage.setItem("name-demo", "1");
    } catch { /* storage blocked: show it */ }
    setTimeout(fly, 450);
  };

  // where the bird sits to be the logo, in the canvas: its middle on the logo's, its 28 columns
  // the logo's width
  const homeAt = (cr) => {
    if (!logo) return { x: W / 2, y: -60, s: 0.2 };
    const L = logo.getBoundingClientRect();
    return { x: L.left - cr.left + L.width / 2, y: L.top - cr.top + L.height / 2, s: L.width / 28 / cell };
  };
  // a flight's way: from the name's left to its right, dipping a little, as u goes 0 to 1
  const along = (u) => {
    const e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
    return { x: W * (0.12 + 0.76 * e), y: nameMid + (H - nameMid) * 0.1 * Math.sin(Math.PI * e) };
  };
  const clamp = (u) => Math.min(1, Math.max(0, u));

  const step = (dt) => {
    const cr = canvas.getBoundingClientRect(), nr = box.getBoundingClientRect();
    const inside = ptr.has && ptr.x >= nr.left && ptr.x <= nr.right && ptr.y >= nr.top && ptr.y <= nr.bottom;
    if (inside) flight = null;   // the pointer takes over
    let u = 0;
    if (flight) {
      u = (performance.now() - flight.t0) / flight.dur;
      if (u >= 1) flight = null;
    }
    // the rise: the letters still below their place, as the page's move (its transform)
    // (before it, they wait below, hidden: drawn so, once)
    const tf = getComputedStyle(word).transform;
    const offset = tf && tf !== "none" ? new DOMMatrixReadOnly(tf).m42 : 0;
    const rising = offset !== 0 && box.classList.contains("is-risen");
    const wanted = !still && risen && frames.length > 0 && (inside || !!flight);
    if (moved) tiles(nr);
    if (!wanted && !rising && !moved && offset === drawnAt && bird.mode === "home" && !gap.g && !gap.v && drawn) {   // nothing to do
      root.style.setProperty("--name-logo", "1");
      return false;
    }

    // the bird: out of the logo, with the pointer or on its flight, and back
    const home = homeAt(cr);
    if (bird.mode === "home" && wanted) {
      Object.assign(bird, { x: home.x, y: home.y, s: home.s, vx: 0, vy: 0, face: 1 });
    }
    if (wanted) bird.mode = "out";
    else if (bird.mode === "out") bird.mode = "back";
    let f = 0;
    if (bird.mode !== "home") {
      let tx, ty, ts = 1, tau = FOLLOW;
      if (inside) {
        const hw = ANCHOR[0] * cell, hh = ANCHOR[1] * cell;   // whole in the canvas
        tx = Math.min(Math.max(ptr.x - cr.left, hw), W - hw);
        ty = Math.min(Math.max(ptr.y - cr.top, hh), H - hh);
      } else if (flight) {
        ({ x: tx, y: ty } = along(clamp(u)));
        tau = AUTO;
      } else {
        tx = home.x;
        ty = home.y;
        ts = home.s;
        tau = RETURN;
      }
      const k = 1 - Math.exp(-dt / tau);
      const nx = bird.x + (tx - bird.x) * k, ny = bird.y + (ty - bird.y) * k;
      const kv = 1 - Math.exp(-dt / 80);
      bird.vx += (((nx - bird.x) / dt) * 1000 - bird.vx) * kv;
      bird.vy += (((ny - bird.y) / dt) * 1000 - bird.vy) * kv;
      bird.x = nx;
      bird.y = ny;
      bird.s += (ts - bird.s) * (1 - Math.exp(-dt / GROWS));
      const dist = Math.hypot(home.x - bird.x, home.y - bird.y);
      const landing = bird.mode === "back" && dist < 60;
      if (landing) bird.face = 1;
      else if (bird.vx < -45) bird.face = -1;
      else if (bird.vx > 45) bird.face = 1;
      const speed = Math.hypot(bird.vx, bird.vy);
      bird.ft += ((dt * data.fps) / 1000) * (1 + Math.min(speed / 1400, 0.8));   // faster when fast
      f = landing ? 0 : Math.floor(bird.ft) % frames.length;
      if (bird.mode === "back" && dist < NEAR && Math.abs(bird.s - home.s) < home.s * 0.3) {
        bird.alpha = Math.max(0, bird.alpha - dt / FADE);   // in: the logo again
        if (bird.alpha <= 0) bird.mode = "home";
      } else {
        bird.alpha = Math.min(1, bird.alpha + dt / FADE);
      }
    } else {
      bird.alpha = 0;
    }
    root.style.setProperty("--name-logo", String(1 - bird.alpha));

    // the gap: at the bird's body, opening on its spring while it is out, as big as the bird is
    const sc = cell * bird.s;
    const want = bird.mode === "out" ? 1 : 0;
    const n = Math.max(1, Math.round(dt / 8)), h = dt / n;
    for (let i = 0; i < n; i++) {
      gap.v += (K * (want - gap.g) - DAMP * gap.v) * h;
      gap.g += gap.v * h;
    }
    if (!want && Math.abs(gap.g) < 0.002 && Math.abs(gap.v) < 0.00002) gap.g = gap.v = 0;
    gl.uniform2f(U.b, bird.x + bird.face * (BODY[0] - ANCHOR[0]) * sc, bird.y + (BODY[1] - ANCHOR[1]) * sc - top);
    gl.uniform1f(U.g, Math.max(0, gap.g) * GAP * sc);
    gl.uniform1f(U.sig, SIG * sc);
    gl.uniform1f(U.rise, offset);
    drawnAt = offset;
    moved = false;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!drawn) {
      drawn = true;
      box.classList.add("is-warped");
    }

    // the bird, its dots, over it
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (bird.alpha > 0 && frames[f]) {
      ctx.globalAlpha = bird.alpha;
      ctx.fillStyle = ink;
      ctx.translate(bird.x, bird.y);
      ctx.scale(bird.face * sc, sc);
      ctx.translate(-ANCHOR[0], -ANCHOR[1]);
      ctx.fill(frames[f]);
      if (rects.length) {   // over the pictures, in the letters' light color
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.beginPath();
        for (const m of rects) ctx.rect(m[0], m[1] + top, m[2] - m[0], m[3] - m[1]);
        ctx.clip();
        ctx.translate(bird.x, bird.y);
        ctx.scale(bird.face * sc, sc);
        ctx.translate(-ANCHOR[0], -ANCHOR[1]);
        ctx.fillStyle = light;
        ctx.fill(frames[f]);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    return rising || bird.mode !== "home" || gap.g !== 0 || gap.v !== 0;
  };

  // the loop: running while the bird is out or the letters are bent, and only on screen; off
  // screen, the bird is home at once (the logo shown) and the letters straight
  let last = 0, seen = true;
  tick = (t) => {
    const dt = last ? Math.min(40, t - last) : 16;
    last = t;
    raf = 0;
    if (ok && seen && step(dt)) raf = requestAnimationFrame(tick);
    if (!raf) last = 0;
  };
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) return wake();
    bird.mode = "home";
    bird.alpha = 0;
    flight = null;
    gap.g = gap.v = 0;
    drawn = false;   // (drawn straight again when it's back)
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    root.style.setProperty("--name-logo", "1");
  }).observe(canvas);
  fetch(data.flap)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    .then((d) => {
      frames = d.frames.map((p) => new Path2D(p));
      wake();
    })
    .catch(() => {});
  fonts.then(() => {
    new ResizeObserver(() => fit()).observe(box);
    let refit = 0;   // (the window: the pictures under the name can move without the name's box)
    addEventListener("resize", () => {
      if (!refit) refit = requestAnimationFrame(() => {
        refit = 0;
        fit();
      });
    });
    fit();
  });
})();
