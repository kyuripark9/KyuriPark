// The site's dot sources, read into one shape. No dependencies.
//
// A dot is { col, row, d, color }: its cell on the grid (whole numbers; col 0 row 0 is the cell
// whose centre is at 0.5, 0.5 grid units), its diameter d in grid units (0.88 for the logo's
// dots: a radius of 0.44), and its colour as six hex digits, lower case, no "#".
//
//   figure  { cols, rows, viewBox: [x, y, w, h], colors: [...], dots: [...] }
//   frames  { fps, frames: [{ dy, dots: [...] }] }
//
// A frame's dy is the whole figure's vertical shift for that frame, in grid units. The wingbeats
// in assets/logo/*-flap.json bob: in some frames every dot sits half a unit (or 0.4, or 0.6) off
// the grid. Read as plain positions those frames would share no dot with the rest pose; read as
// "the same grid, shifted by dy" the bob is one key on the figure and the dots stay the dots.
//
// The encodings (all under ../../../assets, the old site's files, read-only):
//   logo/*.svg            one <path> per colour; each dot is "M x y a r r 0 1 0 2r 0 a r r 0 1 0 -2r 0 Z",
//                         a circle of radius r whose left edge is at x, y: its centre is x + r, y.
//   logo/*-flap.json      { fps, frames: [d] } or { fps, frames: [[d, d]] }: the same path data, one
//                         string per frame, or one per colour per frame (in the SVG's path order).
//   about/*-dots.json     { cols, rows, dot, cells: [[col, row, size, hex?]] }: d = dot * size.
//   about/magpie-pied.json, logo/magpie-flight.json, magpie-home.json, magpie-glyphs.json
//                         { fps, cols, rows, dot, frames: ["0306..."], white?: ["0100..."] }: a digit
//                         a cell, row by row; 0 none, 1 to 9 the dot's size in ninths (d = dot * n / 9);
//                         white marks the cells drawn in the light colour.
//   logo/magpie-peck.json { fps: 60, frames: [d] }: NOT dots. Each frame is the outline of the old
//                         vector logo (assets/logo/magpie.svg, M/L/Z polygons in its 89 x 85 box),
//                         pecking. outlineFrames() below samples it onto a grid of your choosing.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** The old site's assets folder: <repo>/assets. */
export const ASSETS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../assets');

/** The site's ink, the light gray of the pied magpie's white feathers, and the persimmon. */
export const INK = '161616';
export const LIGHT = 'bdbcb7';
export const PERSIMMON = 'ff7c32';
export const CALYX = '2e3a24';

