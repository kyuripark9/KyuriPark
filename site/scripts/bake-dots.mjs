#!/usr/bin/env node
// bake-dots.mjs: the Dot Field's maps, as data.
//
// Reads the old site's dot figures (three encodings, below), or makes a new figure from an SVG, a
// PNG or a line of text, and writes each as one small JSON file in src/dotfield/maps/. The engine
// (src/dotfield) reads those files; nothing else does. Run it from site/:
//
//   node scripts/bake-dots.mjs                      bake the site's set (the list is PRESETS, below)
//   node scripts/bake-dots.mjs logo pop             only those
//   node scripts/bake-dots.mjs --list               the names, with what each is made from
//   node scripts/bake-dots.mjs --preview <dir>      also draw every frame of each map as a PNG, to look at
//   node scripts/bake-dots.mjs --stdout <name>      print the unified (unpacked) JSON instead of writing
//
//   a new map, from a file or from text (written to src/dotfield/maps/<out>.json):
//   node scripts/bake-dots.mjs --from art.svg  --cols 40 --out badge   [--rows 30] [--own] [--invert]
//   node scripts/bake-dots.mjs --from face.png --cols 48 --out face    [--own] [--invert]
//   node scripts/bake-dots.mjs --from old.json --out thing             (any of the three old encodings)
//   node scripts/bake-dots.mjs --text "Hello" --rows 14 --out hello    [--font public/fonts/x.woff2]
//
// Text is set in Google Chrome (through playwright-core) in public/fonts/dm-serif-display-400.woff2,
// which npm run sync copies in: both must be there to bake 404 and wordmark. The rest needs only sharp.
//
// THE UNIFIED FORMAT (what every decoder returns, and what the engine also accepts as it is)
//   still:     { cols, rows, dot, cells:  [[col, row, size, hex?], ...] }
//   animated:  { cols, rows, dot, fps, frames: [[[col, row, size, hex?], ...], ...] }
//   col and row count cells from the top left of the figure's box (a cell may lie outside the box:
//   the logo's wing rises a row above it). size is 0 to 1, a share of the widest dot. dot is the
//   widest dot's width as a share of the pitch (0.74 for the magpie, 0.88 for the logo). hex is
//   "rrggbb"; a cell without one takes the sprite's own colour (ink by default).
//
// THE PACKED FORMAT (what is written; src/dotfield/maps.ts unpacks it)
//   { cols, rows, dot, fps?, ox?, oy?, w?, pal?, f: [string, ...] }
//   f      one string a frame. Dots in reading order, two characters each from the 64 of A64:
//          the gap (empty cells skipped since the last dot; "_" means 63 more and another gap
//          character follows) and the value (size level 1 to 16 in the low four bits, palette
//          index in the next two).
//   w      the width of the grid the gaps count across, when it is not cols (cells outside the box).
//   ox, oy how many columns and rows of that grid lie left of and above the box.
//   pal    up to four colours, the most used first: "rrggbb", or null (the sprite's own colour).
//          Left out when it is [null].
//
// THE OLD ENCODINGS
//   cells    assets/about/persimmon-dots.json, pop-dots.json: the unified still, already.
//   digits   assets/about/magpie-pied.json, assets/logo/magpie-flight.json, magpie-home.json,
//            magpie-glyphs.json: one character a cell, in reading order. "0" nothing; "1" to "9" an
//            ink dot of that many ninths; "a" to "i" a light dot of 1 to 9 ninths (magpie-home);
//            a parallel "white" string marks the white dots with "1" (magpie-pied); with no "dot"
//            in the file the characters "1" to "5" are five glyphs from light to dark (magpie-glyphs).
//   paths    assets/logo/*-flap.json and the dot SVGs: SVG path data, each dot a circle drawn as two
//            arcs, "M<cx - r> <cy>a<r> <r> 0 1 0 <2r> 0a<r> <r> 0 1 0 <-2r> 0Z", on a grid of 1 a cell.
//            A frame is one path, or a list of paths (one a colour, in the order of the still SVG's).
//            magpie-peck.json and magpie.svg are outlines (M, L, Z), not dots: those are drawn with
//            sharp and read back cell by cell, like any other SVG.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = path.resolve(SITE, '..');
const ASSETS = path.join(REPO, 'assets');
const OUT = path.join(SITE, 'src', 'dotfield', 'maps');
const FONT = path.join(SITE, 'public', 'fonts', 'dm-serif-display-400.woff2');

