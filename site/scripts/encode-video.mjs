#!/usr/bin/env node
// Re-encodes every video the site uses into site/public/v/ and writes src/data/videos.json.
// Usage: node scripts/encode-video.mjs [extra paths relative to assets/images, e.g. clack/loop.mp4] [--force]
//        node scripts/encode-video.mjs --only typelab/stage.mp4 ...   just these, made again; every other film stays
// Resumable: an output newer than its source is skipped. Needs ffmpeg and ffprobe on the PATH.
// A file's name carries a hash of its content (stage.3fa9c1d2.mp4): /v/* is cached for a year as
// immutable (netlify.toml), so a changed film must have a new address. videos.json holds the names;
// pages only ever read them from there. Files under public/v that no entry names are removed.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, statSync, renameSync, rmSync, openSync, readSync, closeSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = join(SITE, '..');
const SRC = join(REPO, 'assets/images');
const OUT = join(SITE, 'public/v');
const DATA = join(SITE, 'src/data/videos.json');
const MAX_SIDE = 1920, MAX_FPS = 30, CRF = 24, AV1_CRF = 36, AV1_PRESET = 7;
// The exceptions, each with its reason. crop is in fractions of the source: [width, height, x, y].
// After changing one, delete that file under public/v (an output newer than its source is skipped).
const SPECIAL = {
  // The heroes. A cover is as tall as the window, so on a 2x screen its film is shown larger than
  // 1920 px: these keep their source's own size, or near it.
  // The globe turns once in 24 s and is fine metal on black: a little smaller, for its weight.
  'nbcuniversal/stage.mp4': { maxSide: 1780, crf: 32 },
  'light-life/front.mp4': { maxSide: 2880, av1: { maxSide: 3200, crf: 34 } },
  'light-life/front-tall.mp4': { maxSide: 2532 },
  'light-life/two-lights.mp4': { maxSide: 2200, av1: { maxSide: 2200, crf: 34 } }, // the page's whole width; its wall would band in 8 bits
  'light-life/sky.mp4': { maxSide: 2880, av1: { maxSide: 3200, crf: 34 } },
  'typelab/dark-tile.mp4': { maxSide: 2160 },
  'typelab/dark-library.mp4': { av1: false }, // a dark room: its soft light would band
  'typelab/demo-short.mp4': { crf: 20 }, // small type
  'pieces/editorial-pattern-book.mp4': { crf: 21 }, // fine lines
  'clack/stage-page.mp4': { maxSide: 2160, crf: 25 },
  // Clack's laptops take two of the row's three columns: their small type is read at up to 2560 px.
  'clack/chat-laptop.mp4': { maxSide: 2800 }, // the page's whole width
  'clack/cell-panel.mp4': { maxSide: 2560, crf: 22 },
  'clack/cell-menubar.mp4': { maxSide: 2560, crf: 22 },
  'clack/cell-materials.mp4': { maxSide: 2560, crf: 27 },
  'pieces/editorial-book.mp4': { maxSide: 2880 },
  // The two films fill the window and are drawn in small dots, so 1920 px shows as softness on a
  // 2x screen. Their AV1 version is made from the source itself, at 2880 px and in 10 bits (the
  // fades to black and white band in 8): the opening is 0.9 MB against its source's 2.2 MB.
  // About's is sought into by the page, so its frames are kept in order (inOrder; half as heavy again
  // for the same picture): with frames out of order, Safari holds the whole page still for a second
  // the first time it needs the picture of a film it has sought in (to read its colors, or for the
  // page's transition). In order, the encoder's temporal filter leaves square blocks on whatever
  // moves fast (the magpies' wings), one frame in four: it is off (enable-tf=0), at the same weight.
  'opening/opening.mp4': { crf: 27, av1: { maxSide: 2880, crf: 43 } }, // metal: looks its source's equal at this, and it is the first thing to load
  'opening/opening-tall.mp4': { crf: 27, av1: { maxSide: 2250, crf: 41 } },
  // About's is only its story (since 2026-12-25): the greeting before it is Home's sentence, and the pop after
  // it the opening's. cut: the source's frames [first, the one after the last], at 24 a second.
  'about/film.mp4': { cut: [33, 311], crf: 27, av1: { maxSide: 2880, crf: 41, inOrder: true } },
  'about/film-tall.mp4': { cut: [33, 311], crf: 27, av1: { maxSide: 2250, crf: 40, inOrder: true } },
};
// Loops that stand still at first, and for how long (seconds, just short of their first movement): a
// visitor must see at once that a film is a film, so the still part is played last, not first. The
// loop itself is the same, and its first picture too, so its still image is as before.
const LEAD = {
  'light-life/front.mp4': 0.63, 'light-life/front-tall.mp4': 0.63,
  'light-life/stage.mp4': 0.63, 'light-life/stage-wide.mp4': 0.63,
  'typelab/dark-cover.mp4': 0.7, 'typelab/dark-cover-tall.mp4': 0.7,
  'typelab/stage.mp4': 0.77, 'typelab/dark-tile.mp4': 0.77, 'typelab/dark-library.mp4': 1.4,
  'typelab/demo-short.mp4': 0.53, 'typelab/tall-weights.mp4': 0.5,
  'typelab/stage-phone-circle.mp4': 0.6, 'typelab/stage-phone-points.mp4': 0.87,
  'pieces/editorial-1-still.mp4': 0.7, 'pieces/editorial-3-still.mp4': 2.45,
  'pieces/editorial-posters.mp4': 1.16, 'pieces/editorial-posters-wide.mp4': 2.4, 'pieces/editorial-book.mp4': 0.96,
  'pieces/editorial-pattern-book.mp4': 0.96, 'pieces/editorial-mock-proper.mp4': 1.56,
  'pieces/editorial-dots.mp4': 0.56, 'pieces/editorial-dots-cell.mp4': 0.56,
};
const args = process.argv.slice(2);
const only = args.includes('--only');
const force = only || args.includes('--force');
const extra = args.filter((a) => !a.startsWith('--')).map((a) => a.replace(/^.*assets\/images\//, ''));

// ---- 1. which videos, and which of them are players (keep audio) ----
const projects = JSON.parse(readFileSync(join(REPO, 'content/projects.json'), 'utf8'));
const archive = JSON.parse(readFileSync(join(REPO, 'content/archive.json'), 'utf8'));
/** path -> { loop: boolean, poster: string|null (named in the content) } */
const wanted = new Map();
const add = (path, { loop = true, poster = null } = {}) => {
  const old = wanted.get(path);
  // A file is a player if any use of it is a player; a named poster wins.
  wanted.set(path, { loop: (old?.loop ?? true) && loop, poster: poster ?? old?.poster ?? null });
};
for (const p of projects) {
  const dir = p.gallery ? 'pieces' : p.slug ?? p.page;
  const at = (f) => `${dir}/${f}`;
  const walk = (o, ctx) => {
    if (Array.isArray(o)) return o.forEach((v) => walk(v, ctx));
    if (o && typeof o === 'object') {
      const isPlayer = (o.type === 'video' && o.loop !== true && typeof o.src === 'string') ;
      for (const [k, v] of Object.entries(o)) {
        if (typeof v === 'string' && v.endsWith('.mp4')) {
          add(at(v), { loop: !(isPlayer && k === 'src'), poster: k === 'src' && o.poster ? at(o.poster) : null });
        } else walk(v, ctx);
      }
    }
  };
  walk(p, {});
}
for (const a of archive) {
  for (const f of [a.src, a.cell, ...(a.cycle ?? [])].filter(Boolean)) {
    const base = f.replace(/\.[a-z0-9]+$/i, '');
    for (const cand of [f, `${base}.mp4`]) if (cand.endsWith('.mp4') && existsSync(join(SRC, 'archive', cand))) add(`archive/${cand}`);
  }
}
// The films the pages name themselves (Opening.astro, about/Film.astro).
add('opening/opening.mp4');
add('opening/opening-tall.mp4');
add('about/film.mp4');
add('about/film-tall.mp4');
// The laptop's screen in Home's sentence, cut from clack/stage.mp4 by tools/home/words/screen.swift.
add('about/word-clack.mp4');
// TypeLab's page (bespoke/TypeLab.astro). Its demo is cut from demo.mp4 by tools/typelab-figures/demo-short.swift.
for (const f of ['stage-desktop', 'stage-phone-circle', 'tall-weights', 'stage-phone-points', 'dark-cover', 'dark-cover-tall', 'dark-library', 'demo-short']) add(`typelab/${f}.mp4`);
// Clack's page (bespoke/Clack.astro): its chat film on a laptop, and its two places.
for (const f of ['chat-laptop', 'use-menubar', 'use-panel']) add(`clack/${f}.mp4`);
// Light Life's cover (bespoke/LightLife.astro), made by tools/light-life/front.py.
// Its two lights, for you and for the room: two_lights.py, there.
for (const f of ['front', 'front-tall', 'two-lights']) add(`light-life/${f}.mp4`);
for (const e of extra) if (!only || !wanted.has(e)) add(e);

// ---- 2. helpers ----
const probe = (file) => {
  const j = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file], { encoding: 'utf8' }));
  const v = j.streams.find((s) => s.codec_type === 'video');
  const [n, d] = (v.avg_frame_rate || v.r_frame_rate).split('/').map(Number);
  return {
    codec: v.codec_name, pix: v.pix_fmt, width: v.width, height: v.height, fps: d ? n / d : n,
    duration: Number(j.format.duration), hasAudio: j.streams.some((s) => s.codec_type === 'audio'),
    bytes: statSync(file).size,
  };
};
const even = (n) => Math.max(2, Math.round(n / 2) * 2);
const run = (cmd, a) => {
  const r = spawnSync(cmd, a, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`${cmd} failed: ${(r.stderr || '').split('\n').slice(-6).join('\n')}`);
};
const newer = (out, src) => existsSync(out) && statSync(out).mtimeMs >= statSync(src).mtimeMs;
const faststart = (file) => { // moov before mdat
  const fd = openSync(file, 'r'); const buf = Buffer.alloc(1 << 16); readSync(fd, buf, 0, buf.length, 0); closeSync(fd);
  const s = buf.toString('latin1'); const m = s.indexOf('moov'), d = s.indexOf('mdat');
  return m !== -1 && (d === -1 || m < d);
};
const kb = (n) => (n / 1024).toFixed(0).padStart(7) + ' KB';
const hashOf = (file) => createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 8);
/** "/v/clack/stage.3fa9c1d2.mp4" <-> its file under public/v. */
const fileOf = (url) => join(SITE, 'public', url);
const urlOf = (file) => '/v/' + relative(OUT, file).split(sep).join('/');
/** Give a file the name that carries its own hash: <stem>.<hash><ext>. Returns the new path. */
const named = (file, stem, ext, hash = hashOf(file)) => {
  const want = join(OUT, `${stem}.${hash}${ext}`);
  if (file !== want) renameSync(file, want);
  return want;
};