const resolve = (file) => (path.isAbsolute(file) ? file : path.join(ASSETS, file));
const readText = (file) => fs.readFileSync(resolve(file), 'utf8');
const readJson = (file) => JSON.parse(readText(file));
const hex = (color) => {
  const c = String(color).trim().replace(/^#/, '').toLowerCase();
  const six = c.length === 3 ? [...c].map((ch) => ch + ch).join('') : c;
  if (!/^[0-9a-f]{6}$/.test(six)) throw new Error(`not a colour: ${color}`);
  return six;
};
const round = (n, places = 4) => Number(n.toFixed(places));

// One circle of the dot path data. x, y is the circle's left edge.
const CIRCLE =
  /M\s*(-?[\d.]+)[\s,]+(-?[\d.]+)\s*a\s*([\d.]+)[\s,]+([\d.]+)[\s,]+0[\s,]+1[\s,]+0[\s,]+(-?[\d.]+)[\s,]+0\s*a\s*[\d.]+[\s,]+[\d.]+[\s,]+0[\s,]+1[\s,]+0[\s,]+-?[\d.]+[\s,]+0\s*Z/gi;

/**
 * Path data of circles to raw dots { x, y, d } (centres, in the path's own units).
 * Throws when the data holds anything but those circles, so an outline is never read as dots.
 */
export function circles(d, where = 'path data') {
  const out = [];
  for (const m of d.matchAll(CIRCLE)) {
    const r = Number(m[3]);
    if (Math.abs(Number(m[4]) - r) > 1e-9 || Math.abs(Number(m[5]) - 2 * r) > 1e-6) {
      throw new Error(`${where}: an arc that is not a full circle (${m[0].slice(0, 40)}...)`);
    }
    out.push({ x: round(Number(m[1]) + r), y: round(Number(m[2])), d: round(2 * r) });
  }
  const moves = (d.match(/M/gi) ?? []).length;
  if (out.length !== moves) {
    throw new Error(`${where}: ${moves} subpaths but ${out.length} circles: this is not dot data`);
  }
  return out;
}

// Raw dots of one frame to cells and the frame's shift. Every dot of a frame must be off the
// grid by the same amount, and not at all across (the sources never shift sideways). The shift
// is not unique: a frame half a unit off the grid could be shifted down or up, and a frame on
// the grid could still be the rest pose moved a whole row. Of the readings within `reach` rows,
// the one that keeps the most of the rest pose's dots where they are wins, and the smaller
// shift wins a tie (rest: a Set of "col,row,color"; without it the smallest shift is taken).
function toCells(raw, where, rest, reach = 1) {
  if (!raw.length) return { dy: 0, dots: [] };
  const frac = (v) => round((((v - 0.5) % 1) + 1) % 1, 3);
  const fy = frac(raw[0].y);
  for (const p of raw) {
    if (frac(p.x) !== 0) throw new Error(`${where}: a dot off the grid across, at x ${p.x}`);
    if (frac(p.y) !== fy) throw new Error(`${where}: dots off the grid by different amounts (${fy} and ${frac(p.y)})`);
  }
  const read = (dy) => raw.map((p) => ({ col: Math.round(p.x - 0.5), row: Math.round(p.y - 0.5 - dy), d: p.d, color: p.color }));
  let best;
  const limit = rest ? Math.max(reach, 0.5) : 0.5;
  for (let k = -reach - 1; k <= reach; k += 1) {
    const dy = round(fy + k, 3);
    if (Math.abs(dy) > limit) continue;
    const dots = read(dy);
    const kept = rest ? dots.filter((dot) => rest.has(`${dot.col},${dot.row},${dot.color}`)).length : 0;
    if (!best || kept > best.kept || (kept === best.kept && Math.abs(dy) < Math.abs(best.dy))) best = { dy, dots, kept };
  }
  return { dy: best.dy, dots: best.dots };
}

/**
 * A dot SVG (assets/logo/magpie-dots-small.svg, magpie-dots.svg, magpie-footer.svg,
 * persimmon-footer.svg, magpie-persimmon.svg) as a figure.
 * viewBox is the SVG's own: the logo's is "0 1 20 9", which leaves row 0 (three wing-tip dots)
 * outside the box. cols and rows are the extent of the dots themselves.
 */
export function svgFigure(file) {
  const svg = readText(file);
  const root = svg.match(/<svg\b[^>]*>/i)?.[0] ?? '';
  const rootFill = root.match(/\bfill="([^"]+)"/i)?.[1];
  const viewBox = (root.match(/\bviewBox="([^"]+)"/i)?.[1] ?? '').trim().split(/[\s,]+/).map(Number);
  const colors = [];
  const raw = [];
  for (const m of svg.matchAll(/<path\b([^>]*)>/gi)) {
    const fill = m[1].match(/\bfill="([^"]+)"/i)?.[1] ?? rootFill ?? '#000';
    const d = m[1].match(/\bd="([^"]+)"/i)?.[1];
    if (!d) continue;
    const color = hex(fill);
    colors.push(color);
    for (const p of circles(d, file)) raw.push({ ...p, color });
  }
  if (!raw.length) throw new Error(`${file}: no dots found`);
  const { dy, dots } = toCells(raw, file);
  if (dy !== 0) throw new Error(`${file}: the still figure is off the grid by ${dy}`);
  return finish({ source: file, viewBox: viewBox.length === 4 ? viewBox : undefined, colors, dots });
}

/**
 * A cells map (assets/about/persimmon-dots.json, pop-dots.json) as a figure.
 * color: for cells with no hex of their own (pop-dots has none). dot: overrides the file's dot.
 */
export function cellsFigure(file, { color = INK, dot } = {}) {
  const map = readJson(file);
  const size = dot ?? map.dot ?? 1;
  const dots = map.cells.map(([col, row, s = 1, own]) => ({ col, row, d: round(size * s), color: hex(own ?? color) }));
  return finish({ source: file, cols: map.cols, rows: map.rows, dots });
}

/**
 * The wingbeat frames that go with a dot SVG (assets/logo/*-flap.json).
 * colors: one per path of a frame, in order: pass the figure's colors (svgFigure(...).colors).
 * reach: how many rows a frame may be read as shifted (its dy) to keep the rest pose's dots in
 * place; 1 by default (the logo's wingbeat rises a row on the downstroke), 0 for no whole-row
 * shifts (a frame off the grid is still read with its part-row shift).
 */
