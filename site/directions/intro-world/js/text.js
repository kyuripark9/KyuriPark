// text.js: the words, set into the world. The page lays each line out (so the type stays the type);
// here every letter becomes a card a few metres ahead of the camera: it is drawn in ink, an outline first,
// then filled in halftone, rising out of the distance; it sways as the camera turns, a bird may cross in front
// of it, and when the line is done the letters lift away on the wind. At POP! the page's own letters take over.
const TX = { ok: false, key: '', cells: new Map(), items: [], typed: [], dots: [], caret: null, W: 0, H: 0 };
const TVS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec2 aUV; layout(location=2) in vec2 aL; layout(location=3) in vec4 aS; layout(location=4) in vec3 aC;
uniform mat4 uVP;
out vec2 vUV; out vec2 vL; flat out vec4 vS; flat out vec3 vC;
void main(){ vUV=aUV; vL=aL; vS=aS; vC=aC; gl_Position=uVP*vec4(aP,1.); }`;
const TFS = `#version 300 es
precision highp float;
in vec2 vUV; in vec2 vL; flat in vec4 vS; flat in vec3 vC;
uniform sampler2D uA, uDep, uCol; uniform vec2 uRes; uniform float uT, uPitch;
out vec4 o;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  vec3 g=texture(uA,vUV).rgb;                       // fill, outline, halo
  float pin=vS.x, pout=vS.y, sd=vS.w;
  // the outline is drawn on in a sweep; the fill grows in as halftone dots, and leaves the same way
  float sw=vL.x*.7+(1.-vL.y)*.3+sd*.15;
  float ol=g.g*smoothstep(sw-.12,sw,pin*1.35)*(1.-smoothstep(.2,.6,pout));
  float fp=smoothstep(.3,1.,pin)*(1.-smoothstep(0.,.75,pout));
  vec2 q=gl_FragCoord.xy/uPitch; q=vec2(q.x*.866-q.y*.5,q.x*.5+q.y*.866);
  vec2 w2=fwidth(q); float w=max(w2.x,w2.y), r=fp*.78, d=length(fract(q)-.5);
  float dm=fp>.985?1.:1.-smoothstep(r-w,r+w,d);
  float fl=g.r*dm;
  float ink=max(fl,ol*(1.-fl)*.95);
  float h=g.b*.7*smoothstep(0.,.6,pin)*(1.-smoothstep(.05,.6,pout));
  // a bird (or a fruit, or a leaf) nearer than the letter passes in front of it
  vec2 su=gl_FragCoord.xy/uRes; float dep=texture(uDep,su).r, mk=texture(uCol,su).a;
  float occ=(mk<.95&&dep<gl_FragCoord.z&&vS.z<.5)?1.:0.;
  vec3 paper=vec3(.972,.966,.952);
  float a=ink+h*(1.-ink);
  vec3 c=vC*ink+paper*h*(1.-ink);
  c+=(h21(gl_FragCoord.xy*.731+floor(uT*24.)*17.13)-.5)*.05*a;
  o=vec4(c,a)*(1.-occ);
}`;
let TP = null, TU = {}, TVAO = null, TBUF = null, TTEX = null, TDATA = new Float32Array(14 * 6 * 900);
const INKC = hex('#1f275a'); // one ink for every line, whole
function initText() {
  try {
    TP = program(TVS, TFS);
    for (const n of ['uVP', 'uA', 'uDep', 'uCol', 'uRes', 'uT', 'uPitch']) TU[n] = gl.getUniformLocation(TP, n);
    TVAO = gl.createVertexArray(); gl.bindVertexArray(TVAO);
    TBUF = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, TBUF); gl.bufferData(gl.ARRAY_BUFFER, TDATA.byteLength, gl.DYNAMIC_DRAW);
    for (const [i, n, off] of [[0, 3, 0], [1, 2, 12], [2, 2, 20], [3, 4, 28], [4, 3, 44]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 56, off); }
    gl.bindVertexArray(null);
    TTEX = gl.createTexture();
    // the subtitles become letters the page lays out (inline, so kerning holds), keeping key words whole
    SUBS.forEach((el) => {
      el.innerHTML = el.textContent.split(' ').map((w) => `<span class="sw" data-w="${w.replace(/[^\w’!]/g, '')}">${[...w].map((ch) => `<span class="sl">${ch}</span>`).join('')}</span>`).join(' ');
    });
    document.body.classList.add('gltext');
    TX.ok = true;
  } catch (e) { console.error(e); TX.ok = false; }
}
/** Measure the page's letters and draw each distinct glyph once into the atlas: red its fill, green its outline, blue its halo. */
function layoutText() {
  const key = innerWidth + 'x' + innerHeight + ':' + (devicePixelRatio || 1);
  if (TX.key === key) return;
  TX.key = key;
  const ad = Math.min(devicePixelRatio || 1, 2), cells = new Map(), items = [], typed = [], dots = [];
  const cv = document.createElement('canvas'), cx2 = cv.getContext('2d');
  const fontOf = (el) => { const s = getComputedStyle(el); return { css: `${s.fontStyle} ${s.fontWeight} ${parseFloat(s.fontSize)}px ${s.fontFamily}`, px: parseFloat(s.fontSize), fam: s.fontFamily, w: s.fontWeight, st: s.fontStyle }; };
  const cellFor = (ch, f) => {
    const k = ch + '|' + f.css; if (cells.has(k)) return cells.get(k);
    cx2.font = `${f.st} ${f.w} ${f.px * ad}px ${f.fam}`; const m = cx2.measureText(ch === 'caret' ? 'I' : ch);
    const pad = Math.ceil(f.px * .42 * ad), asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
    const c = { k, ch, f, pad, asc, desc, w: Math.ceil((ch === 'caret' ? f.px * .06 * ad : m.width) + pad * 2), h: Math.ceil(asc + desc + pad * 2) };
    cells.set(k, c); return c;
  };
  const place = (el, ch, f, rect) => {
    const c = cellFor(ch, f), asc = c.asc / ad, desc = c.desc / ad, base = rect.top + (rect.height - (asc + desc)) / 2 + asc;
    return { c, x: rect.left - c.pad / ad, y: base - asc - c.pad / ad, w: c.w / ad, h: c.h / ad, em: f.px };
  };
  SUBS.forEach((el, li) => {
    const f = fontOf(el), list = [];
    for (const w of el.querySelectorAll('.sw')) {
      const col = INKC;
      for (const s of w.querySelectorAll('.sl')) list.push({ ...place(s, s.textContent, f, s.getBoundingClientRect()), col });
    }
    list.forEach((it, j) => { it.j = j; it.n = list.length; it.seed = hash1(li * 97 + j); });
    items.push(list);
  });
  const tf = fontOf($('#typed'));
  for (const el of TL) { const ch = el.textContent; typed.push(ch.trim() ? { ...place(el, ch, tf, el.getBoundingClientRect()), i: +el.dataset.i, col: INKC, seed: hash1(+el.dataset.i * 7.1) } : { i: +el.dataset.i, sp: true, el }); }
  TD.forEach((el, j) => dots.push({ ...place(el, '.', tf, el.getBoundingClientRect()), j, col: INKC, seed: hash1(j * 3.3) }));
  const caret = cellFor('caret', tf);
  // shelf-pack the cells
  const W = 2048; let x = 0, y = 0, rowH = 0;
  for (const c of [...cells.values()].sort((a, b) => b.h - a.h)) { if (x + c.w > W) { x = 0; y += rowH + 2; rowH = 0; } c.ax = x; c.ay = y; x += c.w + 2; rowH = Math.max(rowH, c.h); }
  const H = Math.min(4096, y + rowH + 2);
  cv.width = W; cv.height = H;
  cx2.fillStyle = '#000'; cx2.fillRect(0, 0, W, H); cx2.globalCompositeOperation = 'lighter'; cx2.textBaseline = 'alphabetic';
  for (const c of cells.values()) {
    const px = c.f.px * ad, bx = c.ax + c.pad, by = c.ay + c.pad + c.asc;
    cx2.font = `${c.f.st} ${c.f.w} ${px}px ${c.f.fam}`;
    if (c.ch === 'caret') { cx2.fillStyle = '#f0f'; cx2.fillRect(bx, by - c.f.px * .86 * ad, c.f.px * .06 * ad, c.f.px * .9 * ad); continue; }
    cx2.save(); cx2.shadowColor = 'rgb(0,0,255)'; cx2.fillStyle = 'rgb(0,0,255)';
    cx2.shadowBlur = px * .2; cx2.fillText(c.ch, bx, by); cx2.shadowBlur = px * .07; cx2.fillText(c.ch, bx, by); cx2.fillText(c.ch, bx, by); cx2.restore();
    cx2.strokeStyle = 'rgb(0,255,0)'; cx2.lineWidth = Math.max(1, px * .028); cx2.lineJoin = 'round'; cx2.strokeText(c.ch, bx, by);
    cx2.fillStyle = 'rgb(255,0,0)'; cx2.fillText(c.ch, bx, by);
  }
  gl.bindTexture(gl.TEXTURE_2D, TTEX);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  Object.assign(TX, { items, typed, dots, caret, W, H, ad });
}
/** Draw the letters over the finished frame, a few metres into the world. */
function drawText(t, cam, look) {
  if (!TX.ok || t >= P + .02) return;
  layoutText();
  const asp = RW / RH, fov = cam.fov * (asp < 1 ? 1.32 : 1), ty = Math.tan(fov / 2), tx = ty * asp, D0 = 9;
  // the letters hang in the air a moment behind the camera's turning, which is what puts them in the world
  // the words keep facing us, but trail the camera's turns a little, as a thing in the air would
  const lag = .16 * (1 - sm(seg(t, P - 1.2, P - .3))), cl = lag > .001 ? camAt(Math.max(0, t - lag)) : cam;
  const R = cam.r, U = cam.u, F = cam.f, C = cam.p, s = (2 * D0 * ty) / innerHeight, fz = Math.max(.2, dot(cl.f, F));
  const ox = clamp((dot(cl.f, R) / fz / tx) * .5, -.05, .05) * innerWidth / 2, oy = -clamp((dot(cl.f, U) / fz / ty) * .5, -.05, .05) * innerHeight / 2;
  let n = 0;
  const quad = (it, pin, pout, dx, dy, dz, roll, yaw, scale, col, kind) => {
    if (n >= 900) return;
    const cxp = it.x + it.w / 2 + dx + ox, cyp = it.y + it.h / 2 + dy + oy, nx = (cxp / innerWidth) * 2 - 1, ny = 1 - (cyp / innerHeight) * 2, D = D0 + dz;
    const ctr = add(C, add(mul(F, D), add(mul(R, nx * D * tx), mul(U, ny * D * ty))));
    const hw = (it.w / 2) * s * scale, hh = (it.h / 2) * s * scale, cr = Math.cos(roll), sr = Math.sin(roll), cy2 = Math.cos(yaw), sy = Math.sin(yaw);
    const c = it.c, u0 = c.ax / TX.W, v0 = c.ay / TX.H, u1 = (c.ax + c.w) / TX.W, v1 = (c.ay + c.h) / TX.H;
    const V = [[-1, -1, u0, v1, 0, 0], [1, -1, u1, v1, 1, 0], [1, 1, u1, v0, 1, 1], [-1, 1, u0, v0, 0, 1]].map(([a, b, u, v, lx, ly]) => {
      const x = a * hw, y = b * hh, xr = x * cr - y * sr, yr = x * sr + y * cr;
      return [add(ctr, add(add(mul(R, xr * cy2), mul(F, xr * sy)), mul(U, yr))), u, v, lx, ly];
    });
    let o = n * 6 * 14;
    for (const k of [0, 1, 2, 0, 2, 3]) { const [p, u, v, lx, ly] = V[k]; TDATA.set([p[0], p[1], p[2], u, v, lx, ly, pin, pout, kind, it.seed || 0, col[0], col[1], col[2]], o); o += 14; }
    n++;
  };
  // the story's lines
  LINES.forEach((L, li) => {
    if (t < L.at - .05 || t > L.to + .5) return;
    const list = TX.items[li], N = list.length, st = li === 0 ? .04 : Math.min(.011, .42 / N), big = li === 0;
    for (const it of list) {
      if (!it.c || it.c.ch === ' ') continue;
      const a0 = L.at + it.j * st, pin = clamp((t - a0) / (big ? .8 : .5)), b0 = L.to - .45 + it.j * Math.min(.006, .22 / N), pout = clamp((t - b0) / .5);
      if (pin <= 0 || pout >= 1) continue;
      const k = 1 - eo(pin), m = eio(pout), wind = Math.sin(t * 1.7 + it.seed * 6) * .3;
      quad(it, pin, pout, (it.em * (.2 * k * (it.seed - .5)) + it.em * (.22 * m + wind * m * .25)), it.em * (.38 * k - .34 * m), 2.6 * k + .7 * m, (it.seed - .5) * (.3 * k + .25 * m), -.5 * k + .1 * m, 1, it.col, 0);
    }
  });
  // her line, typed
  if (t >= TY0) {
    let last = null;
    for (const it of TX.typed) {
      if (t < KEYS[it.i]) break;
      if (it.sp) { last = { sp: it }; continue; }
      const pin = clamp((t - KEYS[it.i]) / .24), k = 1 - eo(pin);
      quad(it, Math.min(1, .55 + pin), 0, 0, it.em * .12 * k, 1.4 * k, 0, 0, 1 + .25 * k, it.col, 1);
      last = it;
    }
    for (const it of TX.dots) if (t >= DOTS[it.j]) { const pin = clamp((t - DOTS[it.j]) / .2); quad(it, Math.min(1, .55 + pin), 0, 0, 0, 1.2 * (1 - eo(pin)), 0, 0, 1, it.col, 1); last = it; }
    const blink = t < TY0 + .3 || (t > KEY_END + .05 && t < DOTS[0]) || t > DOTS[2] ? ((t * 2.2) % 1 < .55 ? 1 : 0) : 1;
    if (blink) {
      const ref = last && !last.sp ? last : TX.typed[0], c = TX.caret, f0 = ref.c, ad = TX.ad;
      const bar = last && !last.sp ? ref.x + ref.w - f0.pad / ad + 2 : last ? last.sp.el.getBoundingClientRect().right + 2 : ref.x + f0.pad / ad, x = bar - c.pad / ad;
      quad({ c, x, y: ref.y + (f0.pad - c.pad) / ad, w: c.w / ad, h: c.h / ad, seed: 0 }, 1, 0, 0, 0, 0, 0, 0, 1, INKC, 1);
    }
  }
  // the first frame draws one invisible letter, so the shader and atlas are ready before any word is due
  if (!TX.warm && !n) { const it = TX.items[0][0]; quad(it, 0, 1, 0, 0, 0, 0, 0, 1, INKC, 0); }
  TX.warm = true;
  if (!n) return;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, RW, RH);
  gl.useProgram(TP); gl.bindVertexArray(TVAO);
  gl.bindBuffer(gl.ARRAY_BUFFER, TBUF); gl.bufferSubData(gl.ARRAY_BUFFER, 0, TDATA, 0, n * 6 * 14);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
  gl.uniformMatrix4fv(TU.uVP, false, VP); gl.uniform2f(TU.uRes, RW, RH); gl.uniform1f(TU.uT, t); gl.uniform1f(TU.uPitch, Math.max(2.5, 3.2 * DPR));
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TTEX); gl.uniform1i(TU.uA, 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, depT); gl.uniform1i(TU.uDep, 1);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, colT); gl.uniform1i(TU.uCol, 2);
  gl.drawArrays(gl.TRIANGLES, 0, n * 6);
  gl.disable(gl.BLEND); gl.bindVertexArray(null);
}
