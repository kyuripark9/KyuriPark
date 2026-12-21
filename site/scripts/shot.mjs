#!/usr/bin/env node
// Screenshots and timed frames of a page, with the system's Google Chrome (playwright-core,
// channel "chrome", headless). One file, no setup. Run it with --help.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const BASE = 'http://localhost:4321';

const HELP = `
shot.mjs: look at a page. Screenshots, frame sequences, and a console check.

  node scripts/shot.mjs --url <path or URL> --out <file.png> [options]

Page
  --url <path|URL>     /work/typelab/ (on ${BASE}) or a full URL. Required.
  --w <px>             viewport width (1440)
  --h <px>             viewport height (900)
  --dpr <n>            device pixel ratio (1)
  --reduced            prefers-reduced-motion: reduce
  --touch              a phone: touch, no hover, a mobile user agent
  --storage "k=v"      set a sessionStorage item before the page's scripts run (repeatable)

Before the picture, in this order
  --wait <ms>          pause after the page has loaded (600; 0 for --frames with no --click or --hover)
  --scroll <y>         scroll to y pixels
  --hover <selector>   move the pointer onto an element
  --focus <selector>   focus an element as the keyboard would (so :focus-visible shows)
  --click <selector>   click an element
  --press <Key>        press a key: Tab, Enter, Escape, ArrowRight, Shift+Tab... (repeatable, in order)
  --settle <ms>        pause after those actions (350, when there were any)
  (With --frames, the hover and the click come last instead: they start the sequence.)

The picture
  --out <file.png>     where to write it. Folders are made. Optional with --eval or --console.
  --full               the whole page, not just the window (scrolls through it first, so lazy pictures load)
  --frames <n>         a sequence instead of one picture: name-00.png, name-01.png, ...
  --every <ms>         the time between frames (100). Frames start as the page arrives (before its
                       pictures and fonts have loaded), or, when --click or --hover is given, at that
                       click or hover on the loaded page. Each frame's real time is printed.

Checks
  --eval "<js>"        run in the page after the actions; the result is printed as JSON.
                       An expression, or statements with a return: "document.title",
                       "const r = document.querySelector('h1').getBoundingClientRect(); return r.top"
  --console            print console errors, page errors and failed requests; exit 1 if there are any
  --timeout <ms>       how long to wait for the page (30000)
  --help

Exit codes: 0 fine, 1 --console found problems, 2 could not run (bad flags, no server, no element).

Examples (SHOTS is your screenshot folder)
  # the same page at phone and desktop width
  node scripts/shot.mjs --url / --w 390 --h 844 --touch --out $SHOTS/home-390.png
  node scripts/shot.mjs --url / --w 1440 --out $SHOTS/home-1440.png

  # the whole page, with reduced motion
  node scripts/shot.mjs --url /about/ --full --reduced --out $SHOTS/about-full.png

  # a hover state, and the keyboard's focus ring
  node scripts/shot.mjs --url / --hover ".plate:nth-child(2)" --out $SHOTS/plate-hover.png
  node scripts/shot.mjs --url / --press Tab --press Tab --out $SHOTS/focus.png

  # motion: 12 frames, 80 ms apart, from the first paint (the intro), then from a click (a transition)
  node scripts/shot.mjs --url "/?intro" --frames 12 --every 80 --out $SHOTS/intro.png
  node scripts/shot.mjs --url / --click "a[href='/work/typelab/']" --frames 10 --every 60 --out $SHOTS/to-typelab.png

  # a page that has already seen the intro; a scroll position; a measurement; a clean console
  node scripts/shot.mjs --url / --storage "intro=seen" --scroll 1200 --out $SHOTS/home-1200.png
  node scripts/shot.mjs --url / --eval "document.querySelectorAll('.plate').length"
  node scripts/shot.mjs --url /work/clack/ --console

  # a lab page (dev only), and the plates reference
  node scripts/shot.mjs --url /lab/plumbing/ --out $SHOTS/lab.png
  node scripts/shot.mjs --url http://localhost:4400/redesign/work-screen/ --out $SHOTS/reference.png
`;

const FLAGS = {
  url: 'string',
  out: 'string',
  w: 'number',
  h: 'number',
  dpr: 'number',
  full: 'boolean',
  reduced: 'boolean',
  touch: 'boolean',
  wait: 'number',
  settle: 'number',
  scroll: 'number',
  hover: 'string',
  focus: 'string',
  click: 'string',
  press: 'list',
  eval: 'string',
  frames: 'number',
  every: 'number',
  console: 'boolean',
  storage: 'list',
  timeout: 'number',
  help: 'boolean',
};