const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const LEVELS = 16; // sizes are quantised to sixteenths
const SS = 12; // pixels a cell when a shape is drawn and read back
const OLD_INK = '161616'; // the old site's ink: becomes "the sprite's own colour"
const LIGHT = 'bdbcb7'; // the magpie's white feathers on paper (the old --dot-light, magpie-footer.svg's)

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const asset = (rel) => path.join(ASSETS, rel);
const round3 = (n) => Math.round(n * 1000) / 1000;

// ───────────────────────────── decoders: old encodings → unified ─────────────────────────────

/** cells: already unified. */
function fromCells(json) {
  return { cols: json.cols, rows: json.rows, dot: json.dot, frames: [json.cells.map((c) => [...c])] };
}

/** digits: one character a cell. */
function fromDigits(json, { light = LIGHT, white = 'ffffff' } = {}) {
  const { cols, rows } = json;
  const glyphs = json.dot === undefined; // magpie-glyphs.json: 1 to 5, light to dark
  const top = glyphs ? 5 : 9;
  const frames = json.frames.map((digits, f) => {
    const whites = json.white?.[f];
    const cells = [];
    for (let i = 0; i < digits.length; i += 1) {
      const ch = digits[i];
      if (ch === '0') continue;
      const isLight = ch > '9';
      const level = isLight ? ch.charCodeAt(0) - 96 : ch.charCodeAt(0) - 48;
      const cell = [i % cols, Math.floor(i / cols), round3(level / top)];
      if (isLight) cell.push(light);
      else if (whites && whites[i] === '1') cell.push(white);
      cells.push(cell);
    }
    return cells;
  });
  return { cols, rows, dot: json.dot ?? 0.74, fps: json.fps, frames };
}

const ARC = /M(-?[\d.]+)[ ,](-?[\d.]+)a([\d.]+)[ ,]([\d.]+) 0 1 0 (-?[\d.]+)[ ,]0a[\d.]+[ ,][\d.]+ 0 1 0 -?[\d.]+[ ,]0Z?/g;

/** The circles of a path made of two-arc dots, or null when the path is something else. */
function circlesOf(d) {
  const circles = [];
  let covered = 0;
  for (const m of d.matchAll(ARC)) {
    const r = Number(m[3]);
    circles.push({ cx: Number(m[1]) + r, cy: Number(m[2]), r });
    covered += m[0].length;
  }
  if (!circles.length || covered < d.replace(/\s+/g, ' ').trim().length * 0.9) return null;
  return circles;
}

/**
 * paths: frames of circle paths. layers is a list of colours, one a path of a frame ("" or the
 * old ink means the sprite's own colour). box is the still's viewBox [x, y, w, h], when it has one.
 */
function fromPaths(json, { colors = [OLD_INK], box } = {}) {
  let widest = 0;
  let maxCol = 0;
  let maxRow = 0;
  const frames = json.frames.map((frame) => {
    const layers = Array.isArray(frame) ? frame : [frame];
    const cells = [];
    layers.forEach((d, layer) => {
      const circles = circlesOf(d);
      if (!circles) throw new Error('a frame is not made of dots: bake it with --from and --cols instead');
      const hex = colors[layer] ?? colors[0];
      for (const c of circles) {
        widest = Math.max(widest, c.r * 2);
        cells.push([Math.floor(c.cx), Math.floor(c.cy), c.r * 2, hex]);
      }
    });
    return cells;
  });
  const [bx, by, bw, bh] = box ?? [0, 0, 0, 0];
  for (const cells of frames) {
    for (const cell of cells) {
      cell[0] -= bx;
      cell[1] -= by;
      cell[2] = round3(cell[2] / widest);
      if (!cell[3] || cell[3] === OLD_INK) cell.length = 3;
      maxCol = Math.max(maxCol, cell[0]);
      maxRow = Math.max(maxRow, cell[1]);
    }
  }
  return { cols: bw || maxCol + 1, rows: bh || maxRow + 1, dot: round3(widest), fps: json.fps, frames };
}

