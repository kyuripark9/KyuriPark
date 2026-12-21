// Dot maps: from JSON (packed by scripts/bake-dots.mjs, or the unified format written by hand) to
// typed arrays the engine reads. Unpacked once per map object and remembered.

import type { AnimMap, Cell, DotMap, Frame, MapInput, PackedMap, StillMap } from './types';

const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const LEVELS = 16;
const cache = new WeakMap<object, DotMap>();

/** An empty frame of room for n dots. */
export function frameOf(n: number): Frame {
  return {
    n,
    col: new Float32Array(n),
    row: new Float32Array(n),
    size: new Float32Array(n),
    pal: new Uint8Array(n),
    at: new Int32Array(n),
  };
}

function fromPacked(packed: PackedMap): DotMap {
  const w = packed.w ?? packed.cols;
  const ox = packed.ox ?? 0;
  const oy = packed.oy ?? 0;
  let h = packed.rows + oy;
  const frames = packed.f.map((text) => {
    const frame = frameOf(text.length >> 1); // an upper bound: escapes make it shorter
    let at = -1;
    let n = 0;
    for (let i = 0; i < text.length; ) {
      let gap = A64.indexOf(text.charAt(i++));
      while (gap === 63) {
        at += 63;
        gap = A64.indexOf(text.charAt(i++));
      }
      at += gap + 1;
      const value = A64.indexOf(text.charAt(i++));
      const row = Math.floor(at / w);
      frame.col[n] = (at % w) - ox;
      frame.row[n] = row - oy;
      frame.size[n] = ((value & 15) + 1) / LEVELS;
      frame.pal[n] = value >> 4;
      frame.at[n] = at;
      if (row >= h) h = row + 1;
      n += 1;
    }
    frame.n = n;
    return frame;
  });
  return { cols: packed.cols, rows: packed.rows, dot: packed.dot, fps: packed.fps ?? 12, pal: packed.pal ?? [null], frames, w, h };
}

function fromCells(map: StillMap | AnimMap): DotMap {
  const lists: Cell[][] = 'frames' in map ? map.frames : [map.cells];
  let minCol = 0;
  let minRow = 0;
  let maxCol = map.cols - 1;
  let maxRow = map.rows - 1;
  const pal: (string | null)[] = [];
  for (const cells of lists) {
    for (const cell of cells) {
      if (cell[0] < minCol) minCol = cell[0];
      if (cell[1] < minRow) minRow = cell[1];
      if (cell[0] > maxCol) maxCol = cell[0];
      if (cell[1] > maxRow) maxRow = cell[1];
      const hex = cell[3] ?? null;
      if (!pal.includes(hex)) pal.push(hex);
    }
  }
  if (!pal.length) pal.push(null);
  const w = maxCol - minCol + 1;
  const frames = lists.map((cells) => {
    const frame = frameOf(cells.length);
    cells.forEach((cell, i) => {
      frame.col[i] = cell[0];
      frame.row[i] = cell[1];
      frame.size[i] = cell[2];
      frame.pal[i] = pal.indexOf(cell[3] ?? null);
      frame.at[i] = (cell[1] - minRow) * w + cell[0] - minCol;
    });
    return frame;
  });
  return { cols: map.cols, rows: map.rows, dot: map.dot, fps: 'fps' in map ? map.fps : 12, pal, frames, w, h: maxRow - minRow + 1 };
}

/** Any map a consumer may hand over, ready for the engine. */
export function unpack(input: MapInput): DotMap {
  const known = cache.get(input);
  if (known) return known;
  let map: DotMap;
  if ('f' in input) map = fromPacked(input);
  else if ('w' in input) map = input;
  else map = fromCells(input);
  cache.set(input, map);
  return map;
}

/**
 * The header logo's dots on the canvas, against the SVG's: its 2.6 px dots nearly touch, and the
 * canvas's soft edges add up in the gaps where the SVG's do not, so the same radius reads about
 * 8% heavier. Drawn at this share of it, the logo has the still's weight (the nod, the intro's
 * landing): measured on the ink of the logo's box at 1x and 2x.
 */
export const LOGO_WEIGHT = 0.94;

/** A plain grid of equal dots, cols by rows (handy for tests). */
export function gridMap(cols: number, rows: number, dot = 1): DotMap {
  const frame = frameOf(cols * rows);
  for (let i = 0; i < frame.n; i += 1) {
    frame.col[i] = i % cols;
    frame.row[i] = Math.floor(i / cols);
    frame.size[i] = 1;
    frame.at[i] = i;
  }
  return { cols, rows, dot, fps: 12, pal: [null], frames: [frame], w: cols, h: rows };
}
