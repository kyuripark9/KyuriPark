// @ts-check
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const root = fileURLToPath(new URL('.', import.meta.url)); // site/
const repo = path.resolve(root, '..');
const assetsDir = path.join(repo, 'assets');
const imagesDir = path.join(assetsDir, 'images');
const labDir = path.join(root, 'src', 'lab');
// Touched when a lab page is added or removed, so the dev server re-reads its routes.
const labStamp = path.join(root, '.astro', 'lab-routes.stamp');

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

const labPages = () =>
  fs.existsSync(labDir)
    ? fs
        .readdirSync(labDir)
        .filter((f) => f.endsWith('.astro') && !f.startsWith('_') && !f.startsWith('.'))
        .map((f) => f.slice(0, -'.astro'.length))
        .sort()
    : [];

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

// Files in public/ that only the lab pages use. The dev server serves them; a build leaves them out.
// rive/proof.riv is the Rive toolchain's proof, published from the Free workspace (watermarked).
const LAB_ONLY = ['rive/proof.riv'];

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

/**
 * Home's intro fetches its story (src/scripts/intro/live.ts) and the Dot Field when the page's
 * module script runs. Only the build knows their hashed names, so this writes them into
 * dist/index.html: a few lines after the intro's head script that add modulepreload links when, and
 * only when, that script has decided the intro plays (html[data-intro=playing]).
 * @param {string} dist
 */
function preloadIntro(dist) {
  const astroDir = path.join(dist, '_astro');
  const home = path.join(dist, 'index.html');
  if (!fs.existsSync(home) || !fs.existsSync(astroDir)) return [];
  const chunks = fs.readdirSync(astroDir).filter((f) => f.endsWith('.js'));
  const read = (f) => fs.readFileSync(path.join(astroDir, f), 'utf8');
  // The intro's story is the live chunk that imports the magpie and persimmon maps (Light Life has
  // a live chunk of its own).
  const story = chunks.find((f) => /^live\./.test(f) && /from"\.\/magpie\./.test(read(f)) && /from"\.\/persimmon\./.test(read(f)));
  const engine = chunks.find((f) => /^dotfield\./.test(f));
  if (!story || !engine) return [];
  /** A chunk and every chunk it imports statically. @param {string} f @param {Set<string>} into */
  const closure = (f, into) => {
    if (into.has(f) || !chunks.includes(f)) return into;
    into.add(f);
    for (const m of read(f).matchAll(/from"\.\/([^"]+\.js)"/g)) closure(m[1], into);
    return into;
  };
  const all = closure(engine, closure(story, new Set()));
  // What the page's own module scripts load anyway is not preloaded again.
  const html = fs.readFileSync(home, 'utf8');
  /** @type {Set<string>} */
  const page = new Set();
  for (const m of html.matchAll(/(?:src|from)\s*=?\s*"\/_astro\/([^"]+\.js)"/g)) closure(m[1], page);
  for (const f of page) all.delete(f);
  const marker = html.indexOf('window.__intro');
  const end = marker === -1 ? -1 : html.indexOf('</script>', marker);
  if (end === -1) return [];
  const list = JSON.stringify([...all].map((f) => `/_astro/${f}`));
  const tag = `<script>document.documentElement.dataset.intro==="playing"&&${list}.forEach(function(h){var l=document.createElement("link");l.rel="modulepreload";l.href=h;document.head.appendChild(l)})</script>`;
  const at = end + '</script>'.length;
  fs.writeFileSync(home, html.slice(0, at) + tag + html.slice(at));
  return [...all];
}

/** @returns {import('astro').AstroIntegration} */
function kyuri() {
  return {
    name: 'kyuri',
    hooks: {
      'astro:config:setup': ({ command, injectRoute, addWatchFile }) => {
        if (command !== 'dev') return; // lab pages are harness pages: never in a production build
        for (const name of labPages()) {
          injectRoute({ pattern: `/lab/${name}/`, entrypoint: path.join(labDir, `${name}.astro`) });
        }
        addWatchFile(labStamp);
      },
      'astro:server:setup': ({ server, logger }) => {
        server.middlewares.use('/media-src', mediaSrc);

        // Routes are injected once, when the config is read. When a lab page is added or removed,
        // touch the stamp: it is a watched file, so Astro restarts in place and reads src/lab again.
        fs.mkdirSync(path.dirname(labStamp), { recursive: true });
        if (!fs.existsSync(labStamp)) fs.writeFileSync(labStamp, '');
        server.watcher.add(labStamp);
        let known = labPages().join('\n');
        /** @param {string} file */
        const onLabChange = (file) => {
          if (path.dirname(file) !== labDir || !file.endsWith('.astro')) return;
          const now = labPages().join('\n');
          if (now === known) return;
          known = now;
          logger.info(`lab pages changed (${path.basename(file)}): reloading routes`);
          fs.writeFileSync(labStamp, String(Date.now()));
        };
        server.watcher.on('add', onLabChange);
        server.watcher.on('unlink', onLabChange);
      },
      'astro:build:done': ({ dir, logger }) => {
        for (const rel of LAB_ONLY) {
          const file = path.join(fileURLToPath(dir), rel);
          if (fs.existsSync(file)) {
            fs.rmSync(file);
            logger.info(`lab only, left out of the build: ${rel}`);
          }
        }
        const preloaded = preloadIntro(fileURLToPath(dir));
        if (preloaded.length) logger.info(`intro: modulepreload on Home when it plays: ${preloaded.join(', ')}`);
        else logger.warn('intro: could not find its chunks, so Home has no modulepreload for it');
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
  // Stylesheets are files, never inlined: inlined, a small stylesheet shared by several pages (the
  // viewer's, the About figure's) was copied into each page's HTML, 3.3 KB over the CSS budget in
  // copies; as files they are one each, cached across pages.
  build: { format: 'directory', inlineStylesheets: 'never' },
  // The toolbar would sit in every screenshot.
  devToolbar: { enabled: false },
  integrations: [
    kyuri(),
    ...(SITE_URL
      ? [sitemap({ filter: (page) => !/^\/(lab|contact|404)\//.test(new URL(page).pathname) })]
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