/** An SVG file's viewBox and its paths, each with the fill it is drawn in. */
function readSvg(text) {
  const root = text.match(/<svg[^>]*>/)?.[0] ?? '';
  const viewBox = root.match(/viewBox="([^"]+)"/)?.[1].trim().split(/[\s,]+/).map(Number);
  const rootFill = root.match(/fill="#?([0-9a-fA-F]{6})"/)?.[1];
  const paths = [...text.matchAll(/<path\b[^>]*>/g)].map((m) => ({
    d: m[0].match(/\sd="([^"]+)"/)?.[1] ?? '',
    fill: (m[0].match(/fill="#?([0-9a-fA-F]{6})"/)?.[1] ?? rootFill ?? OLD_INK).toLowerCase(),
  }));
  return { viewBox, paths };
}

// ───────────────────────────── makers: SVG, PNG, text → unified ─────────────────────────────

/** How big a dot stands for how much of its cell is covered: by area, so a half-covered cell reads half as dark. */
const sizeOf = (cover) => Math.sqrt(cover);
const SPECK = 0.06; // cover below this is no dot at all

/**
 * Raw RGBA pixels, cols*SS by rows*SS, read cell by cell. cover comes from alpha when the picture
 * has any, else from darkness (or lightness, with invert).
 */
function fromPixels(data, cols, rows, { own = false, invert = false, hasAlpha = true, dot = 0.9 } = {}) {
  const width = cols * SS;
  const cells = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      let cover = 0;
      let r = 0;
      let g = 0;
      let b = 0;
      let weight = 0;
      for (let y = 0; y < SS; y += 1) {
        for (let x = 0; x < SS; x += 1) {
          const i = ((row * SS + y) * width + col * SS + x) * 4;
          const a = data[i + 3] / 255;
          const lum = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
          const c = hasAlpha ? a : invert ? lum : 1 - lum;
          cover += c;
          r += data[i] * a;
          g += data[i + 1] * a;
          b += data[i + 2] * a;
          weight += a;
        }
      }
      cover /= SS * SS;
      if (hasAlpha && invert) cover = 1 - cover;
      if (cover < SPECK) continue;
      const cell = [col, row, round3(Math.min(1, sizeOf(cover)))];
      if (own && weight > 0) {
        cell.push([r, g, b].map((v) => Math.round(v / weight).toString(16).padStart(2, '0')).join(''));
      }
      cells.push(cell);
    }
  }
  return { cols, rows, dot, frames: [own ? toPalette(cells, 4) : cells] };
}

/** Bring a frame's colours down to at most n (k-means on the cells' colours, weighted by size). */
function toPalette(cells, n) {
  const rgb = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const points = cells.map((c) => rgb(c[3]));
  const distinct = new Set(cells.map((c) => c[3]));
  if (distinct.size <= n) return cells;
  let centres = [...distinct].slice(0, n).map(rgb);
  // start from colours spread across the list, so the first few near-equal ones do not all win
  centres = centres.map((_, k) => points[Math.floor(((k + 0.5) / n) * points.length)]);
  const owner = new Array(points.length).fill(0);
  for (let pass = 0; pass < 12; pass += 1) {
    points.forEach((p, i) => {
      let best = 0;
      let bestD = Infinity;
      centres.forEach((c, k) => {
        const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2;
        if (d < bestD) {
          bestD = d;
          best = k;
        }
      });
      owner[i] = best;
    });
    centres = centres.map((c, k) => {
      const mine = points.filter((_, i) => owner[i] === k);
      if (!mine.length) return c;
      return [0, 1, 2].map((ch) => mine.reduce((s, p) => s + p[ch], 0) / mine.length);
    });
  }
  const hexes = centres.map((c) => c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''));
  return cells.map((c, i) => [c[0], c[1], c[2], hexes[owner[i]]]);
}