// ---- 3. encode ----
const state = existsSync(DATA) ? JSON.parse(readFileSync(DATA, 'utf8')) : {};
const result = {};
const rows = [];
mkdirSync(OUT, { recursive: true });
const keys = only ? extra : [...wanted.keys()].sort();
if (only) Object.assign(result, state);
const problems = [];
for (const key of keys) {
  const { loop, poster } = wanted.get(key);
  const src = join(SRC, key);
  if (!existsSync(src)) { problems.push(`${key}: source missing`); continue; }
  const stem = key.replace(/\.mp4$/, '');
  const prev = state[key];
  // The files the last run left, by the names it gave them.
  const had = (url) => (url && existsSync(fileOf(url)) ? fileOf(url) : null);
  let f264 = had(prev?.src), fav1 = had(prev?.av1), fposter = had(prev?.posterUrl);
  mkdirSync(dirname(join(OUT, key)), { recursive: true });
  try {
    const info = probe(src);
    const special = SPECIAL[key] ?? {};
    const [cw, ch, cx, cy] = special.crop ?? [1, 1, 0, 0];
    const sw = special.crop ? even(info.width * cw) : info.width, sh = special.crop ? even(info.height * ch) : info.height;
    const crop = special.crop && `crop=${sw}:${sh}:${Math.round(info.width * cx)}:${Math.round(info.height * cy)}`;
    const f = Math.min(1, (special.maxSide ?? MAX_SIDE) / Math.max(sw, sh));
    const w = f < 1 ? even(sw * f) : sw, h = f < 1 ? even(sh * f) : sh;
    const needsScale = f < 1 || w % 2 || h % 2;
    const needsFps = info.fps > MAX_FPS + 0.5;
    const keepAudio = !loop && info.hasAudio;
    const lead = LEAD[key] ? Math.round(LEAD[key] * info.fps) : 0; // in frames
    const turned = lead && `split[a][b];[a]trim=start_frame=${lead},setpts=PTS-STARTPTS[c];[b]trim=end_frame=${lead},setpts=PTS-STARTPTS[d];[c][d]concat=n=2:v=1,fps=${info.fps}`;
    const cut = special.cut && `trim=start_frame=${special.cut[0]}:end_frame=${special.cut[1]},setpts=PTS-STARTPTS,fps=${info.fps}`;
    const upToDate = !force && f264 !== null && newer(f264, src);

    if (!upToDate) {
      const tmp = join(OUT, `${stem}.tmp.mp4`);
      const audio = keepAudio ? ['-c:a', 'aac', '-b:a', '128k'] : ['-an'];
      const vf = [cut, turned, crop, needsScale && `scale=${even(w)}:${even(h)}:flags=lanczos`, needsFps && `fps=${MAX_FPS}`, 'format=yuv420p'].filter(Boolean).join(',');
      const canRemux = info.codec === 'h264' && info.pix === 'yuv420p' && !crop && !needsScale && !needsFps && !lead && !cut;
      // One that would have been copied as it is, but for its start: made again as near to it as can be.
      const near = lead && info.codec === 'h264' && !crop && !needsScale && !needsFps && info.bytes < 1.3e6;
      // A grainy source can come out bigger than it went in: raise the CRF in steps (to 33) until it is not.
      for (let crf = special.crf ?? (near ? 19 : CRF); ; crf += 3) {
        run('ffmpeg', ['-y', '-v', 'error', '-i', src, '-map', '0:v:0', ...(keepAudio ? ['-map', '0:a:0'] : []), '-vf', vf,
          '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-profile:v', 'high', ...audio, '-movflags', '+faststart', '-map_metadata', '-1', tmp]);
        if (canRemux || near || statSync(tmp).size <= info.bytes * 0.9 || crf >= 33) break;
      }
      if (canRemux && statSync(tmp).size > info.bytes * 0.9) {
        run('ffmpeg', ['-y', '-v', 'error', '-i', src, '-map', '0:v:0', ...(keepAudio ? ['-map', '0:a:0'] : []), '-c', 'copy', ...(keepAudio ? [] : ['-an']), '-movflags', '+faststart', '-map_metadata', '-1', tmp]);
      }
      // The picture changed: the old file, its AV1 version and its poster are stale.
      for (const old of [f264, fav1, fposter]) if (old) rmSync(old, { force: true });
      f264 = tmp; fav1 = null; fposter = null;
    }
    f264 = named(f264, stem, '.mp4');
    const hash = hashOf(f264);
    // AV1, only where it pays (20 percent under the H.264 file)
    const tried = prev && upToDate && (prev.av1 || prev.av1Tried);
    if (!fav1 && !tried && special.av1 !== false) {
      const tmp = join(OUT, `${stem}.tmp.av1.mp4`);
      const own = special.av1; // from the source, larger and in 10 bits: kept whatever its size
      const scale = own && Math.min(1, own.maxSide / Math.max(info.width, info.height));
      run('ffmpeg', ['-y', '-v', 'error', '-i', own ? src : f264, '-map', '0:v:0', ...(keepAudio ? ['-map', '0:a:0', '-c:a', 'copy'] : ['-an']),
        ...(own ? ['-vf', [cut, turned, `scale=${even(info.width * scale)}:${even(info.height * scale)}:flags=lanczos`].filter(Boolean).join(','), '-svtav1-params', `tune=0${own.inOrder ? ':pred-struct=1:enable-tf=0' : ''}`] : []),
        '-c:v', 'libsvtav1', '-preset', String(AV1_PRESET), '-crf', String(own?.crf ?? AV1_CRF), '-pix_fmt', own ? 'yuv420p10le' : 'yuv420p', '-movflags', '+faststart', '-map_metadata', '-1', tmp]);
      if (own || statSync(tmp).size <= statSync(f264).size * 0.8) fav1 = tmp; else rmSync(tmp);
    }
    if (fav1) fav1 = named(fav1, stem, '.av1.mp4');
    const out = probe(f264);
    // No poster is made. Every film on the site stands on a still the content names (Vid.astro
    // takes it as a picture), so a frame cut from the film was a file nothing showed. One left
    // by an earlier run is removed.
    if (fposter) {
      rmSync(fposter, { force: true });
      fposter = null;
    }
    const av1Bytes = fav1 ? statSync(fav1).size : 0;
    result[key] = {
      src: urlOf(f264), ...(fav1 ? { av1: urlOf(fav1) } : {}),
      width: out.width, height: out.height, duration: Math.round(out.duration * 100) / 100, bytes: out.bytes, av1Bytes,
      hasAudio: out.hasAudio, ...(!av1Bytes ? { av1Tried: true } : {}),
    };
    if (!faststart(f264)) problems.push(`${key}: moov is not before mdat`);
    rows.push([key, info.bytes, out.bytes, av1Bytes, out.hasAudio ? 'audio' : '']);
  } catch (e) {
    problems.push(`${key}: ${e.message}`);
    if (state[key]) result[key] = state[key];
  }
}
// keep sorted for stable diffs
const sorted = Object.fromEntries(Object.entries(result).sort(([a], [b]) => a.localeCompare(b)));
// entries not wanted this run (e.g. a run with fewer paths) are dropped: the content is the truth
writeFileSync(DATA, JSON.stringify(sorted, null, 2) + '\n');
// and so are the files no entry names: an older encode, a film the content dropped, a stray .tmp
const keep = new Set(Object.values(sorted).flatMap((e) => [e.src, e.av1]).filter(Boolean).map(fileOf));
const sweep = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) sweep(full);
    else if (/\.(mp4|jpg)$/.test(entry.name) && !keep.has(full)) { rmSync(full); console.log(`removed ${urlOf(full)} (no entry names it)`); }
  }
};
if (!only) sweep(OUT);

// ---- 4. table ----
const pad = Math.max(...rows.map((r) => r[0].length), 4);
console.log(`${'file'.padEnd(pad)}  ${'source'.padStart(10)}  ${'H.264'.padStart(10)}  ${'AV1'.padStart(10)}  saving`);
let s = 0, a = 0, b = 0;
for (const [k, src, h, av, au] of rows) {
  s += src; a += h; b += av || h;
  const best = av || h;
  console.log(`${k.padEnd(pad)}  ${kb(src)}  ${kb(h)}  ${av ? kb(av) : '      -   '}  ${(100 - (best / src) * 100).toFixed(0)}% ${au}`);
}
console.log(`${'TOTAL'.padEnd(pad)}  ${kb(s)}  ${kb(a)}  ${kb(b)}  H.264 ${(100 - (a / s) * 100).toFixed(0)}%, with AV1 ${(100 - (b / s) * 100).toFixed(0)}%  (${rows.length} videos)`);
if (problems.length) { console.log('\nPROBLEMS'); problems.forEach((p) => console.log(' ', p)); process.exitCode = 1; }
