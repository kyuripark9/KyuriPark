// Rive scenes on a page: the runtime and a scene's file arrive late and lazily, and the still
// picture the page already shows is only swapped for the canvas once the canvas has a frame in it.
//
//   import { mountRive } from '@/scripts/rive';
//
//   const scene = mountRive(host, { src: '/rive/magpie-mark.riv', box: [10, 30, 200, 90] });
//   scene.setColor('ink', getComputedStyle(host).color);
//   host.addEventListener('pointerenter', () => scene.setBoolean('hover', true));
//   host.addEventListener('pointerleave', () => scene.setBoolean('hover', false));
//   host.addEventListener('pointerdown', () => scene.fire('press'));
//
// The site's two scenes come ready wired: mountMark() in ./mark.ts (the header logo) and
// mountKkachibap() in ./kkachibap.ts (the footer). A page calls those, not this.
//
// host is an element that holds the still picture (an inline <svg>, an <img>) and nothing that
// must stay clickable above it: the canvas is laid over the still, inside the host, and takes no
// pointer events. The names are properties of the scene's view model ("Scene"): a boolean, a
// number, a colour or a trigger. The scene's state machine is "Main".
//
// What it does, in order:
//   1. Nothing at all under prefers-reduced-motion or Save-Data: the still stays, nothing loads.
//   2. Waits for the first paint and an idle moment, for the host to come near the viewport, and,
//      when `wait` is given, for that long after the window's load event or for the visitor's
//      first sign of intent (the pointer over `intent`, focus inside it, a press or a key
//      anywhere), whichever comes first. Once the runtime is in memory nothing waits for it again.
//      And always for the intro (src/scripts/intro): while <html data-intro="playing"> nothing
//      is fetched and no canvas takes a still's place, so the intro's hand-off lands on the still.
//   3. Brings in the runtime (a dynamic import: about 19 KB of JavaScript gzipped, and 392 KB of
//      wasm from /rive/, both fetched once per visit) and the scene's .riv.
//   4. Draws the first frame into a canvas placed exactly over the still, on the screen's own
//      pixels, then shows the canvas and hides the still in the same frame. The still keeps its
//      place in the layout, so nothing shifts.
//   5. Draws a frame only when the picture has changed. Every frame only while it answers the
//      visitor; a scene moving by itself (its idle, a breeze: stepped dots) is asked about 24
//      times a second and drawn only when a dot has changed; one that is waiting (for its idle to
//      come round) four times a second, without drawing; one with nothing left to do not at all.
//      Nothing runs while the host is away from the viewport or the tab is hidden.
//   6. Takes itself away on astro:before-swap, unless the host (or an ancestor) is kept across
//      pages with transition:persist. Mounting the same host again returns the same handle.
// A scene speaks to the page through its view model too: `watch` names properties and is told
// when the scene itself changes them (kkachibap's "pecked", fired as a peck begins and ends).
// If anything fails, the still stays and nothing is logged; handle.state says 'failed', and
// mounting that host again tries again. In a built site (not in astro dev) a file that carries
// Rive's splash screen counts as failed: the still stays rather than a black rectangle.
//
// box: the artboard is usually bigger than the still, to give a wingbeat or a hop room. box is the
// artboard's rectangle that lies exactly on the still, in artboard units: [x, y, width, height].
// The canvas covers the whole artboard, so it reaches past the host (it never changes the layout).
// One artboard unit is then (the still's width / box width) CSS px: with the scene's pitch of 10
// units a grid unit, a 60 px wide logo of 20 grid units is drawn at 3 px a dot, as the still is.

import type { AABB, Artboard, File as RiveFile, RiveCanvas, StateMachineInstance, ViewModelInstance, ViewModelInstanceValue, WrappedRenderer } from '@rive-app/canvas-advanced-lite';
import { reducedMotion, saveData } from '@/scripts/lifecycle';

