/* TypeLab's page video (assets/images/typelab/demo.mp4): the LinkedIn one-minute cut of the demo recording
   (~/Documents/Portfolio/Ai projects/TypeLab/ad/linkedin/source/video/video.mjs, whose steps, captions and end card
   this copies), opening on TypeLab's own opening title card as the site plays it on a first visit (the recording's
   first seconds: the name scrambling through the fonts, drawn from its points, "Experiment with type."), in place
   of the LinkedIn hook (a still of the install window under "I designed this font in my browser."): the user's ask,
   2026-11-29. Since 2026-12-12 it opens on step 1 instead (OPENING, below: the user's go-ahead to a review of the
   page that found the sheet arriving on two seconds of bare paper, then the title card saying the page's own title
   again), and is encoded lighter (BITRATE: 32 MB at 10 Mbps, all of it fetched as the page opened). The LinkedIn
   video itself is left as it is. Also writes its first frame, demo-start.jpg, the poster the page shows until it
   autoplays.

   Needs TypeLab's headless Chrome on CDP_PORT (it draws the captions) and the Swift compiler (its reel.swift encodes).
     cd ~/Documents/Portfolio/Ai\ projects/TypeLab && CDP_PORT=9371 tools/browser/chrome.sh
     CDP_PORT=9371 ~/Documents/Portfolio/Ai\ projects/TypeLab/tools/node.sh tools/typelab-figures/video.mjs [--stills]
   (the second from this repository's root; --stills also writes a picture from the middle of each step to look at,
   into the work folder it prints) */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const TYPELAB = resolve(homedir(), 'Documents/Portfolio/Ai projects/TypeLab');
const { openTab, sleep } = await import(pathToFileURL(resolve(TYPELAB, 'tools/browser/cdp.mjs')).href);
const DEMO = resolve(TYPELAB, 'ad/Amibes-Display-demo.mp4');
const REEL = resolve(TYPELAB, 'ad/linkedin/source/video/reel.swift');
const OUT = resolve(HERE, '../../assets/images/typelab/demo.mp4');
const WORK = mkdtempSync(resolve(tmpdir(), 'typelab-video-'));
const STILLS = process.argv.includes('--stills');

const FPS = 30, W = 1920, H = 1080;
const FADE = 8;                      // frames: a caption in and out, and a cut between two stretches of the demo
const OPENING = false;               // the title card first (2026-11-29 to 12-12): true brings it back
const BITRATE = 2_500_000;           // its average, bits a second (10 Mbps until 2026-12-12)
const KEYFRAME = 6;                  // seconds between whole frames (2 until 2026-12-12)

/* ---------- the steps ----------
   takes: stretches of the demo, from/to in seconds, played `speed` times as fast, held still `hold` seconds at the
   end; one that starts where the last ended runs on without a cut.
   at: where the caption sits, its left edge and its foot (the editor's canvas has room at its lower left).
   bare: no caption. */
const AT = [322, 936];
const scenes = [
  // the opening title card, as recorded, at its own pace: a moment of bare paper, the first T at 0.93 s, the wordmark
  // standing from 3.4 s, cut at the last frame of its fade (4.9 s), before the app and its welcome come up under it;
  // then the rest of its fade onto the bare paper it began on, so no ghost of it lies over the editor coming in
  { id: 'opening', bare: true,
    takes: [{ from: 0.7, to: 4.9 }, { from: 0.7, to: 0.7, hold: 0.3 }] },
  { id: 'style', step: 1, caption: 'Pick a style, type a word',
    takes: [{ from: 69.0, to: 71.4, speed: 1.2 }, { from: 71.4, to: 77.7, speed: 2.5 }] },
  { id: 'sliders', step: 2, caption: 'Shape it with sliders',
    takes: [{ from: 77.7, to: 109.8, speed: 3 }] },
  { id: 'grid', step: 3, caption: 'Refine one letter on its grid',
    takes: [{ from: 109.8, to: 124.6, speed: 2.4 }] },
  { id: 'points', step: 4, caption: 'Redraw any point',
    takes: [{ from: 124.6, to: 138.6, speed: 2.5 }] },
  { id: 'effects', step: 5, caption: 'Try effects',
    takes: [{ from: 138.6, to: 151.0, speed: 2.4 }] },
  { id: 'save', step: 6, caption: 'Save it to your library', at: [322, 840],
    takes: [{ from: 151.0, to: 160.8, speed: 2 }] },
  { id: 'export', step: 7, caption: 'Export a real font family', at: [346, 1012],
    takes: [{ from: 163.4, to: 172.0, speed: 2 }] },
  { id: 'install', step: 8, caption: 'Install it, use it anywhere',
    takes: [{ from: 172.0, to: 186.5, speed: 4.5 }, { from: 186.5, to: 199.4, speed: 3 }, { from: 199.4, to: 207.0, speed: 2, hold: 0.6 }] },
  { id: 'end', end: true, takes: [{ hold: 3.2 }] },
].filter(s => OPENING || s.id !== 'opening');

