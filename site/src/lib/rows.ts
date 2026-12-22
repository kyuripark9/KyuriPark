// How a gallery's pieces fall into rows, 2 across on phones and 3 from 768px, worked out at build
// time so the grid needs no script: who spans two columns, who ends a row, and each row's shape
// (a column's width over the row's height). As version 1's build.py laid them.

export type Size = { width: number; height: number };
export interface Placed {
  wide: boolean;
  ends: boolean;
  /** In the last row, with bare paper under it. */
  last: boolean;
}

/** In order, left to right and down. A wide piece with one column left starts the next row. */
export function place(wide: boolean[], cols: number): { cells: Placed[]; rest: number } {
  const cells: Placed[] = [];
  const rows: number[] = [];
  let col = 0;
  let row = 0;
  for (const isWide of wide) {
    const span = isWide ? 2 : 1;
    if (col + span > cols) {
      col = 0;
      row += 1;
    }
    col += span;
    cells.push({ wide: isWide, ends: col === cols, last: false });
    rows.push(row);
    if (col === cols) {
      col = 0;
      row += 1;
    }
  }
  cells.forEach((placed, i) => (placed.last = rows[i] === rows.at(-1)));
  return { cells, rest: (cols - col) % cols };
}

export const MAT = { x: 0.1, y: 0.1 + 20 / 480 }; // bare paper round an Archive picture, in columns

/** Archive's rows, every picture whole on the paper: each row as tall as its tallest picture needs. */
export function matRows(sizes: Size[], cells: Placed[]): number[] {
  const out: number[] = [];
  let row: Size[] = [];
  sizes.forEach((size, i) => {
    row.push(size);
    if (!cells[i]?.ends && i < sizes.length - 1) return;
    const tall = Math.max(...row.map(({ width, height }) => ((1 - 2 * MAT.x) * height) / width));
    out.push(...row.map(() => 1 / (tall + 2 * MAT.y)));
    row = [];
  });
  return out;
}

/** The classes and custom properties of one cell, for styles/grid.css. */
export function cell(phone: Placed, desktop: Placed): Record<string, boolean> {
  return {
    'is-wide-phone': phone.wide,
    'is-wide-desktop': desktop.wide,
    'row-end-phone': phone.ends,
    'row-end-desktop': desktop.ends,
    'row-last-phone': phone.last,
    'row-last-desktop': desktop.last,
  };
}
export const round = (n: number): number => Number(n.toPrecision(4));

/**
 * The "sizes" of a picture that fills its cell: the cell's share of the window, and more where the
 * picture is wider than the cell and so shows larger than it, cropped.
 */
export function cellSizes(size: Size, phone: Placed, desktop: Placed, shape: number, phoneShape = shape): string {
  const share = (placed: Placed, cols: number, shape: number): number => {
    const span = placed.wide ? 2 : 1;
    return Math.round(((span * 100) / cols) * Math.max(1, size.width / size.height / (shape * span)));
  };
  return `(min-width: 768px) ${share(desktop, 3, shape)}vw, ${share(phone, 2, phoneShape)}vw`;
}
