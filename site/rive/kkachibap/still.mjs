#!/usr/bin/env node
// The still that stands where the scene will be until it has loaded, and for good under
// prefers-reduced-motion: the scene's first frame, the branch and the persimmon, as an SVG of
// dots in the encoding of assets/logo/*.svg (one path a colour, a circle a dot).
//
//   node site/rive/kkachibap/still.mjs          writes site/rive/kkachibap/still.svg
//   node site/rive/kkachibap/still.mjs --check  exit 1 if still.svg is not what this writes
//
// Its viewBox is the rectangle STILL of the scene's stage (scene.config.mjs): 40 x 26 grid units,
// which is 240 x 156 CSS px at the footer's 6 px a dot. On the artboard that rectangle is BOX
// (140, 140, 400, 260 in artboard units): what mountRive is given as box.
// The ink path's fill is currentColor: inline in the page, it takes the footer's text colour, as
// the scene's ink does once the page has set it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import config, { FRUIT_AT, STILL } from './scene.config.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const fmt = (n) => Number(n.toFixed(3)).toString();
const circle = (cx, cy, d) => {
  const r = d / 2;
  return `M${fmt(cx - r)} ${fmt(cy)}a${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(d)} 0a${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(-d)} 0Z`;
};
const dots = [
  ...config.figures.branch.figure.dots.map((dot) => ({ ...dot, at: [0, 0] })),
  ...config.figures.fruit.figure.dots.map((dot) => ({ ...dot, at: FRUIT_AT })),
];
// Every dot of the first frame must lie inside the still's rectangle.
for (const dot of dots) {
  const x = dot.at[0] + dot.col;
  const y = dot.at[1] + dot.row;
  if (x < STILL[0] || y < STILL[1] || x + 1 > STILL[0] + STILL[2] || y + 1 > STILL[1] + STILL[3]) throw new Error(`still.mjs: the dot at column ${x}, row ${y} is outside STILL (${STILL})`);
}
const ink = config.figures.branch.figure.colors[0];
const colours = [...new Set(dots.map((dot) => dot.color))];
const paths = colours.map((colour) => {
  const d = dots
    .filter((dot) => dot.color === colour)
    .map((dot) => circle(dot.at[0] + dot.col + 0.5, dot.at[1] + dot.row + 0.5, dot.d))
    .join('');
  return `<path${colour === ink ? ' class="ink" fill="currentColor"' : ` fill="#${colour}"`} d="${d}"/>`;
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${STILL.join(' ')}">${paths.join('')}</svg>\n`;
const out = path.join(here, 'still.svg');
const where = path.relative(process.cwd(), out);
if (process.argv.includes('--check')) {
  if (fs.existsSync(out) && fs.readFileSync(out, 'utf8') === svg) console.log(`${where}: up to date`);
  else {
    console.error(`${where}: stale: node site/rive/kkachibap/still.mjs`);
    process.exit(1);
  }
} else {
  fs.writeFileSync(out, svg);
  console.log(`${where}: ${dots.length} dots, ${svg.length} bytes, viewBox ${STILL.join(' ')}`);
}
