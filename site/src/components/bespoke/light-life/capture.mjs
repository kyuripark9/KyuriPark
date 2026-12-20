#!/usr/bin/env node
// The stills for Light Life's piece (../LightLife.astro), taken from the prototype itself.
//
//   node src/components/bespoke/light-life/capture.mjs [--date 2026-12-20] [--check]
//
// Needs the dev server (http://localhost:4321) and the system's Google Chrome. Nothing else:
// playwright-core and sharp are the site's own.
//
// What it does: opens the prototype's two pages, the lamp and the app, side by side as frames of
// one page, exactly as the piece does once the visitor loads them; drives the app with the
// piece's own driver (src/scripts/bespoke/light-life/live.ts, imported from the dev server); and
// photographs both frames at each time in the list below. The frames are 440 x 550 CSS px at
// twice the pixels: the shape (4 : 5) the piece gives its frames, where both pages size what
// they draw from the frame's height alone, so a still fits the live page at any size.
//
// The day it takes is pinned, so the stills can be made again and come out the same:
//   where     Chicago (the prototype's own first guess, and the time zone set here)
//   when      --date, by default the 20th of December 2026, when the piece was built
//   weather   none: the forecast is blocked, which the app takes as a clear sky
// A visitor's own prototype reads their own city, date and forecast, so its sky can differ from
// these. Take them again when the season has turned, if the difference at dusk matters.
//
// Written to ./stills: lamp-0720-l.avif and -s.avif (880 and 480 wide), the same for the app, a
// JPEG of each frame at the opening time for a browser without AVIF, and day.json (each frame's
// times, the opening time, the sun's rise and set that day, in minutes after midnight).
//
// The times. The app's are every quarter of an hour: its numbers and its playhead cannot be
// blended (two stills of them are two numbers on top of each other), so the sun comes to rest on
// the quarter hours and the app's still there is one still, whole. The lamp has no words on it
// and blends well, so it has only the times it needs: see below.
// --check takes nothing: it prints, for each pair of the lamp's neighbouring times, how far a
// blend of their two stills is from the live lamp half way between them (the mean, 0 to 255).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import sharp from 'sharp';

