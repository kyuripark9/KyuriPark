/* TypeLab's page, its seven plain screens (2026-12-01, the user's ask: the figures read as AI-made, so the page
   shows TypeLab's own screens instead, as they are, no marks, pins or drawn lines). Each is the whole window at
   1280 x 800, twice the pixels (2560 x 1600), the app's scrollbars hidden and the pointer out of the way:

     screen-style    the Style page, Start with a style
     screen-reshape  a new Didone design on Make strokes thicker, the sample text at 80 px
     screen-points   Ink Trap Display's Q (the user's own design) with its construction grid
     screen-pen      the same Q in Points mode with Only Q on, its 45 points (the grid off)
     screen-effects  Poster (Wood Type) with the Halftone fill, the sample text at 80 px
     screen-library  My designs with twelve saved fonts
     screen-export   Vogue's Export window, five styles picked

   The designs come from the LinkedIn kit's list (ad/linkedin/source/designs.mts: four of the user's own fonts from
   TypeLab's opening card, eight looks from its cards), saved into a test server of TypeLab's own with a database of
   its own, never typelab.ink's. Writes PNGs to the folder given, turned into the page's JPEGs with sips:

     cd ~/Documents/Portfolio/"Ai projects/TypeLab"
     S=$(mktemp -d); ln -s "$PWD/data/free-fonts" $S/free-fonts
     PORT=5287 DB_PATH=$S/shots.db sh tools/node.sh npx tsx server/index.ts &        # the test server
     sh tools/node.sh npx tsx ad/linkedin/source/designs.mts $S/designs.json
     CDP_PORT=9388 sh tools/browser/chrome.sh
     CDP_PORT=9388 APP=http://127.0.0.1:5287 DESIGNS=$S/designs.json \
       .tools/node/bin/node "<portfolio>/tools/typelab-figures/screens.mjs" $S/raw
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

async function tab(url) {
  const p = await openTab({ width: W, height: H });
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: false });
  await p.go(url, 6000);
  return p;
}
async function shot(p, name) {
  await p.ev(NOBAR);
  await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: W - 2, y: H / 2 });
  await sleep(1000);
  await p.send('Page.bringToFront');
  const r = await p.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.result.data, 'base64'));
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

let p = await tab(`${APP}/?style=didone&text=${TEXT}&cat=weight`);
await size(p, 80);
await shot(p, 'reshape');

// a saved design opens after the address's own ?inspect would apply, so the Q is clicked in the glyph strip
p = await tab(`${APP}/d/${ids['Ink Trap Display']}?cat=size`);
const q = await p.ev(`(()=>{const e=[...document.querySelectorAll('footer[aria-label=Glyphs] button')].find(b=>(b.getAttribute('aria-label')||b.title||'').startsWith('Inspect Q')); e.scrollIntoView({inline:'center'}); const r=e.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
await sleep(500); await p.click(q.x, q.y); await sleep(2000);
// the grid's switch is remembered by the browser: switch it on only if it's off
const on = await p.ev(`[...document.querySelectorAll('label')].find(e=>e.textContent.trim()==='Construction grid').querySelector('input').checked`);
if (!on) { await p.clickText('Construction grid', 'label'); await sleep(1200); }
await shot(p, 'points');

// the same Q in Points with Only Q, the grid off so its points read, one point picked (its X and Y show)
p = await tab(`${APP}/d/${ids['Ink Trap Display']}?cat=size`);
const q2 = await p.ev(`(()=>{const e=[...document.querySelectorAll('footer[aria-label=Glyphs] button')].find(b=>(b.getAttribute('aria-label')||b.title||'').startsWith('Inspect Q')); e.scrollIntoView({inline:'center'}); const r=e.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
await sleep(500); await p.click(q2.x, q2.y); await sleep(2000);
const gridOn = await p.ev(`[...document.querySelectorAll('label')].find(e=>e.textContent.trim()==='Construction grid').querySelector('input').checked`);
if (gridOn) { await p.clickText('Construction grid', 'label'); await sleep(1000); }
await p.clickText('Points', 'button'); await sleep(1200);
await p.clickText('Only Q', 'button'); await sleep(1200);
const pts = await p.ev(`[...document.querySelectorAll('.pen-pt')].map(e=>{const r=e.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}})`);
console.log('pen: points', pts.length);
if (process.env.PICK_POINT !== 'none' && pts.length) {
  const at = pts[Number(process.env.PICK_POINT || 0)] || pts[0];
  await p.click(at.x, at.y); await sleep(800);
}
await shot(p, 'pen');

p = await tab(`${APP}/d/${ids['Poster']}?text=${TEXT}&cat=effects`);
await size(p, 80);
await shot(p, 'effects');

await shot(await tab(`${APP}/designs`), 'library');

p = await tab(`${APP}/d/${ids['Vogue']}?text=${TEXT}&cat=weight`);
await size(p, 80);
await p.clickText('Export', 'button'); await sleep(2200);
for (const s of ['Light', 'Bold', 'Italic', 'Bold Italic']) { await p.ev(`${dialogButton(s)}.click()`); await sleep(300); }
await sleep(800);
await shot(p, 'export');
process.exit(0);
