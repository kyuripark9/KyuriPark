#!/usr/bin/env node
// Look at a dot source before splitting it into groups, or print it as an RML fragment.
//
//   node site/rive/tools/dots.mjs logo/magpie-dots-small.svg
//   node site/rive/tools/dots.mjs logo/magpie-dots-small.svg --frames logo/magpie-dots-small-flap.json
//   node site/rive/tools/dots.mjs about/magpie-pied.json --frame 3
//   node site/rive/tools/dots.mjs about/pop-dots.json --rml --pitch 10 --mode each
//
// Paths are relative to <repo>/assets (or absolute). The picture's columns run across the top
// (tens, then ones), its rows down the left. "#" is the first colour, "o" the second, "x", "+".
// With --frames every frame is printed, with its shift (dy) and what it adds to the rest pose
// ("+", a cell the rest pose leaves empty).

import { ascii, loadFigure, loadFrames, frameFigure, svgFigure } from './sources.mjs';
import { fragment } from './rml.mjs';

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? undefined : args[i + 1] ?? true;
};
const file = args.find((arg, i) => !arg.startsWith('--') && !(args[i - 1] ?? '').startsWith('--'));
if (!file || flag('help')) {
  console.log('usage: node site/rive/tools/dots.mjs <source> [--frames <flap.json>] [--frame N] [--rml] [--pitch 10] [--mode merged|each] [--color ff7c32]');
  process.exit(file ? 0 : 2);
}

const options = { color: flag('color'), frame: flag('frame') ? Number(flag('frame')) : 0 };
if (!options.color) delete options.color;
let figure;
try {
  figure = loadFigure(file, options);
} catch (error) {
  console.error(`dots.mjs: ${error.message}`);
  process.exit(1);
}
const colors = figure.colors.map((color, i) => `${'#ox+*%'[i] ?? '#'} ${color}`).join(', ');
const sizes = [...new Set(figure.dots.map((dot) => dot.d))].sort((a, b) => a - b);

if (flag('rml')) {
  console.log(fragment(figure, { name: 'figure', pitch: Number(flag('pitch') ?? 10), mode: flag('mode') ?? 'merged' }));
} else {
  console.log(`${file}: ${figure.dots.length} dots on ${figure.cols} x ${figure.rows}, viewBox ${figure.viewBox.join(' ')}`);
  console.log(`colours: ${colors}; diameters: ${sizes.length > 6 ? `${sizes[0]} to ${sizes.at(-1)} (${sizes.length} sizes)` : sizes.join(', ')} grid units`);
  console.log(ascii(figure));
  const framesFile = flag('frames');
  if (typeof framesFile === 'string') {
    const set = /\.svg$/i.test(file) ? loadFrames(framesFile, { colors: svgFigure(file).colors }) : loadFrames(framesFile);
    const rest = new Set(figure.dots.map((dot) => `${dot.col},${dot.row}`));
    console.log(`\n${framesFile}: ${set.frames.length} frames at ${set.fps} fps`);
    set.frames.forEach((frame, i) => {
      const still = frameFigure(set, i);
      console.log(`\nframe ${i}: ${frame.dots.length} dots, dy ${frame.dy}`);
      console.log(ascii({ ...still, cols: Math.max(still.cols, figure.cols), rows: Math.max(still.rows, figure.rows), colors: figure.colors }, (dot) => (rest.has(`${dot.col},${dot.row}`) ? '#ox'[figure.colors.indexOf(dot.color)] ?? '#' : '+')));
    });
  }
}