function fail(message) {
  console.error(`shot.mjs: ${message}`);
  process.exit(2);
}

function parse(argv) {
  const options = { press: [], storage: [] };
  for (let i = 0; i < argv.length; i += 1) {
    let arg = argv[i];
    if (arg === '-h') arg = '--help';
    if (!arg.startsWith('--')) fail(`unexpected "${arg}". Run with --help.`);
    let name = arg.slice(2);
    let value;
    const eq = name.indexOf('=');
    if (eq !== -1) {
      value = name.slice(eq + 1);
      name = name.slice(0, eq);
    }
    const kind = FLAGS[name];
    if (!kind) fail(`unknown flag --${name}. Run with --help.`);
    if (kind === 'boolean') {
      options[name] = true;
      continue;
    }
    if (value === undefined) {
      i += 1;
      value = argv[i];
    }
    if (value === undefined) fail(`--${name} needs a value.`);
    if (kind === 'number') {
      const number = Number(value);
      if (!Number.isFinite(number)) fail(`--${name} needs a number, not "${value}".`);
      options[name] = number;
    } else if (kind === 'list') {
      options[name].push(value);
    } else {
      options[name] = value;
    }
  }
  return options;
}

const options = parse(process.argv.slice(2));
if (options.help || process.argv.length <= 2) {
  console.log(HELP);
  process.exit(0);
}
if (!options.url) fail('--url is required. Run with --help.');
if (!options.out && options.eval === undefined && !options.console) {
  fail('give --out <file.png> (or --eval, or --console).');
}
if (options.frames !== undefined && !options.out) fail('--frames needs --out.');
if (options.frames !== undefined && (options.frames < 1 || options.frames > 300)) {
  fail('--frames takes 1 to 300.');
}

const url = /^https?:\/\//i.test(options.url)
  ? options.url
  : BASE + (options.url.startsWith('/') ? '' : '/') + options.url;
