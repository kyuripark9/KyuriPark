// The specimen's two typefaces, as their own files describe them. Read on 2026-12-20 from
// assets/fonts/bodoni-moda-var.woff2 and switzer-var.woff2 (synced to /fonts/specimen/):
//
//   fvar (a woff2 is a table directory and one Brotli stream, so node:zlib reads it):
//     Bodoni Moda        wght 400 to 900 (default 400)    opsz 6 to 96 (default 11)
//                        named: Regular 400, Medium 500, SemiBold 600, Bold 700, ExtraBold 800, Black 900
//     Switzer Variable   wght 100 to 900 (default 400)
//                        named: Thin 100, Extralight 200, Light 300, Regular 400, Medium 500,
//                        Semibold 600, Bold 700, Extrabold 800, Black 900
//   Neither has a width axis, so there is no Narrow to Wide here.
//
//   The construction lines, in em from the baseline. A line is where the letters end, as it is
//   in TypeLab, so each is read from the outlines (glyf with gvar, at every named weight and at
//   optical sizes 6, 11, 48 and 96) and checked against OS/2 and against Chrome's own drawing:
//     Bodoni Moda   ascender 0.75 (b d h k l)   cap height 0.75 (OS/2 sCapHeight 1500 of 2000)
//                   x-height 0.46 (OS/2 sxHeight 920)   descender -0.25 (p q); none of them moves
//                   with either axis. Its ascenders stop at the cap height: two lines, one place.
//     Switzer       ascender 0.72   cap height 0.68   descender -0.221, at every weight;
//                   x-height 0.523 at Thin to 0.543 at Black (OS/2 sxHeight 531 with MVAR xhgt:
//                   within 0.0005 em of a straight line between the two ends)
//   Two things in the tables are not where the letters are, and are not used: OS/2's ascender
//   and descender are line spacing (Bodoni Moda 1.125 and -0.4, Switzer 0.98 and -0.25), and
//   Switzer's sCapHeight says 750 at Regular (680 at Thin and Black, by MVAR) while its capitals
//   are 680 high at every weight.

/** One slider. Its positions run from 0 to 100; the axis runs from min to max. */
export interface Axis {
  tag: 'wght' | 'opsz';
  /** Named for what it changes, as TypeLab names its controls. */
  name: string;
  min: number;
  max: number;
  /** Where the slider stands at first, 0 to 100. */
  start: number;
  /** "log": equal steps of the slider are equal ratios of the axis (optical size changes most where it is small). */
  curve?: 'log';
  /** The words at the two ends. */
  ends: [string, string];
  /** The value in words: [slider position, word]. The nearest one is said. */
  words: [number, string][];
}

/** Em from the baseline; a pair is the value at the lightest and at the heaviest weight. */
export type Height = number | [number, number];

export interface Face {
  id: string;
  /** Its name, as the visitor reads it. */
  name: string;
  /** The family the page registers the file under: a name of its own, so a copy installed on the
      visitor's computer never stands in for the file. */
  family: string;
  url: string;
  /** The weights the file holds, for its FontFace. */
  weight: string;
  /** The site's own family that stands in until the file is here (a custom property's name). */
  fallback: string;
  axes: Axis[];
  /** The construction lines: ascender, cap height, x-height, baseline, descender. */
  lines: [Height, Height, Height, Height, Height];
  /** The font-variation-settings at which a word sets widest: what the word's size is fitted to. */
  widest: string;
}

/** The lines' names, as TypeLab writes them. */
export const LINES = ['Ascender', 'Cap height', 'x-height', 'Baseline', 'Descender'] as const;

const named = (min: number, max: number, names: [number, string][]): [number, string][] =>
  names.map(([value, word]) => [Math.round(((value - min) / (max - min)) * 100), word]);

export const FACES: Face[] = [
  {
    id: 'bodoni',
    name: 'Bodoni Moda',
    family: 'Specimen Bodoni',
    url: '/fonts/specimen/bodoni-moda-var.woff2',
    weight: '400 900',
    fallback: '--font-display',
    axes: [
      {
        tag: 'wght',
        name: 'Weight',
        min: 400,
        max: 900,
        start: 0,
        ends: ['Regular', 'Black'],
        words: named(400, 900, [
          [400, 'Regular'],
          [500, 'Medium'],
          [600, 'SemiBold'],
          [700, 'Bold'],
          [800, 'ExtraBold'],
          [900, 'Black'],
        ]),
      },
      {
        // The file's second axis is optical size. At one size, what it changes is how far the
        // thin strokes are from the thick ones: the control says that.
        tag: 'opsz',
        name: 'Contrast',
        min: 6,
        max: 96,
        start: 100,
        curve: 'log',
        ends: ['Low', 'High'],
        words: [
          [0, 'Low'],
          [25, 'Fairly low'],
          [50, 'Medium'],
          [75, 'Fairly high'],
          [100, 'High'],
        ],
      },
    ],
    lines: [0.75, 0.75, 0.46, 0, -0.25],
    widest: '"wght" 900, "opsz" 6',
  },
  {
    id: 'switzer',
    name: 'Switzer',
    family: 'Specimen Switzer',
    url: '/fonts/specimen/switzer-var.woff2',
    weight: '100 900',
    fallback: '--font-text',
    axes: [
      {
        tag: 'wght',
        name: 'Weight',
        min: 100,
        max: 900,
        start: 38,
        ends: ['Thin', 'Black'],
        words: named(100, 900, [
          [100, 'Thin'],
          [200, 'Extralight'],
          [300, 'Light'],
          [400, 'Regular'],
          [500, 'Medium'],
          [600, 'Semibold'],
          [700, 'Bold'],
          [800, 'Extrabold'],
          [900, 'Black'],
        ]),
      },
    ],
    lines: [0.72, 0.68, [0.523, 0.543], 0, -0.221],
    widest: '"wght" 900',
  },
];

/** An axis value from a slider position (0 to 100). */
export function valueOf(axis: Axis, position: number): number {
  const t = position / 100;
  const value = axis.curve === 'log' ? axis.min * (axis.max / axis.min) ** t : axis.min + (axis.max - axis.min) * t;
  return Math.round(value * 10) / 10;
}

/** The word for a slider position: the nearest named one. */
export function wordOf(axis: Axis, position: number): string {
  let best = axis.words[0];
  for (const entry of axis.words) {
    if (best === undefined || Math.abs(entry[0] - position) < Math.abs(best[0] - position)) best = entry;
  }
  return best?.[1] ?? '';
}

/** A line's height at a slider position of the weight axis (0 to 100). */
export function heightOf(height: Height, weight: number): number {
  return typeof height === 'number' ? height : height[0] + (height[1] - height[0]) * (weight / 100);
}
