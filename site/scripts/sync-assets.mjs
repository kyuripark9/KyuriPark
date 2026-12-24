#!/usr/bin/env node
// Copies what the site serves as it is from ../assets into public/ (all of it git-ignored):
// the fonts, the prototypes, NBCUniversal's sealed files, lock.js, the icons, the
// pointer's drawings, the resume and the default share image. Incremental: a file whose size and modified time match is
// left alone. A synced folder holds only what this script puts there: anything else in it is removed.
//
//   npm run sync          (also runs before dev and build)
//   node scripts/sync-assets.mjs --quiet
//
// Pictures are not copied: pages ask for them through src/lib/media.ts (astro:assets).
// Videos are not copied either: the re-encoded ones are committed under public/v.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const assets = path.resolve(site, '..', 'assets');
const pub = path.join(site, 'public');
const quiet = process.argv.includes('--quiet');

/** Single files: [from, relative to assets] → [to, relative to public]. */
const FILES = [
  // The site's two families.
  ['fonts/dm-serif-display-400.woff2', 'fonts/dm-serif-display-400.woff2'],
  ['fonts/dm-serif-text-400.woff2', 'fonts/dm-serif-text-400.woff2'],
  ['fonts/libre-franklin-light.woff2', 'fonts/libre-franklin-light.woff2'],
  ['fonts/libre-franklin-400.woff2', 'fonts/libre-franklin-400.woff2'],
  ['fonts/libre-franklin-500.woff2', 'fonts/libre-franklin-500.woff2'],
  ['fonts/libre-franklin-400-italic.woff2', 'fonts/libre-franklin-400-italic.woff2'],
  // The Light Life prototype asks for ../../fonts/switzer-var.woff2 (and dm-serif-display-400,
  // above), and prototypes are served as they are: the same file, at the address it expects.
  ['fonts/switzer-var.woff2', 'fonts/switzer-var.woff2'],
  // The word TypeLab's page fills in, set in a font made with it.
  ['fonts/amibes-display-400.woff2', 'fonts/amibes-display-400.woff2'],
  ['fonts/LICENSE-amibes-display.txt', 'fonts/LICENSE-amibes-display.txt'],
  // With Switzer, the two typefaces of TypeLab's Try it (lib/faces.ts).
  ['fonts/bodoni-moda-var.woff2', 'fonts/bodoni-moda-var.woff2'],
  ['fonts/LICENSE-bodoni-moda.txt', 'fonts/LICENSE-bodoni-moda.txt'],
  // Their licences travel with them.
  ['fonts/LICENSE-dm-serif-display.txt', 'fonts/LICENSE-dm-serif-display.txt'],
  ['fonts/LICENSE-libre-franklin.txt', 'fonts/LICENSE-libre-franklin.txt'],
  ['fonts/LICENSE-switzer.txt', 'fonts/LICENSE-switzer.txt'],
  // The lock, kept exactly as it works now. Its waiting screen's bird is src/scripts/flight.js.
  ['js/lock.js', 'legacy/lock.js'],
  ['Kyuri-Park-Resume.pdf', 'Kyuri-Park-Resume.pdf'],
  ['images/og.png', 'og.png'],
];

/** Whole folders: [from, relative to assets] → [to, relative to public]. */
const FOLDERS = [
  ['prototypes', 'prototypes'],
  ['locked/nbcuniversal', 'locked/nbcuniversal'],
  ['icons', 'icons'],
  // The pointer's drawings: scripts/cursor.js reads a file's state and tone from its name.
  ['cursors', 'cursors'],
];

/** Folders under public/ that hold nothing but synced files: strays in them are removed. */
const OWNED = ['fonts', 'prototypes', 'locked', 'legacy', 'icons', 'cursors'];

const skip = (name) => name === '.DS_Store' || name === 'Thumbs.db';

/** Every file under dir, relative to dir, with forward slashes. */
function walk(dir, prefix = '') {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip(entry.name)) continue;
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...walk(path.join(dir, entry.name), rel));
    else if (entry.isFile()) out.push(rel);
  }
  return out;
}

const plan = new Map(); // to (relative to public) → from (absolute)
const missing = [];

for (const [from, to] of FILES) {
  const source = path.join(assets, from);
  if (fs.existsSync(source)) plan.set(to, source);
  else missing.push(`assets/${from}`);
}
for (const [from, to] of FOLDERS) {
  const source = path.join(assets, from);
  if (!fs.existsSync(source)) {
    missing.push(`assets/${from}/`);
    continue;
  }
  for (const rel of walk(source)) plan.set(`${to}/${rel}`, path.join(source, rel));
}

if (missing.length) {
  console.error(`sync-assets: missing in the repo:\n  ${missing.join('\n  ')}`);
  process.exit(1);
}

let copied = 0;
let same = 0;
let bytes = 0;
for (const [to, source] of plan) {
  const target = path.join(pub, to);
  const from = fs.statSync(source);
  let have;
  try {
    have = fs.statSync(target);
  } catch {
    have = undefined;
  }
  // Modified times are compared to the second: some file systems keep no finer.
  if (
    have?.isFile() &&
    have.size === from.size &&
    Math.floor(have.mtimeMs / 1000) === Math.floor(from.mtimeMs / 1000)
  ) {
    same += 1;
    continue;
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
  fs.utimesSync(target, from.atime, from.mtime);
  copied += 1;
  bytes += from.size;
}

// Take away what is no longer in the plan, then the folders that emptied.
let removed = 0;
function prune(dir, rel) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const relPath = `${rel}/${entry.name}`;
    if (entry.isDirectory()) {
      prune(full, relPath);
      if (fs.readdirSync(full).length === 0) fs.rmdirSync(full);
    } else if (!plan.has(relPath)) {
      fs.unlinkSync(full);
      removed += 1;
    }
  }
}
for (const dir of OWNED) prune(path.join(pub, dir), dir);

// public/v holds the committed videos: make sure the folder is there, and never touch what is in it.
fs.mkdirSync(path.join(pub, 'v'), { recursive: true });

if (!quiet) {
  const mb = (bytes / 1e6).toFixed(1);
  console.log(
    `sync-assets: ${plan.size} files in public/ (${copied} copied, ${mb} MB; ${same} unchanged; ${removed} removed)`,
  );
}