/** The version of @rive-app/canvas-advanced-lite in package.json: its wasm is /rive/rive-<version>.wasm. */
const RUNTIME_VERSION = '2.61.0';
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const WASM = `${BASE}/rive/rive-${RUNTIME_VERSION}.wasm`;
const WASM_FALLBACK = `${BASE}/rive/rive-${RUNTIME_VERSION}-fallback.wasm`;
const SPLASH = 'RiveCLIBootUp'; // the global view model of the splash screen a Free plan's publish adds
const MAX_STEP = 0.1; // seconds: a frame after a pause never jumps further than this
const SLOW_STEP = 0.4; // seconds: the same, for a scene asked by the timer (a timer can be late)
const SLOW_AFTER = 30; // frames in a row with nothing changed, before a scene is asked by the timer
const SLOW_EVERY = 250; // ms between the timer's questions while a scene only waits (its idle timers run on)
const AMBIENT_EVERY = 42; // ms between questions while a scene moves by itself (an idle, a breeze): about 24 a second
const AMBIENT_AFTER = 2500; // ms after the visitor's last input, from which the scene's motion counts as its own
const MAX_CANVAS = 4096; // px a side: past this the scene is not drawn
const SHARP_PIXELS = 700_000; // a canvas is drawn at twice the screen's pixels only if that stays below this many

/**
 * How many canvas pixels to a screen pixel, each way: 1, or 2 where Chrome would otherwise draw
 * the scene's dots lighter than the still's.
 *
 * Measured in Chrome with the header logo and the footer's scene against their SVG stills, at the
 * browser's own pixel ratios from 1 to 4 and at other sizes of the logo. A canvas on the screen's
 * own pixels is the still, pixel for pixel (0 px differ by 2%), at most sizes: Chrome draws both
 * with the same few samples a pixel. But while a dot is between about 4.2 and 5.8 device px wide
 * (the logo from 160% to 210%, the footer's bigger dots at 100%) the canvas's dots come out 6 to
 * 11% lighter than the SVG's, and a little displaced. Drawn at twice the pixels and scaled down
 * by the browser, the canvas is within 1.7% of the still's ink there. Twice the pixels where it
 * is not needed is worse than once (5 to 9% off), so it is done only for a scene that says how
 * big its dots are (RiveOptions.dot), only in that band, and only while the canvas stays small.
 */
function sampling(dot: number | undefined, unit: number, width: number, height: number): number {
  if (!dot) return 1;
  const across = dot * unit; // a dot's width in device px
  if (across < 4.2 || across >= 5.8) return 1;
  return width * height * 4 <= SHARP_PIXELS ? 2 : 1;
}

export interface RiveOptions {
  /** The scene's file, as the page asks for it: '/rive/kkachibap.riv'. */
  src: string;
  /** The artboard to show. Default: the file's own default (its first). */
  artboard?: string;
  /** The state machine to run. Default 'Main'. */
  stateMachine?: string;
  /** The artboard's rectangle that lies on the still: [x, y, width, height] in artboard units. Default: all of it. */
  box?: readonly [number, number, number, number];
  /** The still picture the canvas takes over from: an element, or a selector inside the host. Default: the host's first svg, img or picture. null: there is none, the canvas lies on the host's own box. */
  still?: Element | string | null;
  /** How near the viewport the host must be before anything loads, and to keep drawing: an IntersectionObserver rootMargin. Default '200px'. */
  near?: string;
  /**
   * The diameter of the scene's dots, in artboard units (8.8 in both of the site's scenes), for
   * a scene whose still must be matched to the pixel. Where Chrome would draw dots of that size
   * lighter on a canvas than in the still, the canvas is drawn at twice the pixels (see
   * sampling). Default: none, always the screen's own pixels.
   */
  dot?: number;
  /**
   * Hold the download back, so that it is no part of the page's first load: nothing is fetched
   * until this many ms after the window's load event, or until the visitor shows intent (see
   * `intent`; a press or a key anywhere counts too), whichever comes first. 'intent': only on
   * the pointer over `intent`, a press on it or the focus inside it. Default 0: as soon as the page is
   * quiet. Once the runtime is in memory (a later page of the same visit) there is no wait.
   */
  wait?: number | 'intent';
  /** The element whose hover or focus ends `wait` early (a press or a key anywhere on the page does too). Default: the host. */
  intent?: Element | null;
  /**
   * Properties of the view model to watch: each function is called in the frame its property
   * changed, by the scene's own doing (a trigger the state machine fires, a value it sets) or
   * the page's. This is how a page hears from a scene: the file's states carry no names once
   * published, so the state machine cannot say where it is.
   */
  watch?: Record<string, () => void>;
}

