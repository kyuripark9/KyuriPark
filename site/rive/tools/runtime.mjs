#!/usr/bin/env node
// Self-host the Rive web runtime's wasm: copy it out of node_modules into site/public/rive/,
// named for its version, and check that the loader asks for that version.
//
//   node site/rive/tools/runtime.mjs          copy, and report the sizes
//   node site/rive/tools/runtime.mjs --check  only check (exit 1 if a file is missing or stale)
//
// Run it after changing the version of @rive-app/canvas-advanced-lite in site/package.json, then
// set RUNTIME_VERSION in site/src/scripts/rive/index.ts to the same version and delete the old
// rive-<version>*.wasm files. The JavaScript half of the runtime is bundled by Vite from
// node_modules (a dynamic import in the loader); the two halves must be the same version.
//
//   rive-<version>.wasm            the build the loader asks for first
//   rive-<version>-fallback.wasm   the package's rive_fallback.wasm, asked for if the first fails
//                                  to start (the high-level runtime falls back the same way)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const pkgDir = path.join(site, 'node_modules/@rive-app/canvas-advanced-lite');
const { version } = JSON.parse(fs.readFileSync(path.join(pkgDir, 'package.json'), 'utf8'));
const out = path.join(site, 'public/rive');
const check = process.argv.includes('--check');
const loader = fs.readFileSync(path.join(site, 'src/scripts/rive/index.ts'), 'utf8');
const asked = loader.match(/RUNTIME_VERSION = '([^']+)'/)?.[1];
let bad = false;
if (asked !== version) {
  console.error(`src/scripts/rive/index.ts asks for runtime ${asked}; node_modules has ${version}`);
  bad = true;
}
fs.mkdirSync(out, { recursive: true });
const kb = (n) => `${(n / 1000).toFixed(1)} KB`; // KB of 1000 bytes
for (const [from, to] of [
  ['rive.wasm', `rive-${version}.wasm`],
  ['rive_fallback.wasm', `rive-${version}-fallback.wasm`],
]) {
  const bytes = fs.readFileSync(path.join(pkgDir, from));
  const target = path.join(out, to);
  const same = fs.existsSync(target) && fs.readFileSync(target).equals(bytes);
  if (!same && check) {
    console.error(`public/rive/${to} is missing or differs from node_modules`);
    bad = true;
  } else if (!same) fs.writeFileSync(target, bytes);
  console.log(`public/rive/${to}: ${same ? 'up to date' : check ? 'STALE' : 'written'}, ${kb(bytes.length)}, ${kb(zlib.gzipSync(bytes, { level: 9 }).length)} gzipped, ${kb(zlib.brotliCompressSync(bytes).length)} brotli`);
}
const js = fs.readFileSync(path.join(pkgDir, 'canvas_advanced.mjs'));
console.log(`canvas_advanced.mjs (bundled by Vite): ${kb(js.length)}, ${kb(zlib.gzipSync(js, { level: 9 }).length)} gzipped, ${kb(zlib.brotliCompressSync(js).length)} brotli`);
process.exit(bad ? 1 : 0);
