/* Puts frames on the black stage and screenshots each (make.py runs this; README.md here).
   node render.mjs screen FRAMES_DIR OUT_DIR SCALE GLOW DEVICE [only]   (stage.html)
   node render.mjs print  SETUP      OUT_DIR SCALE [only]               (print.html, 180 frames)
   node render.mjs book   SETUP      OUT_DIR SCALE [only]               (book.html, the same)
   node render.mjs globe  SETUP      OUT_DIR SCALE [only]               (globe.html, its FRAMES: 720)
   node render.mjs phone  -          OUT_DIR SCALE [tablet]             (stage.html's phone, once: phone.py;
                                                                        or its iPad: tablet.py)
   SCALE 1 for the loop's frames (720 x 1000, a wide tile's 1440 x 1000; TypeLab's, 2), 2 for the still.
   [only]: a comma list of frame numbers. Frames out as JPEGs (quality 95); the still, a PNG. */
import { writeFileSync, readdirSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openTab } from '/Users/kaylapark/Documents/Career/Portfolio/Ai projects/TypeLab/tools/browser/cdp.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const [mode, src, out, scale, ...rest] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
// the still (make.py asks for it by its frame number): a PNG; the loop's frames, JPEGs, at either
// scale (TypeLab's loop is made at 2: its app's small type, blurred when a 720-wide loop is
// stretched over a tile, the user's ask, 2026-11-28)
const still = !!(mode === 'screen' ? rest[2] : rest[0]);
const shoot = async (p, n) => {
  const r = await p.send('Page.captureScreenshot', still ? { format: 'png' } : { format: 'jpeg', quality: 95 });
  writeFileSync(`${out}/${String(n).padStart(4, '0')}.${still ? 'png' : 'jpg'}`, Buffer.from(r.result.data, 'base64'));
};
const paint = (p) => p.ev(`new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`);

if (mode === 'screen') {
  const [glow, device, only] = rest;
  const ptrFile = resolve(src, 'ptr.json');
  const P = existsSync(ptrFile) ? JSON.parse(readFileSync(ptrFile, 'utf8')) : null;
  const ptrs = P && (Array.isArray(P) ? P : P.at), vw = (P && P.vw) || 960;
  let files = readdirSync(src).filter(f => /^\d{4}\.(png|jpg)$/.test(f)).sort();
  if (only) { const keep = new Set(only.split(',').map(Number)); files = files.filter(f => keep.has(+f.slice(0, 4))); }
  // at SCALE by the page's zoom, not the device's scale factor: Chrome draws a layer turned in 3D
  // (the iMac's screen leaning back, the MacBook's lid) at one pixel per CSS px whatever the
  // device's scale, then stretches it, so the app's type came out soft however sharp its capture
  // (TypeLab's page, 2026-12-11: its iMac beside the phone, "화질이 모바일 화면에 비해 너무
  // 떨어져"). Zoomed, the stage lays out SCALE times as large at 1x: the same picture, every
  // layer drawn at full size.
  const S = +scale;
  const p = await openTab({ width: 720 * S, height: 1000 * S });
  await p.send('Emulation.setDeviceMetricsOverride', { width: 720 * S, height: 1000 * S, deviceScaleFactor: 1, mobile: false });
  // ROOM=day: stage.html's day room, a bright studio (make.py's "room"); unset, the black room
  await p.go(`${pathToFileURL(resolve(HERE, 'stage.html')).href}?glow=${encodeURIComponent(glow)}&device=${device}&room=${encodeURIComponent(process.env.ROOM || '')}${process.env.STAGE_QUERY || ''}`, 800);
  await p.ev(`document.documentElement.style.zoom = ${S}; 1`);
  for (const f of files) {
    const n = +f.slice(0, 4);
    await p.ev(`show(${JSON.stringify(pathToFileURL(resolve(src, f)).href)}, ${ptrs ? JSON.stringify(ptrs[n]) : 'null'}, ${vw})`);
    await paint(p);
    await shoot(p, n);
  }
  await p.close();
} else if (mode === 'print' || mode === 'book' || mode === 'globe') {
  const [only] = rest;
  const W = src === 'editorial' || src === 'pattern' ? 1440 : 720;
  const p = await openTab({ width: W, height: 1000 });
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: 1000, deviceScaleFactor: +scale, mobile: false });
  // BOOK_PAGES: a folder of a book's pages, drawn from its PDF by make.py (book.html's ?pages=)
  const pages = process.env.BOOK_PAGES ? `&pages=${encodeURIComponent(pathToFileURL(process.env.BOOK_PAGES).href)}` : '';
  await p.go(`${pathToFileURL(resolve(HERE, `${mode}.html`)).href}?setup=${src}&room=${encodeURIComponent(process.env.ROOM || '')}${pages}`, 2500);
  const frames = (await p.ev('window.FRAMES')) || 180;  // a page may loop longer (globe.html)
  for (const n of only ? only.split(',').map(Number) : [...Array(frames).keys()]) {
    await p.ev(`at(${n / 30})`);
    await paint(p);
    await shoot(p, n);
  }
  await p.close();
} else if (mode === 'phone') {
  // the phone alone, once (phone.py lays a video into it): body.png, the phone with its screen
  // dark; mask.png, its screen's shape white on black, the island cut out of it; screen.json,
  // the screen's box in pixels at SCALE. (src is unused.) Or, given "tablet" after SCALE, the
  // iPad on its wider stage, 1600 x 1000 (tablet.py).
  const device = rest[0] === 'tablet' ? 'tablet' : 'phone', W = device === 'tablet' ? 1600 : 720;
  const p = await openTab({ width: W, height: 1000 });
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: 1000, deviceScaleFactor: +scale, mobile: false });
  await p.go(`${pathToFileURL(resolve(HERE, 'stage.html')).href}?device=${device}${process.env.STAGE_QUERY || ''}`, 800);  // STAGE_QUERY: more of stage.html's options, "&tw=960&th=631"
  const box = await p.box('.display');
  writeFileSync(`${out}/screen.json`, JSON.stringify(Object.fromEntries(
    Object.entries(box).map(([k, v]) => [k, Math.round(v * scale)]))));
  for (const name of ['body', 'mask']) {
    if (name === 'mask') await p.ev(`document.getElementById('stage').classList.add('mask')`);
    await paint(p);
    const r = await p.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`${out}/${name}.png`, Buffer.from(r.result.data, 'base64'));
  }
  await p.close();
} else {
  console.error('node render.mjs screen|print|book|globe|phone ...'); process.exit(1);
}
process.exit(0);
