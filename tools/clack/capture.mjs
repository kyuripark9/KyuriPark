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
import { openTab, sleep } from '/Users/kaylapark/Documents/Career/Portfolio/Ai projects/TypeLab/tools/browser/cdp.mjs';

const [which, OUT, ...rest] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const CLACK = process.env.CLACK_HTML || resolve(homedir(), 'Documents/Career/Portfolio/Ai projects/Keyboard/index.html');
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
} else if (which === 'browser') {
  // the extension as a whole browser window, filling the page's cell from edge to edge as TypeLab's windows
  // fill theirs (since 2026-12-14): store/frame.html's browser alone (its rounded corners, shadow and the
  // store's words off), W x H CSS px at DPR, its side panel PANEL px wide, played along the frame's own path.
  // SHOT as the store's: 1 claude.ai writing, 2 chatgpt.com writing, 3 done (the picture faded to gray)
  const [shot, url, w, h, dpr, panel] = rest, W = +w, H = +h;
  const p = await openTab({ width: W, height: H });
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: +dpr, mobile: false });
  await p.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await p.go(`${url}/store/frame.html?shot=${shot}`, 1500);
  for (let i = 0; i < 200; i++) { if (await p.ev('window.isReady && window.isReady()')) break; await sleep(100); }
  await p.ev(`(()=>{const s=document.createElement('style'); s.textContent=${JSON.stringify(
    `html,body{width:${W}px!important;height:${H}px!important;background:#fcf9f2}.copy{display:none}` +
    `.win{left:0!important;top:0!important;width:${W}px!important;height:${H}px!important;border-radius:0!important;box-shadow:none!important}` +
    `.side{width:${+panel || 320}px!important;flex:none}`)}; document.head.appendChild(s); return 1})()`);
  await sleep(1500);
  const pn = await p.ev('window.panel ? window.panel() : null');
  if (pn.done) { await p.ev('window.finish()'); await sleep(2000); }
  const pts = pn.path.map(([u, v]) => [pn.x + u * pn.w, pn.y + v * pn.h]);
  await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pts[0][0], y: pts[0][1] });
  for (let k = 1; k < pts.length; k++) {
    const [x0, y0] = pts[k - 1], [x1, y1] = pts[k], steps = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 6));
    for (let i = 1; i <= steps; i++) { await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + (x1 - x0) * i / steps, y: y0 + (y1 - y0) * i / steps }); await sleep(12); }
  }
  await sleep(150);
  const png = await p.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/browser-${shot}.png`, Buffer.from(png.result.data, 'base64'));
  await p.close();
} else if (which === 'chat') {
  // One wait, in a Mac's Chrome (since 2026-12-14, the user's asks: the page should show Clack's idea, holding your
  // focus while the AI writes and sending you back the moment it's done; "실제 맥 윈도우로, 사실감 있게"; the chat
  // about Clack): assets/prototypes/clack-chat/?demo, W x H CSS px at DPR (its side panel PANEL wide, if given),
  // on one virtual clock in the page and in Clack (performance.now, requestAnimationFrame and Date.now in both, so
  // the answer, Clack's line, its timer and its release keep time with the frames), 30 fps, T s. The page plays
  // its own part (demo.begin()): a question typed 0.9-2.0 s and sent at 2.2, the answer written word by word to
  // 8.4, Clack told "done" 1.5 s later as the extension tells it (9.9), the next question typed 17.8-18.6 and sent
  // at 19.3. Here only the pointer, a Mac's arrow over the chat (Clack draws its own ring over itself):
  //   to the send button; into the panel at 3.4 and playing there through the answer and on as the picture
  //   fades to gray (ANSWER READY · GO BACK); resting; leaving for the chat at 15, a click on the answer at 15.8
  //   (Clack, losing the focus, takes it as going back, by itself), reading, to the box, to send; back into the
  //   panel at 19.6-20.6: BACK IN 6S. Frames KEEP (a comma list of seconds; all if none); box.json: Clack's frame, in px.
  const [url, w, h, dpr, keep] = rest, W = +w, H = +h, DPR = +dpr;
  const KEEP = keep ? keep.split(',').map(s => Math.round(+s * FPS)) : null;
  const T = +(process.env.CHAT_T || 23), N = Math.round(T * FPS);
  // CHAT_FROM, CHAT_TO: only the frames between, in s; CHAT_CLIP: only Clack's frame in each (the cells' loops)
  const FROM = +(process.env.CHAT_FROM || 0), TO = +(process.env.CHAT_TO || T), CLIP = !!process.env.CHAT_CLIP;
  const p = await openTab({ width: W, height: H });
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: false });
  await p.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: VCLOCK + `(()=>{Date.now=()=>1765700000000+performance.now(); try{localStorage.removeItem('clack-returns')}catch(e){}})();` });
  await p.go(url, 1500);
  const both = ms => `(()=>{__vclock.step(${ms}); const w=document.getElementById('clack').contentWindow; w&&w.__vclock&&w.__vclock.step(${ms}); return 1})()`;
  for (let i = 0; i < 300; i++) { if (await p.ev('window.isReady && window.isReady()')) break; await p.ev(both(33.333)); await sleep(30); }
  await p.ev(`(()=>{document.body.insertAdjacentHTML('beforeend','<svg id="arrow" viewBox="0 0 28 28" style="position:fixed;left:0;top:0;z-index:99;width:28px;height:28px;pointer-events:none;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.35))"><path d="M8.2 4.6v17.1l4.3-4.1 2.8 6.4 3-1.3-2.7-6.3h6z" fill="#000" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>'); return 1})()`);
  // Clack warmed up, as it waits with nothing to wait for; its returns forgotten
  for (let i = 0; i < 45; i++) await p.ev(both(33.333));
  await p.ev(`(()=>{const w=document.getElementById('clack').contentWindow; try{w.localStorage.removeItem('clack-returns')}catch(e){}; const g=w.__clackAgent; g.reset(); Object.assign(g.AG,{busy:0,since:0,prompted:0,site:'claude.ai',backMs:null,backAt:0}); return 1})()`);
  const pn = await p.box('#clack'), bx = await p.box('.box'), go = await p.box('#go'), sc = await p.box('#scroll'), th = await p.box('#thread');
  writeFileSync(`${OUT}/box.json`, JSON.stringify({ dpr: DPR, clack: pn }));
  const send = { x: go.x + go.w / 2, y: go.y + go.h / 2 };
  const at = (u, v) => [pn.x + u * pn.w, pn.y + v * pn.h];
  const rd = (u, v) => [th.x + u * th.w, sc.y + v * sc.h];
  const legs = [
    [0, 2.05, curve([[bx.x + bx.w * 0.62, bx.y - 70], [bx.x + bx.w * 0.8, bx.y - 10], [send.x, send.y]])],
    [2.4, 3.4, curve([[send.x, send.y], [send.x + 90, send.y - 150], at(0.3, 0.52)])],
    [3.4, 12.0, curve([at(0.3, 0.52), at(0.62, 0.42), at(0.84, 0.36), at(0.6, 0.6), at(0.24, 0.66), at(0.16, 0.44),
      at(0.46, 0.3), at(0.8, 0.5), at(0.7, 0.72), at(0.36, 0.76), at(0.2, 0.56), at(0.5, 0.46)])],
    [12.0, 13.4, curve([at(0.5, 0.46), at(0.7, 0.52), at(0.62, 0.6)])],
    [15.0, 15.8, curve([at(0.62, 0.6), rd(0.85, 0.4), rd(0.58, 0.3)])],
    [16.0, 17.3, curve([rd(0.58, 0.3), rd(0.5, 0.36), rd(0.45, 0.42)])],
    [17.3, 17.75, curve([rd(0.45, 0.42), [bx.x + bx.w * 0.4, bx.y + 22]])],
    [18.75, 19.2, curve([[bx.x + bx.w * 0.4, bx.y + 22], [send.x, send.y]])],
    [19.6, 20.6, curve([[send.x, send.y], [send.x + 90, send.y - 150], at(0.4, 0.5)])],
    [20.6, T, curve([at(0.4, 0.5), at(0.7, 0.42), at(0.82, 0.6), at(0.5, 0.66)])],
  ];
  const ease = u => u * u * (3 - 2 * u);
  const pointer = t => {
    let last = legs[0][2](0);
    for (const [t0, t1, c] of legs) {
      if (t < t0) return last;
      if (t <= t1) return c(t1 - t0 > 3 ? (t - t0) / (t1 - t0) : ease((t - t0) / (t1 - t0)));
      last = c(1);
    }
    return last;
  };
  if (process.env.DEBUG) await p.ev(`(()=>{const w=document.getElementById('clack').contentWindow; w.__log=[]; const L=(n,e)=>w.__log.push(n+' '+((w.performance.now()-1000)/1000).toFixed(2)+(e&&e.target?' '+(e.target.id||e.target.tagName):'')+(e&&'relatedTarget' in e?' rel='+(e.relatedTarget?e.relatedTarget.tagName:'null'):'')+' focus='+w.document.hasFocus());
    w.addEventListener('blur',e=>L('blur',e)); w.addEventListener('focus',e=>L('focus',e)); w.document.addEventListener('mouseout',e=>{if(!e.relatedTarget)L('out '+e.clientX+','+e.clientY+' '+w.innerWidth+'x'+w.innerHeight,e)}); w.document.addEventListener('visibilitychange',()=>L('vis')); return 1})()`);
  await p.ev('demo.begin()');
  let k = 0;
  // a click in Clack as the pointer comes into it, and one in the chat as it comes back: so Clack has the focus
  // while it's played and loses it on the way back, which is how it knows you went (the screenshots move the
  // pointer, as Chrome sees it, to the point divided by DPR for a moment, so its leaving can't be told by the
  // pointer alone here)
  const CLICKS = [3.45, 15.8];
  for (let n = 0; n < N; n++) {
    for (let s = 0; s < SUB; s++) {
      const t = (n + s / SUB) / FPS, [x, y] = pointer(t);
      await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      if (CLICKS.some(c => t >= c && t - c < 1 / FPS / SUB - 1e-9)) {
        await p.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
        await p.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
        await sleep(40);
      }
      await p.ev(both(1000 / FPS / SUB));
    }
    const [x, y] = pointer(n / FPS);
    const over = x >= pn.x && x < pn.x + pn.w && y >= pn.y && y < pn.y + pn.h;
    await p.ev(`(()=>{const a=document.getElementById('arrow'); a.style.transform='translate(${(x - 8.2).toFixed(1)}px,${(y - 4.6).toFixed(1)}px)'; a.style.display=${over} ? 'none' : ''; return 1})()`);
    if (process.env.DEBUG && n % 15 === 0) console.log((n / FPS).toFixed(2), x.toFixed(0), y.toFixed(0), JSON.stringify(await p.ev(`(()=>{const w=document.getElementById("clack").contentWindow, A=w.__clackAgent.AG, r=document.getElementById("clack").getBoundingClientRect(); return {r:[r.x,r.y,r.width,r.height].map(Math.round), s:A.state,here:A.here,grip:+(A.grip||0).toFixed(2),backMs:A.backMs,line:w.document.getElementById('agent').textContent}})()`)));
    if (KEEP && !KEEP.includes(n)) { await sleep(25); continue; }
    if (n < FROM * FPS - 1e-6 || n >= TO * FPS - 1e-6) { await sleep(25); continue; }
    await sleep(120); // Clack's line, on its own 100 ms timer (the real clock), catches up
    const r = await p.send('Page.captureScreenshot', { format: 'jpeg', quality: +(process.env.CHAT_Q || 94),
      ...(CLIP ? { clip: { x: pn.x, y: pn.y, width: pn.w, height: pn.h, scale: 1 } } : {}) });
    writeFileSync(`${OUT}/${String(KEEP ? n : k++).padStart(4, '0')}.jpg`, Buffer.from(r.result.data, 'base64'));
  }
  if (process.env.DEBUG) console.log(await p.ev(`document.getElementById('clack').contentWindow.__log.join('\\n')`));
  await p.close();
} else if (which === 'laptop') {
  // A Mac's screen for a laptop's cell (since 2026-12-14, the user's ask: "모바일 화면보다는 노트북 화면이 이 툴에
  // 더 걸맞아", the black cells as loops): URL at W x H CSS px and DPR, on one virtual clock in the page and in each
  // of its frames (performance.now, requestAnimationFrame and Date.now), 30 fps. The page says what happens: its
  // plan(), in CSS px, T (s), the pointer's legs ([from, to, points, even], a curve through the points, eased if
  // under 3 s unless even is set), its clicks (s) and where a frame draws its own cursor ([from, to, box]: a Mac's arrow hidden there); its
  // demo.begin() starts its own part. Each plan is made to meet itself at T, so the frames loop as they are.
  const [url, w, h, dpr] = rest, W = +w, H = +h, DPR = +dpr;
  const p = await openTab({ width: W, height: H });
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: false });
  await p.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: VCLOCK + `(()=>{Date.now=()=>1765700000000+performance.now(); try{localStorage.removeItem('clack-returns')}catch(e){}})();` });
  await p.go(url, 1500);
  const all = ms => `(()=>{__vclock.step(${ms}); for (const f of document.querySelectorAll('iframe')) { try { const v=f.contentWindow.__vclock; v&&v.step(${ms}); } catch(e){} } return 1})()`;
  for (let i = 0; i < 300; i++) { if (await p.ev('window.isReady && window.isReady()')) break; await p.ev(all(33.333)); await sleep(30); }
  await p.ev(`(()=>{document.body.insertAdjacentHTML('beforeend','<svg id="arrow" viewBox="0 0 28 28" style="position:fixed;left:0;top:0;z-index:99;width:28px;height:28px;pointer-events:none;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.35))"><path d="M8.2 4.6v17.1l4.3-4.1 2.8 6.4 3-1.3-2.7-6.3h6z" fill="#000" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>'); return 1})()`);
  for (let i = 0; i < 45; i++) await p.ev(all(33.333));
  const plan = await p.ev('window.plan()'), T = plan.T, N = Math.round(T * FPS);
  // LAPTOP_KEEP: only these seconds' frames (a comma list), to look before a whole take
  const KEEP = process.env.LAPTOP_KEEP ? process.env.LAPTOP_KEEP.split(',').map(s => Math.round(+s * FPS)) : null;
  const legs = plan.legs.map(([t0, t1, pts, even]) => [t0, t1, curve(pts), even]);
  const ease = u => u * u * (3 - 2 * u);
  const pointer = t => {
    let last = legs[0][2](0);
    for (const [t0, t1, c, even] of legs) {
      if (t < t0) return last;
      if (t <= t1) return c(t1 - t0 > 3 || even ? (t - t0) / (t1 - t0) : ease((t - t0) / (t1 - t0)));
      last = c(1);
    }
    return last;
  };
  const hidden = (t, x, y) => plan.hide.some(([a, b, r]) => t >= a && t < b && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
  await p.ev('demo.begin()');
  for (let n = 0; n < N; n++) {
    for (let s = 0; s < SUB; s++) {
      const t = (n + s / SUB) / FPS, [x, y] = pointer(t);
      await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      if (plan.clicks.some(c => t >= c && t - c < 1 / FPS / SUB - 1e-9)) {
        await p.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
        await p.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
        await sleep(40);
      }
      await p.ev(all(1000 / FPS / SUB));
    }
    const t = n / FPS, [x, y] = pointer(t);
    await p.ev(`(()=>{const a=document.getElementById('arrow'); a.style.transform='translate(${(x - 8.2).toFixed(1)}px,${(y - 4.6).toFixed(1)}px)'; a.style.display=${hidden(t, x, y)} ? 'none' : ''; return 1})()`);
    if (KEEP && !KEEP.includes(n)) { await sleep(25); continue; }
    await sleep(120); // Clack's line, on its own 100 ms timer (the real clock), catches up
    const r = await p.send('Page.captureScreenshot', { format: 'jpeg', quality: +(process.env.LAPTOP_Q || 95) });
    writeFileSync(`${OUT}/${String(n).padStart(4, '0')}.jpg`, Buffer.from(r.result.data, 'base64'));
  }
  await p.close();
} else if (which === 'phone') {
  // Clack on a phone (its web version, as on a home screen: the picture under the island, the logo below it),
  // 390 x 844 at 2x, on a virtual clock (Date.now too, for the agent's line and its release), played by a
  // finger (mouse moves; the touch mark is drawn by make.py from touch.json, frame by frame). NAME:
  //   play       Sugar Slime, two strokes a round, 6 s; the second round's frames and C more (make.py
  //              crossfades them into its start), as the hero's
  //   materials  four materials in turn (CLACK_IDS), 1.5 s each: a stroke, then a tap on the next arrow, a cut to the next
  //   agent      Wax Ball while the sample agent works (its line at 0:09), then it's done: the line says so,
  //              the picture fades to gray over the release's 5 s as the strokes go on, then rests; 8 s, a cut
  //              back to its start, as a new wait
  const name = rest[0], W = 390, H = 844, DPR = 2, C = 12;
  const at = []; // the finger, frame by frame: {x, y, a} in CSS px, or null
  const DATE = `(()=>{const d0=Date.now(); Date.now=()=>d0+performance.now();})();`;
  const phone = async id => {
    const p = await openTab({ width: W, height: H });
    await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: false });
    await p.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await p.send('Page.addScriptToEvaluateOnNewDocument', { source: VCLOCK + DATE });
    await p.go(pathToFileURL(CLACK).href, 2500);
    await p.ev(`(()=>{const s=document.createElement('style'); s.textContent='#cursor,.cursor{display:none!important}.top{padding-top:52px!important}.tally,.pager{translate:0 -18px}'; document.head.appendChild(s); try{localStorage.removeItem("clack-returns")}catch(e){}; return 1})()`);
    await p.ev(`(async()=>{ try{await document.fonts.ready}catch(e){}; const c=__clack; try{c.set({muted:true})}catch(e){};
      if(c.S.sound===${JSON.stringify(id)}) c.set({sound:${JSON.stringify(id === 'slime' ? 'cyano' : 'slime')}}); c.set({sound:${JSON.stringify(id)}});
      for(let i=0;i<45;i++){__vclock.step(33.333); await new Promise(r=>setTimeout(r,8));} return 1})()`);
    return p;
  };
  // a finger touches, drags and lifts: pressed while a stroke is on (PRESS=0 for the pointer only moving over it)
  const PRESS = process.env.PRESS !== '0';
  const step = async (p, x, y) => {
    const on = x != null;
    if (on && PRESS && !p.down) { await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await p.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 }); }
    if (on) await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, ...(PRESS ? { button: 'left', buttons: 1 } : {}) });
    if (!on && p.down && PRESS) await p.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.down[0], y: p.down[1], button: 'left', buttons: 0, clickCount: 1 });
    p.down = on ? [x, y] : null;
    await p.ev(`__vclock.step(${1000 / FPS / SUB})`);
  };
  // a stroke: a curve through pts from t0 to t1 s, eased in and out; the mark fades in and out over 3 frames
  const stroke = (pts, t0, t1) => ({ c: curve(pts), t0, t1 });
  const finger = (strokes, t) => {
    for (const s of strokes) {
      if (t < s.t0 - 0.1 || t > s.t1 + 0.1) continue;
      const u = Math.max(0, Math.min(1, (t - s.t0) / (s.t1 - s.t0))), e = u * u * (3 - 2 * u);
      const [x, y] = s.c(e), a = Math.min(1, (t - (s.t0 - 0.1)) / 0.1, ((s.t1 + 0.1) - t) / 0.1);
      return { x, y, a: Math.max(0, a), on: t >= s.t0 && t <= s.t1 };
    }
    return null;
  };
  const dir = `${OUT}/${name.replace(':', '-')}`;
  mkdirSync(dir, { recursive: true });
  let k = 0;
  const shoot = async p => { await sleep(10); await save(p, `${dir}/${String(k++).padStart(4, '0')}.jpg`); };
  if (name.startsWith('play')) {
    // play:ID, a material of its own (Sugar Slime without)
    const P = 6, N = P * FPS, p = await phone(name.split(':')[1] || 'sugar');
    const strokes = [stroke([[40, 560], [150, 470], [250, 520], [350, 400]], 0.5, 2.0),
                     stroke([[330, 250], [220, 330], [120, 300], [60, 380]], 3.2, 4.6)];
    for (let n = 0; n < N + N + C; n++) {
      for (let s = 0; s < SUB; s++) {
        const t = ((n + s / SUB) / FPS) % P, f = finger(strokes, t);
        await step(p, f && f.on ? f.x : null, f && f.on ? f.y : null);
      }
      if (n >= N) { const f = finger(strokes, (n / FPS) % P); at.push(f && f.a > 0 ? { x: f.x, y: f.y, a: f.a } : null); await shoot(p); }
    }
    await p.close();
  } else if (name === 'materials') {
    const SEG = 1.5, ids = (process.env.CLACK_IDS || 'slime,bubble,gummy,snow').split(',');
    for (const id of ids) {
      const p = await phone(id);
      const next = await p.box('#next');
      const strokes = [stroke([[50, 330], [160, 430], [260, 380], [345, 500]], 0.12, 1.05)];
      const tap = { x: next.x + next.w / 2, y: next.y + next.h / 2 };
      for (let n = 0; n < SEG * FPS; n++) {
        for (let s = 0; s < SUB; s++) {
          const t = (n + s / SUB) / FPS, f = finger(strokes, t);
          await step(p, f && f.on ? f.x : null, f && f.on ? f.y : null);
        }
        const t = n / FPS, f = finger(strokes, t);
        // the tap on the next arrow, its last 0.35 s
        const ta = t >= SEG - 0.35 ? Math.min(1, (t - (SEG - 0.35)) / 0.1) : 0;
        at.push(f && f.a > 0 ? { x: f.x, y: f.y, a: f.a } : ta > 0 ? { ...tap, a: ta } : null);
        await shoot(p);
      }
      await p.close();
    }
  } else if (name === 'agent') {
    const P = 8, DONE = 2.4, p = await phone('wax');
    await p.ev(`(()=>{const g=__clackAgent; g.start(); clearTimeout(g.AG.demoT); g.AG.startAt=Date.now()-7600; return 1})()`);
    const strokes = [stroke([[40, 360], [140, 450], [250, 390], [350, 470]], 0.3, 1.6),
                     stroke([[350, 620], [240, 560], [130, 620], [40, 540]], 2.0, 3.4),
                     stroke([[60, 300], [170, 380], [280, 320], [340, 420]], 3.8, 5.2)];
    for (let n = 0; n < P * FPS; n++) {
      for (let s = 0; s < SUB; s++) {
        const t = (n + s / SUB) / FPS, f = finger(strokes, t);
        if (n === Math.round(DONE * FPS) && s === 0) await p.ev('__clackAgent.done()');
        await step(p, f && f.on ? f.x : null, f && f.on ? f.y : null);
      }
      const f = finger(strokes, n / FPS);
      at.push(f && f.a > 0 ? { x: f.x, y: f.y, a: f.a } : null);
      await sleep(110); // the line's own 100 ms timer, on the real clock, catches up
      await shoot(p);
    }
    await p.close();
  } else {
    console.error('node capture.mjs phone OUT_DIR play[:ID]|materials|agent'); process.exit(1);
  }
  writeFileSync(`${dir}/touch.json`, JSON.stringify({ vw: W, vh: H, at }));
} else {
  console.error('node capture.mjs hero|still|look|first|store|browser|phone|chat OUT_DIR ...'); process.exit(1);
}
process.exit(0);
