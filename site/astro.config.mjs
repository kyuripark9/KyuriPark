// @ts-check
import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const root = fileURLToPath(new URL('.', import.meta.url)); // site/
const repo = path.resolve(root, '..');
const assetsDir = path.join(repo, 'assets');
const imagesDir = path.join(assetsDir, 'images');

// The domain is not known yet. SITE_URL wins; then content/site.json's "siteUrl", so the domain can
// be set as content; then, on Netlify, the site's main address (as build.py did). With none of
// them there is no canonical URL and no sitemap.
function siteUrl() {
  const fromEnv = process.env.SITE_URL?.trim();
  if (fromEnv) return fromEnv;
  try {
    const site = JSON.parse(fs.readFileSync(path.join(repo, 'content', 'site.json'), 'utf8'));
    if (typeof site.siteUrl === 'string' && site.siteUrl.trim()) return site.siteUrl.trim();
  } catch {
    // the content collection reports a broken site.json properly
  }
  if (process.env.NETLIFY === 'true' && process.env.URL?.trim()) return process.env.URL.trim();
  return undefined;
}
const SITE_URL = siteUrl();

const TYPES = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.json': 'application/json',
};

/**
 * GET or HEAD /media-src/<path> answers with assets/images/<path>, with byte ranges, so a video that
 * has not been re-encoded into public/v yet still plays (and seeks) in dev.
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 * @param {() => void} next
 */