/** An SVG (text) or a PNG (file), drawn at SS pixels a cell and read back. */
async function fromPicture(input, { cols, rows, own, invert, dot } = {}) {
  if (!cols) throw new Error('--cols is needed to bake a picture');
  const source = sharp(input, { density: 300 });
  const meta = await source.metadata();
  const height = rows ?? Math.max(1, Math.round((cols * meta.height) / meta.width));
  const { data } = await source
    .resize(cols * SS, height * SS, { fit: 'fill' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return fromPixels(data, cols, height, { own, invert, hasAlpha: meta.hasAlpha !== false, dot });
}

/** An SVG file: its dots as they are when it is made of dots, else its shapes read back at cols across. */
async function fromSvgFile(file, options = {}) {
  const text = fs.readFileSync(file, 'utf8');
  const { viewBox, paths } = readSvg(text);
  if (paths.length && paths.every((p) => circlesOf(p.d))) {
    return fromPaths({ frames: [paths.map((p) => p.d)] }, { colors: paths.map((p) => p.fill), box: viewBox });
  }
  return fromPicture(Buffer.from(text), options);
}

/** Outline frames (magpie-peck.json): each drawn in the box and read back. */
async function fromOutlines(json, { box, cols, dot }) {
  const [x, y, w, h] = box;
  const rows = Math.round((cols * h) / w);
  const frames = [];
  for (const d of json.frames) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}"><path fill-rule="evenodd" d="${d}"/></svg>`;
    const still = await fromPicture(Buffer.from(svg), { cols, rows, dot });
    frames.push(still.frames[0]);
  }
  return { cols, rows, dot: dot ?? 0.9, fps: json.fps, frames };
}

/**
 * A line of text in the site's display face (or any woff2), set in headless Chrome so the letters
 * are the browser's own, and read back so that the ink stands exactly `rows` cells tall.
 */
async function fromText(text, { rows = 14, font = FONT, dot = 0.98, tracking = 0 } = {}) {
  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage();
    const data = fs.readFileSync(font).toString('base64');
    await page.setContent(
      `<style>@font-face{font-family:bake;src:url(data:font/woff2;base64,${data})}</style><canvas></canvas>`,
    );
    const drawn = await page.evaluate(
      async ({ text, rows, SS, tracking }) => {
        await document.fonts.load('400 200px bake', text);
        const canvas = document.querySelector('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const set = (size) => {
          ctx.font = `400 ${size}px bake`;
          ctx.letterSpacing = `${tracking * size}px`;
          ctx.textBaseline = 'alphabetic';
        };
        set(200);
        let m = ctx.measureText(text);
        const size = (200 * rows * SS) / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
        set(size);
        m = ctx.measureText(text);
        const inkWidth = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
        const cols = Math.ceil(inkWidth / SS);
        canvas.width = cols * SS;
        canvas.height = rows * SS;
        set(size); // a resized canvas forgets its font
        ctx.fillStyle = '#000';
        ctx.fillText(text, m.actualBoundingBoxLeft + (cols * SS - inkWidth) / 2, m.actualBoundingBoxAscent);
        return { cols, rows, data: Array.from(ctx.getImageData(0, 0, canvas.width, canvas.height).data) };
      },
      { text, rows, SS, tracking },
    );
    return fromPixels(Uint8ClampedArray.from(drawn.data), drawn.cols, drawn.rows, { dot });
  } finally {
    await browser.close();
  }
}

// ───────────────────────────── packing ─────────────────────────────

