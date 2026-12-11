/* Clack's own page, frame by frame, for Clack's project page (make.py runs this; README.md here).
   node capture.mjs hero  OUT_DIR [only]     the ten materials, five a band, one stroke of the cursor through them
   node capture.mjs still OUT_DIR ID W H T   one material after a stroke, at W x H (2x), T seconds after it starts
   (and look, first, store, below)
   (CDP_PORT: a headless Chrome's port; CLACK_HTML: Clack's index.html, by default the Keyboard repo's)

   hero   Each material in a window of its own, 480 x 560 at 1.25x, the page's words and arrows hidden (the
          picture only), on a virtual clock, 30 fps: one stroke round and round the ten laid out as the
          first screen lays them, five over five, left to right along the top, down through 05 into 10,
          right to left along the bottom, up through 06 into 01, at a hand's pace, 7 s a round; each window
          gets the part of the stroke over it, and Clack's own ring cursor where the stroke is near its
          edge, so the ring runs on from one into the next. The second round's 210 frames and 12 more,
          which make.py crossfades into the first.
   still  A material's picture whole, a stroke across it, held T seconds in.
   node capture.mjs look  OUT_DIR FILE ID    an earlier Clack's material (FILE: a commit's index.html)
   node capture.mjs first OUT_DIR FILE       an earlier Clack's whole screen, 1440 x 900 at 2x
   node capture.mjs store OUT_DIR SHOT URL   the extension as its store pictures show it, the browser alone */
import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { openTab, sleep } from '/Users/kaylapark/Documents/Portfolio/Ai projects/TypeLab/tools/browser/cdp.mjs';

const [which, OUT, ...rest] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const CLACK = process.env.CLACK_HTML || resolve(homedir(), 'Documents/Portfolio/Ai projects/Keyboard/index.html');
const FPS = 30, SUB = 4;
export const IDS = ['slime', 'cyano', 'bubble', 'wax', 'thock', 'gummy', 'pudding', 'soap', 'snow', 'sugar'];
const VCLOCK = `(() => {
  let vnow = 1000, q = [];
  window.__vclock = { step(ms) { vnow += ms; const cbs = q; q = []; for (const cb of cbs) { try { cb(vnow); } catch (e) { console.error(e); } } } };
  performance.now = () => vnow;
  window.requestAnimationFrame = cb => { q.push(cb); return q.length; };
  window.cancelAnimationFrame = () => {};
})();`;
// the picture only: Clack's name, count, arrows and agent line hidden; its ring cursor with no fade (the
// fade runs on the real clock, not the virtual one)
const BARE = `(()=>{const s=document.createElement('style');s.textContent='.app{visibility:hidden!important}.cursor{transition:none!important}';document.head.appendChild(s);const c=document.getElementById('cursor');c.hidden=false;document.body.classList.add('custom-cursor');return 1})()`;

async function open(id, W, H, dpr) {
  const p = await openTab({ width: W, height: H });
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: dpr, mobile: false });
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: VCLOCK });
  await p.go(pathToFileURL(CLACK).href, 2500);
  await p.ev(BARE);
  await p.ev(`(async()=>{ try{await document.fonts.ready}catch(e){}; const c=__clack; try{c.set({muted:true})}catch(e){};
    if(c.S.sound===${JSON.stringify(id)}) c.set({sound:${JSON.stringify(id === 'slime' ? 'cyano' : 'slime')}}); c.set({sound:${JSON.stringify(id)}});
    for(let i=0;i<45;i++){__vclock.step(33.333); await new Promise(r=>setTimeout(r,8));} return 1})()`);
  return p;
}
const save = async (p, file) => {
  const r = await p.send('Page.captureScreenshot', { format: 'jpeg', quality: 94 });
  writeFileSync(file, Buffer.from(r.result.data, 'base64'));
};