function mediaSrc(req, res, next) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  let rel;
  try {
    rel = decodeURIComponent((req.url ?? '/').split('?')[0]);
  } catch {
    res.statusCode = 400;
    return res.end('Bad path');
  }
  const file = path.join(imagesDir, rel);
  if (file !== imagesDir && !file.startsWith(imagesDir + path.sep)) {
    res.statusCode = 403;
    return res.end('Outside assets/images');
  }
  let stat;
  try {
    stat = fs.statSync(file);
  } catch {
    stat = undefined;
  }
  if (!stat?.isFile()) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.end(`No such file: assets/images${rel}`);
  }
  const size = stat.size;
  res.setHeader('Content-Type', TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Last-Modified', stat.mtime.toUTCString());

  let start = 0;
  let end = size - 1;
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
  if (range && (range[1] || range[2])) {
    if (range[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(Number(range[2]), size - 1);
    } else {
      start = Math.max(size - Number(range[2]), 0); // the last n bytes
    }
    if (start > end || start >= size) {
      res.statusCode = 416;
      res.setHeader('Content-Range', `bytes */${size}`);
      return res.end();
    }
    res.statusCode = 206;
    res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
  }
  res.setHeader('Content-Length', String(end - start + 1));
  if (req.method === 'HEAD' || size === 0) return res.end();
  const stream = fs.createReadStream(file, { start, end });
  stream.on('error', () => res.destroy());
  res.on('close', () => stream.destroy());
  stream.pipe(res);
}

const MADE = { avif: 'image/avif', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };
const madeDir = path.join(root, 'node_modules', '.cache', 'dev-images');

/**
 * In dev Astro encodes a picture anew each time it is asked for (0.1 to 0.7 s each). This keeps what it
 * made, by its address and its original's size and time, so a picture that is changed is made again.
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 * @param {() => void} next
 */
function keepImages(req, res, next) {
  const url = new URL(req.originalUrl ?? req.url ?? '/', 'http://localhost');
  const type = MADE[/** @type {keyof typeof MADE} */ (url.searchParams.get('f') ?? '')];
  const href = url.searchParams.get('href') ?? '';
  if (req.method !== 'GET' || !type || !href.startsWith('/@fs/')) return next();
  let file;
  try {
    const stat = fs.statSync(decodeURIComponent(href.slice('/@fs'.length).split('?')[0] ?? ''));
    const key = `${url.search} ${stat.size} ${stat.mtimeMs}`;
    file = path.join(madeDir, createHash('sha1').update(key).digest('hex'));
  } catch {
    return next();
  }
  const kept = file;
  if (fs.existsSync(kept)) {
    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', 'no-cache');
    return res.end(fs.readFileSync(kept));
  }
  /** @type {Buffer[]} */
  const chunks = [];
  const { write, end } = res;
  /** @param {unknown} chunk */
  const take = (chunk) => {
    if (typeof chunk === 'string' || chunk instanceof Uint8Array) chunks.push(Buffer.from(chunk));
  };
  res.write = /** @type {typeof res.write} */ (
    (/** @type {any[]} */ ...args) => (take(args[0]), Reflect.apply(write, res, args))
  );
  res.end = /** @type {typeof res.end} */ (
    (/** @type {any[]} */ ...args) => {
      take(args[0]);
      if (res.statusCode === 200 && chunks.length > 0) {
        try {
          fs.mkdirSync(madeDir, { recursive: true });
          const part = `${kept}.${randomUUID()}`; // whole or not at all
          fs.writeFileSync(part, Buffer.concat(chunks));
          fs.renameSync(part, kept);
        } catch {
          // not kept: it is made again next time
        }
      }
      return Reflect.apply(end, res, args);
    }
  );
  next();
}

const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.svg', '.tiff']);
const TEXT_EXT = new Set(['.html', '.css', '.js', '.mjs', '.json', '.xml', '.txt', '.webmanifest']);

/** Every file under dir, as absolute paths. @param {string} dir @returns {string[]} */
function walk(dir) {
  /** @type {string[]} */
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

/**
 * src/lib/media.ts globs every picture in ../assets/images so a page can ask for any of them by
 * path. The bundler then writes every original (87 MB) into dist/_astro, and Astro removes only the
 * originals it made derivatives of. This removes the rest: any image in dist/_astro whose file name
 * no page, stylesheet or script in dist mentions.
 * @param {string} dist
 */
function pruneUnusedImages(dist) {
  const astroDir = path.join(dist, '_astro');
  if (!fs.existsSync(astroDir)) return { removed: 0, bytes: 0, kept: 0 };
  const skip = ['locked', 'prototypes', 'v', 'fonts'].map((d) => path.join(dist, d) + path.sep);
  let text = '';
  for (const file of walk(dist)) {
    if (!TEXT_EXT.has(path.extname(file).toLowerCase())) continue;
    if (skip.some((dir) => file.startsWith(dir))) continue;
    text += fs.readFileSync(file, 'utf8') + '\n';
  }
  let removed = 0;
  let bytes = 0;
  let kept = 0;
  for (const file of walk(astroDir)) {
    if (!IMAGE_EXT.has(path.extname(file).toLowerCase())) continue;
    const name = path.basename(file);
    // A file name in a URL may be percent-encoded (a space, a bracket).
    if (text.includes(name) || text.includes(encodeURI(name))) {
      kept += 1;
      continue;
    }
    bytes += fs.statSync(file).size;
    fs.unlinkSync(file);
    removed += 1;
  }
  return { removed, bytes, kept };
}

/** @returns {import('astro').AstroIntegration} */
function kyuri() {
  return {
    name: 'kyuri',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use('/media-src', mediaSrc);
        server.middlewares.use('/_image', keepImages);
      },
      'astro:build:done': ({ dir, logger }) => {
        const { removed, bytes, kept } = pruneUnusedImages(fileURLToPath(dir));
        logger.info(
          `images: kept ${kept} in _astro, removed ${removed} unused originals (${(bytes / 1e6).toFixed(1)} MB)`,
        );
      },
    },
  };
}

export default defineConfig({
  site: SITE_URL,
  output: 'static',
  trailingSlash: 'always',
  // The one stylesheet is a file, cached across pages, never inlined into each.
  build: { format: 'directory', inlineStylesheets: 'never' },
  // Version 1 is served on 8000 and version 2 on 4321: this one has its own port.
  server: { port: 4322 },
  // The toolbar would sit in every screenshot.
  devToolbar: { enabled: false },
  integrations: [
    kyuri(),
    ...(SITE_URL
      ? [sitemap({ filter: (page) => !/^\/(contact|404)\//.test(new URL(page).pathname) })]
      : []),
  ],
  vite: {
    server: {
      // If the port is taken, fail and say so: a dev server that quietly moves to the next port
      // leaves everyone looking at the wrong one.
      strictPort: true,
      fs: {
        // ../assets holds the pictures (astro:assets) and the dot maps (JSON).
        allow: [root, assetsDir],
      },
    },
  },
});
