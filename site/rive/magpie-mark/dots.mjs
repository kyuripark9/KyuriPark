#!/usr/bin/env node
// The header logo's dots for the Rive scene: which source, which groups, where each group turns,
// and the wingbeat. scene.config.mjs hands this figure to the generator (site/rive/tools), which
// writes the wingbeat's keys from it; this file also writes the dots themselves.
//
// Why the dots are written here and not by the generator's <!-- @dots bird --> slot: that slot
// gives every group a Shape and a Fill of its own, and a colour can only be bound to a Fill from
// inside it. The logo's dots take one colour from the page (ink on paper, paper on night), so
// here they are the paths of ONE Shape with ONE Fill, which scene.template.xml binds to the view
// model's "ink". The groups are Nodes inside that Shape, each standing at its own pivot, holding
// the dots as Ellipses. Same source, same cells, same ids (@bird.c<col>r<row>) as the generator's.
// (The generator's slots can bind a group's fill now, <!-- @dots bird.wing bind="..." -->, as
// kkachibap does: four fills bound to one colour. This scene keeps its one Shape and one Fill.)
//
//   node site/rive/magpie-mark/dots.mjs            print the block
//   node site/rive/magpie-mark/dots.mjs --write    put it into scene.template.xml, between the
//                                                  "dots: begin" and "dots: end" comments
//   node site/rive/magpie-mark/dots.mjs --check    exit 1 if scene.template.xml's block is stale
//
// scene.config.mjs makes the same check on every build, so a template whose dots are not the
// source's dots does not build. After changing a pivot, a group or the source: --write, then
// node site/rive/tools/build.mjs site/rive/magpie-mark.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { groupsFromMap, pathFrames, prepareFigure, svgFigure } from '../tools/index.mjs';

/** Artboard units per grid unit: the site's Rive convention. */
export const PITCH = 10;

// 60 dots, viewBox "0 1 20 9", diameter 0.88: the SVG that src/components/Logo.astro draws in the
// header, and the source of the Dot Field's logo map (src/dotfield/maps/logo.json).
const still = svgFigure('logo/magpie-dots-small.svg');

// The rest pose, a letter a dot (node site/rive/tools/dots.mjs logo/magpie-dots-small.svg prints
// the same picture with rulers): w wing, h head, t tail, b body.
const split = groupsFromMap(
  `
  ....w.w.w...........
  .....w.w.w..........
  ......wwwww.........
  .......wwwww........
  ........wwwww.......
  .........wwww..hh...
  ........bbbbbbbhhhh.
  ttttttttbbbbbbbbb...
  ..........bbbbb.....
  `,
  { w: 'wing', h: 'head', t: 'tail', b: 'body' },
);

// The source's wingbeat: six frames at 12 fps, frame 0 the rest pose. Played from frame 1 and
// ending on frame 0, a beat shows its first change in the frame the hover arrives (not 83 ms
// later), and its last frame IS the rest pose: one beat, ending at rest, with nothing to restore.
const source = pathFrames('logo/magpie-dots-small-flap.json', { colors: still.colors });
const beat = { ...source, frames: [...source.frames.slice(1), source.frames[0]] };

/** The figure as the generator takes it (scene.config.mjs: figures.bird). */
export const bird = {
  figure: still,
  // Where the figure's cell 0, 0 has its corner on the artboard, in grid units: the artboard is
  // 22 x 14, the logo's 20 x 9 box with one unit of room left and right, three above (row 0's
  // wingtips, then two for the hop) and two below (the downstroke).
  at: [1, 2],
  groups: {
    // Each group's Node stands at its pivot (grid units, in the figure): turn the Node and the
    // group turns there. The neck, the shoulder, the root of the tail.
    head: { cells: split.head, pivot: [15, 7] },
    // The wing is also every dot only the wingbeat shows (28 of them, drawn with no width at rest).
    wing: { cells: split.wing, match: (dot) => dot.rest === 0, pivot: [12.5, 5.5] },
    // The tail turns for two things that can come at once, the hop (Press) and the idle flick
    // (Life): `inner` puts a second Node inside the first, at the same place, so each layer keys
    // a rotation of its own (@tail and @tail.flick) and the two add up.
    tail: { cells: split.tail, pivot: [8, 7.5], inner: 'flick' },
    body: split.body,
  },
  animations: {
    flap: { frames: beat, loop: 'oneShot' },
  },
};

const fmt = (n) => {
  const s = Number(n.toFixed(4)).toString();
  return s === '-0' ? '0' : s;
};

/** The groups and their dots as RML lines: what stands between the template's two marks. */
export function dotsBlock() {
  const figure = prepareFigure('bird', bird, PITCH);
  const lines = [];
  for (const group of figure.groups.values()) {
    const [px, py] = group.pivot;
    const place = px || py ? ` x="${fmt(px * PITCH)}" y="${fmt(py * PITCH)}"` : '';
    const inner = bird.groups[group.name]?.inner;
    lines.push(`<Node${place} name="${group.name}" id="@${group.name}">`);
    if (inner) lines.push(`<Node name="${group.name} ${inner}" id="@${group.name}.${inner}">`);
    for (const dot of group.dots) {
      const d = fmt(dot.d * PITCH);
      // A dot only the wingbeat shows rests with no width (an ellipse with no width draws nothing):
      // the generator's keys switch its width between 0 and d.
      const x = fmt((dot.col + 0.5 - px) * PITCH);
      const y = fmt((dot.row + 0.5 - py) * PITCH);
      lines.push(`    <Ellipse x="${x}" y="${y}" width="${dot.rest ? d : 0}" height="${d}" id="${dot.id}"/>`);
    }
    if (inner) lines.push('</Node>');
    lines.push('</Node>');
  }
  return lines;
}

const BEGIN = /^([ \t]*)<!-- dots: begin\b.*-->[ \t]*$/m;
const END = /^[ \t]*<!-- dots: end -->[ \t]*$/m;

/** scene.template.xml's block, set against dotsBlock(): { fresh, text } where text is the template with the block as it should be. */
export function template(file = path.join(path.dirname(fileURLToPath(import.meta.url)), 'scene.template.xml')) {
  const text = fs.readFileSync(file, 'utf8');
  const begin = text.match(BEGIN);
  const end = text.match(END);
  if (!begin || !end || end.index < begin.index) throw new Error(`${file}: no "<!-- dots: begin ... -->" and "<!-- dots: end -->" comments, each on a line of its own`);
  const from = begin.index + begin[0].length;
  const now = text.slice(from, end.index).split('\n').map((line) => line.trim()).filter(Boolean);
  const want = dotsBlock();
  const fresh = now.length === want.length && now.every((line, i) => line === want[i].trim());
  const block = want.map((line) => `${begin[1]}${line}`).join('\n');
  return { file, fresh, text: `${text.slice(0, from)}\n${block}\n${text.slice(end.index)}` };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const flag = process.argv[2];
  if (!flag) console.log(dotsBlock().join('\n'));
  else if (flag === '--write' || flag === '--check') {
    const { file, fresh, text } = template();
    const where = path.relative(process.cwd(), file);
    if (fresh) console.log(`${where}: the dots are the source's`);
    else if (flag === '--check') {
      console.error(`${where}: the dots block is stale: node site/rive/magpie-mark/dots.mjs --write`);
      process.exit(1);
    } else {
      fs.writeFileSync(file, text);
      console.log(`${where}: dots written (${dotsBlock().filter((line) => line.includes('<Ellipse')).length} of them)`);
    }
  } else {
    console.error('usage: node site/rive/magpie-mark/dots.mjs [--write | --check]');
    process.exit(2);
  }
}
