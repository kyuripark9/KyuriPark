#!/usr/bin/env node
// Capture a scene with the Rive CLI, over the page's paper instead of the CLI's dark backdrop.
//
// A scene's artboard has no background (the page shows through), and `rive --screenshot` draws it
// over a dark gray (FF1D1D1D) on which ink dots (161616) can hardly be seen. This copies the scene
// to a scratch folder, gives the artboard a background fill there, and runs the CLI on the copy:
// the scene's own files are not touched.
//
//   node site/rive/tools/shoot.mjs site/rive/<scene> [--paper f6f3ee] [--px 4] -- <rive flags>
//   node site/rive/tools/shoot.mjs site/rive/<scene> [--paper f6f3ee] [--px 4] < commands.txt
//
//   --paper <rrggbb>   the background (default f6f3ee, a warm paper; "none" keeps the dark backdrop)
//   --px <n>           pixels per artboard unit: sets --viewport to the artboard's size times n and
//                      --fit=contain (default 1; with pitch 10, --px 1.6 is 16 px a grid unit)
//   after --           flags passed to `rive <copy>` as they are: --screenshot=<png> --data=hover=true
//                      --advance=250ms --pointer=click@110,70 --probe=x,y --compare=<png> --bench=600 ...
//   with no --         a command stream on standard input (rive --commands): one build, many captures
//                        screenshot shots/00-rest.png
//                        data hover=true
//                        advance 84ms
//                        screenshot shots/01-hover.png
//
// Paths in flags and commands are resolved against the current directory, as the CLI does; their
// folders must exist. A --compare png that does not exist makes every capture fail.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const argv = process.argv.slice(2);
const split = argv.indexOf('--');
const own = split < 0 ? argv : argv.slice(0, split);
const passed = split < 0 ? null : argv.slice(split + 1);
const option = (name, fallback) => {
  const i = own.indexOf(`--${name}`);
  return i < 0 ? fallback : own[i + 1];
};
const dir = own.find((arg, i) => !arg.startsWith('--') && !(own[i - 1] ?? '').startsWith('--'));
if (!dir || !fs.existsSync(path.join(dir, 'scene.rml'))) {
  console.error('usage: node site/rive/tools/shoot.mjs <scene folder> [--paper rrggbb|none] [--px n] [-- <rive flags>]   (or commands on stdin)');
  process.exit(2);
}
const paper = option('paper', 'f6f3ee');
const px = Number(option('px', '1'));

const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'rive-shoot-'));
for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
  if (entry.name === 'build' || entry.name.startsWith('.') || /\.(rev|riv|md|xml|mjs)$/.test(entry.name)) continue;
  fs.cpSync(path.join(dir, entry.name), path.join(copy, entry.name), { recursive: true });
}
let rml = fs.readFileSync(path.join(copy, 'scene.rml'), 'utf8');
const artboard = rml.match(/<Artboard\b[^>]*>/);
if (!artboard) throw new Error('scene.rml has no <Artboard>');
const size = { width: Number(artboard[0].match(/\bwidth="([\d.]+)"/)?.[1]), height: Number(artboard[0].match(/\bheight="([\d.]+)"/)?.[1]) };
if (paper !== 'none') {
  if (!/^[0-9a-fA-F]{6}$/.test(paper)) throw new Error(`--paper takes six hex digits, not ${paper}`);
  rml = rml.replace(artboard[0], `${artboard[0]}\n        <Fill name="shoot.mjs paper"><SolidColor colorValue="FF${paper.toUpperCase()}"/></Fill>`);
  fs.writeFileSync(path.join(copy, 'scene.rml'), rml);
}
const sizing = [`--viewport=${Math.round(size.width * px)}x${Math.round(size.height * px)}`, '--fit=contain'];
const args = passed ? [copy, ...sizing, ...passed] : [copy, '--commands', ...sizing];
const run = spawnSync('rive', args, { stdio: 'inherit' });
fs.rmSync(copy, { recursive: true, force: true });
process.exit(run.status ?? 1);
