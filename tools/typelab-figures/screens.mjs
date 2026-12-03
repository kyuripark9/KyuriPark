/* TypeLab's page, its plain screens (2026-12-01, the user's ask: the figures read as AI-made, so the page
   shows TypeLab's own screens instead, as they are, no marks, pins or drawn lines). Each is the whole window at
   1280 x 800, twice the pixels (2560 x 1600), the app's scrollbars hidden and the pointer out of the way:

     screen-style    the Style page, Start with a style
     screen-points   Ink Trap Display's Q (the user's own design) with its construction grid, the pointer resting on
                     the line of the circle at its lower left, up and a little left of its middle (where only that
                     line runs, in the Q's stem): the circle lit, its middle crossed, the points on it marked, TypeLab's tip
                     (Drag to resize this circle and the curve on it), the resize cursor
     screen-pen      the same Q in Points mode with Only Q on, its 45 points (the grid off), the tail's 14 picked
                     (red) by a box dragged round them with Direct selection, the arrow pointer on one of them
     screen-effects  Poster (Wood Type) with the Halftone fill, the sample text at 80 px
     screen-library  My designs with twelve saved fonts
     screen-export   Vogue's Export window, five styles picked, the pointer, a pointing hand, on Download 5 fonts
     screen-laptop   Vogue on Make strokes thicker in a 1024 x 700 window, twice the pixels, and
     screen-phone    the same on a 390 x 844 phone, three times the pixels: two of the usability test's widths, where
                     it found the editor didn't fit (Export cut off; no use on a phone) and the fix made it fit (row
                     10, since 2026-12-04, the user's ask: "글자보다는 비주얼 위주로", after the report's own table)

   (Row 03 shows the demo video's cover, demo-cover.jpg; row 10's were compare.mjs's and report.py's, in git history. A Didone
   on Make strokes thicker, screen-reshape, was row 03's until 2026-12-01.)

   The designs come from the LinkedIn kit's list (ad/linkedin/source/designs.mts: four of the user's own fonts from
   TypeLab's opening card, eight looks from its cards), saved into a test server of TypeLab's own with a database of
   its own, never typelab.ink's. A screenshot has no pointer in it, so where the pointer rests (points and pen, since
   2026-12-04, the user's ask: "실제 툴을 사용할때 원형에 커서를 올리면 움직임을 할 수 있는 아이콘으로 커서가 바뀐다거나,
   점이 빨간색으로 바뀌는 등, 실제로 사용할때의 표시를 보여줘") it writes <name>.cursor.json beside the PNG, the
   pointer's place and the cursor TypeLab sets there, and cursor.py lays macOS's own cursor on it (cursor.swift
   exports them). Writes PNGs to the folder given, turned into the page's JPEGs with sips:

     cd ~/Documents/Portfolio/"Ai projects/TypeLab"
     S=$(mktemp -d); ln -s "$PWD/data/free-fonts" $S/free-fonts
     PORT=5287 DB_PATH=$S/shots.db sh tools/node.sh npx tsx server/index.ts &        # the test server
     sh tools/node.sh npx tsx ad/linkedin/source/designs.mts $S/designs.json
     CDP_PORT=9388 sh tools/browser/chrome.sh
     CDP_PORT=9388 APP=http://127.0.0.1:5287 DESIGNS=$S/designs.json \
       .tools/node/bin/node "<portfolio>/tools/typelab-figures/screens.mjs" $S/raw
     swift "<portfolio>/tools/typelab-figures/cursor.swift" $S/cursors                 # arrow, hand, move, nwse
     for n in points pen export; do python3 "<portfolio>/tools/typelab-figures/cursor.py" $S/raw/$n.png $S/cursors; done
     for f in $S/raw/*.png; do sips -s format jpeg -s formatOptions 86 $f \
       --out "<portfolio>/assets/images/typelab/screen-$(basename $f .png).jpg"; done
     CDP_PORT=9388 sh tools/browser/chrome.sh stop; kill %1
     cd "<portfolio>" && python3 build.py images                                       # the -small copies
*/
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { openTab, sleep } from '/Users/kaylapark/Documents/Portfolio/Ai projects/TypeLab/tools/browser/cdp.mjs';