const BASE = 'http://localhost:4321';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'stills');
const W = 440;
const H = 550;
const FIRST = 360;
const LAST = 1380;
const START = 720; // the piece opens at noon

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i < 0 ? undefined : args[i + 1];
};
const date = flag('--date') ?? '2026-12-20';
const check = args.includes('--check');

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({
  viewport: { width: W * 2, height: H },
  deviceScaleFactor: 2,
  timezoneId: 'America/Chicago',
});
// The pinned day: every clock in the page says noon of it, in Chicago, and runs on from there.
const noon = Date.parse(`${date}T18:00:00Z`);
await context.addInitScript((at) => {
  const Real = Date;
  const off = at - Real.now();
  // eslint-disable-next-line no-global-assign
  Date = class extends Real {
    constructor(...rest) {
      if (rest.length) super(...rest);
      else super(Real.now() + off);
    }
    static now() {
      return Real.now() + off;
    }
  };
}, noon);
await context.route(/open-meteo\.com/, (route) => route.abort());
const page = await context.newPage();
page.on('pageerror', (error) => console.error('[page]', error.message));
await page.route(`${BASE}/__light-life-capture`, (route) =>
  route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><title>capture</title><body style="margin:0;background:#000">
<iframe id="lamp" src="/prototypes/light-life/lamp.html" style="position:absolute;left:0;top:0;width:${W}px;height:${H}px;border:0"></iframe>
<iframe id="app" src="/prototypes/light-life/index.html?stage" style="position:absolute;left:${W}px;top:0;width:${W}px;height:${H}px;border:0"></iframe>`,
  }),
);
await page.goto(`${BASE}/__light-life-capture`, { waitUntil: 'load' });
await page.waitForTimeout(2500); // the app has lit up, the lamp has come out of its black

const sun = await page.evaluate(async () => {
  const { drive } = await import('/src/scripts/bespoke/light-life/live.ts');
  const app = document.getElementById('app');
  window.driven = drive(app);
  const sky = app.contentWindow.Sky;
  return sky.sun(sky.CHICAGO);
});
if (sun.polar) throw new Error('No sunrise in Chicago? Check --date.');
const rise = Math.round(sun.rise);
const set = Math.round(sun.set);

// The lamp's times, to begin with: where the app's sky turns (its stops round sunrise and
// sunset), where its lights are at a scene (the middle of each part of a 7:00 to 23:00 day), and
// the gaps between cut to two hours or less. Between any two of them the sky is a straight blend
// and the lights nearly so. More are added below where a blend is not near enough.
const mid = (rise + set) / 2;
const marks = [
  FIRST, LAST, START,
  rise - 75, rise - 35, rise, Math.min(rise + 45, mid), Math.min(rise + 120, mid),
  Math.max(set - 120, mid), Math.max(set - 50, mid), set, set + 30, set + 75,
  390, 420, 510, 810, 1110, 1320,
].map(Math.round).filter((t) => t >= FIRST && t <= LAST);
let times = [...new Set(marks)].sort((a, b) => a - b);
// Two marks a few minutes apart are one.
times = times.filter((t, i) => i === 0 || t === LAST || t === START || t - times[i - 1] >= 12);
for (let i = times.length - 1; i > 0; i -= 1) {
  const gap = times[i] - times[i - 1];
  const cuts = Math.ceil(gap / 120);
  for (let k = cuts - 1; k > 0; k -= 1) times.splice(i, 0, Math.round(times[i - 1] + (gap * k) / cuts));
}
const quarters = Array.from({ length: (LAST - FIRST) / 15 + 1 }, (_, i) => FIRST + i * 15);

const clip = { lamp: { x: 0, y: 0, width: W, height: H }, app: { x: W, y: 0, width: W, height: H } };
const name = (t) => String(t).padStart(4, '0');
const hm = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
async function shoot(t) {
  const ok = await page.evaluate((at) => {
    window.driven.show(at);
    return window.driven.agrees();
  }, t);
  if (!ok) throw new Error(`The app does not show ${hm(t)}.`);
  await page.waitForTimeout(160);
  return {
    lamp: await page.screenshot({ clip: clip.lamp }),
    app: await page.screenshot({ clip: clip.app }),
  };
}

// How far a blend of the lamp's stills at a and b is from the live lamp half way between them:
// the mean difference over the frame, 0 to 255.
const raw = (png) => sharp(png).removeAlpha().raw().toBuffer();
const taken = new Map();
const take = async (t) => taken.get(t) ?? taken.set(t, await shoot(t)).get(t);
async function off(a, b) {
  // One after the other: there is one page, and it shows one time.
  const pa = await raw((await take(a)).lamp);
  const pb = await raw((await take(b)).lamp);
  const pm = await raw((await shoot((a + b) / 2)).lamp);
  let sum = 0;
  for (let k = 0; k < pm.length; k += 1) sum += Math.abs((pa[k] + pb[k]) / 2 - pm[k]);
  return sum / pm.length;
}

// Where the lamp's own light is low it does not fade, it grows from the middle of its glass, and
// a blend of two stills far apart shows a faint whole disc instead. So a gap whose blend is too
// far from the live lamp is cut in two, until every gap is near enough or ten minutes long.
const NEAR = 1.8;
for (let i = 0; i < times.length - 1; ) {
  const [a, b] = [times[i], times[i + 1]];
  const d = await off(a, b);
  if (check) console.log(`${hm(a)} to ${hm(b)}: ${d.toFixed(2)}`);
  if (d > NEAR && b - a > 10) times.splice(i + 1, 0, Math.round((a + b) / 2));
  else i += 1;
}
if (check) {
  console.log(`${times.length} times: ${times.map(hm).join(' ')}`);
  await browser.close();
  process.exit(0);
}

// Into a folder beside the old one, which is replaced only when every still is written: the
// page reads ./stills as it stands, also while this runs.
const NEW = `${OUT}.new`;
fs.rmSync(NEW, { recursive: true, force: true });
fs.mkdirSync(NEW, { recursive: true });
const sets = { lamp: times, app: quarters };
const bytes = { lamp: { s: 0, l: 0 }, app: { s: 0, l: 0 } };
// The lamp is light and soft edges; the app is small type on a light screen, which keeps its
// edges at a lower quality.
const quality = { lamp: 58, app: 50 };
for (const which of ['lamp', 'app']) {
  for (const t of sets[which]) {
    const png = (await take(t))[which];
    const base = path.join(NEW, `${which}-${name(t)}`);
    const avif = { quality: quality[which], effort: 7, chromaSubsampling: '4:4:4' };
    const large = await sharp(png).avif(avif).toBuffer();
    const small = await sharp(png).resize(480, 600).avif(avif).toBuffer();
    fs.writeFileSync(`${base}-l.avif`, large);
    fs.writeFileSync(`${base}-s.avif`, small);
    bytes[which].l += large.length;
    bytes[which].s += small.length;
    if (t === START) await sharp(png).jpeg({ quality: 82, mozjpeg: true }).toFile(`${base}.jpg`);
  }
  const kb = (n) => `${(n / 1024).toFixed(0)} KB`;
  console.log(`${which}: ${sets[which].length} times, ${kb(bytes[which].l)} large, ${kb(bytes[which].s)} small`);
}
fs.writeFileSync(
  path.join(NEW, 'day.json'),
  `${JSON.stringify({ date, city: 'Chicago', rise, set, start: START, lamp: times, app: quarters })}\n`,
);
fs.rmSync(OUT, { recursive: true, force: true });
fs.renameSync(NEW, OUT);
console.log(`Sunrise ${hm(rise)}, sunset ${hm(set)} in Chicago on ${date}.`);
await browser.close();
