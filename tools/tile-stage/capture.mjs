/* The real apps, frame by frame, for the stage tiles (make.py runs this; README.md here).
   node capture.mjs typelab|typelab-phone|clack|light-life OUT_DIR [DPR]   (CDP_PORT: a headless Chrome's port)

   typelab     typelab.ink, DM Serif Display's h (the Headline Serif card) on its construction
               grid: the cursor drags its x-height line up (Lowercase height ~97), down (~22)
               and back, the h's shoulder and every lowercase letter with it. 180 frames,
               1440 x 810 at 1.25x (16:9, the desktop's screen; DPR: at that instead, 2 for
               TypeLab's page's opening, make.py's typelab-page), and ptr.json, where the cursor
               was (a headless screen draws none; stage.html does).
   typelab-phone  the same on a phone, by touch: typelab.ink at 390 x 797 at 2x (an iPhone's 390 x 844
               under its status bar, which phone.py lays over it), the x-height line held by a finger at
               its left and dragged as above, in step with it, 180 frames, and touch.json, where the
               finger was (phone.py draws it).
   typelab-phone-circle  on the phone as above, DM Serif Display's o: the oval of its outer curve held by a
               finger and resized out and in, the o growing and shrinking with it; 180 frames and touch.json.
   typelab-phone-points  on the phone as above, Didone's Q in Points: the point at the top of its bowl held by a
               finger, up and back, the bowl with it; 180 frames and touch.json (since 2026-12-23, the user's Figma
               frame of the page: "Point feature on iphone").
   typelab-library  My designs with twelve saved fonts (DESIGNS, as typelab-phone-library) on the desktop's
               screen, scrolled down its cards and back; 240 frames (the same frame: "My design desktop screen").
   typelab-phone-effects  on the phone as above, What fills the letters: a finger tapping Halftone, Pixels, Liquid and
               Solid again under the sample "Amibes Display"; 195 frames and touch.json (taps: the mark's "a").
   typelab-phone-library  on the phone as above, My designs with twelve saved fonts (the LinkedIn kit's list, as
               tall.mjs's library: DESIGNS, its JSON; signed out, the list answered here, nothing read from or written
               to typelab.ink's accounts), one still frame and touch.json (no finger).
   clack      Clack's own page (Cyanotype) on a virtual clock: one stroke of the cursor across
               the print, then the print sinking back. 204 frames (the last 24 are crossfaded
               into the first by make.py), 960 x 600 at 1.25x, its own ring cursor on.
   light-life  the prototype in its phone frame (assets/prototypes/light-life): Play a day at
               twice its speed, transitions off (reduced motion), on a virtual clock. 180 frames,
               the .device element (390 x 844) at 2x.
   light-life-screens  the prototype's screen as stills at 3x for Light Life's page: midday, then its
               Where you live, Your times and Scenes sheets over it, then the evening; and the 2024 tablet's
               routine, sunlight health and Customize your sunlight redrawn for the phone
               (tools/light-life/screens/) (phone.py lightlife).
   Each seamless: the last frame runs on into the first. Frames are JPEGs (quality 95). */
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { homedir } from 'node:os';
import { openTab, sleep } from '/Users/kaylapark/Documents/Career/Portfolio/Ai projects/TypeLab/tools/browser/cdp.mjs';

const [which, OUT, DPR] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = resolve(HERE, '../..');
const CLACK = process.env.CLACK_HTML || resolve(homedir(), 'Documents/Portfolio/Ai projects/Keyboard/index.html');
const FPS = 30;
const VCLOCK = `(() => {
  let vnow = 1000, q = [];
  window.__vclock = { step(ms) { vnow += ms; const cbs = q; q = []; for (const cb of cbs) { try { cb(vnow); } catch (e) { console.error(e); } } } };
  performance.now = () => vnow;
  window.requestAnimationFrame = cb => { q.push(cb); return q.length; };
  window.cancelAnimationFrame = () => {};
})();`;
const save = async (p, n, clip) => {
  const r = await p.send('Page.captureScreenshot', { format: 'jpeg', quality: 95, ...(clip ? { clip } : {}) });
  writeFileSync(`${OUT}/${String(n).padStart(4, '0')}.jpg`, Buffer.from(r.result.data, 'base64'));
};
const tab = async (W, H, dpr) => {
  const p = await openTab({ width: W, height: H });
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: dpr, mobile: false });
  return p;
};

