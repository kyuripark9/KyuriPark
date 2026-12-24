// The checkout's screen drawn as a picture: node screen.mjs folder
import { createRequire } from 'node:module';
const { chromium } = createRequire(new URL('../../site/', import.meta.url))('playwright-core');
const b = await chromium.launch({ channel: 'chrome', headless: true });
const p = await b.newPage({ viewport: { width: 1940, height: 1388 } });
await p.goto(new URL('screen.html', import.meta.url).href);
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: `${process.argv[2]}/ui.png` });
await b.close();
