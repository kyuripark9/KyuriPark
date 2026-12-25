// The stills that Light Life's day stands on until its lamp and app have loaded (2026-12-24, the user: no black
// frames on the way to it): the two prototypes as scripts/bespoke/day.ts shows them at START, 8:00 AM.
//   node tools/light-life/day_stills.mjs      (from site/, with the dev server on 4322)
// Makes assets/images/light-life/day-lamp.webp and day-app.webp, and prints the lamp's sky for light-life.css.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const need = createRequire(new URL('../../site/', import.meta.url));
const { chromium } = need('playwright-core');
const sharp = need('sharp');
const OUT = fileURLToPath(new URL('../../assets/images/light-life/', import.meta.url));
const b = await chromium.launch({ channel: 'chrome' });
const URL_ = 'http://localhost:4322/work/light-life/';
// Each frame at the size where the lamp or the phone is at its largest, in a window of its own (one made larger
// on the way leaves the page's earlier picture in the shot).
const shot = async ([i, name, w, h]) => {
  const p = await b.newPage({ viewport: { width: w + 80, height: h + 200 }, deviceScaleFactor: 2 });
  p.setDefaultTimeout(8000);
  // Before the forecast, as the two are when they take the still's place: it changes the sky behind the lamp.
  await p.route((url) => url.hostname !== 'localhost', (route) => route.abort());
  await p.goto(URL_, { waitUntil: 'load' });
  await p.evaluate(([i, w, h]) => {
    document.querySelector('.day-play').click(); // held, at 8:00
    document.querySelector('.ll-pair').style.cssText = 'display:block;height:auto';
    document.querySelectorAll('.ll-live').forEach((e, k) => (e.style.cssText = `width:${w}px;height:${h}px;${k === i ? '' : 'position:absolute;left:-9999px'}`));
    document.querySelectorAll('header, .day').forEach((e) => (e.style.visibility = 'hidden'));
    document.querySelectorAll('.ll-live')[i].scrollIntoView();
  }, [i, w, h]);
  await p.waitForSelector('.ll-live.is-live');
  await p.waitForTimeout(1500);
  if ((await p.textContent('[data-day-time]')) !== '8:00 AM') throw new Error('the day has moved on');
  if (!i) console.log(await p.evaluate(() => { const s = getComputedStyle(document.querySelector('.ll-live iframe').contentDocument.getElementById('scene')); return [s.getPropertyValue('--sky-top'), s.getPropertyValue('--sky-low')]; }));
  return [name, await p.locator('.ll-live').nth(i).screenshot()];
};
// Written at the end: a new picture makes the dev server load the page again.
const shots = await Promise.all([[0, 'day-lamp', 1876, 1172], [1, 'day-app', 760, 1018]].map(shot));
await b.close();
for (const [name, png] of shots) {
  // The shot's edge rows can hold a line of the page beside the frame: the rows inside it, drawn out over them.
  const { width, height } = await sharp(png).metadata();
  const inner = await sharp(png).extract({ left: 4, top: 4, width: width - 8, height: height - 8 }).toBuffer();
  await sharp(inner).extend({ top: 4, bottom: 4, left: 4, right: 4, extendWith: 'copy' }).webp({ quality: 92 }).toFile(`${OUT}${name}.webp`);
}