const OUT = process.argv[2], APP = process.env.APP || 'http://127.0.0.1:5287', W = 1280, H = 800;
if (!OUT) { console.error('usage: screens.mjs <out-folder>'); process.exit(1); }
mkdirSync(OUT, { recursive: true });
const TEXT = encodeURIComponent('If you can design one thing, you can design everything.');
const NOBAR = `(()=>{const s=document.createElement('style');s.textContent='*::-webkit-scrollbar{display:none!important}*{scrollbar-width:none!important}';document.head.appendChild(s);return 1})()`;

async function tab(url, w = W, h = H, phone = false) {
  const p = await openTab({ width: w, height: h });
  await p.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: phone ? 3 : 2, mobile: phone });
  if (phone) await p.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await p.go(url, 6000);
  return p;
}
// (at, where the pointer rests: it is moved there, from a little off, so what it is on lights up as under a hand, and
// its place and cursor written beside the PNG; without, it is moved out of the way)
async function shot(p, name, at) {
  const { w, h } = await p.ev(`({w: innerWidth, h: innerHeight})`);
  await p.ev(NOBAR);
  if (at) {
    await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at.x - 20, y: at.y + 25 });
    await sleep(150);
  }
  await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at ? at.x : w - 2, y: at ? at.y : h / 2 });
  await sleep(1000);
  await p.send('Page.bringToFront');
  const r = await p.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.result.data, 'base64'));
  if (at) {
    const cursor = await p.ev(`getComputedStyle(document.elementFromPoint(${at.x}, ${at.y})).cursor`);
    writeFileSync(`${OUT}/${name}.cursor.json`, JSON.stringify({ x: at.x, y: at.y, cursor }));
  }
  await p.close();
  console.log(name);
}
async function size(p, px) {
  await p.ev(`(()=>{const i=document.querySelector('input[aria-label="Size in px"]'); i.focus(); i.select(); return 1})()`);
  await sleep(100); await p.type(String(px)); await p.key('Enter', 'Enter', 13); await sleep(900);
  await p.ev('document.activeElement.blur()');
}
const dialogButton = label => `[...document.querySelectorAll('[role=dialog] button, dialog button')].find(b=>(b.getAttribute('aria-label')||b.textContent.trim())===${JSON.stringify(label)})`;

// the designs, saved in this browser (newest first in My designs, so the list is saved last to first)
const seed = await tab(`${APP}/designs`);
const ids = Object.fromEntries(await seed.ev(`(async()=>{const out=[];for(const d of ${readFileSync(process.env.DESIGNS, 'utf8')}){const r=await fetch('/api/designs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});const j=await r.json();out.push([j.name,j.id]);await new Promise(r=>setTimeout(r,60))}return out})()`));
await seed.close();

await shot(await tab(`${APP}/?cat=style`), 'style');


