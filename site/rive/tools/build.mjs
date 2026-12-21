#!/usr/bin/env node
// Build a Rive scene folder: template + config -> scene.rml, then check it with the Rive CLI.
//
//   node site/rive/tools/build.mjs site/rive/<scene>              write scene.rml, verify, inspect, size
//   node site/rive/tools/build.mjs site/rive/<scene> --no-check   write scene.rml only
//   node site/rive/tools/build.mjs site/rive/<scene> --publish    ... then rive --publish, and copy
//                                                                 build/<name>.riv to site/public/rive/
//   node site/rive/tools/build.mjs site/rive/<scene> --rev        ... then rive --rev=<scene>/<name>.rev
//
// After a publish, node site/rive/tools/check.mjs says whether what is in site/public/rive may
// ship (it fails on a file that carries Rive's splash screen, and on a stale scene.rml or still).
//
// --publish counts against the workspace's monthly allowance (50 on Free) every time, and both
// --publish and --rev need the CLI signed in. This refuses to publish or export unless the CLI's
// current workspace is the portfolio's (id 1767419): it never selects a workspace itself.
// A capture, a bench or a state check is the Rive CLI's own job, with no wrapper:
//   rive site/rive/<scene> --screenshot=<png> --viewport=WxH --fit=contain --data=hover=true --advance=250ms
//
// The folder holds:
//   rive.yaml             name: <scene>   (from `rive create site/rive/<scene>`: keep what it scaffolds)
//   scene.config.mjs      export default { pitch, figures: { ... } }      (see rml.mjs)
//   scene.template.xml    the RML written by hand, with <!-- @dots ... --> slots and @names for ids
//   scene.rml             written here. Do not edit it: edit the two files above and run this again.

import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import zlib from 'node:zlib';
import { expand } from './rml.mjs';

const WORKSPACE = '1767419'; // "Kyuri Park Portfolio": the only workspace these files may be published from
const here = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.resolve(here, '../../public/rive');

const args = process.argv.slice(2);
const flags = new Set(args.filter((arg) => arg.startsWith('--')));
const dir = path.resolve(args.find((arg) => !arg.startsWith('--')) ?? '');
if (!args.length || flags.has('--help') || !fs.existsSync(path.join(dir, 'rive.yaml'))) {
  console.error('usage: node site/rive/tools/build.mjs <scene folder with a rive.yaml> [--no-check] [--publish] [--rev]');
  process.exit(2);
}
const name = fs.readFileSync(path.join(dir, 'rive.yaml'), 'utf8').match(/^name:\s*(\S+)/m)?.[1];
const say = (line) => console.log(line);
const rive = (extra, options = {}) => spawnSync('rive', [dir, ...extra], { encoding: 'utf8', ...options });
const fail = (message) => {
  console.error(`build.mjs: ${message}`);
  process.exit(1);
};

// 1. scene.rml
const configFile = path.join(dir, 'scene.config.mjs');
const templateFile = path.join(dir, 'scene.template.xml');
const config = (await import(`${pathToFileURL(configFile).href}?t=${Date.now()}`)).default;
const template = fs.readFileSync(templateFile, 'utf8');
let result;
try {
  result = expand(config, template, {
    note: 'Written by site/rive/tools/build.mjs from scene.template.xml and scene.config.mjs. Do not edit: edit those and build again.',
  });
} catch (error) {
  fail(error.message);
}
const out = path.join(dir, 'scene.rml');
const before = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
if (before !== result.rml) fs.writeFileSync(out, result.rml);
say(`${path.relative(process.cwd(), out)}: ${before === result.rml ? 'unchanged' : 'written'}, ${result.rml.length} characters, ${Object.keys(result.report.ids).length} names`);
for (const [figure, info] of Object.entries(result.report.figures)) {
  const groups = Object.entries(info.groups).map(([group, g]) => `${group} ${g.dots} (${g.mode})`).join(', ');
  const animations = Object.entries(info.animations).map(([anim, a]) => `${anim} ${a.frames} frames at ${a.fps} fps`).join(', ');
  say(`  ${figure}: ${info.dots} dots at rest, ${info.everShown} ever shown, ${info.keyed} keyed${info.bobs ? ', bobs' : ''}; groups: ${groups}${animations ? `; animations: ${animations}` : ''}`);
}
for (const warning of result.report.warnings) say(`  warning: ${warning}`);
if (flags.has('--no-check')) process.exit(0);