// a Catmull-Rom curve through pts, sampled by arc length: at(u), u from 0 to 1 along its length
function curve(pts) {
  const P = [pts[0], ...pts, pts[pts.length - 1]], dense = [];
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    for (let k = 0; k < 40; k++) {
      const t = k / 40, t2 = t * t, t3 = t2 * t;
      dense.push([0, 1].map(j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  dense.push(pts[pts.length - 1]);
  const len = [0];
  for (let i = 1; i < dense.length; i++) len.push(len[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const L = len[len.length - 1];
  return u => {
    const d = Math.max(0, Math.min(1, u)) * L;
    let i = 1; while (i < len.length - 1 && len[i] < d) i++;
    const f = (d - len[i - 1]) / (len[i] - len[i - 1] || 1);
    return [dense[i - 1][0] + (dense[i][0] - dense[i - 1][0]) * f, dense[i - 1][1] + (dense[i][1] - dense[i - 1][1]) * f];
  };
}

// a closed Catmull-Rom curve through pts, back to the first, sampled by arc length: at(u), u from 0 to 1
function loopCurve(pts) {
  const n = pts.length, dense = [];
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [pts[(i - 1 + n) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
    for (let k = 0; k < 40; k++) {
      const t = k / 40, t2 = t * t, t3 = t2 * t;
      dense.push([0, 1].map(j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  dense.push(dense[0]);
  const len = [0];
  for (let i = 1; i < dense.length; i++) len.push(len[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const L = len[len.length - 1];
  return u => {
    const d = (((u % 1) + 1) % 1) * L;
    let i = 1; while (i < len.length - 1 && len[i] < d) i++;
    const f = (d - len[i - 1]) / (len[i] - len[i - 1] || 1);
    return [dense[i - 1][0] + (dense[i][0] - dense[i - 1][0]) * f, dense[i - 1][1] + (dense[i][1] - dense[i - 1][1]) * f];
  };
}

if (which === 'hero') {
  // one closed stroke round the five-by-two layout (2400 x 1120), along the top, down through 05, back
  // along the bottom and up through 06, again and again at a hand's pace: the ring always somewhere,
  // the materials behind it still healing. Its first round warms them up; the frames are the second
  // (P s from P on), and C more, which make.py crossfades into the first (the third round's start,
  // nearly the same picture, the rounds the same).
  const W = 480, H = 560, DPR = 1.25, P = 7, N = P * FPS, C = 12;
  const only = rest[0] ? rest[0].split(',') : IDS;
  const at = loopCurve([[240, 300], [720, 215], [1200, 345], [1680, 225], [2130, 330], [2290, 560],
    [2100, 815], [1570, 765], [1090, 880], [610, 785], [250, 850], [120, 560]]);
  for (const id of only) {
    const k = IDS.indexOf(id), ox = (k % 5) * W, oy = Math.floor(k / 5) * H;
    mkdirSync(`${OUT}/${id}`, { recursive: true });
    const p = await open(id, W, H, DPR);
    for (let n = 0; n < N + N + C; n++) {
      for (let s = 0; s < SUB; s++) {
        const t = (n + s / SUB) / FPS, [gx, gy] = at((t / P) % 1);
        const x = gx - ox, y = gy - oy, inside = x >= 0 && x < W && y >= 0 && y < H;
        if (inside) await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
        // the ring where the stroke is, even just past this window's edge, so it runs on into the next
        const near = x > -18 && x < W + 18 && y > -18 && y < H + 18;
        await p.ev(`(()=>{const c=document.getElementById('cursor'); c.style.transform='translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)'; c.classList.toggle('on', ${near}); return 1})()`);
        await p.ev(`__vclock.step(${1000 / FPS / SUB})`);
      }
      if (n >= N) {
        await sleep(12);
        await save(p, `${OUT}/${id}/${String(n - N).padStart(4, '0')}.jpg`);
      }
    }
    await p.close();
    console.log('hero', id);
  }
} else if (which === 'still') {
  const [id, w, h, hold] = rest, W = +w, H = +h, T = +(hold || 1.6);
  const p = await open(id, W, H, 2);
  const at = curve([[-30, H * 0.62], [W * 0.3, H * 0.5], [W * 0.62, H * 0.58], [W + 30, H * 0.42]]);
  const T0 = 0.3, T1 = 1.5;
  for (let n = 0; n < Math.round(T * FPS); n++) {
    for (let s = 0; s < SUB; s++) {
      const t = (n + s / SUB) / FPS;
      if (t >= T0 && t <= T1) {
        const [x, y] = at((t - T0) / (T1 - T0));
        if (x >= 0 && x < W) await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      }
      await p.ev(`__vclock.step(${1000 / FPS / SUB})`);
    }
  }
  await p.ev(`document.getElementById('cursor').classList.remove('on')`);
  await sleep(200);
  await save(p, `${OUT}/${id}.jpg`);
  await p.close();
} else if (which === 'look' || which === 'first') {
  // an earlier Clack (a commit's index.html, FILE): its start screen passed, then, for "look", one
  // material (ID) in a square window, the picture only, after a stroke across it (Wax Ball's looks);
  // for "first", the whole screen, its words and all, 1440 x 900, after a stroke over the keys (the
  // first versions, a keyboard)
  const [file, id] = rest, look = which === 'look';
  const W = look ? 640 : 1440, H = look ? 640 : 900;
  const p = await openTab({ width: W, height: H });
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: look ? 1.5 : 2, mobile: false });
  await p.go(pathToFileURL(file).href, 2500);
  const b = await p.ev(`(()=>{const e=[...document.querySelectorAll('button')].find(e=>/start|시작/i.test(e.textContent)&&e.getBoundingClientRect().width>0); if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  if (b) await p.click(b.x, b.y);
  if (look) await p.ev(`(()=>{const c=window.__clack; try{c.set({muted:true})}catch(e){}; c.set({sound:${JSON.stringify(id)}}); const s=document.createElement('style'); s.textContent='.app,#cursor,.cursor{visibility:hidden!important}'; document.head.appendChild(s); return 1})()`);
  await sleep(1500);
  const steps = look ? 70 : 60;
  for (let i = 0; i < steps; i++) {
    const u = i / (steps - 1);
    const [x, y] = look ? [W * (-0.02 + 1.04 * u), H * (0.52 + 0.16 * Math.sin(u * 5.2 + 0.4))]
                        : [W * (0.12 + 0.76 * u), H * (0.42 + 0.12 * Math.sin(u * 5))];
    await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await sleep(look ? 26 : 25);
  }
  await sleep(look ? 200 : 120);
  await save(p, `${OUT}/${look ? id : 'first'}.jpg`);
  await p.close();
} else if (which === 'store') {
  // the browser extension as its Chrome Web Store pictures show it (the Keyboard repo's store/frame.html,
  // served at URL; SHOT 1, while an answer is written, or 3, when it's done), without the store's words:
  // the browser alone, on the site's paper, clack in its side panel played along the frame's own path
  const [shot, url] = rest, W = 1280, H = 800, m = 36;
  const p = await openTab({ width: W, height: H });
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: false });
  await p.go(`${url}/store/frame.html?shot=${shot}`, 1500);
  for (let i = 0; i < 200; i++) { if (await p.ev('window.isReady && window.isReady()')) break; await sleep(100); }
  await p.ev(`(()=>{document.body.style.background='#f4f2ec'; document.querySelector('.copy').style.visibility='hidden'; return 1})()`);
  const pn = await p.ev('window.panel ? window.panel() : null');
  if (pn.done) { await p.ev('window.finish()'); await sleep(2000); }
  const pts = pn.path.map(([u, v]) => [pn.x + u * pn.w, pn.y + v * pn.h]);
  await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pts[0][0], y: pts[0][1] });
  for (let k = 1; k < pts.length; k++) {
    const [x0, y0] = pts[k - 1], [x1, y1] = pts[k], steps = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 7));
    for (let i = 1; i <= steps; i++) { await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + (x1 - x0) * i / steps, y: y0 + (y1 - y0) * i / steps }); await sleep(12); }
  }
  await sleep(150);
  const r = await p.ev(`(()=>{const r=document.querySelector('.win').getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}})()`);
  const png = await p.send('Page.captureScreenshot', { format: 'png', clip: { x: r.x - m, y: r.y - m, width: r.w + 2 * m, height: r.h + 2 * m, scale: 1 } });
  writeFileSync(`${OUT}/store-${shot}.png`, Buffer.from(png.result.data, 'base64'));
  await p.close();
} else {
  console.error('node capture.mjs hero|still|look|first|store OUT_DIR ...'); process.exit(1);
}
process.exit(0);