const width = options.w ?? 1440;
const height = options.h ?? 900;
const sequence = options.frames !== undefined;
// A sequence with no click or hover starts at the page's first paint: it does not wait for the load.
const fromFirstPaint = sequence && !options.click && !options.hover;
const waitAfterLoad = options.wait ?? (fromFirstPaint ? 0 : 600);
const every = options.every ?? 100;
const timeout = options.timeout ?? 30000;
const out = options.out ? path.resolve(options.out) : undefined;
if (out) fs.mkdirSync(path.dirname(out), { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const problems = [];
let browser;
let exitCode = 0;

try {
  try {
    browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: ['--force-color-profile=srgb', '--hide-scrollbars'],
    });
  } catch (error) {
    fail(`could not start Google Chrome (channel "chrome"): ${String(error.message).split('\n')[0]}`);
  }

  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: options.dpr ?? 1,
    reducedMotion: options.reduced ? 'reduce' : 'no-preference',
    colorScheme: 'light',
    ...(options.touch
      ? {
          hasTouch: true,
          isMobile: true,
          userAgent:
            'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
        }
      : {}),
  });

  for (const item of options.storage) {
    const eq = item.indexOf('=');
    if (eq < 1) fail(`--storage takes "key=value", not "${item}".`);
    await context.addInitScript(
      ([key, value]) => {
        try {
          sessionStorage.setItem(key, value);
        } catch {
          // storage is blocked on this page
        }
      },
      [item.slice(0, eq), item.slice(eq + 1)],
    );
  }

  const page = await context.newPage();
  page.setDefaultTimeout(timeout);

  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const where = message.location()?.url;
    problems.push(`console error: ${message.text()}${where ? ` (${where})` : ''}`);
  });
  page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));
  page.on('requestfailed', (request) => {
    const reason = request.failure()?.errorText ?? 'failed';
    // A video that is paused or swapped out aborts its own request: not a problem.
    if (reason.includes('ERR_ABORTED')) return;
    problems.push(`request failed: ${request.method()} ${request.url()} (${reason})`);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) {
      problems.push(`request failed: ${response.status()} ${response.request().method()} ${response.url()}`);
    }
  });

  try {
    await page.goto(url, { waitUntil: fromFirstPaint ? 'commit' : 'load', timeout });
  } catch (error) {
    fail(`could not open ${url}: ${String(error.message).split('\n')[0]}`);
  }

  const frame = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

  if (!fromFirstPaint) {
    // Web fonts first, so text is measured and drawn in its real face.
    await page.evaluate(() => document.fonts?.ready).catch(() => {});
  }
  if (waitAfterLoad > 0) await sleep(waitAfterLoad);

  if (options.full && !sequence) {
    // Walk down the page so lazy pictures and in-view effects have their turn, then come back.
    await page.evaluate(async () => {
      const step = Math.max(200, Math.floor(window.innerHeight * 0.8));
      for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
        window.scrollTo({ top: y, behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 60));
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
      const pending = [...document.images].filter((image) => !image.complete);
      await Promise.race([
        Promise.all(pending.map((image) => new Promise((r) => { image.onload = image.onerror = r; }))),
        new Promise((r) => setTimeout(r, 4000)),
      ]);
    });
    await sleep(200);
  }

  let acted = false;
  const act = async (what, run) => {
    try {
      await run();
      acted = true;
    } catch (error) {
      fail(`${what}: ${String(error.message).split('\n')[0]}`);
    }
  };

  if (options.scroll !== undefined) {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), options.scroll);
    await frame();
    acted = true;
  }
  const hover = () =>
    options.hover ? act(`--hover "${options.hover}"`, () => page.hover(options.hover)) : undefined;
  const focus = () =>
    options.focus
      ? act(`--focus "${options.focus}"`, async () => {
          // A key press first: the browser then treats the focus as the keyboard's, and shows the ring.
          await page.keyboard.press('Shift');
          await page.focus(options.focus);
        })
      : undefined;
  const click = () =>
    options.click
      ? act(`--click "${options.click}"`, () => page.click(options.click, { noWaitAfter: true }))
      : undefined;
  const press = async () => {
    for (const key of options.press) await act(`--press ${key}`, () => page.keyboard.press(key));
  };

  if (sequence) {
    const ext = path.extname(out) || '.png';
    const stem = out.slice(0, out.length - path.extname(out).length);
    const digits = Math.max(2, String(options.frames - 1).length);
    await focus();
    await press();
    // The hover or click is the starting gun: it comes last, right before frame 00.
    await hover();
    await click();
    // At 1x, straight from the browser's own capture: about 30 ms a frame, so frames keep time.
    // At other pixel ratios that capture comes out at 1x, so page.screenshot does it (about 150 ms).
    const cdp = await context.newCDPSession(page);
    const direct = (options.dpr ?? 1) === 1;
    const capture = () =>
      Promise.race([
        direct
          ? cdp
              .send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true })
              .then((shot) => Buffer.from(shot.data, 'base64'))
          : page.screenshot({ animations: 'allow', caret: 'hide' }),
        // A frame asked for while the browser is swapping documents never comes back: move on.
        sleep(2000).then(() => undefined),
      ]).catch(() => undefined);
    const writes = [];
    const start = Date.now();
    for (let i = 0; i < options.frames; i += 1) {
      const due = start + i * every;
      const now = Date.now();
      if (due > now) await sleep(due - now);
      const at = Date.now() - start;
      const file = `${stem}-${String(i).padStart(digits, '0')}${ext}`;
      const shot = await capture();
      if (!shot) {
        console.log(`${file}  t=${at}ms  (no frame: the page was busy)`);
        continue;
      }
      writes.push(fs.promises.writeFile(file, shot));
      console.log(`${file}  t=${at}ms`);
    }
    await Promise.all(writes);
  } else {
    await hover();
    await focus();
    await click();
    await press();
    if (acted) await sleep(options.settle ?? 350);
  }

  if (options.eval !== undefined) {
    const code = options.eval;
    const body = /\breturn\b/.test(code) ? code : `return (${code}\n)`;
    try {
      const result = await page.evaluate(`(async () => { ${body} })()`);
      console.log(JSON.stringify(result === undefined ? null : result, null, 2));
    } catch (error) {
      fail(`--eval: ${String(error.message).split('\n')[0]}`);
    }
  }

  if (out && !sequence) {
    await page.screenshot({ path: out, fullPage: Boolean(options.full), animations: 'allow', caret: 'hide' });
    console.log(out);
  }

  if (options.console) {
    if (problems.length) {
      console.error(`${problems.length} problem${problems.length === 1 ? '' : 's'} on ${url}:`);
      for (const problem of [...new Set(problems)]) console.error(`  ${problem}`);
      exitCode = 1;
    } else {
      console.log(`console: clean (${url})`);
    }
  }
} catch (error) {
  console.error(`shot.mjs: ${String(error?.message ?? error).split('\n')[0]}`);
  exitCode = 2;
} finally {
  await browser?.close().catch(() => {});
}

process.exit(exitCode);