// 2. Does it compile, and is it wired? (--verify and inspect check different things: run both.)
const verify = rive(['--verify']);
process.stdout.write(verify.stdout.replace(/^\[[\d:.]+\] /gm, '  ') + verify.stderr.replace(/^\[[\d:.]+\] /gm, '  '));
if (verify.status !== 0) fail('rive --verify failed');
const inspect = spawnSync('rive', ['inspect', dir, '--summary'], { encoding: 'utf8' });
let summary;
try {
  summary = JSON.parse(inspect.stdout);
} catch {
  fail(`rive inspect printed no JSON:\n${inspect.stdout}${inspect.stderr}`);
}
for (const problem of summary.problems) say(`  ${problem.severity}: ${problem.kind}: ${problem.message}${problem.line ? ` (line ${problem.line})` : ''}`);
say(`  inspect: ${summary.problems.length} problems; ${summary.artboards.map((a) => `artboard "${a.name}" ${a.objects} objects`).join(', ')}`);
if (summary.problems.some((problem) => problem.severity === 'error')) fail('rive inspect reports errors');

// 3. How big is it? A capture builds the same .riv in memory and logs its size.
fs.mkdirSync(path.join(dir, 'build'), { recursive: true });
const still = path.join(dir, 'build', 'rest.png');
const capture = rive([`--screenshot=${still}`]);
const built = (capture.stdout + capture.stderr).match(/built \((\d+) bytes/);
if (capture.status !== 0 || !built) fail(`rive --screenshot failed:\n${capture.stdout}${capture.stderr}`);
say(`  built in memory: ${built[1]} bytes; rest pose: ${path.relative(process.cwd(), still)}`);

// 4. Publish and export, when asked.
if (flags.has('--publish') || flags.has('--rev')) {
  const who = execFileSync('rive', ['whoami'], { encoding: 'utf8' });
  if (!who.includes(`(${WORKSPACE})`)) fail(`the CLI's current workspace is not the portfolio's (${WORKSPACE}); it says:\n${who}Nothing was published. Ask the user: do not switch workspaces yourself.`);
}
if (flags.has('--publish')) {
  const publish = rive(['--publish']);
  process.stdout.write(publish.stdout.replace(/^/gm, '  publish: ').replace(/  publish: $/, '') + publish.stderr.replace(/^/gm, '  publish: ').replace(/  publish: $/, ''));
  if (publish.status !== 0) fail(`rive --publish exited ${publish.status}`);
  const riv = path.join(dir, 'build', `${name}.riv`);
  if (!fs.existsSync(riv)) fail(`rive --publish wrote no ${riv}`);
  const bytes = fs.readFileSync(riv);
  fs.mkdirSync(PUBLIC, { recursive: true });
  fs.writeFileSync(path.join(PUBLIC, `${name}.riv`), bytes);
  say(`  ${path.relative(process.cwd(), path.join(PUBLIC, `${name}.riv`))}: ${bytes.length} bytes, ${zlib.gzipSync(bytes, { level: 9 }).length} gzipped, ${zlib.brotliCompressSync(bytes).length} brotli`);
  if (/watermark/i.test(publish.stdout + publish.stderr)) say('  NOTE: this publish is watermarked (the Rive splash screen): tell the director, and do not ship this file.');
}
if (flags.has('--rev')) {
  const rev = path.join(dir, `${name}.rev`);
  const exported = rive([`--rev=${rev}`]);
  process.stdout.write(exported.stdout.replace(/^/gm, '  rev: ').replace(/  rev: $/, '') + exported.stderr.replace(/^/gm, '  rev: ').replace(/  rev: $/, ''));
  if (exported.status !== 0 || !fs.existsSync(rev)) fail(`rive --rev wrote no ${rev}`);
  say(`  ${path.relative(process.cwd(), rev)}: ${fs.statSync(rev).size} bytes`);
}