/** unified → packed. */
function pack(map) {
  const frames = map.frames ?? [map.cells];
  let minCol = 0;
  let minRow = 0;
  let maxCol = map.cols - 1;
  for (const cells of frames) {
    for (const [col, row] of cells) {
      minCol = Math.min(minCol, col);
      minRow = Math.min(minRow, row);
      maxCol = Math.max(maxCol, col);
    }
  }
  const ox = -minCol;
  const oy = -minRow;
  const w = maxCol + 1 + ox;
  // the palette, the most used colour first (the fruit before its calyx, ink before the white feathers)
  const uses = new Map();
  for (const cells of frames) {
    for (const cell of cells) {
      const hex = cell[3] ? String(cell[3]).toLowerCase() : null;
      uses.set(hex, (uses.get(hex) ?? 0) + 1);
    }
  }
  const pal = [...uses.keys()].sort((a, b) => uses.get(b) - uses.get(a));
  if (pal.length > 4) throw new Error(`a packed map holds four colours at most, this one has ${pal.length}`);
  const f = frames.map((cells) => {
    const dots = cells
      .map(([col, row, size, hex]) => ({
        at: (row + oy) * w + col + ox,
        value: Math.min(LEVELS, Math.max(1, Math.round(size * LEVELS))) - 1 + (pal.indexOf(hex ? String(hex).toLowerCase() : null) << 4),
      }))
      .sort((a, b) => a.at - b.at);
    let out = '';
    let last = -1;
    for (const dot of dots) {
      let gap = dot.at - last - 1;
      if (gap < 0) throw new Error('two dots in one cell');
      while (gap >= 63) {
        out += A64[63];
        gap -= 63;
      }
      out += A64[gap] + A64[dot.value];
      last = dot.at;
    }
    return out;
  });
  const packed = { cols: map.cols, rows: map.rows, dot: map.dot };
  if (map.fps && frames.length > 1) packed.fps = map.fps;
  if (ox) packed.ox = ox;
  if (oy) packed.oy = oy;
  if (w !== map.cols) packed.w = w;
  if (!(pal.length === 1 && pal[0] === null)) packed.pal = pal;
  packed.f = f;
  return packed;
}

/** packed → unified (the same steps as src/dotfield/maps.ts; here to check a round trip and to draw previews). */
function unpack(packed) {
  const w = packed.w ?? packed.cols;
  const pal = packed.pal ?? [null];
  const frames = packed.f.map((text) => {
    const cells = [];
    let at = -1;
    for (let i = 0; i < text.length; ) {
      let gap = A64.indexOf(text[i]);
      i += 1;
      while (gap === 63) {
        at += 63;
        gap = A64.indexOf(text[i]);
        i += 1;
      }
      at += gap + 1;
      const value = A64.indexOf(text[i]);
      i += 1;
      const cell = [(at % w) - (packed.ox ?? 0), Math.floor(at / w) - (packed.oy ?? 0), ((value & 15) + 1) / LEVELS];
      const hex = pal[value >> 4];
      if (hex) cell.push(hex);
      cells.push(cell);
    }
    return cells;
  });
  const map = { cols: packed.cols, rows: packed.rows, dot: packed.dot };
  if (frames.length > 1) return { ...map, fps: packed.fps ?? 12, frames };
  return { ...map, cells: frames[0] };
}

function checkRoundTrip(name, map, packed) {
  const back = unpack(packed);
  const a = map.frames ?? [map.cells];
  const b = back.frames ?? [back.cells];
  if (a.length !== b.length) throw new Error(`${name}: ${a.length} frames went in, ${b.length} came back`);
  a.forEach((cells, f) => {
    if (cells.length !== b[f].length) {
      throw new Error(`${name}: frame ${f} had ${cells.length} dots, ${b[f].length} came back`);
    }
    const key = (c) => `${c[0]},${c[1]}`;
    const seen = new Map(b[f].map((c) => [key(c), c]));
    for (const cell of cells) {
      const twin = seen.get(key(cell));
      if (!twin) throw new Error(`${name}: frame ${f} lost the dot at ${key(cell)}`);
      if (Math.abs(twin[2] - cell[2]) > 1 / LEVELS) throw new Error(`${name}: a size moved more than a level`);
      const hex = cell[3] && String(cell[3]).toLowerCase() !== OLD_INK ? String(cell[3]).toLowerCase() : undefined;
      if (twin[3] !== hex) throw new Error(`${name}: a colour changed (${cell[3]} to ${twin[3]})`);
    }
  });
}

