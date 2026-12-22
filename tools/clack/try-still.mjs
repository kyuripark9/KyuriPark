#!/usr/bin/env node
// The stills of Clack's Try it (site/src/components/bespoke/Wait.astro), taken from the playable itself
// with the dev server up and the system's Chrome; run it from site/, where playwright-core is:
//
//   BASE=http://localhost:4399 node ../tools/clack/try-still.mjs [try-wide | try-tall]
//
// 02 Cyanotype as it stands before a stroke, in the frame's shape, with the product's own marks hidden
// so nothing in it looks pressable. The pattern is drawn afresh on every load: a retake is a different picture.
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(path.join(process.cwd(), 'package.json'));
const { chromium } = require('playwright-core');
const sharp = require('sharp');
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../assets/images/clack');
const BASE = process.env.BASE ?? 'http://localhost:4321';
const SHAPES = [
  { name: 'try-wide', w: 960, h: 774, dpr: 2 }, // two columns of three at 1440: 1560 / 1258
  { name: 'try-tall', w: 390, h: 488, dpr: 3 }, // a phone: 4 / 5
];
const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const { name, w, h, dpr } of SHAPES.filter(({ name }) => !process.argv[2] || name === process.argv[2])) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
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
  await page.waitForTimeout(3500); // its dots start large and settle
  const info = await sharp(await page.screenshot())
    .jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toFile(path.join(OUT, `${name}.jpg`));
  console.log(name, `${info.width} x ${info.height}`, `${info.size} bytes`);
  await page.close();
}
await browser.close();