export function pathFrames(file, { colors = [INK], reach = 1 } = {}) {
  const data = readJson(file);
  let rest;
  const frames = data.frames.map((frame, i) => {
    const layers = Array.isArray(frame) ? frame : [frame];
    const raw = layers.flatMap((d, k) => {
      const color = colors[k];
      if (!color) throw new Error(`${file}: frame ${i} has ${layers.length} paths but ${colors.length} colours were given`);
      return circles(d, `${file} frame ${i}`).map((p) => ({ ...p, color: hex(color) }));
    });
    const cells = toCells(raw, `${file} frame ${i}`, rest, reach);
    rest ??= new Set(cells.dots.map((dot) => `${dot.col},${dot.row},${dot.color}`)); // frame 0 is the rest pose
    return cells;
  });
  return { source: file, fps: data.fps ?? 12, frames };
}

/**
 * Frames written as strings of digits (assets/about/magpie-pied.json, assets/logo/magpie-flight.json,
 * magpie-home.json, magpie-glyphs.json): 0 none, 1 to 9 the size in ninths, as assets/js/flight.js
 * and about.js read them. ink and light are the two colours (light where the file's white says 1).
 * dot overrides the file's dot (0.74); the old pages drew the waiting magpie at 0.88.
 */
export function digitFrames(file, { ink = INK, light = LIGHT, dot } = {}) {
  const data = readJson(file);
  const { cols, rows } = data;
  const size = dot ?? data.dot ?? 1;
  const frames = data.frames.map((cells, f) => {
    if (cells.length !== cols * rows) throw new Error(`${file}: frame ${f} is ${cells.length} digits, not ${cols} x ${rows}`);
    const white = data.white?.[f] ?? '';
    const dots = [];
    for (let i = 0; i < cells.length; i += 1) {
      const level = cells.charCodeAt(i) - 48;
      if (level > 0) {
        dots.push({ col: i % cols, row: Math.floor(i / cols), d: round((size * level) / 9), color: hex(white[i] === '1' ? light : ink) });
      }
    }
    return { dy: 0, dots };
  });
  return { source: file, fps: data.fps ?? 12, cols, rows, frames };
}

/** One frame of a set of frames as a still figure (frame 0 of a wingbeat is its rest pose). */
export function frameFigure(set, index = 0) {
  const frame = set.frames[index];
  if (!frame) throw new Error(`no frame ${index}`);
  return finish({ source: `${set.source}#${index}`, cols: set.cols, rows: set.rows, dots: frame.dots.map((dot) => ({ ...dot })) });
}

/**
 * Outline frames (assets/logo/magpie-peck.json: polygons, not dots) sampled onto a grid.
 * box: [x, y, w, h], the part of the outline's own space to cover (magpie.svg's is 3.1 13 89.4 84.8;
 * the peck reaches -2.8 to 98.6 across and 12.3 to 97.9 down). cols: how many cells across it;
 * rows follow from the box. Each cell is sampled n x n times: a cell covered by at least `on` of
 * its area gets a dot, sized by its cover when sized is true, else whole (d = dot).
 * every: keep one frame in so many (60 fps / 4 = 15 fps). This draws a NEW dot figure: it is not
 * the logo's dot magpie in another pose, and nothing on the old site drew it this way.
 */
export function outlineFrames(file, { box, cols, dot = 0.88, color = INK, every = 1, on = 0.5, sized = false, n = 4 } = {}) {
  if (!box || !cols) throw new Error('outlineFrames needs { box: [x, y, w, h], cols }');
  const data = readJson(file);
  const [bx, by, bw, bh] = box;
  const cell = bw / cols;
  const rows = Math.ceil(bh / cell);
  const frames = [];
  for (let f = 0; f < data.frames.length; f += every) {
    const polygons = data.frames[f]
      .split(/Z/i)
      .map((part) => [...part.matchAll(/(-?[\d.]+)[\s,]+(-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]))
      .filter((points) => points.length > 2);
    const inside = (x, y) => {
      let winding = 0; // nonzero rule, as an SVG fill
      for (const points of polygons) {
        for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
          const [x1, y1] = points[j];
          const [x2, y2] = points[i];
          if (y1 <= y !== y2 <= y) {
            const cross = x1 + ((y - y1) / (y2 - y1)) * (x2 - x1);
            if (cross > x) winding += y2 > y1 ? 1 : -1;
          }
        }
      }
      return winding !== 0;
    };
    const dots = [];
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        let hit = 0;
        for (let sy = 0; sy < n; sy += 1) {
          for (let sx = 0; sx < n; sx += 1) {
            if (inside(bx + (col + (sx + 0.5) / n) * cell, by + (row + (sy + 0.5) / n) * cell)) hit += 1;
          }
        }
        const cover = hit / (n * n);
        if (cover >= on) dots.push({ col, row, d: round(sized ? dot * Math.sqrt(cover) : dot), color: hex(color) });
      }
    }
    frames.push({ dy: 0, dots });
  }
  return { source: file, fps: (data.fps ?? 60) / every, cols, rows, frames };
}