// ───────────────────────────── previews ─────────────────────────────

/** Every frame of a map side by side, as a PNG: paper, ink, the map's own colours. For looking at only. */
async function preview(name, map, dir) {
  const frames = map.frames ?? [map.cells];
  let minCol = 0;
  let minRow = 0;
  let maxCol = map.cols - 1;
  let maxRow = map.rows - 1;
  for (const cells of frames) {
    for (const [col, row] of cells) {
      minCol = Math.min(minCol, col);
      minRow = Math.min(minRow, row);
      maxCol = Math.max(maxCol, col);
      maxRow = Math.max(maxRow, row);
    }
  }
  const w = maxCol - minCol + 1;
  const h = maxRow - minRow + 1;
  const across = Math.min(frames.length, 6);
  const down = Math.ceil(frames.length / across);
  const cell = Math.max(4, Math.min(16, Math.floor(1500 / (across * (w + 2)))));
  const tileW = (w + 2) * cell;
  const tileH = (h + 2) * cell;
  let body = '';
  frames.forEach((cells, f) => {
    const x0 = (f % across) * tileW + cell;
    const y0 = Math.floor(f / across) * tileH + cell;
    // the figure's box, so cells outside it show
    body += `<rect x="${x0 - minCol * cell}" y="${y0 - minRow * cell}" width="${map.cols * cell}" height="${map.rows * cell}" fill="none" stroke="#d9d4c8"/>`;
    for (const [col, row, size, hex] of cells) {
      const r = (size * map.dot * cell) / 2;
      const fill = hex ? `#${hex}` : '#111111';
      const ring = hex && hex.toLowerCase() === 'ffffff' ? ' stroke="#999" stroke-width="0.5"' : '';
      body += `<circle cx="${x0 + (col - minCol + 0.5) * cell}" cy="${y0 + (row - minRow + 0.5) * cell}" r="${r.toFixed(2)}" fill="${fill}"${ring}/>`;
    }
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${across * tileW}" height="${down * tileH}"><rect width="100%" height="100%" fill="#f4f1ea"/>${body}</svg>`;
  fs.mkdirSync(dir, { recursive: true });
  await sharp(Buffer.from(svg)).png().toFile(path.join(dir, `${name}.png`));
}

// ───────────────────────────── the site's set ─────────────────────────────

const viewBoxOf = (rel) => readSvg(fs.readFileSync(asset(rel), 'utf8')).viewBox;
const fillsOf = (rel) => readSvg(fs.readFileSync(asset(rel), 'utf8')).paths.map((p) => p.fill);

const PRESETS = {
  // The box is the old SVG's own viewBox, "0 1 20 9", which is also the header logo's
  // (src/components/Logo.astro): the wingtips' row stands one dot above the box (row -1; oy: 1 in
  // the packed file), and a sprite fitted to that SVG lies on it dot for dot.
  logo: {
    from: 'logo/magpie-dots-small-flap.json on magpie-dots-small.svg’s box',
    what: 'the header logo’s magpie, 20 by 9, with its six wingbeat frames (frame 0 is the still)',
    make: () => fromPaths(readJson(asset('logo/magpie-dots-small-flap.json')), { box: viewBoxOf('logo/magpie-dots-small.svg') }),
  },
  'logo-wide': {
    from: 'logo/magpie-dots-flap.json on magpie-dots.svg’s box',
    what: 'the same magpie drawn finer, 28 by 12, six frames',
    make: () => fromPaths(readJson(asset('logo/magpie-dots-flap.json')), { box: viewBoxOf('logo/magpie-dots.svg') }),
  },
  magpie: {
    from: 'about/magpie-pied.json',
    what: 'the large magpie in black and white, 58 by 53, twelve flight frames',
    make: () => fromDigits(readJson(asset('about/magpie-pied.json'))),
  },
  persimmon: {
    from: 'about/persimmon-dots.json',
    what: 'the persimmon, 50 by 44, fruit and calyx',
    make: () => fromCells(readJson(asset('about/persimmon-dots.json'))),
  },
  pop: {
    from: 'about/pop-dots.json',
    what: 'POP! in the display face, 48 by 16',
    make: () => fromCells(readJson(asset('about/pop-dots.json'))),
  },
  404: {
    from: 'text, DM Serif Display',
    what: '404, 16 rows tall',
    make: () => fromText('404', { rows: 16 }),
  },
  wordmark: {
    from: 'text, DM Serif Display',
    what: 'Kyuri Park, 18 rows tall (capitals 13)',
    make: () => fromText('Kyuri Park', { rows: 18, tracking: 0.02 }),
  },
  'footer-magpie': {
    from: 'logo/magpie-footer-flap.json, magpie-footer.svg’s colours',
    what: 'the footer’s magpie, 29 by 17, ink and light, twelve frames',
    make: () =>
      fromPaths(readJson(asset('logo/magpie-footer-flap.json')), {
        colors: fillsOf('logo/magpie-footer.svg'),
        box: viewBoxOf('logo/magpie-footer.svg'),
      }),
  },
  'footer-persimmon': {
    from: 'logo/persimmon-footer-flap.json, persimmon-footer.svg’s colours',
    what: 'the footer’s persimmon, 18 by 17, eight frames',
    make: () =>
      fromPaths(readJson(asset('logo/persimmon-footer-flap.json')), {
        colors: fillsOf('logo/persimmon-footer.svg'),
        box: viewBoxOf('logo/persimmon-footer.svg'),
      }),
  },
};

// Decodable, but not part of the site's set: bake one by naming it.
const EXTRAS = {
  flight: {
    from: 'logo/magpie-flight.json',
    what: 'the large magpie in one colour, twelve frames (the pied one without its whites)',
    make: () => fromDigits(readJson(asset('logo/magpie-flight.json'))),
  },
  home: {
    from: 'logo/magpie-home.json',
    what: 'the old Home band’s magpie, 64 by 46, ink and light, 36 frames',
    make: () => fromDigits(readJson(asset('logo/magpie-home.json'))),
  },
  glyphs: {
    from: 'logo/magpie-glyphs.json',
    what: 'the 3D magpie in five tones, 60 by 48, twenty frames',
    make: () => fromDigits(readJson(asset('logo/magpie-glyphs.json'))),
  },
  peck: {
    from: 'logo/magpie-peck.json (outlines) in magpie.svg’s box',
    what: 'the outline magpie pecking, read back at 30 across, 45 frames',
    make: () => fromOutlines(readJson(asset('logo/magpie-peck.json')), { box: [-3, 12, 102, 86], cols: 30, dot: 0.88 }),
  },
};

// ───────────────────────────── the command ─────────────────────────────

function parseArgs(argv) {
  const flags = {};
  const names = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith('--')) {
      names.push(arg);
      continue;
    }
    const key = arg.slice(2);
    if (['list', 'own', 'invert', 'help'].includes(key)) flags[key] = true;
    else {
      flags[key] = argv[i + 1];
      i += 1;
    }
  }
  return { flags, names };
}