export type RiveState = 'off' | 'waiting' | 'loading' | 'playing' | 'failed' | 'destroyed';

export interface RiveHandle {
  /** Set a boolean of the scene's view model. Before the scene has loaded, the last value is kept and applied when it has. */
  setBoolean(name: string, value: boolean): void;
  /** Set a number of the scene's view model. Kept and applied on load, as a boolean is. */
  setNumber(name: string, value: number): void;
  /**
   * Set a colour of the scene's view model, from any CSS colour: what getComputedStyle gives
   * ('rgb(18, 18, 17)', 'rgba(...)', 'color(srgb ...)'), '#rrggbb', '#rgb', a name. Kept and
   * applied before the first frame, as a boolean is. A value that is no colour is ignored.
   */
  setColor(name: string, value: string): void;
  /** Fire a trigger of the scene's view model. Before the scene has loaded this does nothing: a late answer to an old press would be wrong. */
  fire(name: string): void;
  /** Stop, remove the canvas, show the still again. */
  destroy(): void;
  /** True once the canvas has taken over from the still; false if it never will (reduced motion, Save-Data, a failure, destroyed first). */
  readonly ready: Promise<boolean>;
  /** 'off': reduced motion or Save-Data. 'waiting': for first paint, for `wait`, or to come near the viewport. Then 'loading', 'playing'; or 'failed', 'destroyed'. */
  readonly state: RiveState;
}

// ---------------------------------------------------------------------------------------------
// The runtime and the files: fetched once, shared by every scene on every page of the visit.

let runtime: Promise<RiveCanvas> | undefined;
const files = new Map<string, Promise<Uint8Array>>();

function loadRuntime(): Promise<RiveCanvas> {
  runtime ??= (async () => {
    const { default: init } = await import('@rive-app/canvas-advanced-lite');
    // The module asks locateFile for "canvas_advanced_c2d_only.wasm"; the package ships that file
    // as rive.wasm. printErr: the module's own complaints go nowhere (a failure leaves the still).
    const start = (wasm: string): Promise<RiveCanvas> => init({ locateFile: () => wasm, printErr: () => {} } as Parameters<typeof init>[0]);
    try {
      return await start(WASM);
    } catch {
      return await start(WASM_FALLBACK);
    }
  })();
  runtime.catch(() => {
    runtime = undefined; // a later scene may try again
  });
  return runtime;
}

function loadFile(src: string): Promise<Uint8Array> {
  let bytes = files.get(src);
  if (!bytes) {
    bytes = fetch(src).then(async (response) => {
      if (!response.ok) throw new Error(`${src}: ${response.status}`);
      return new Uint8Array(await response.arrayBuffer());
    });
    bytes.catch(() => files.delete(src));
    files.set(src, bytes);
  }
  return bytes;
}

/**
 * Give the page its turn: what follows runs in a task of its own. Starting a scene is the
 * runtime waking, the file being read, the scene being built and its first frame drawn; in one
 * piece that was a task of 114 ms on a phone four times slower than this Mac (one frame of
 * 100 ms). Taken apart at these breaths, no piece is over 50 ms there.
 */
const breath = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

/** After the first paint, when the page has a quiet moment. Never resolves in a hidden tab until it shows. */
function quietMoment(): Promise<void> {
  return new Promise((resolve) => {
    const idle = (): void => {
      if (typeof requestIdleCallback === 'function') requestIdleCallback(() => resolve(), { timeout: 2000 });
      else setTimeout(resolve, 200);
    };
    requestAnimationFrame(() => requestAnimationFrame(idle));
  });
}

/**
 * When the intro is not playing (at once, if it is not). The intro says so on <html>: data-intro
 * is "playing" while it runs, and the attribute goes when it ends (the document then gets an
 * "intro:done" event) or when a navigation swaps the page under it.
 */
