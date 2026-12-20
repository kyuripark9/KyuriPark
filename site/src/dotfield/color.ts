// Colours for the Dot Field. The site's colours live in src/styles/tokens.css; the engine reads
// them from :root by name ("--persimmon") at the moment a colour is asked for, so a page's ground
// and any later change of token are respected. Map data carries its own colours as "rrggbb".

import type { ColorInput, RGBA } from './types';

const parsed = new Map<string, RGBA>();
let probe: CanvasRenderingContext2D | null | undefined;

function hex(text: string): RGBA | null {
  const m = /^#?([0-9a-f]{3,8})$/i.exec(text);
  if (!m?.[1]) return null;
  const h = m[1];
  if (h.length === 3 || h.length === 4) {
    const v = [...h].map((c) => parseInt(c + c, 16) / 255);
    return [v[0] ?? 0, v[1] ?? 0, v[2] ?? 0, v[3] ?? 1];
  }
  if (h.length === 6 || h.length === 8) {
    const n = (i: number) => parseInt(h.slice(i, i + 2), 16) / 255;
    return [n(0), n(2), n(4), h.length === 8 ? n(6) : 1];
  }
  return null;
}

/** Any CSS colour, by letting a canvas paint one pixel of it. */
function css(text: string): RGBA | null {
  if (probe === undefined) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    probe = canvas.getContext('2d', { willReadFrequently: true });
  }
  if (!probe) return null;
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = '#000';
  probe.fillStyle = text; // an unknown colour leaves the black in place
  probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data;
  return [(d[0] ?? 0) / 255, (d[1] ?? 0) / 255, (d[2] ?? 0) / 255, (d[3] ?? 255) / 255];
}

/**
 * A colour as [r, g, b, a], each 0 to 1. A token that is not set, or a colour the browser does
 * not know, gives `fallback` (ink by default).
 */
export function color(input: ColorInput | null | undefined, fallback: RGBA = [0.07, 0.07, 0.067, 1]): RGBA {
  if (input == null) return fallback;
  if (typeof input !== 'string') return [input[0], input[1], input[2], input[3] ?? 1];
  let text = input.trim();
  if (text.startsWith('--')) {
    // A token: read live, never remembered by its name.
    text = getComputedStyle(document.documentElement).getPropertyValue(text).trim();
    if (!text) return fallback;
  }
  const known = parsed.get(text);
  if (known) return known;
  const value = hex(text) ?? css(text) ?? fallback;
  parsed.set(text, value);
  return value;
}

/** An element's own colour: an SVG's fill when it has one, else its text colour. */
export function colorOf(el: Element): RGBA {
  const style = getComputedStyle(el);
  const fill = style.fill;
  if (el instanceof SVGElement && fill && fill !== 'none' && !fill.startsWith('url')) return color(fill);
  return color(style.color);
}