/** Any old JSON file, by what it holds. */
async function fromJsonFile(file, flags) {
  const json = readJson(file);
  if (Array.isArray(json.cells)) return fromCells(json);
  if (Array.isArray(json.frames) && typeof json.frames[0] === 'string' && /^[0-9a-i]+$/.test(json.frames[0])) {
    return fromDigits(json);
  }
  if (Array.isArray(json.frames)) {
    const first = Array.isArray(json.frames[0]) ? json.frames[0][0] : json.frames[0];
    if (typeof first === 'string' && circlesOf(first)) return fromPaths(json);
    if (typeof first === 'string') {
      if (!flags.cols) throw new Error('these frames are outlines: give --cols, and --box "x y w h" for their viewBox');
      const box = (flags.box ?? '0 0 100 100').split(/[\s,]+/).map(Number);
      return fromOutlines(json, { box, cols: Number(flags.cols) });
    }
    if (Array.isArray(first)) return json; // unified frames already
  }
  throw new Error(`${file}: not a dot map this script knows`);
}

async function main() {
  const { flags, names } = parseArgs(process.argv.slice(2));
  if (flags.help) {
    console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 22).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    return;
  }
  if (flags.list) {
    for (const [name, p] of Object.entries(PRESETS)) console.log(`${name.padEnd(18)}${p.what}\n${''.padEnd(18)}from ${p.from}`);
    console.log('\nnot baked unless named:');
    for (const [name, p] of Object.entries(EXTRAS)) console.log(`${name.padEnd(18)}${p.what}\n${''.padEnd(18)}from ${p.from}`);
    return;
  }

  /** @type {[string, () => Promise<any> | any][]} */
  const jobs = [];
  if (flags.from || flags.text) {
    if (!flags.out) throw new Error('--out <name> is needed');
    const options = {
      cols: flags.cols ? Number(flags.cols) : undefined,
      rows: flags.rows ? Number(flags.rows) : undefined,
      own: flags.own,
      invert: flags.invert,
      dot: flags.dot ? Number(flags.dot) : undefined,
    };
    if (flags.text) {
      jobs.push([flags.out, () => fromText(flags.text, { rows: options.rows ?? 14, font: flags.font ? path.resolve(flags.font) : FONT, dot: options.dot })]);
    } else {
      const file = path.resolve(flags.from);
      const ext = path.extname(file).toLowerCase();
      if (ext === '.json') jobs.push([flags.out, () => fromJsonFile(file, flags)]);
      else if (ext === '.svg') jobs.push([flags.out, () => fromSvgFile(file, options)]);
      else jobs.push([flags.out, () => fromPicture(file, options)]);
    }
  } else {
    const wanted = flags.stdout ? [flags.stdout] : names.length ? names : Object.keys(PRESETS);
    for (const name of wanted) {
      const preset = PRESETS[name] ?? EXTRAS[name];
      if (!preset) throw new Error(`no map called "${name}": see --list`);
      jobs.push([name, preset.make]);
    }
  }

  if (!flags.stdout) fs.mkdirSync(OUT, { recursive: true });
  for (const [name, make] of jobs) {
    const map = await make();
    const frames = map.frames ?? [map.cells];
    const unified = frames.length > 1 ? map : { cols: map.cols, rows: map.rows, dot: map.dot, cells: frames[0] };
    if (flags.stdout) {
      console.log(JSON.stringify(unified));
      continue;
    }
    const packed = pack(map);
    checkRoundTrip(name, map, packed);
    const text = `${JSON.stringify(packed)}\n`;
    fs.writeFileSync(path.join(OUT, `${name}.json`), text);
    if (flags.preview) await preview(name, unpack(packed), path.resolve(flags.preview));
    const dots = frames.map((c) => c.length);
    const most = Math.max(...dots);
    console.log(
      `${name.padEnd(18)}${String(map.cols).padStart(3)} x ${String(map.rows).padEnd(3)} ` +
        `${String(frames.length).padStart(2)} frame${frames.length > 1 ? 's' : ' '}  ` +
        `${String(most).padStart(5)} dots${frames.length > 1 ? ' at most' : '        '}  ` +
        `${String(text.length).padStart(6)} bytes`,
    );
  }
}

main().catch((error) => {
  console.error(`bake-dots: ${error.message}`);
  process.exit(1);
});