/* ---------- the captions, drawn by Chrome on a clear background (the LinkedIn cut's, as they are) ---------- */
const lineup = readFileSync(resolve(TYPELAB, 'client/fonts/Lineup.otf')).toString('base64');
const CSS = `
@font-face { font-family: "TypeLab Lineup"; src: url(data:font/otf;base64,${lineup}) format("opentype"); }
:root { --paper: #fef5ec; --ink: #201f1d; --ink-2: #46423d; --marker: #f7f780;
  --ui: "Manrope", system-ui, sans-serif; --mono: "Geist Mono", ui-monospace, monospace; --logo: "TypeLab Lineup", Georgia, serif; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: transparent; -webkit-font-smoothing: antialiased; }
.f { width: ${W}px; height: ${H}px; position: relative; display: none; }
.f.on { display: block; }
.pill { position: absolute; display: flex; align-items: center; gap: 18px; padding: 12px 32px 12px 12px; border-radius: 99px;
  background: var(--ink); color: #fff; font: 700 38px/1 var(--ui); letter-spacing: -.015em; white-space: nowrap;
  box-shadow: 0 0 0 2px rgba(254,245,236,.9), 0 12px 30px -10px rgba(0,0,0,.45); }
.pill b { width: 52px; height: 52px; border-radius: 50%; background: var(--marker); color: var(--ink); font: 700 30px/52px var(--ui); text-align: center; }
.end { background: var(--paper); display: none; flex-direction: column; align-items: center; justify-content: center; gap: 44px; }
.end.on { display: flex; }
.end .mark { font: 400 150px/1 var(--logo); letter-spacing: .04em; color: var(--ink); }
.end .url { font: 700 48px/1 var(--ui); letter-spacing: -.01em; color: var(--ink); background: var(--marker); padding: 22px 40px; border-radius: 99px; box-shadow: inset 0 0 0 2px var(--ink); }
.end .free { font: 500 34px/1 var(--ui); color: var(--ink-2); }
`;
const pos = s => { const [x, y] = s.at ?? AT; return `left:${x}px;bottom:${H - y}px`; };
const page = s => s.end
  ? `<div class="f end" id="${s.id}"><div class="mark">TYPELAB</div><div class="url">typelab.ink</div><div class="free">Free to try</div></div>`
  : `<div class="f" id="${s.id}"><div class="pill" style="${pos(s)}"><b>${s.step}</b>${s.caption}</div></div>`;
const captioned = scenes.filter(s => !s.bare);
writeFileSync(resolve(WORK, 'captions.html'), `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;700&family=Geist+Mono:wght@500&display=block">
<style>${CSS}</style>${captioned.map(page).join('\n')}`);

const tab = await openTab({ width: W, height: H });
await tab.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
await tab.go(pathToFileURL(resolve(WORK, 'captions.html')).href, 1500);
await tab.ev('document.fonts.ready.then(() => 1)');
console.log(await tab.ev(`['Manrope','TypeLab Lineup'].map(f => f + ': ' + document.fonts.check('500 20px "' + f + '"')).join(', ')`));
for (const s of captioned) {
  await tab.ev(`document.querySelectorAll('.f').forEach(f => f.classList.toggle('on', f.id === ${JSON.stringify(s.id)}))`);
  await sleep(150);
  const r = await tab.send('Page.captureScreenshot', { format: 'png' });
  s.png = resolve(WORK, `cap-${s.id}.png`);
  writeFileSync(s.png, Buffer.from(r.result.data, 'base64'));
}
await tab.close();

