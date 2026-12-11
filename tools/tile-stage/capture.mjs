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
   clack       Clack's own page (Cyanotype) on a virtual clock: one stroke of the cursor across
               the print, then the print sinking back. 204 frames (the last 24 are crossfaded
               into the first by make.py), 960 x 600 at 1.25x, its own ring cursor on.
   light-life  the prototype in its phone frame (assets/prototypes/light-life): Play a day at
               twice its speed, transitions off (reduced motion), on a virtual clock. 180 frames,
               the .device element (390 x 844) at 2x.
   Each seamless: the last frame runs on into the first. Frames are JPEGs (quality 95). */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { homedir } from 'node:os';
import { openTab, sleep } from '/Users/kaylapark/Documents/Portfolio/Ai projects/TypeLab/tools/browser/cdp.mjs';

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
} else {
  console.error('node capture.mjs typelab|typelab-phone|clack|light-life OUT_DIR'); process.exit(1);
}
process.exit(0);