function afterIntro(): Promise<void> {
  const root = document.documentElement;
  const playing = (): boolean => root.dataset.intro === 'playing';
  if (!playing()) return Promise.resolve();
  return new Promise((resolve) => {
    const done = (): void => {
      if (playing()) return;
      watcher.disconnect();
      document.removeEventListener('intro:done', done);
      resolve();
    };
    const watcher = new MutationObserver(done);
    watcher.observe(root, { attributes: true, attributeFilter: ['data-intro'] });
    document.addEventListener('intro:done', done);
  });
}

// ---------------------------------------------------------------------------------------------
// Colours: any CSS colour to alpha, red, green, blue (0 to 255 each).

type Colour = readonly [a: number, r: number, g: number, b: number];
let probe: CanvasRenderingContext2D | null | undefined;

function parseColour(value: string): Colour | null {
  const text = value.trim().toLowerCase();
  const hex = /^#([0-9a-f]{3,8})$/.exec(text)?.[1];
  if (hex && hex.length !== 5 && hex.length !== 7) {
    const wide = hex.length <= 4 ? [...hex].map((digit) => digit + digit).join('') : hex;
    const part = (i: number): number => parseInt(wide.slice(i, i + 2), 16);
    return [wide.length === 8 ? part(6) : 255, part(0), part(2), part(4)];
  }
  const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(text);
  if (rgb) {
    const alpha = rgb[4] === undefined ? 1 : rgb[4].endsWith('%') ? parseFloat(rgb[4]) / 100 : parseFloat(rgb[4]);
    const byte = (n: number): number => Math.max(0, Math.min(255, Math.round(n)));
    return [byte(alpha * 255), byte(Number(rgb[1])), byte(Number(rgb[2])), byte(Number(rgb[3]))];
  }
  // Anything else the browser can paint (a name, color(srgb ...), hsl(...)): paint a pixel and read it.
  if (typeof CSS === 'undefined' || !CSS.supports('color', text)) return null;
  probe ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!probe) return null;
  probe.canvas.width = 1; // clears it
  probe.fillStyle = text;
  probe.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0, a = 0] = probe.getImageData(0, 0, 1, 1).data;
  if (a === 0) return [0, 0, 0, 0];
  const whole = (n: number): number => Math.round((n * 255) / a); // the canvas keeps colours multiplied by alpha
  return [a, whole(r), whole(g), whole(b)];
}

// ---------------------------------------------------------------------------------------------
// One clock for every scene: the runtime wants its queued drawing flushed once a frame.

/**
 * 'fast': asked every animation frame (an answer to the visitor). 'paint': once in the next frame,
 * to draw. 'ambient': by the timer at about 24 a second (the scene moving by itself: its stepped
 * dots need no more). 'slow': by the timer, four times a second (waiting). 'rest': not asked.
 */
type Pace = 'fast' | 'paint' | 'ambient' | 'slow' | 'rest';
type Value = boolean | number | Colour;

interface Scene {
  /** Advance, and draw if the picture changed (in an animation frame only): the pace it wants next. */
  frame(now: number, painting: boolean): Pace;
  /** The host is near the viewport. */
  near: boolean;
  pace: Pace;
}

const scenes = new Set<Scene>();
let rive: RiveCanvas | undefined;
let request = 0;
let timer = 0;
let timerEvery = 0;

function tick(now: number, painting: boolean): void {
  for (const scene of scenes) {
    if (scene.pace !== 'rest') scene.pace = scene.frame(now, painting);
  }
  if (painting) rive?.resolveAnimationFrame();
  plan();
}

/** Ask for the next tick: an animation frame while any scene is moving, the timer while some only wait. */
function plan(): void {
  if (document.hidden) return; // visibilitychange starts it again
  let fast = false;
  let ambient = false;
  let slow = false;
  for (const scene of scenes) {
    if (scene.pace === 'fast' || scene.pace === 'paint') fast = true;
    else if (scene.pace === 'ambient') ambient = true;
    else if (scene.pace === 'slow') slow = true;
  }
  if (fast) {
    if (timer) {
      clearTimeout(timer);
      timer = 0;
    }
    request ||= requestAnimationFrame((now) => {
      request = 0;
      tick(now, true);
    });
    return;
  }
  if (request) return;
  const every = ambient ? AMBIENT_EVERY : slow ? SLOW_EVERY : 0;
  if (!every) return;
  if (timer && timerEvery <= every) return;
  clearTimeout(timer);
  timerEvery = every;
  timer = window.setTimeout(() => {
    timer = 0;
    tick(performance.now(), false);
  }, every);
}