if (which === 'typelab') {
  // A letter on its construction grid, one of its lines dragged (the user's asks, 2026-11-28: a
  // letter's construction grid edited, the change dramatic enough to read on a tile's small
  // screen; then a letter that reads at once as a font's, so the tool reads as a font tool: Block's
  // Q didn't). The h of the Headline Serif card, DM Serif Display's, with its x-height line held
  // and dragged up to Lowercase height ~97, the shoulder high under the ascender, then down to
  // ~22, the shoulder low and the grid's circles swelling round it, then back; the lowercase
  // letters in the row under it and over it (Grid G) grow and shrink with it. (R's Cap height
  // was tried: it can't go up past the canvas's top, nor its legs and bowl's lines move without
  // breaking it; past ~22 the h's shoulder flattens.) 1440 x 810, so the letter is as big on the
  // screen as on the user's own. The grid's lines and the letter's outline are drawn about twice
  // as heavy as the app draws them (1px lines go to nothing at a tile's size); nothing else is
  // changed. The press is held from before the first frame to after
  // the last, so the app shows the drag's state (the line lit, its Lowercase height readout) in
  // every frame and the loop is seamless. It rests on the tall h, not the h's own 74: near 74 the
  // grid reads the top serif's slant as a line right across the canvas, there in one frame and
  // gone in the next, a flicker. So the drag passes over that stretch (SKIP, px from 74) from one
  // frame to the next, in its fastest part, and a frame that would still show the line is moved
  // on along the drag until it doesn't.
  const W = 1440, H = 810, N = 180, UP = -45, DOWN = 100;  // px from 74 (its own): ~97, ~22
  const p = await tab(W, H, +DPR || 1.25);
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: "try{localStorage.setItem('typelab.construction','1')}catch{}" });
  await p.go('https://typelab.ink/?style=headline&inspect=h&cat=curves', 7000);
  await p.ev(`(()=>{const s=document.createElement('style'); s.textContent='.cg line,.cg ellipse{stroke-width:2.2!important}.cg-hot path{stroke-width:4!important}.i-trace{vector-effect:non-scaling-stroke;stroke-width:6px!important}'; document.head.appendChild(s); return 1})()`);
  // the x-height line: the canvas-wide line just under its label; grabbed out right, clear of the letter
  for (let i = 0; i < 40 && !(await p.ev(`!!document.querySelector('.insp-canvas text.i-label')`)); i++) await sleep(500);
  const xh = await p.ev(`(()=>{const l=[...document.querySelectorAll('.insp-canvas text.i-label')].find(e=>e.textContent.trim()==='x-height'); if(!l) return null; const y=l.getBoundingClientRect().bottom;
    const b=[...document.querySelectorAll('.i-hit.line')].map(e=>e.getBoundingClientRect()).filter(b=>b.width>600&&b.y>=y-2).sort((a,b)=>a.y-b.y)[0]; return b&&{x:b.x+b.width-110,y:b.y}})()`);
  if (!xh) { console.error("No x-height line on h's construction grid (is typelab.ink up, and the grid on?)"); process.exit(1); }
  const x0 = xh.x, y0 = xh.y;
  const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  // how far the cursor is from where it took the line, by time: [seconds, px], eased between
  const SKIP = [-8, 16], GAP = SKIP[1] - SKIP[0];
  const KEYS = [[0, UP], [0.5, UP], [2.3, DOWN - GAP], [3.0, DOWN - GAP], [4.8, UP], [6, UP]];
  const plan = n => {
    const t = n / FPS, k = KEYS.findIndex(([s]) => s > t);
    if (k < 0) return KEYS[KEYS.length - 1][1];
    const [s0, a] = KEYS[k - 1], [s1, b] = KEYS[k], d = a + (b - a) * ease((t - s0) / (s1 - s0));
    return d < SKIP[0] ? d : d + GAP;
  };
  const mouse = (type, x, y, extra = {}) => p.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', ...extra });
  await mouse('mouseMoved', x0, y0, { button: 'none' }); await sleep(400);
  await mouse('mousePressed', x0, y0, { clickCount: 1 });
  for (let s = 1; s <= 12; s++) { await mouse('mouseMoved', x0, y0 + UP * s / 12, { buttons: 1 }); await sleep(60); }
  await sleep(600);
  // a line slanting right across the canvas (more than a quarter of it wide, neither level nor upright)
  const slant = () => p.ev(`[...document.querySelectorAll('.cg line')].some(l=>{const b=l.getBoundingClientRect(); return b.width>200&&b.height>8})`);
  const ptrs = [];
  for (let n = 0; n < N; n++) {
    let y = y0 + plan(n);
    const dir = Math.sign(plan(n + 1) - plan(n)) || 1;
    await mouse('mouseMoved', x0, y, { buttons: 1 });
    await sleep(90);
    for (let k = 0; k < 12 && await slant(); k++) { y += 2 * dir; await mouse('mouseMoved', x0, y, { buttons: 1 }); await sleep(90); }
    if (y !== y0 + plan(n)) console.error(`  frame ${n}: moved on ${Math.round(y - y0 - plan(n))}px past the serif's slant line`);
    await save(p, n);
    ptrs.push({ x: Math.round(x0 * 10) / 10, y: Math.round(y * 10) / 10 });
  }
  await mouse('mouseReleased', x0, y0, { clickCount: 1 });
  writeFileSync(`${OUT}/ptr.json`, JSON.stringify({ vw: W, at: ptrs }));  // vw: the screen's CSS width
  await p.close();
} else if (which === 'typelab-phone') {
  // The h on its grid as above, on a phone (since 2026-12-04, TypeLab's page, row 10, the user's ask:
  // "이 대표 썸네일 영상과 모바일 버전 영상을 넣는게 어때?"): the tile's drag in step with it, the line
  // held by a finger (touch events, as a phone sends them) at its left, clear of the x-height label and the
  // letter, so the app's Lowercase height readout, which opens to the finger's right, stays on the screen
  // (out right it ran off the edge). Here a px moves the line about 0.7, not 0.52: up 33 is ~97, down 72
  // ~22, and the serif's slant line's stretch is SKIP's in these px.
  const W = 390, H = 797, N = 180, UP = -33, DOWN = 72, X = 95;
  const p = await openTab({ width: W, height: H });
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
  await p.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: "try{localStorage.setItem('typelab.construction','1')}catch{}" });
  await p.go('https://typelab.ink/?style=headline&inspect=h&cat=curves', 8000);
  await p.ev(`(()=>{const s=document.createElement('style'); s.textContent='.cg line,.cg ellipse{stroke-width:2.2!important}.cg-hot path{stroke-width:4!important}.i-trace{vector-effect:non-scaling-stroke;stroke-width:6px!important}'; document.head.appendChild(s); return 1})()`);
  for (let i = 0; i < 40 && !(await p.ev(`!!document.querySelector('.insp-canvas text.i-label')`)); i++) await sleep(500);
  const xh = await p.ev(`(()=>{const l=[...document.querySelectorAll('.insp-canvas text.i-label')].find(e=>e.textContent.trim()==='x-height'); if(!l) return null; const y=l.getBoundingClientRect().bottom;
    const b=[...document.querySelectorAll('.i-hit.line')].map(e=>e.getBoundingClientRect()).filter(b=>b.width>300&&b.y>=y-2).sort((a,b)=>a.y-b.y)[0];
    return b&&{y:b.y+b.height/2, on:document.elementFromPoint(${X}, b.y+b.height/2).matches('.i-hit.line')}})()`);
  if (!xh || !xh.on) { console.error("No x-height line to hold at the h's left (is typelab.ink up, and the grid on?)"); process.exit(1); }
  const x0 = X, y0 = xh.y;
  const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const SKIP = [-6, 12], GAP = SKIP[1] - SKIP[0];
  const KEYS = [[0, UP], [0.5, UP], [2.3, DOWN - GAP], [3.0, DOWN - GAP], [4.8, UP], [6, UP]];
  const plan = n => {
    const t = n / FPS, k = KEYS.findIndex(([s]) => s > t);
    if (k < 0) return KEYS[KEYS.length - 1][1];
    const [s0, a] = KEYS[k - 1], [s1, b] = KEYS[k], d = a + (b - a) * ease((t - s0) / (s1 - s0));
    return d < SKIP[0] ? d : d + GAP;
  };
  const touch = (type, x, y) => p.send('Input.dispatchTouchEvent',
    { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, radiusX: 9, radiusY: 9, force: 1 }] });
  await touch('touchStart', x0, y0);
  for (let s = 1; s <= 12; s++) { await touch('touchMove', x0, y0 + UP * s / 12); await sleep(60); }
  await sleep(600);
  const slant = () => p.ev(`[...document.querySelectorAll('.cg line')].some(l=>{const b=l.getBoundingClientRect(); return b.width>150&&b.height>8})`);
  const at = [];
  for (let n = 0; n < N; n++) {
    let y = y0 + plan(n);
    const dir = Math.sign(plan(n + 1) - plan(n)) || 1;
    await touch('touchMove', x0, y);
    await sleep(90);
    for (let k = 0; k < 12 && await slant(); k++) { y += 2 * dir; await touch('touchMove', x0, y); await sleep(90); }
    if (y !== y0 + plan(n)) console.error(`  frame ${n}: moved on ${Math.round(y - y0 - plan(n))}px past the serif's slant line`);
    await save(p, n);
    at.push({ x: x0, y: Math.round(y * 10) / 10 });
  }
  await touch('touchEnd');
  writeFileSync(`${OUT}/touch.json`, JSON.stringify({ vw: W, vh: H, at }));
  await p.close();
} else if (which === 'typelab-phone-circle') {
  // A circle of the grid resized on a phone (since 2026-12-13, TypeLab's page, the Features grid's third
  // cell, after the user's Figma frame, a phone on the construction grid there: "각 feature 를 사용하는 모습을
  // 담은 gif 로 해줘"): DM Serif Display's o, its outer curve's oval (the grid's largest shared one: "3
  // letters") held by a finger at its lower left, out of the letter's way and with the app's Size readout,
  // which opens inside the oval, on the screen; out (~112%), in (~88%) and back, the o growing and
  // shrinking with it. The o, not the Q it was first (the user: "원형 construction 그리드를 조절할 수
  // 있다는 걸 좀 더 잘 보이게. 원들이 너무 겹쳐보여"): the Q's oval crossed eight others and the tail's
  // lines; the o's has only two small circles inside it, apart. The finger is down from before the first
  // frame, moved off and back, so every frame says "o was edited in Points", as the loop runs round.
  const W = 390, H = 797, N = 180, OUT_ = 12, IN_ = -12, ANGLE = 210 * Math.PI / 180;
  const p = await openTab({ width: W, height: H });
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
  await p.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: "try{localStorage.setItem('typelab.construction','1')}catch{}" });
  await p.go('https://typelab.ink/?style=headline&inspect=o&cat=curves', 8000);
  await p.ev(`(()=>{const s=document.createElement('style'); s.textContent='.cg line,.cg ellipse{stroke-width:2.2!important}.cg-hot path{stroke-width:4!important}.i-trace{vector-effect:non-scaling-stroke;stroke-width:6px!important}'; document.head.appendChild(s); return 1})()`);
  for (let i = 0; i < 40 && !(await p.ev(`!!document.querySelector('.insp-canvas text.i-label')`)); i++) await sleep(500);
  // the rims come in the ellipses' order: the largest shared one's, and a point on it at ANGLE
  const o = await p.ev(`(()=>{const es=[...document.querySelectorAll('.cg ellipse')], rims=[...document.querySelectorAll('.i-hit.rim')];
    let k=-1, area=0; es.forEach((e,i)=>{const b=e.getBoundingClientRect(); if(e.classList.contains('shared')&&b.width*b.height>area){area=b.width*b.height;k=i}});
    if(k<0||!rims[k]) return null; const b=es[k].getBoundingClientRect();
    const o={cx:b.x+b.width/2, cy:b.y+b.height/2, rx:b.width/2, ry:b.height/2};
    const x=o.cx+o.rx*Math.cos(${ANGLE}), y=o.cy+o.ry*Math.sin(${ANGLE}); o.on=document.elementFromPoint(x,y)===rims[k]; return o})()`);
  if (!o || !o.on) { console.error("No oval round the o's outer curve to hold at its lower left (is typelab.ink up, and the grid on?)"); process.exit(1); }
  const at = d => [o.cx + (o.rx + d) * Math.cos(ANGLE), o.cy + (o.ry + d) * Math.sin(ANGLE)];
  const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const KEYS = [[0, 0], [0.4, 0], [1.9, OUT_], [2.5, OUT_], [4.2, IN_], [4.8, IN_], [6, 0]];
  const plan = n => {
    const t = n / FPS, k = KEYS.findIndex(([s]) => s > t);
    if (k < 0) return KEYS[KEYS.length - 1][1];
    const [s0, a] = KEYS[k - 1], [s1, b] = KEYS[k];
    return a + (b - a) * ease((t - s0) / (s1 - s0));
  };
  const touch = (type, x, y) => p.send('Input.dispatchTouchEvent',
    { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, radiusX: 9, radiusY: 9, force: 1 }] });
  await touch('touchStart', ...at(0));
  for (let s = 1; s <= 6; s++) { await touch('touchMove', ...at(s)); await sleep(50); }
  for (let s = 5; s >= 0; s--) { await touch('touchMove', ...at(s)); await sleep(50); }
  await sleep(600);
  const fingers = [];
  for (let n = 0; n < N; n++) {
    const [x, y] = at(plan(n));
    await touch('touchMove', x, y);
    await sleep(90);
    await save(p, n);
    fingers.push({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
  }
  await touch('touchEnd');
  writeFileSync(`${OUT}/touch.json`, JSON.stringify({ vw: W, vh: H, at: fingers }));
  await p.close();
} else if (which === 'typelab-phone-points') {
  const W = 390, H = 797, N = 180, UP = -46, WIDE = 236;
  const p = await openTab({ width: W, height: H });
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: "try{localStorage.setItem('typelab.construction','0');localStorage.setItem('typelab.intro.seen','1')}catch{}" });
  await p.go('https://typelab.ink/?style=didone&inspect=Q&cat=curves', 8000);
  await p.clickText('Points', 'button'); await sleep(1000);
  // (POINTS=all: every letter's setting, TypeLab's yellow, not the red of Only Q)
  await p.clickText(process.env.POINTS === 'all' ? 'All letters' : 'Only Q', 'button'); await sleep(1000);
  const grid = await p.ev(`[...document.querySelectorAll('label')].find(e=>e.textContent.trim()==='Construction grid')?.querySelector('input').checked`);
  if (grid) { await p.clickText('Construction grid', 'label'); await sleep(800); }
  const pts = async () => JSON.parse(await p.ev(`JSON.stringify([...document.querySelectorAll('.pen-pt')].map(e=>{const r=e.getBoundingClientRect(); return [r.x+r.width/2, r.y+r.height/2]}))`));
  const box = q => ({ x0: Math.min(...q.map(a => a[0])), x1: Math.max(...q.map(a => a[0])), y0: Math.min(...q.map(a => a[1])), y1: Math.max(...q.map(a => a[1])) });
  const wheel = (x, y, extra) => p.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, ...extra });
  const canvas = await p.ev(`(()=>{const r=document.querySelector('.insp-canvas, .pen-canvas').getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}})()`);
  let b = box(await pts());
  console.error('  points: canvas', JSON.stringify(canvas), 'Q', JSON.stringify(b));
  // the Q made WIDE and moved right of the tools, in small steps, measured (as tall.mjs's points)
  for (let i = 0; i < 60 && Math.abs(b.x1 - b.x0 - WIDE) > 3; i++) {
    const k = Math.max(0.94, Math.min(1.06, WIDE / (b.x1 - b.x0)));
    await wheel((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, { deltaX: 0, deltaY: -Math.log(k) / 0.006, modifiers: 2 });
    await sleep(120); b = box(await pts());
  }
  const to = { x: canvas.x + 50 + (canvas.w - 50) / 2, y: canvas.y + Math.min(canvas.h, H - canvas.y) * 0.5 };
  for (let i = 0; i < 14; i++) {
    const dx = (b.x0 + b.x1) / 2 - to.x, dy = (b.y0 + b.y1) / 2 - to.y;
    if (Math.abs(dx) < 2 && Math.abs(dy) < 2) break;
    await wheel(to.x, to.y, { deltaX: dx / 2, deltaY: dy / 2 });
    await sleep(150); b = box(await pts());
  }
  await p.clickSel('.pen-tools button[title^="Direct selection"]'); await sleep(400);
  const top = (await pts()).reduce((a, c) => (c[1] < a[1] ? c : a));
  await p.drag(top[0], top[1], top[0], top[1] - 10, 6); await sleep(300);
  await p.drag(top[0], top[1] - 10, top[0], top[1], 6); await sleep(3500);
  const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const KEYS = [[0, 0], [0.5, 0], [2.3, UP], [3.2, UP], [5.2, 0], [6, 0]];
  const plan = n => {
    const t = n / FPS, k = KEYS.findIndex(([s]) => s > t);
    if (k < 0) return 0;
    const [s0, a] = KEYS[k - 1], [s1, c] = KEYS[k];
    return a + (c - a) * ease((t - s0) / (s1 - s0));
  };
  const mouse = (type, y, extra = {}) => p.send('Input.dispatchMouseEvent', { type, x: top[0], y, button: 'left', buttons: 1, ...extra });
  await mouse('mousePressed', top[1], { clickCount: 1 });
  for (const d of [-3, -6, -3, 0]) { await mouse('mouseMoved', top[1] + d); await sleep(80); }
  await sleep(400);
  const fingers = [];
  for (let n = 0; n < N; n++) {
    const y = top[1] + plan(n);
    await mouse('mouseMoved', y); await sleep(70);
    await save(p, n);
    fingers.push({ x: Math.round(top[0] * 10) / 10, y: Math.round(y * 10) / 10 });
  }
  await mouse('mouseReleased', top[1]);
  writeFileSync(`${OUT}/touch.json`, JSON.stringify({ vw: W, vh: H, at: fingers }));
  await p.close();
} else if (which === 'typelab-library') {
  const N = 240, p = await tab(1440, 810, +DPR || 2);
  const now = Date.now(), list = JSON.parse(readFileSync(process.env.DESIGNS, 'utf8'));  // oldest first
  const designs = list.map((d, i) => {
    const at = new Date(now - (list.length - i) * 4 * 60000).toISOString();
    return { id: `d${i + 1}`, ...d, sample: null, createdAt: at, updatedAt: at };
  }).reverse();
  await p.send('Fetch.enable', { patterns: [{ urlPattern: '*/api/designs*' }, { urlPattern: '*/api/auth/*' }] });
  p.ws.addEventListener('message', m => {
    const d = JSON.parse(m.data);
    if (d.method !== 'Fetch.requestPaused') return;
    const { requestId, request } = d.params, path = new URL(request.url).pathname;
    let code = 200, body = '';
    if (path === '/api/auth/me') body = JSON.stringify({ user: null, google: false, reset: false });
    else if (path === '/api/designs' && request.method === 'GET') body = JSON.stringify(designs);
    else code = 204;
    p.send('Fetch.fulfillRequest', { requestId, responseCode: code, body: Buffer.from(body).toString('base64'),
      responseHeaders: [{ name: 'Content-Type', value: 'application/json' }] });
  });
  await p.go('https://typelab.ink/designs', 8000);
  await p.ev(`(()=>{const s=document.createElement('style');s.textContent='*::-webkit-scrollbar{display:none!important}*{scrollbar-width:none!important;scroll-behavior:auto!important}';document.head.appendChild(s);
    window.__s=[document.scrollingElement,...document.querySelectorAll('*')].filter(e=>e.scrollHeight-e.clientHeight>80&&(e===document.scrollingElement||/auto|scroll/.test(getComputedStyle(e).overflowY))).sort((a,b)=>b.clientHeight-a.clientHeight)[0];return 1})()`);
  const far = await p.ev(`__s?__s.scrollHeight-__s.clientHeight:0`);
  console.error('  library: scrolls', far);
  const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  for (let n = 0; n < N; n++) {
    const t = n / FPS, k = t < 1.2 ? 0 : t < 3.6 ? ease((t - 1.2) / 2.4) : t < 4.8 ? 1 : t < 7.2 ? 1 - ease((t - 4.8) / 2.4) : 0;
    await p.ev(`__s&&(__s.scrollTop=${far * k});1`);
    await sleep(25);
    await save(p, n);
  }
  await p.close();
} else if (which === 'typelab-phone-effects') {
  // What fills the letters, on the phone (since 2026-12-13, TypeLab's page, the Features cells' fifth, the user's ask
  // that its screens not be cut: a third phone on the black, as the other two, in place of a cut of the demo
  // recording): Wood Type's "Amibes Display" at 76px, a word a line (the demo's font's name; at 100px the words broke), a finger tapping Halftone, Pixels, Liquid
  // and Solid again, the word's fill changing with each. Taps, not a hold: touch.json's "a" is the finger's mark,
  // there from the touch and fading after it.
  const W = 390, H = 797, N = 195;
  const TAPS = [[0.7, 'Halftone'], [2.15, 'Pixels'], [3.6, 'Liquid'], [5.05, 'Solid']];  // [s, fill]
  const p = await openTab({ width: W, height: H });
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
  await p.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await p.go(`https://typelab.ink/?style=woodtype&cat=effects&text=${encodeURIComponent('Amibes Display')}`, 8000);
  // the sample's size, typed over the one there
  await p.ev(`(()=>{const i=document.querySelector('input[aria-label="Size in px"]'); i.focus(); i.setSelectionRange?.(0, i.value.length); return 1})()`);
  for (let i = 0; i < 4; i++) await p.key('Backspace', 'Backspace', 8);
  await p.type('76'); await p.key('Enter', 'Enter', 13); await sleep(900);
  await p.ev('document.activeElement.blur()');
  // scrolled so the fills' second row (Halftone's) ends just over the strip of letters at the foot
  const FILLS = `Object.fromEntries([...document.querySelectorAll('button')].filter(e=>e.getBoundingClientRect().width>0).map(e=>{const r=e.getBoundingClientRect(); return [e.textContent.trim(), {x:r.x+r.width/2, y:r.y+r.height/2, b:r.bottom}]}))`;
  const strip = await p.ev(`document.querySelector('footer[aria-label=Glyphs]').getBoundingClientRect().top`);
  const before = await p.ev(`JSON.stringify(${FILLS})`);
  await p.ev(`(()=>{document.scrollingElement.scrollTop += ${JSON.parse(before).Halftone.b + 10 - strip}; return 1})()`);
  await sleep(800);
  const fills = JSON.parse(await p.ev(`JSON.stringify(${FILLS})`));
  if (!TAPS.every(([, f]) => fills[f] && fills[f].b < strip)) { console.error('No fills to tap in view on the phone (is typelab.ink up?)'); process.exit(1); }
  console.error('  effects: size', await p.ev(`document.querySelector('input[aria-label="Size in px"]').value`), 'scrolled', await p.ev('scrollY'));
  const touch = (type, x, y) => p.send('Input.dispatchTouchEvent',
    { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, radiusX: 9, radiusY: 9, force: 1 }] });
  const fingers = [];
  let k = 0, last = null;
  for (let n = 0; n < N; n++) {
    const t = n / FPS;
    if (k < TAPS.length && t >= TAPS[k][0]) {
      last = { ...fills[TAPS[k][1]], t };
      await touch('touchStart', last.x, last.y); await sleep(60);
      await touch('touchEnd'); k++;
      await sleep(500);  // (a fill, Halftone's dots most, takes a moment to draw)
    }
    await sleep(70);
    await save(p, n);
    // the mark: from the touch, 0.15 s on, then fading over 0.25 s
    const since = last ? t - last.t : 9, a = since < 0.15 ? 1 : Math.max(0, 1 - (since - 0.15) / 0.25);
    fingers.push(a > 0 ? { x: Math.round(last.x * 10) / 10, y: Math.round(last.y * 10) / 10, a: Math.round(a * 100) / 100 } : null);
  }
  writeFileSync(`${OUT}/touch.json`, JSON.stringify({ vw: W, vh: H, at: fingers }));
  await p.close();
} else if (which === 'typelab-phone-library') {
  // My designs on the phone, a still (since 2026-12-13, TypeLab's page, the Features cells' fifth, the user's ask, of
  // the whole window's library loop: "5번은 이렇게 폰 화면으로 바꿔줘", with the effects phone, and no animation)
  const W = 390, H = 797;
  const p = await openTab({ width: W, height: H });
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
  await p.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const list = JSON.parse(readFileSync(process.env.DESIGNS, 'utf8'));  // oldest first
  const now = Date.now();
  const designs = list.map((d, i) => {
    const at = new Date(now - (list.length - i) * 4 * 60000).toISOString();
    return { id: `d${i + 1}`, ...d, sample: null, createdAt: at, updatedAt: at };
  }).reverse();
  await p.send('Fetch.enable', { patterns: [{ urlPattern: '*/api/designs*' }, { urlPattern: '*/api/auth/*' }] });
  p.ws.addEventListener('message', m => {
    const d = JSON.parse(m.data);
    if (d.method !== 'Fetch.requestPaused') return;
    const { requestId, request } = d.params, path = new URL(request.url).pathname;
    let code = 200, body = '';
    if (path === '/api/auth/me') body = JSON.stringify({ user: null, google: false, reset: false });
    else if (path === '/api/designs' && request.method === 'GET') body = JSON.stringify(designs);
    else code = 204;
    p.send('Fetch.fulfillRequest', { requestId, responseCode: code, body: Buffer.from(body).toString('base64'),
      responseHeaders: [{ name: 'Content-Type', value: 'application/json' }] });
  });
  await p.go('https://typelab.ink/designs', 9000);
  if (process.env.LIBRARY_VIEW === 'list') {  // the list, a row a font, four on the screen (the cards, a phone wide, show two;
    // the cards are the page's since 2026-12-13, the user's ask of the list: "my design 카드형 나열로 바꿔줘")
    const b = await p.ev(`(()=>{const e=[...document.querySelectorAll('button')].find(e=>/list/i.test(e.getAttribute('aria-label')||e.title||''));if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
    if (b) { await p.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x, y: b.y }] }); await p.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(1200); }
    console.error('  library: list view', !!b);
  }
  const n = await p.ev(`document.querySelectorAll('[class*=card], article').length`);
  console.error('  library: cards', n);
  await save(p, 0);
  writeFileSync(`${OUT}/touch.json`, JSON.stringify({ vw: W, vh: H, at: [null] }));
  await p.close();
} else if (which === 'clack') {
  const W = 960, H = 600, N = 204, T0 = 0.85, T1 = 3.15;  // the stroke, in seconds
  const p = await tab(W, H, +(DPR || 1.25));  // DPR 2 for Clack's page (make.py's clack-page)
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: VCLOCK });
  await p.go(pathToFileURL(CLACK).href, 3000);
  await p.ev(`(async()=>{ try{await document.fonts.ready}catch(e){}; const c=__clack; try{c.set({muted:true})}catch(e){}; if(c.S.sound==='cyano') c.set({sound:'slime'}); c.set({sound:'cyano'}); for(let i=0;i<45;i++){__vclock.step(33.333); await new Promise(r=>setTimeout(r,10));} return 1})()`);
  const path = u => [W * (0.02 + 0.96 * u), H * (0.34 + 0.34 * u + 0.15 * Math.sin(u * Math.PI * 2.2))];
  const ease = u => u * u * (3 - 2 * u);
  for (let n = 0; n < N; n++) {
    const t = n / FPS;
    if (t >= T0 && t <= T1 + 0.001) {
      const [x, y] = path(ease(Math.min(1, (t - T0) / (T1 - T0))));
      await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    }
    if (t > T1 && t - 1 / FPS <= T1) await p.ev(`document.getElementById('cursor').classList.remove('on')`);
    await p.ev(`__vclock.step(${1000 / FPS})`);
    await sleep(25);
    await save(p, n);
  }
  await p.close();
} else if (which === 'light-life') {
  const N = 180, PLAY_MS = 12000;
  const p = await tab(1280, 900, 2);
  await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: VCLOCK });
  await p.go(pathToFileURL(resolve(ROOT, 'assets/prototypes/light-life/index.html')).href, 5000);
  await p.ev(`(async()=>{ try{await document.fonts.ready}catch(e){}; for(let i=0;i<10;i++){__vclock.step(33.333); await new Promise(r=>setTimeout(r,20));} return 1})()`);
  const d = await p.ev(`(()=>{const r=document.querySelector('.device').getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height,scale:1}})()`);
  await p.ev(`document.getElementById('play').click()`);
  await sleep(200);
  await p.ev(`__vclock.step(0)`);  // the play's first tick: its clock starts here
  for (let n = 0; n < N; n++) {
    // half a step in first, so no frame is the day's very start (the ↺ button not yet shown)
    await p.ev(`__vclock.step(${n === 0 ? PLAY_MS / N / 2 : PLAY_MS / N})`);
    await sleep(n === 0 ? 600 : 30);  // the ↺ button's icon comes a moment after the button
    await save(p, n, d);
  }
  await p.close();
} else if (which === 'light-life-screens') {
  // The app's screens, one still each, for Light Life's page (since 2026-12-14, the user's ask: as many
  // pictures as TypeLab's page, in an order that tells the story): the prototype's own screen (390 x 844)
  // at 3x, its status bar, island and home bar hidden (phone.py's phone draws its own), no motion. The
  // day set to midday by dragging its graph, then each sheet opened over it; then the evening.
  // Writes OUT_DIR/<name>.png: midday, where, times, scenes, evening, routine, health, make.
  const p = await tab(1200, 1100, 3);
  await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await p.go(pathToFileURL(resolve(ROOT, 'assets/prototypes/light-life/index.html')).href, 5000);
  await p.ev(`(()=>{const s=document.createElement('style'); s.textContent='.status,.island,.home-bar{visibility:hidden!important}'; document.head.append(s); return 1})()`);
  await p.ev(`document.fonts.ready.then(()=>1)`);
  await sleep(1500);
  const box = await p.ev(`(()=>{const r=document.getElementById('screen').getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height,scale:1}})()`);
  const shot = async name => {
    await sleep(900);
    const r = await p.send('Page.captureScreenshot', { format: 'png', clip: box });
    writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.result.data, 'base64'));
  };
  const g = await p.box('#graph');
  const at = f => [g.x + g.w * f, g.y + g.h / 2];
  await p.drag(...at(0.5), ...at(0.33)); await shot('midday');
  for (const [id, name] of [['place', 'where'], ['times', 'times'], ['scene-more', 'scenes']]) {
    await p.clickSel('#' + id); await shot(name);
    await p.key('Escape', 'Escape', 27); await sleep(600);
  }
  await p.drag(...at(0.33), ...at(0.9)); await shot('evening');
  await p.close();
  // The 2024 tablet's routine, sunlight health and Customize your sunlight, redrawn for the phone of
  // the app's own parts (tools/light-life/screens/, since 2026-12-14): each page is the screen, 390 x 844, at 3x.
  for (const name of ['routine', 'health', 'make']) {
    const q = await tab(390, 844, 3);
    await q.go(pathToFileURL(resolve(ROOT, `tools/light-life/screens/${name}.html`)).href, 1500);
    await q.ev(`document.fonts.ready.then(()=>1)`);
    await sleep(600);
    const r = await q.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 390, height: 844, scale: 1 } });
    writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.result.data, 'base64'));
    await q.close();
  }
} else {
  console.error('node capture.mjs typelab|typelab-phone|clack|light-life|light-life-screens OUT_DIR'); process.exit(1);
}
process.exit(0);
