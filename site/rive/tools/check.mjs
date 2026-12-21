#!/usr/bin/env node
// The gate for a production build: is everything Rive ships what it should be?
//
//   node site/rive/tools/check.mjs                    exit 1 if anything below fails
//   node site/rive/tools/check.mjs --allow-watermark  a watermarked .riv only warns (while the
//                                                     workspace is on the Free plan)
//
// Meant for the site's prebuild (package.json: "prebuild": "... && node rive/tools/check.mjs").
// It needs no login and no network, and does not run the Rive CLI.
//
//   1. No file in site/public/rive/*.riv carries Rive's splash screen. A publish from a Free
//      workspace adds it (three artboards and a global view model named RiveCLIBootUp): through
//      the lite runtime it covers the scene with a black rectangle for about 2.3 s at every mount.
//   2. Every scene's scene.rml is what its template and config generate now, and each scene named
//      in SHIPPED has a .riv in site/public/rive.
//   3. The stills written by scripts are fresh (kkachibap's still.svg, magpie-mark's dots).
//   4. The runtime's wasm in site/public/rive is the installed package's, and the loader asks
//      for that version (runtime.mjs --check).

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { expand } from './rml.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const scenes = path.resolve(here, '..');
const site = path.resolve(here, '../..');
const PUBLIC = path.join(site, 'public/rive');
/** The scenes the site mounts: each must have its file. (site/rive/proof is the generator's example, not shipped.) */
const SHIPPED = ['magpie-mark', 'kkachibap'];
const allowWatermark = process.argv.includes('--allow-watermark');

let failed = 0;
const ok = (line) => console.log(`ok    ${line}`);
const warn = (line) => console.log(`warn  ${line}`);
const fail = (line) => {
  failed += 1;
  console.log(`FAIL  ${line}`);
};
const rel = (file) => path.relative(process.cwd(), file);

// 1. Watermarks.
const published = fs.existsSync(PUBLIC) ? fs.readdirSync(PUBLIC).filter((name) => name.endsWith('.riv')) : [];
for (const name of published) {
  const bytes = fs.readFileSync(path.join(PUBLIC, name));
  if (bytes.includes('RiveCLIBootUp')) {
    (allowWatermark ? warn : fail)(`${rel(path.join(PUBLIC, name))} carries Rive's splash screen (published from a plan with the watermark): publish it from a paid workspace before it ships`);
  } else ok(`${rel(path.join(PUBLIC, name))}: ${bytes.length} bytes, no splash screen`);
}
for (const name of SHIPPED) if (!published.includes(`${name}.riv`)) fail(`${rel(path.join(PUBLIC, `${name}.riv`))} is missing: node site/rive/tools/build.mjs site/rive/${name} --publish`);

// 2. Generated scenes.
for (const entry of fs.readdirSync(scenes, { withFileTypes: true })) {
  const dir = path.join(scenes, entry.name);
  if (!entry.isDirectory() || !fs.existsSync(path.join(dir, 'rive.yaml')) || !fs.existsSync(path.join(dir, 'scene.config.mjs'))) continue;
  try {
    const config = (await import(pathToFileURL(path.join(dir, 'scene.config.mjs')).href)).default;
    const template = fs.readFileSync(path.join(dir, 'scene.template.xml'), 'utf8');
    const { rml } = expand(config, template, { note: 'Written by site/rive/tools/build.mjs from scene.template.xml and scene.config.mjs. Do not edit: edit those and build again.' });
    const onDisk = fs.existsSync(path.join(dir, 'scene.rml')) ? fs.readFileSync(path.join(dir, 'scene.rml'), 'utf8') : '';
    if (rml === onDisk) ok(`${rel(path.join(dir, 'scene.rml'))} is what its template and config generate`);
    else fail(`${rel(path.join(dir, 'scene.rml'))} is stale: node site/rive/tools/build.mjs ${rel(dir)} (and publish again)`);
  } catch (error) {
    fail(`${rel(dir)}: ${error.message}`);
  }
}

// 3 and 4. The checks other scripts own.
for (const [label, script, args] of [
  ["kkachibap's still.svg", path.join(scenes, 'kkachibap/still.mjs'), ['--check']],
  ["magpie-mark's dots", path.join(scenes, 'magpie-mark/dots.mjs'), ['--check']],
  ['the runtime', path.join(here, 'runtime.mjs'), ['--check']],
]) {
  if (!fs.existsSync(script)) continue;
  const run = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
  if (run.status === 0) ok(`${label}: ${run.stdout.trim().split('\n').pop()}`);
  else fail(`${label}: ${(run.stderr || run.stdout).trim().split('\n').pop()}`);
}

console.log(failed ? `${failed} problem${failed === 1 ? '' : 's'}` : 'all good');
process.exit(failed ? 1 : 0);