/** Something may have changed in this scene: ask it every frame again (if it is near the viewport). */
function wake(scene: Scene): void {
  scene.pace = scene.near ? 'fast' : 'rest';
  plan();
}

// ---------------------------------------------------------------------------------------------

const mounted = new WeakMap<HTMLElement, RiveHandle>();
const live = new Set<{ host: HTMLElement; destroy: () => void }>();
let listening = false;

function listen(): void {
  if (listening) return;
  listening = true;
  // A page is leaving: everything goes, except what the next page keeps.
  document.addEventListener('astro:before-swap', () => {
    for (const entry of [...live]) {
      if (!entry.host.closest('[data-astro-transition-persist]')) entry.destroy();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) for (const scene of scenes) wake(scene);
  });
}

const OFF: RiveHandle = {
  setBoolean() {},
  setNumber() {},
  setColor() {},
  fire() {},
  destroy() {},
  ready: Promise.resolve(false),
  state: 'off',
};

/**
 * Put a Rive scene over the still picture in host. Returns at once; see the top of this file.
 */
export function mountRive(host: HTMLElement, options: RiveOptions): RiveHandle {
  if (typeof window === 'undefined' || typeof document === 'undefined') return OFF;
  const existing = mounted.get(host);
  if (existing && existing.state !== 'destroyed' && existing.state !== 'failed') return existing;
  existing?.destroy(); // a failed one: clear it away and try again
  if (reducedMotion() || saveData()) return OFF;
  listen();

  let state: RiveState = 'waiting';
  let settle: (playing: boolean) => void = () => {};
  const ready = new Promise<boolean>((resolve) => {
    settle = resolve;
  });
  const values = new Map<string, Value>(); // set before the scene was there
  const stop = new AbortController();
  let near = false;
  let held = false; // by `wait`
  let scene: ReturnType<typeof build> | undefined;
  let observer: IntersectionObserver | undefined;
  let resizes: ResizeObserver | undefined;

  const still = (): Element | null => {
    if (options.still === null) return null;
    if (options.still instanceof Element) return options.still;
    return host.querySelector(options.still ?? 'svg, img, picture');
  };

  /** Let go of everything but the state. */
  const release = (): void => {
    stop.abort();
    observer?.disconnect();
    resizes?.disconnect();
    live.delete(entry);
    scene?.dispose();
    scene = undefined;
  };
  const destroy = (): void => {
    if (state === 'destroyed') return;
    const settled = state === 'playing' || state === 'failed';
    state = 'destroyed';
    release();
    if (mounted.get(host) === handle) mounted.delete(host);
    if (!settled) settle(false);
  };
  const entry = { host, destroy };
  live.add(entry);

  const fail = (): void => {
    if (state === 'destroyed') return;
    state = 'failed'; // stays in `mounted`, so the page can read it; the next mountRive starts afresh
    release();
    settle(false);
  };

  const start = async (): Promise<void> => {
    if (state !== 'waiting' || held || !near) return;
    state = 'loading';
    try {
      await afterIntro();
      if (state !== 'loading') return;
      const [runtimeModule, bytes] = await Promise.all([loadRuntime(), loadFile(options.src)]);
      await breath();
      if (state !== 'loading') return;
      rive = runtimeModule;
      const file = await runtimeModule.load(bytes);
      await breath();
      if (state !== 'loading') {
        file.unref();
        return;
      }
      // A file published from a plan with Rive's splash screen covers the scene for 2.3 s at
      // every mount (this runtime draws the splash as a black rectangle). The lab plays it; a
      // built site leaves the still instead (site/rive/tools/check.mjs fails such a build first).
      if (!import.meta.env.DEV && file.globalViewModelNames().includes(SPLASH)) {
        file.unref();
        throw new Error('this file carries the splash screen');
      }
      await afterIntro(); // one that began while the files were on their way (a replay)
      if (state !== 'loading') {
        file.unref();
        return;
      }
      scene = build(runtimeModule, file, host, still(), options, () => queueMicrotask(destroy));
      await breath(); // the canvas is in the page, hidden and empty
      if (state !== 'loading' || !scene) return; // destroyed meanwhile: release() has taken the scene away
      scene.layout(); // the page may have moved in that breath
      scene.near = near;
      for (const [name, value] of values) scene.set(name, value);
      values.clear();
      scenes.add(scene);
      // The first frame, drawn now; only then does the canvas take the still's place.
      scene.frame(performance.now(), true);
      runtimeModule.resolveAnimationFrame();
      scene.show();
      state = 'playing';
      // The host changes size, or the window does (a zoom changes the pixel ratio): place it again.
      const place = (): void => {
        if (!scene) return;
        scene.layout();
        wake(scene);
      };
      resizes = new ResizeObserver(place);
      resizes.observe(host);
      window.addEventListener('resize', place, { signal: stop.signal });
      wake(scene);
      settle(true);
    } catch {
      fail();
    }
  };
  const begin = (): void => {
    if (state === 'waiting' && !held && near) void quietMoment().then(start);
  };

  // `wait`: the download is kept out of the page's first load, unless the visitor asks for it.
  if (options.wait && !rive) {
    held = true;
    const go = (): void => {
      if (!held) return;
      held = false;
      begin();
    };
    const on = { signal: stop.signal, passive: true } as const;
    const intent = options.intent ?? host;
    intent.addEventListener('pointerover', go, on);
    intent.addEventListener('focusin', go, on);
    // The wiring may arrive after the pointer has: over `intent` already, on a device that hovers.
    if (matchMedia('(hover: hover)').matches && intent.matches(':hover')) go();
    intent.addEventListener('pointerdown', go, on);
    if (options.wait !== 'intent') {
      // a press or a key anywhere counts too, and so does the clock
      window.addEventListener('pointerdown', go, on);
      window.addEventListener('keydown', go, on);
      const after = options.wait;
      const later = (): void => void window.setTimeout(go, after);
      if (document.readyState === 'complete') later();
      else window.addEventListener('load', later, { signal: stop.signal, once: true });
    }
  }

  // Near the viewport: load (once), and draw. Away from it: rest.
  observer = new IntersectionObserver(
    (entries) => {
      near = entries.some((item) => item.isIntersecting);
      begin();
      if (scene) {
        scene.near = near;
        wake(scene);
      }
    },
    { rootMargin: options.near ?? '200px' },
  );
  observer.observe(host);

  // The visitor asks for less motion while the page is open: back to the still.
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (event) => event.matches && destroy(), { signal: stop.signal });

  const keep = (name: string, value: Value): void => {
    if (scene) scene.set(name, value);
    else if (state === 'waiting' || state === 'loading') values.set(name, value);
  };
  const handle: RiveHandle = {
    setBoolean: keep,
    setNumber: keep,
    setColor(name, value) {
      const colour = parseColour(value);
      if (colour) keep(name, colour);
    },
    fire(name) {
      scene?.fire(name);
    },
    destroy,
    ready,
    get state() {
      return state;
    },
  };
  mounted.set(host, handle);
  return handle;
}

