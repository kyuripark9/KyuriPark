/* TypeLab's whole screen in use, tall, for its page's Features cells (tall.py runs this; since 2026-12-13, the user's ask
   of the cells cut from the demo recording: "이 화면들 화면이 잘려보이지 않게, 가로 세로로. 그리고 위 아래 부분을
   여백으로 두지 말것": a landscape recording cut to a tall cell either cuts the app's cards and panels at its sides or
   leaves paper over and under it; typelab.ink in a window of the cell's own shape lays itself out whole in it).

     node tall.mjs style|points|library|export OUT_DIR   (CDP_PORT: a headless Chrome started with --force-device-scale-factor=2)

   typelab.ink at 780 x 1258 (the cells' shape: My designs' fifth row of cards ends 8px over the window's foot, so the
   window cuts no card), as a screencast in real time while the pointer moves on a plan, so the app's own timing (a
   card's hover, a toast's 2.5 s) is as it is in use. Writes the screencast's frames (NNNN.jpg, 1560 x 2516) and
   frames.json (each one's time, s), and ptr.json, the pointer by the plan at 30 fps from its start (x, y in CSS px;
   kind: the cursor the app sets there, arrow or hand; a headless screen draws none, tall.py lays macOS's own).
   Each plan ends where it starts, the app as it was, for a seamless loop.

   style    Start with a style, Didone picked (as the demo starts), the list on its Serif cards: Fat Face clicked
            ("Fat Face loaded in Ballyhoo"), then Didone again, the pointer back at rest. 7 s.
   points   Didone's Q in Points with Only Q (the grid off, so its points read; zoomed so the Q fills the canvas): the
            point at the top of its bowl dragged up and back, the bowl swelling with it. 6 s.
   library  My designs with twelve saved fonts (the LinkedIn kit's list, ad/linkedin/source/designs.mts: four of the
            user's own and eight of TypeLab's cards' looks), sorted by Name, then by Recent again. 7 s. Its /api answers
            come from here, a browser signed out with those fonts saved in it: nothing is read from or written to
            typelab.ink's accounts. DESIGNS: the list's JSON (tall.py makes it).
   export   Export over the editor (Didone, the sample "Amibes Display", the font named Amibes Display, as in the demo):
            Light, Regular, Italic and Bold picked beside SemiBold, the design's own, then Download 5 fonts pressed,
            "Building…", held (the build's request held back, never sent); nothing after it (since 2026-12-13, the user's ask, of the iPad's Finder cell: the whole
            window as the other cells, "폰트 페밀리 선택하는 장면, 다운로드 버튼 누르는 장면 까지만 보여주고 그 뒤는
            생략"). 5.8 s. In a 680 x 1097 window since later that day (W, below), the Export window in one column. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { openTab, sleep } from '/Users/kaylapark/Documents/Career/Portfolio/Ai projects/TypeLab/tools/browser/cdp.mjs';

const [which, OUT] = process.argv.slice(2);
if (!['style', 'points', 'library', 'export', 'family', 'circle', 'weights'].includes(which) || !OUT) { console.error('usage: tall.mjs style|points|library|export|family|circle|weights OUT_DIR'); process.exit(1); }
mkdirSync(OUT, { recursive: true });
// export in a smaller window of the same shape, 680 x 1097 (since 2026-12-13, the user's ask: "배경보다 export 기능이 있는
// 창이 중요해. 차라리 창을 약간 키워서 기능이 잘 보이게 해줘"): there the app lays its Export window out in one column, the
// name over the styles and Download under them, about 70% of the cell's height and its type twice as large; at 780 it was
// a wide window across the middle, the blurred editor over and under it
// family and circle (ipad.py, since 2026-12-23): an iPad mini's own screen, upright
const IPAD = which === 'family' || which === 'circle';
// weights: family's own scene in a window of the page's tall cells' shape
const W = IPAD ? 744 : which === 'export' || which === 'weights' ? 680 : 780, H = IPAD ? 1133 : which === 'weights' ? 1248 : Math.round(W * 1258 / 780), FPS = 30, APP = 'https://typelab.ink';
const NOBAR = `(()=>{const s=document.createElement('style');s.textContent='*::-webkit-scrollbar{display:none!important}*{scrollbar-width:none!important}';document.head.appendChild(s);return 1})()`;
const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

const p = await openTab({ width: W, height: H });
const mouse = (type, x, y, extra = {}) => p.send('Input.dispatchMouseEvent', { type, x, y, ...extra });
const center = js => p.ev(`(()=>{const e=${js}; if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.x+r.width/2, y:r.y+r.height/2}})()`);

// My designs' /api, answered here (Fetch interception): signed out, the list saved in this browser
if (which === 'library') {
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
    else if (path.startsWith('/api/designs/') && request.method === 'GET') body = JSON.stringify(designs.find(x => x.id === path.split('/')[3]) || {});
    else code = 204;
    p.send('Fetch.fulfillRequest', { requestId, responseCode: code, body: Buffer.from(body).toString('base64'),
      responseHeaders: [{ name: 'Content-Type', value: 'application/json' }] });
  });
}

// the scene, set up; its plan: the pointer's keys [s, x, y] (eased between) and its presses [s, 'down'|'up']
let keys, presses, T, held = false;  // held: pressed from before the first frame
if (which === 'style') {
  await p.go(`${APP}/?style=didone&cat=style`, 8000);
  await p.ev(NOBAR);
  // the list on its Serif cards: Fat Face in the middle of it, as a hand scrolling down to the serifs leaves it
  await p.ev(`[...document.querySelectorAll('button')].find(e=>/^Fat Face/.test(e.textContent.trim())).scrollIntoView({block:'center'})`);
  await sleep(800);
  const card = name => center(`[...document.querySelectorAll('button')].find(e=>new RegExp('^'+${JSON.stringify(name)}).test(e.textContent.trim()))`);
  const fat = await card('Fat Face'), didone = await card('Didone');
  if (!fat || !didone) { console.error('No Fat Face or Didone card on Start with a style (is typelab.ink up?)'); process.exit(1); }
  const rest = { x: 610, y: 820 };  // in the Filter panel, under its tags
  const f = { x: fat.x + 70, y: fat.y + 8 }, d = { x: didone.x + 90, y: didone.y + 6 };
  keys = [[0, rest.x, rest.y], [0.5, rest.x, rest.y], [1.45, f.x, f.y], [2.3, f.x, f.y], [3.15, d.x, d.y], [3.9, d.x, d.y], [4.9, rest.x, rest.y], [7, rest.x, rest.y]];
  presses = [[1.6, 'down'], [1.68, 'up'], [3.4, 'down'], [3.48, 'up']];
  T = 7;
} else if (which === 'points') {
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: "try{localStorage.setItem('typelab.construction','0')}catch{}" });
  await p.go(`${APP}/?style=didone&inspect=Q&cat=curves`, 8000);
  await p.clickText('Points', 'button'); await sleep(1000);
  await p.clickText('Only Q', 'button'); await sleep(1000);
  const grid = await p.ev(`[...document.querySelectorAll('label')].find(e=>e.textContent.trim()==='Construction grid').querySelector('input').checked`);
  if (grid) { await p.clickText('Construction grid', 'label'); await sleep(800); }
  await p.ev(NOBAR);
  const pts = async () => JSON.parse(await p.ev(`JSON.stringify([...document.querySelectorAll('.pen-pt')].map(e=>{const r=e.getBoundingClientRect(); return [r.x+r.width/2, r.y+r.height/2]}))`));
  const canvas = await p.ev(`(()=>{const r=document.querySelector('.insp-canvas, .pen-canvas').getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}})()`);
  const box = q => ({ x0: Math.min(...q.map(a => a[0])), x1: Math.max(...q.map(a => a[0])), y0: Math.min(...q.map(a => a[1])), y1: Math.max(...q.map(a => a[1])) });
  // zoomed round the Q (a wheel with Ctrl, as a trackpad's pinch) till it is WIDE px across, then moved to the canvas's
  // middle, right of its tools (a plain wheel); both in small steps, measured, as a wheel's turn is taken more than once
  const WIDE = +(process.env.WIDE || 340);
  let b = box(await pts());
  for (let i = 0; i < 60 && b.x1 - b.x0 < WIDE - 3; i++) {
    const k = Math.min(1.06, WIDE / (b.x1 - b.x0));
    await mouse('mouseWheel', (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, { deltaX: 0, deltaY: -Math.log(k) / 0.006, modifiers: 2 });
    await sleep(120);
    b = box(await pts());
  }
  const to = { x: canvas.x + 56 + (canvas.w - 56) / 2, y: canvas.y + canvas.h * 0.48 };
  for (let i = 0; i < 12; i++) {
    const dx = (b.x0 + b.x1) / 2 - to.x, dy = (b.y0 + b.y1) / 2 - to.y;
    if (Math.abs(dx) < 2 && Math.abs(dy) < 2) break;
    await mouse('mouseWheel', to.x, to.y, { deltaX: dx / 2, deltaY: dy / 2 });
    await sleep(150);
    b = box(await pts());
  }
  console.error(`  points: the Q ${Math.round(b.x1 - b.x0)} x ${Math.round(b.y1 - b.y0)} at ${Math.round(b.x0)},${Math.round(b.y0)};`,
    await p.ev(`document.querySelector('.pen-stats')?.textContent`));
  // the point at the top of the Q's bowl, on its outer curve (a smooth one: its handles go with it, so the curve stays
  // a curve; the tail's end is a corner, and pulled alone it made a spike)
  const q = await pts(), top = q.reduce((a, c) => (c[1] < a[1] ? c : a));
  await p.clickSel('.pen-tools button[title^="Direct selection"]'); await sleep(400);
  // picked, and a first small drag up and back, before the first frame, so every frame has the app's "edited" state
  // and the point picked, as the loop runs round
  await p.drag(top[0], top[1], top[0], top[1] - 10, 6); await sleep(300);
  await p.drag(top[0], top[1] - 10, top[0], top[1], 6); await sleep(800);
  console.error('  points: picked', await p.ev(`document.querySelectorAll('.pen-pt.on').length`));
  const DX = +(process.env.DX || 0), DY = +(process.env.DY || -60);
  const rest = { x: top[0] + 110, y: top[1] + 120 };  // in the Q's counter
  keys = [[0, rest.x, rest.y], [0.4, rest.x, rest.y], [1.1, top[0], top[1]], [1.35, top[0], top[1]], [2.6, top[0] + DX, top[1] + DY],
    [3.1, top[0] + DX, top[1] + DY], [4.3, top[0], top[1]], [4.5, top[0], top[1]], [5.2, rest.x, rest.y], [6, rest.x, rest.y]];
  presses = [[1.3, 'down'], [4.45, 'up']];
  T = 6;
} else if (which === 'export') {
  await p.send('Browser.setDownloadBehavior', { behavior: 'deny' }).catch(() => {});
  // the fonts are built on typelab.ink's server (POST /api/export/otf, about 0.4 s, then the window closes and a toast
  // says they're exported): the request is held here, never sent, so the window stays on "Building…" and nothing is made
  await p.send('Fetch.enable', { patterns: [{ urlPattern: '*/api/export/*' }] });
  await p.go(`${APP}/?style=didone&cat=effects&text=${encodeURIComponent('Amibes Display')}`, 8000);
  await p.ev(NOBAR);
  await p.clickText('Export', 'button'); await sleep(1500);
  // the font's name, typed over "My Didone"
  await p.ev(`(()=>{const i=document.querySelector('[role=dialog] input[type=text], [role=dialog] input:not([type])'); i.focus(); i.select(); return 1})()`);
  await p.key('Backspace', 'Backspace', 8);
  await p.type('Amibes Display');
  await p.ev('document.activeElement.blur()'); await sleep(500);
  const btn = name => center(`[...document.querySelectorAll('[role=dialog] button')].find(e=>e.textContent.trim()===${JSON.stringify(name)})`);
  const light = await btn('Light'), regular = await btn('Regular'), italic = await btn('Italic'), bold = await btn('Bold');
  const down = await center(`[...document.querySelectorAll('[role=dialog] button')].find(e=>/^Download/.test(e.textContent.trim()))`);
  if (!light || !regular || !italic || !bold || !down) { console.error('No Export window with its styles (is typelab.ink up?)'); process.exit(1); }
  // at rest: in the window's empty right column, under the button; in the one-column window (680 wide), right of its
  // Styles heading, as under the button is the editor behind it, and a click there would close the window
  const head = await center(`[...document.querySelectorAll('[role=dialog] *')].find(e=>e.children.length===0&&e.textContent.trim()==='Styles')`);
  const side = await p.ev(`document.querySelector('[role=dialog]').getBoundingClientRect().right`);
  const rest = down.y > bold.y && head ? { x: side - 110, y: head.y } : { x: down.x - 20, y: down.y + 190 };
  await p.click(rest.x, rest.y); await sleep(400);  // (a click: the name typed left the button with a keyboard's focus ring)
  const on = (b, dx = 0) => ({ x: b.x + 40 + dx, y: b.y + 4 });
  const L = on(light), R = on(regular), I = on(italic, -10), B = on(bold), D = { x: down.x - 30, y: down.y + 3 };
  keys = [[0, rest.x, rest.y], [0.35, rest.x, rest.y], [1.0, L.x, L.y], [1.3, L.x, L.y], [1.7, R.x, R.y], [1.95, R.x, R.y], [2.35, I.x, I.y],
    [2.6, I.x, I.y], [3.05, B.x, B.y], [3.3, B.x, B.y], [4.05, D.x, D.y], [5.8, D.x, D.y]];
  presses = [[1.12, 'down'], [1.2, 'up'], [1.78, 'down'], [1.86, 'up'], [2.43, 'down'], [2.51, 'up'], [3.13, 'down'], [3.21, 'up'],
    [4.25, 'down'], [4.33, 'up']];
  T = 5.8;
} else if (which === 'family' || which === 'weights') {
  // the Export window on the Grotesk, whose font comes in all nine weights, so the family's steps show (the Didone's
  // Thin and Black look alike: the user's ask, "폰트 페밀리가 두께 차이가 더 잘 보이게"): Thin, Regular and Black tapped,
  // then Download, held on "Building…" as in export. Taps, not a mouse: the pointer is where it presses, at once.
  await p.send('Browser.setDownloadBehavior', { behavior: 'deny' }).catch(() => {});
  await p.send('Fetch.enable', { patterns: [{ urlPattern: '*/api/export/*' }] });
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: "try{localStorage.setItem('typelab.intro.seen','1')}catch{}" });
  await p.go(`${APP}/?style=gothic&cat=weight&text=Alphabet`, 8000);
  await p.ev(NOBAR);
  await p.clickText('Export', 'button'); await sleep(6000);  // (the other weights' fonts come in)
  const btn = re => center(`[...document.querySelectorAll('[role=dialog] button')].find(e=>${re}.test(e.textContent.trim()))`);
  const spots = [await btn('/^Thin$/'), await btn('/^Regular$/'), await btn('/^Black$/'), await btn('/^Download/')];
  const head = await center(`[...document.querySelectorAll('[role=dialog] *')].find(e=>e.children.length===0&&e.textContent.trim()==='Styles')`);
  if (spots.some(s => !s) || !head) { console.error('No Export window with its styles (is typelab.ink up?)'); process.exit(1); }
  const times = [1.1, 2, 2.9, 4.1];
  let here = [head.x + 300, head.y];
  await p.click(...here); await sleep(400);
  keys = [[0, ...here]];
  spots.forEach((s, i) => { keys.push([times[i] - 0.03, ...here], [times[i] - 0.02, s.x + 40, s.y + 3]); here = [s.x + 40, s.y + 3]; });
  keys.push([6, ...here]);
  presses = times.flatMap(t => [[t, 'down'], [t + 0.1, 'up']]);
  T = 6;
} else if (which === 'circle') {
  // a circle of the construction grid resized by a finger, as the phone's film has it (tile-stage's capture.mjs,
  // typelab-phone-circle): DM Serif Display's o, the oval of its outer curve held at its lower left, out, in and back.
  // The finger is down all through, and moved once before, so the first frame has the app's "edited" state too.
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: "try{localStorage.setItem('typelab.construction','1');localStorage.setItem('typelab.intro.seen','1')}catch{}" });
  await p.go(`${APP}/?style=headline&inspect=o&cat=curves&text=Alphabet`, 8000);
  await p.ev(NOBAR);
  await p.ev(`(()=>{const s=document.createElement('style'); s.textContent='.cg line,.cg ellipse{stroke-width:2!important}.cg-hot path{stroke-width:4!important}.i-trace{vector-effect:non-scaling-stroke;stroke-width:5px!important}'; document.head.appendChild(s); return 1})()`);
  for (let i = 0; i < 40 && !(await p.ev(`!!document.querySelector('.insp-canvas text.i-label')`)); i++) await sleep(500);
  const ANGLE = 210 * Math.PI / 180;
  const o = await p.ev(`(()=>{const es=[...document.querySelectorAll('.cg ellipse')], rims=[...document.querySelectorAll('.i-hit.rim')];
    let k=-1, area=0; es.forEach((e,i)=>{const b=e.getBoundingClientRect(); if(e.classList.contains('shared')&&b.width*b.height>area){area=b.width*b.height;k=i}});
    if(k<0||!rims[k]) return null; const b=es[k].getBoundingClientRect();
    const o={cx:b.x+b.width/2, cy:b.y+b.height/2, rx:b.width/2, ry:b.height/2};
    const x=o.cx+o.rx*Math.cos(${ANGLE}), y=o.cy+o.ry*Math.sin(${ANGLE}); o.on=document.elementFromPoint(x,y)===rims[k]; return o})()`);
  if (!o || !o.on) { console.error("No oval round the o's outer curve to hold (is typelab.ink up, and the grid on?)", o); process.exit(1); }
  const rim = d => [o.cx + (o.rx + d) * Math.cos(ANGLE), o.cy + (o.ry + d) * Math.sin(ANGLE)];
  const far = Math.round(o.rx * 0.13);
  await mouse('mouseMoved', ...rim(0)); await sleep(200);
  await mouse('mousePressed', ...rim(0), { button: 'left', clickCount: 1, buttons: 1 });
  for (const d of [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 0]) { await mouse('mouseMoved', ...rim(d), { button: 'left', buttons: 1 }); await sleep(50); }
  held = true;
  keys = [[0, 0], [0.4, 0], [1.9, far], [2.5, far], [4.2, -far], [4.8, -far], [6, 0], [6.5, 0]].map(([s, d]) => [s, ...rim(d)]);
  presses = [];
  T = 6.5;
} else {
  await p.go(`${APP}/designs`, 9000);
  await p.ev(NOBAR);
  const sortBy = name => center(`[...document.querySelectorAll('button')].find(e=>e.textContent.trim()===${JSON.stringify(name)})`);
  const byName = await sortBy('Name'), recent = await sortBy('Recent');
  if (!byName || !recent) { console.error('No Recent / Name buttons on My designs'); process.exit(1); }
  const rest = { x: 560, y: 560 };  // on a card, its hover as a hand at rest leaves it
  keys = [[0, rest.x, rest.y], [0.5, rest.x, rest.y], [1.4, byName.x, byName.y], [1.9, byName.x, byName.y], [2.5, byName.x - 150, byName.y + 330],
    [3.3, byName.x - 150, byName.y + 330], [3.9, recent.x, recent.y], [4.4, recent.x, recent.y], [5.4, rest.x, rest.y], [7, rest.x, rest.y]];
  presses = [[1.6, 'down'], [1.68, 'up'], [4.0, 'down'], [4.08, 'up']];
  T = 7;
}

const at = t => {
  const k = keys.findIndex(([s]) => s > t);
  if (k < 0) return keys[keys.length - 1].slice(1);
  if (k === 0) return keys[0].slice(1);
  const [s0, x0, y0] = keys[k - 1], [s1, x1, y1] = keys[k], u = ease((t - s0) / (s1 - s0));
  return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u];
};
const KIND = { pointer: 'hand' };
const kindAt = async (x, y) => KIND[await p.ev(`getComputedStyle(document.elementFromPoint(${x},${y})||document.body).cursor`)] || 'arrow';

// the pointer to its first place, settled; then the screencast and the plan, in real time
await mouse('mouseMoved', ...at(0), held ? { button: 'left', buttons: 1 } : {}); await sleep(1500);
const frames = [];  // each frame's time; the frame itself to its file as it comes (they are ~1 MB each)
p.ws.addEventListener('message', m => {
  const d = JSON.parse(m.data);
  if (d.method !== 'Page.screencastFrame') return;
  writeFileSync(`${OUT}/${String(frames.length).padStart(4, '0')}.jpg`, Buffer.from(d.params.data, 'base64'));
  frames.push(d.params.metadata.timestamp);
  p.events.length = 0;  // (cdp.mjs keeps every event it is sent)
  p.send('Page.screencastFrameAck', { sessionId: d.params.sessionId });
});
await p.send('Page.startScreencast', { format: 'jpeg', quality: 95, everyNthFrame: 1 });
await sleep(700);
const t0 = Date.now() / 1000, track = [];
let down = held, pi = 0;
for (;;) {
  const t = Date.now() / 1000 - t0;
  if (t > T + 0.4) break;
  const [x, y] = at(t);
  while (pi < presses.length && presses[pi][0] <= t) {
    down = presses[pi][1] === 'down';
    await mouse(down ? 'mousePressed' : 'mouseReleased', x, y, { button: 'left', clickCount: 1, buttons: down ? 1 : 0 });
    pi++;
  }
  await mouse('mouseMoved', x, y, { button: down ? 'left' : 'none', buttons: down ? 1 : 0 });
  track.push({ t, x, y, kind: down ? (track.at(-1)?.kind || 'arrow') : await kindAt(x, y) });
  await sleep(8);
}
await p.send('Page.stopScreencast');
await sleep(400);
await p.close();

// the frames' times, and the pointer at 30 fps by the plan (its kind: the last one read at or before that time)
writeFileSync(`${OUT}/frames.json`, JSON.stringify({ t0, at: frames }));
const ptr = [];
for (let n = 0; n < Math.round(T * FPS); n++) {
  const t = n / FPS, [x, y] = at(t);
  const seen = track.filter(s => s.t <= t + 1e-6).at(-1) || track[0];
  ptr.push({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, kind: seen.kind });
}
writeFileSync(`${OUT}/ptr.json`, JSON.stringify({ vw: W, vh: H, fps: FPS, at: ptr, held, taps: presses.filter(([, k]) => k === 'down').map(([s]) => s) }));
console.log(which, frames.length, 'screencast frames,', ptr.length, 'loop frames');
process.exit(0);
