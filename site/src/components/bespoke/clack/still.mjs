#!/usr/bin/env node
// Retakes the card's two stills from the playable itself (dev server up, system Chrome):
//
//   node src/components/bespoke/clack/still.mjs            both
//   node src/components/bespoke/clack/still.mjs still-tall   one of them
//
// Each is 02 Cyanotype as it stands before a stroke, in the card's shape, with the product's own
// marks hidden (logo, tally, arrows, cursor): they come in with the live playable, so the still
// shows nothing that looks pressable. The pattern is drawn afresh on every load, so a retake is
// a different picture.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE ?? 'http://localhost:4321';
const SHAPES = [
  { name: 'still-wide', w: 896, h: 504, dpr: 2 }, // from 640 px: 16 : 9, the frame's size at 1440
  { name: 'still-tall', w: 358, h: 448, dpr: 3 }, // a phone: 4 : 5
];

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const only = process.argv[2];
for (const shape of SHAPES.filter((shape) => !only || shape.name === only)) {
  const context = await browser.newContext({
    viewport: { width: shape.w, height: shape.h },
    deviceScaleFactor: shape.dpr,
  });
  const page = await context.newPage();
  // any page of the same origin will do to hold the frame: in a frame, ?agent=panel is the side panel's Clack
  await page.goto(`${BASE}/prototypes/clack/fonts/OFL.txt`);
  await page.evaluate(() => {
    document.documentElement.style.cssText = 'margin:0;height:100%;overflow:hidden';
    document.body.style.cssText = 'margin:0;height:100%';
    document.body.innerHTML =
      '<iframe id="f" src="/prototypes/clack/index.html?agent=panel" style="display:block;border:0;width:100%;height:100%"></iframe>';
  });
  await page.waitForFunction(() => document.getElementById('f').contentWindow.__clack);
  const inner = page.frames().find((frame) => /clack\/index\.html/.test(frame.url()));
  await inner.evaluate(() => {
    window.__clack.set({ sound: 'cyano' });
    const style = document.createElement('style');
    style.textContent = '.app, #fx, .cursor, .haze { visibility: hidden !important; }';
    document.head.appendChild(style);
  });
  await page.waitForTimeout(1500);
  const shot = await page.screenshot();
  const file = path.join(here, `${shape.name}.jpg`);
  const info = await sharp(shot).jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile(file);
  console.log(file, `${info.width} × ${info.height}`, `${info.size} bytes`);
  await context.close();
}
await browser.close();