/* ---------- the timeline: the demo's frame, its caption over it ---------- */
const frames = [];
let lastVideo = null, lastCap = null, lastTo = null;
scenes.forEach((s, k) => {
  s.start = frames.length;
  s.takes.forEach((take, ti) => {
    const speed = take.speed ?? 1;
    const n = s.end ? 0 : Math.round((take.to - take.from) / speed * FPS), all = n + Math.round((take.hold ?? 0) * FPS);
    const cut = lastVideo && !s.end && Math.abs(take.from - lastTo) > 0.05;   // a jump in the demo: cross-fade it
    for (let i = 0; i < all; i++) {
      // a caption coming in, over the one before it, if any (one on the very first frame is there from the start)
      const fresh = k > 0 && ti === 0 && i < FADE ? (i + 1) / (FADE + 1) : 1;
      const a = cut && i < FADE ? (i + 1) / (FADE + 1) : 1;
      const layers = [];
      if (s.end) {
        if (fresh < 1) layers.push(lastVideo, { src: s.png, a: fresh });
        else layers.push({ src: s.png });
      } else {
        const video = { t: take.from + Math.min(i, n) * speed / FPS };
        if (a < 1) layers.push(lastVideo, { ...video, a }); else layers.push(video);
        if (fresh < 1 && lastCap) layers.push({ ...lastCap, a: 1 - fresh });
        if (s.png) layers.push({ src: s.png, a: fresh });
        if (i === all - 1) lastVideo = video;
      }
      frames.push(layers);
    }
    lastTo = take.to ?? lastTo;
  });
  lastCap = s.png ? { src: s.png } : null;
});
const total = frames.length;

// its first frame, the page's poster for it (it autoplays from there, so nothing jumps as it starts)
const stills = [[0, resolve(WORK, 'start.png')]];
if (STILLS) scenes.forEach((s, k) => {
  const next = scenes[k + 1]?.start ?? total;
  stills.push([Math.round((s.start + next) / 2), resolve(WORK, `still-${s.id}.png`)]);
});
writeFileSync(resolve(WORK, 'edl.json'), JSON.stringify({ w: W, h: H, fps: FPS, out: OUT, bitrate: BITRATE, video: DEMO, frames, stills }));
console.log(`${total} frames, ${(total / FPS).toFixed(1)} s`);

/* ---------- encode ----------
   reel.swift as it is, but for one line: its MP4's index (moov) written at the front, not after the frames, so a
   browser can start playing it from the first bytes it gets instead of fetching the file's end first */
const reel = readFileSync(REEL, 'utf8');
if (!reel.includes('writer.add(input)')) throw new Error("reel.swift changed: no 'writer.add(input)' to put the index first before");
// and (since 2026-12-12) a whole frame every KEYFRAME seconds, not every 2: the editor holds still most of the time,
// so a whole frame every 2 seconds was much of the file
if (!reel.includes('AVVideoMaxKeyFrameIntervalKey: edl.fps * 2')) throw new Error("reel.swift changed: no 'AVVideoMaxKeyFrameIntervalKey: edl.fps * 2' to lengthen");
writeFileSync(resolve(WORK, 'reel.swift'), reel.replace('writer.add(input)', 'writer.shouldOptimizeForNetworkUse = true\nwriter.add(input)')
  .replace('AVVideoMaxKeyFrameIntervalKey: edl.fps * 2', `AVVideoMaxKeyFrameIntervalKey: edl.fps * ${KEYFRAME}`));
const bin = resolve(WORK, 'reel');
execFileSync('swiftc', ['-O', resolve(WORK, 'reel.swift'), '-o', bin], { stdio: 'inherit' });
execFileSync(bin, [resolve(WORK, 'edl.json')], { stdio: 'inherit' });
const START = resolve(HERE, '../../assets/images/typelab/demo-start.jpg');
execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '85', resolve(WORK, 'start.png'), '--out', START], { stdio: 'ignore' });
console.log(OUT, (statSync(OUT).size / 1e6).toFixed(1) + ' MB', '\n' + START, '\nwork folder:', WORK);
process.exit(0);
