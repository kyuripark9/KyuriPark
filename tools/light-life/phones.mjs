// Light Life's phones as vectors (2026-12-24, the user: "폰화면 화질을 백터로 밝게 보이게 해줘"): each screen
// (screens/*.html) printed by Chrome, 390 x 844, its ground lighter than the app's cream and what can be tapped
// a light gray on it. The ground and the lamp's soft colors are left out (Chrome prints them as bitmaps): draws them, and the phone.
//   node phones.mjs DIR && python phones.py DIR
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(path.join(here, '../../site/package.json'))('playwright-core');
const out = process.argv[2];
const browser = await chromium.launch({ channel: 'chrome' });
await Promise.all(['make', 'health', 'routine'].map(async (name) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(pathToFileURL(path.join(here, 'screens', `${name}.html`)).href);
  await page.addStyleTag({ content: ':root { --bg: #fefdfb; --soft: #efeee9; --ink-2: rgb(14 14 15 / 0.62); } @page { margin: 0; } html, body, .dial, .dial-glass, .base { background: none !important; }' });
  await page.emulateMedia({ media: 'screen' });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: path.join(out, `${name}.pdf`), width: '390px', height: '844px', printBackground: true, pageRanges: '1' });
}));
await browser.close();