// a saved design opens after the address's own ?inspect would apply, so the Q is clicked in the glyph strip
let p = await tab(`${APP}/d/${ids['Ink Trap Display']}?cat=size`);
const q = await p.ev(`(()=>{const e=[...document.querySelectorAll('footer[aria-label=Glyphs] button')].find(b=>(b.getAttribute('aria-label')||b.title||'').startsWith('Inspect Q')); e.scrollIntoView({inline:'center'}); const r=e.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
await sleep(500); await p.click(q.x, q.y); await sleep(2000);
// the grid's switch is remembered by the browser: switch it on only if it's off
const on = await p.ev(`[...document.querySelectorAll('label')].find(e=>e.textContent.trim()==='Construction grid').querySelector('input').checked`);
if (!on) { await p.clickText('Construction grid', 'label'); await sleep(1200); }
// the pointer on the line of the circle at the Q's lower left (the one that rounds its corner), up and a little left
// of its middle (at 120°, clear of the pink line across it at 135°, which a pointer there takes instead), where a drag
// resizes it (not on the middle, which moves it: the user's ask, 2026-12-04, "원 중앙이 아니라
// 원 선 위에 드래그 할 수 있는 표시로"); the circles' lines and middles come in the same order
const rounds = await p.ev(`(()=>{const mids=[...document.querySelectorAll('.i-hit.mid')], rims=[...document.querySelectorAll('.i-hit.rim')];
  return mids.map((e,i)=>{const m=e.getBoundingClientRect(), r=rims[i].getBoundingClientRect(); return {x:m.x+m.width/2, y:m.y+m.height/2, rx:r.width/2, ry:r.height/2}})})()`);
const o = rounds.sort((a, b) => Math.hypot(a.x - 476, a.y - 507) - Math.hypot(b.x - 476, b.y - 507))[0];
await shot(p, 'points', { x: o.x - o.rx * 0.5, y: o.y - o.ry * Math.sqrt(3) / 2 });

// the same Q in Points with Only Q, the grid off so its points read, the tail's points picked
p = await tab(`${APP}/d/${ids['Ink Trap Display']}?cat=size`);
const q2 = await p.ev(`(()=>{const e=[...document.querySelectorAll('footer[aria-label=Glyphs] button')].find(b=>(b.getAttribute('aria-label')||b.title||'').startsWith('Inspect Q')); e.scrollIntoView({inline:'center'}); const r=e.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
await sleep(500); await p.click(q2.x, q2.y); await sleep(2000);
const gridOn = await p.ev(`[...document.querySelectorAll('label')].find(e=>e.textContent.trim()==='Construction grid').querySelector('input').checked`);
if (gridOn) { await p.clickText('Construction grid', 'label'); await sleep(1000); }
await p.clickText('Points', 'button'); await sleep(1200);
await p.clickText('Only Q', 'button'); await sleep(1200);
// a box dragged with Direct selection round the tail, below the baseline (from its top right, outside the Q, as a
// drag that starts on a fill moves it), and the pointer then on the point at the tail's foot
const pts = await p.ev(`[...document.querySelectorAll('.pen-pt')].map(e=>{const r=e.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}})`);
await p.clickSel('.pen-tools button[title^="Direct selection"]'); await sleep(400);
await p.drag(760, 490, 630, 570, 16); await sleep(600);
const tail = pts.filter(q => q.x > 630 && q.x < 760 && q.y > 490 && q.y < 570);
console.log('pen: points', pts.length, 'picked', await p.ev(`document.querySelectorAll('.pen-pt.on').length`), 'of', tail.length);
await shot(p, 'pen', tail.sort((a, b) => b.y - a.y || a.x - b.x).find(q => q.x > 700) || tail[0]);

p = await tab(`${APP}/d/${ids['Poster']}?text=${TEXT}&cat=effects`);
await size(p, 80);
await shot(p, 'effects');

await shot(await tab(`${APP}/designs`), 'library');

p = await tab(`${APP}/d/${ids['Vogue']}?text=${TEXT}&cat=weight`);
await size(p, 80);
await p.clickText('Export', 'button'); await sleep(2200);
for (const s of ['Light', 'Bold', 'Italic', 'Bold Italic']) { await p.ev(`${dialogButton(s)}.click()`); await sleep(300); }
await sleep(800);
// the pointer on Download 5 fonts, past its words at the right (the row's pencil arrow comes in at its foot, left of it)
const dl = await p.ev(`(()=>{const b=[...document.querySelectorAll('[role=dialog] button, dialog button')].find(b=>b.textContent.trim().startsWith('Download')); const r=b.getBoundingClientRect(); return {x:r.x+r.width*0.86,y:r.y+r.height*0.5}})()`);
await shot(p, 'export', dl);

// the editor at two of the usability test's widths, as it fits them now
await shot(await tab(`${APP}/d/${ids['Vogue']}?text=${TEXT}&cat=weight`, 1024, 700), 'laptop');
await shot(await tab(`${APP}/d/${ids['Vogue']}?text=${TEXT}&cat=weight`, 390, 844, true), 'phone');
process.exit(0);