function finish(figure) {
  const box = figure.viewBox;
  const cols = figure.cols ?? Math.max(box ? Math.ceil(box[0] + box[2]) : 0, ...figure.dots.map((dot) => dot.col + 1));
  const rows = figure.rows ?? Math.max(box ? Math.ceil(box[1] + box[3]) : 0, ...figure.dots.map((dot) => dot.row + 1));
  const colors = figure.colors ?? [...new Set(figure.dots.map((dot) => dot.color))];
  return { ...figure, cols, rows, viewBox: figure.viewBox ?? [0, 0, cols, rows], colors };
}

/** Any still source by its file name: a dot SVG or a cells map. */
export function loadFigure(file, options) {
  if (/\.svg$/i.test(file)) return svgFigure(file);
  const data = readJson(file);
  if (Array.isArray(data.cells)) return cellsFigure(file, options);
  if (Array.isArray(data.frames)) return frameFigure(loadFrames(file, options), options?.frame ?? 0);
  throw new Error(`${file}: not a dot source this reads`);
}

/** Any moving source by its file name: path frames or digit frames. Outlines need outlineFrames(). */
export function loadFrames(file, options) {
  const data = readJson(file);
  if (!Array.isArray(data.frames) || !data.frames.length) throw new Error(`${file}: no frames`);
  const first = Array.isArray(data.frames[0]) ? data.frames[0][0] : data.frames[0];
  if (/^[0-9]+$/.test(first)) return digitFrames(file, options);
  if (/a\s*[\d.]/i.test(first)) return pathFrames(file, options);
  throw new Error(`${file}: its frames are outlines, not dots: use outlineFrames(file, { box, cols })`);
}

/**
 * A figure as text, to choose a group split by eye: one character a cell, with its columns and
 * rows numbered. mark(dot) picks the character (default: # for the first colour, o, x, + after).
 */
export function ascii(figure, mark) {
  const dots = figure.dots;
  if (!dots.length) return '(no dots)';
  const minCol = Math.min(0, ...dots.map((dot) => dot.col));
  const maxCol = Math.max(figure.cols - 1, ...dots.map((dot) => dot.col));
  const minRow = Math.min(0, ...dots.map((dot) => dot.row));
  const maxRow = Math.max(figure.rows - 1, ...dots.map((dot) => dot.row));
  const marks = '#ox+*%';
  const at = new Map(dots.map((dot) => [`${dot.col},${dot.row}`, dot]));
  const lines = [];
  const pad = Math.max(String(minRow).length, String(maxRow).length);
  let tens = ' '.repeat(pad + 1);
  let ones = ' '.repeat(pad + 1);
  for (let col = minCol; col <= maxCol; col += 1) {
    tens += col % 10 === 0 ? String(Math.abs(Math.trunc(col / 10)) % 10) : ' ';
    ones += String(Math.abs(col) % 10);
  }
  lines.push(tens, ones);
  for (let row = minRow; row <= maxRow; row += 1) {
    let line = `${String(row).padStart(pad)} `;
    for (let col = minCol; col <= maxCol; col += 1) {
      const dot = at.get(`${col},${row}`);
      line += dot ? (mark ? mark(dot) : marks[Math.max(0, figure.colors.indexOf(dot.color))] ?? '#') : '.';
    }
    lines.push(line);
  }
  return lines.join('\n');
}

/**
 * A group split drawn as text: the same picture ascii() prints (without its rulers), with a
 * letter in each cell saying which group the dot there belongs to.
 *
 *   groupsFromMap(`
 *     ....w.w.w...
 *     .....wwww...
 *     ttttbbbbbhh.
 *   `, { w: 'wing', t: 'tail', b: 'body', h: 'head' }, { col: 0, row: 0 })
 *
 * Returns { wing: [[col, row], ...], ... }. "." and " " are no group. col and row say which cell
 * the picture's first character is (default 0, 0).
 */
export function groupsFromMap(picture, letters, { col = 0, row = 0 } = {}) {
  const lines = picture.split('\n').map((line) => line.trim()).filter((line) => line.length);
  const groups = {};
  for (const name of Object.values(letters)) groups[name] = [];
  lines.forEach((line, r) => {
    [...line].forEach((ch, c) => {
      if (ch === '.' || ch === ' ') return;
      const name = letters[ch];
      if (!name) throw new Error(`groupsFromMap: no group for "${ch}" (row ${r}, column ${c})`);
      groups[name].push([col + c, row + r]);
    });
  });
  return groups;
}