// ---------------------------------------------------------------------------------------------
// One scene: a file's artboard, its state machine, its view model, a canvas.

function build(runtimeModule: RiveCanvas, file: RiveFile, host: HTMLElement, stillElement: Element | null, options: RiveOptions, gone: () => void) {
  const artboard: Artboard = options.artboard ? file.artboardByName(options.artboard) : file.defaultArtboard();
  if (!artboard) throw new Error('no artboard');
  const definition = artboard.stateMachineByName(options.stateMachine ?? 'Main');
  if (!definition) throw new Error('no state machine');
  const machine: StateMachineInstance = new runtimeModule.StateMachineInstance(definition, artboard);

  // The artboard's view model, and the file's global ones (a watermarked file's splash screen
  // is driven by one), bound as the high-level runtime's autoBind binds them. The instances made
  // here are the page's to give back (the view models themselves stay the file's).
  const viewModel = file.defaultArtboardViewModel(artboard);
  const instance: ViewModelInstance | null = viewModel ? viewModel.defaultInstance() : null;
  if (instance) machine.setViewModelInstance(instance);
  const globals: ViewModelInstance[] = [];
  for (const name of file.globalViewModelNames()) {
    const global = file.viewModelByName(name)?.defaultInstance();
    if (global) {
      machine.setGlobalViewModelInstance(name, global);
      globals.push(global);
    }
  }
  machine.bind();
  const watched: [ViewModelInstanceValue, () => void][] = [];
  for (const [name, changed] of Object.entries(options.watch ?? {})) {
    try {
      const property = instance?.trigger(name) ?? instance?.boolean(name) ?? instance?.number(name) ?? instance?.color(name);
      if (property) watched.push([property, changed]);
    } catch {
      // no such property: nothing to hear
    }
  }

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.rive = options.src;
  // No size until layout() gives it one: a canvas is 300 x 150 by default, and for the moment
  // between the append and the layout that box could reach past the window's right edge. A
  // phone answers a page wider than its window by zooming out and clamping the scroll position
  // (measured: the page jumped 381 px up as the footer's scene was mounted).
  Object.assign(canvas.style, { position: 'absolute', left: '0', top: '0', width: '0', height: '0', pointerEvents: 'none', visibility: 'hidden', maxWidth: 'none', maxHeight: 'none' });
  const hostWasStatic = getComputedStyle(host).position === 'static';
  if (hostWasStatic) host.style.position = 'relative';
  host.append(canvas);
  const renderer: WrappedRenderer = runtimeModule.makeRenderer(canvas);

  const bounds = artboard.bounds;
  const box = options.box ?? [bounds.minX, bounds.minY, bounds.maxX - bounds.minX, bounds.maxY - bounds.minY];
  let frame: AABB = { minX: 0, minY: 0, maxX: 1, maxY: 1 };
  let drawable = false;
  let stale = true; // the canvas does not show the artboard as it is now
  let last = 0;
  let quiet = 0; // frames in a row in which the state machine had nothing more to do
  let same = 0; // frames in a row in which the picture did not change
  let input = performance.now(); // the visitor's last change to the scene (and its mounting)
  let placed = '';

  // Where the canvas goes: the artboard's box on the still's box, counted in the screen's own
  // pixels. The canvas starts a whole number of device pixels from the still's corner and is a
  // whole number of them wide, so the browser snaps the two to the screen the same way at any
  // pixel ratio (125% and 150% display scaling too) and wherever the page is scrolled; the
  // artboard's place inside the canvas makes up the fraction.
  const layout = (): void => {
    const reference = (stillElement ?? host).getBoundingClientRect();
    const frameOfHost = host.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const whole = (n: number): number => Math.round(n * 1e4) / 1e4; // 2.9999999 is 3
    const unit = (reference.width * dpr) / box[2]; // device px per artboard unit
    drawable = unit > 0 && Number.isFinite(unit);
    if (!drawable) return;
    const artWidth = (bounds.maxX - bounds.minX) * unit;
    const artHeight = (bounds.maxY - bounds.minY) * unit;
    const originX = (bounds.minX - box[0]) * unit; // the artboard's corner from the still's corner, device px
    const originY = (reference.height * dpr - box[3] * unit) / 2 + (bounds.minY - box[1]) * unit;
    const left = Math.floor(whole(originX));
    const top = Math.floor(whole(originY));
    const width = Math.ceil(whole(originX + artWidth)) - left;
    const height = Math.ceil(whole(originY + artHeight)) - top;
    const sample = sampling(options.dot, unit, width, height);
    drawable = width > 0 && height > 0 && width * sample <= MAX_CANVAS && height * sample <= MAX_CANVAS;
    if (!drawable) return;
    const x = reference.left - frameOfHost.left - host.clientLeft + left / dpr; // CSS px, in the host
    const y = reference.top - frameOfHost.top - host.clientTop + top / dpr;
    const now = [width * sample, height * sample, dpr, x.toFixed(3), y.toFixed(3), originX.toFixed(3), originY.toFixed(3)].join(' ');
    if (now === placed) return;
    placed = now;
    if (canvas.width !== width * sample) canvas.width = width * sample;
    if (canvas.height !== height * sample) canvas.height = height * sample;
    canvas.style.width = `${width / dpr}px`;
    canvas.style.height = `${height / dpr}px`;
    canvas.style.left = `${x}px`;
    canvas.style.top = `${y}px`;
    frame = {
      minX: (originX - left) * sample,
      minY: (originY - top) * sample,
      maxX: (originX - left + artWidth) * sample,
      maxY: (originY - top + artHeight) * sample,
    };
    stale = true; // sizing a canvas clears it
  };
  layout();

  const touched = (scene: Scene): void => {
    quiet = 0;
    same = 0;
    input = performance.now();
    wake(scene);
  };

  return {
    near: false,
    pace: 'rest' as Pace,
    layout,
    /** The canvas takes the still's place. */
    show(): void {
      canvas.style.visibility = 'visible';
      if (stillElement instanceof HTMLElement || stillElement instanceof SVGElement) stillElement.style.visibility = 'hidden';
    },
    frame(now: number, painting: boolean): Pace {
      if (!host.isConnected) {
        gone(); // taken out of the page without a swap
        return 'rest';
      }
      // An animation frame's time can be a little earlier than the clock read before it.
      const step = last ? Math.min(Math.max(0, (now - last) / 1000), same >= SLOW_AFTER ? SLOW_STEP : MAX_STEP) : 0;
      last = now;
      const moving = machine.advanceAndApply(step);
      // What the scene itself changed in its view model (as the high-level runtime's observers
      // are told: the flag is read and cleared once a frame).
      for (const [property, changed] of watched) {
        if (!property.hasChanged) continue;
        property.clearChanges();
        changed();
      }
      if (artboard.didChange()) {
        stale = true;
        same = 0;
      } else same += 1;
      if (stale && painting && drawable) {
        renderer.beginFrame();
        renderer.save();
        renderer.align(runtimeModule.Fit.fill, runtimeModule.Alignment.topLeft, frame, bounds);
        artboard.draw(renderer);
        renderer.restore();
        renderer.flush();
        stale = false;
      }
      const own = now - input > AMBIENT_AFTER;
      if (stale && drawable) return own ? 'paint' : 'fast'; // changed on the timer: draw it in the next frame
      // Nothing more to do for two frames running: asleep until a value changes.
      quiet = moving ? 0 : quiet + 1;
      if (quiet >= 2) {
        last = 0;
        return 'rest';
      }
      return same >= SLOW_AFTER ? 'slow' : own ? 'ambient' : 'fast';
    },
    set(name: string, value: Value): void {
      if (!instance) return;
      try {
        if (typeof value === 'boolean') {
          const property = instance.boolean(name);
          if (!property || property.value === value) return;
          property.value = value;
        } else if (typeof value === 'number') {
          const property = instance.number(name);
          if (!property || property.value === value) return;
          property.value = value;
        } else {
          const property = instance.color(name);
          const [a, r, g, b] = value;
          if (!property || property.value >>> 0 === ((a << 24) | (r << 16) | (g << 8) | b) >>> 0) return;
          property.argb(a, r, g, b);
        }
      } catch {
        return;
      }
      touched(this);
    },
    fire(name: string): void {
      if (!instance) return;
      try {
        const trigger = instance.trigger(name);
        if (!trigger) return;
        trigger.trigger();
      } catch {
        return;
      }
      touched(this);
    },
    dispose(): void {
      scenes.delete(this);
      if (stillElement instanceof HTMLElement || stillElement instanceof SVGElement) stillElement.style.visibility = '';
      canvas.remove();
      if (hostWasStatic) host.style.position = '';
      // As the high-level runtime lets go of them: what was made with new or drawn from the file
      // is deleted, what is counted (an instance of a view model, the file) is unreferenced.
      const releases = [() => renderer.delete(), () => machine.delete(), () => instance?.unref(), ...globals.map((global) => () => global.unref()), () => artboard.delete(), () => file.unref()];
      for (const release of releases) {
        try {
          release();
        } catch {
          // already gone
        }
      }
    },
  };
}
