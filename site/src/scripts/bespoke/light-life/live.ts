// The Light Life prototype, loaded and driven by the page (asked for by index.ts, on the
// visitor's click: nothing here runs, and nothing under /prototypes/ is fetched, before that).
//
// The prototype is used as it is (assets/prototypes/light-life, served at /prototypes/light-life).
// Its two pages, the lamp and the app, find each other as frames of one parent and talk by
// postMessage: after every change the app tells the lamp what it shows. So the page drives the
// app, and the lamp follows by itself.
//
// The app has no message that sets its time, but it is on our origin, and it has a day it can
// play: its Play button runs the day from first light to an hour after lights out in 12 seconds,
// one requestAnimationFrame at a time, the light on its way all through (never held at a scene).
// The page presses Play once and then is the app's clock for that played day: the app's frame
// request is kept, not scheduled, and called with the time that puts the played day where the
// sun was dragged. The app never plays on by itself and costs nothing while the sun is still.
//
//   hold        while true, the app's requestAnimationFrame hands its callback to us and its
//               performance.now() says 0 (the played day's start); otherwise both are the real ones,
//               so everything else the app does (its first frames, its waking) runs as written
//   Sky.clock   the app's "now" (its status bar's clock, its now tick): the dragged time, on today's date
//
// What is read from the app's page, all by id: #play, #wake-text and #bed-text (the day's two
// ends, for the played day's span: first light is 30 minutes before wake-up, its end an hour after
// lights out), #playhead-time (to check that the app shows the time it was given), #screen (its
// is-intro class: the app lights up the first time it is seen) and #weather-use (a pin until the
// forecast has come). If any of that is not as expected, load() fails and the stills stay.
//
// Also used by the stills' own capture (components/bespoke/light-life/capture.mjs), so a still is
// the app driven exactly as it is here.
import type { Sun } from './sky';

const PLAY_MS = 12000; // the app's played day, in its own milliseconds
const FADE = 30; // minutes of first light before wake-up
const AFTER = 60; // minutes the played day goes on after lights out
const DAY = 1440;

interface SkyClock {
  minutes: number;
  hour: number;
  minute: number;
  second: number;
}
type AppWindow = Window & {
  Sky?: { clock: (zone: string, date?: Date) => SkyClock };
};

export interface Live {
  /** Put the lamp and the app at a time of day (minutes after midnight). */
  show(minutes: number): void;
  /** Take the two pages away. */
  stop(): void;
}

export interface LoadOptions {
  /** The two frames: each has data-ll-src and data-ll-title, and holds its stills. */
  frames: HTMLElement[];
  /** The time to show as soon as the app can. */
  at: () => number;
  /** The sun's times where the app thinks the visitor lives, whenever it says them. */
  onSun?: (sun: Sun) => void;
  signal: AbortSignal;
}

const mod = (n: number): number => ((n % DAY) + DAY) % DAY;
const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

/** "7:00 AM" (the app writes a no-break space) as minutes after midnight. */
function minutesOf(text: string | null | undefined): number {
  const m = /^(\d+):(\d+)\s(AM|PM)$/.exec((text ?? '').trim());
  if (!m) throw new Error(`light-life: not a time: ${text}`);
  return ((Number(m[1]) % 12) + (m[3] === 'PM' ? 12 : 0)) * 60 + Number(m[2]);
}

export interface Driven {
  /** Put the app's played day at a time of day. */
  show(minutes: number): void;
  /** Does the app's playhead say the time it was last given? */
  agrees(): boolean;
}

/** Take the app's played day in hand. */
export function drive(app: HTMLIFrameElement): Driven {
  const win = app.contentWindow as AppWindow | null;
  const doc = app.contentDocument;
  const play = doc?.getElementById('play');
  const head = doc?.getElementById('playhead-time');
  const sky = win?.Sky;
  if (!win || !doc || !play || !head || !sky) throw new Error('light-life: the app is not as expected');

  const raf = win.requestAnimationFrame.bind(win);
  const now = win.performance.now.bind(win.performance);
  const realClock = sky.clock;
  let step: FrameRequestCallback | undefined;
  let hold = false;
  let shown = Number.NaN;

  win.requestAnimationFrame = (callback) => {
    if (!hold) return raf(callback);
    step = callback;
    return 0;
  };
  win.performance.now = () => (hold ? 0 : now());
  sky.clock = (zone, date) => {
    const real = realClock(zone, date);
    if (date !== undefined || Number.isNaN(shown)) return real;
    return { ...real, minutes: shown, hour: Math.floor(shown / 60), minute: Math.floor(shown % 60), second: 0 };
  };

  hold = true;
  try {
    play.click();
  } finally {
    hold = false;
  }
  if (!step) throw new Error('light-life: the app did not start its day');

  const first = mod(minutesOf(doc.getElementById('wake-text')?.textContent) - FADE);
  const span = (mod(minutesOf(doc.getElementById('bed-text')?.textContent) - first) || DAY) + AFTER;

  let along = 0; // how far through the played day, 0 to 1
  return {
    show(minutes) {
      shown = minutes;
      // Under 1, always: at 1 the app's day is over and it goes back to its own clock.
      along = Math.min(0.9999, (minutes - first) / span);
      hold = true;
      try {
        step?.(along * PLAY_MS);
      } finally {
        hold = false;
      }
    },
    agrees() {
      const off = mod(minutesOf(head.textContent) - Math.round(first + span * along));
      return off <= 1 || off >= DAY - 1;
    },
  };
}

function page(frame: HTMLElement): Promise<HTMLIFrameElement> {
  return new Promise((done, fail) => {
    const el = document.createElement('iframe');
    el.title = frame.dataset.llTitle ?? '';
    // To be watched, not used: the sun is the one control (and Kyuri's call for this page was a
    // day going by, not an app to operate). Nothing inside takes the pointer or the keyboard.
    el.inert = true;
    el.tabIndex = -1;
    el.addEventListener('load', () => done(el), { once: true });
    el.addEventListener('error', () => fail(new Error('light-life: a page did not load')), { once: true });
    el.src = frame.dataset.llSrc ?? '';
    frame.prepend(el); // under the stills, which stay until the pages are ready
  });
}

export async function load({ frames, at, onSun, signal }: LoadOptions): Promise<Live> {
  const made: HTMLIFrameElement[] = [];
  const stop = (): void => {
    for (const el of made) el.remove();
    made.length = 0;
  };
  const check = (): void => {
    if (signal.aborted) throw new Error('light-life: left');
  };
  try {
    const pages = await Promise.race([
      Promise.all(
        frames.map(async (frame) => {
          const el = await page(frame);
          made.push(el);
          return el;
        }),
      ),
      wait(20000).then(() => {
        throw new Error('light-life: the pages took too long');
      }),
    ]);
    check();
    const lamp = pages[0];
    const app = pages[1];
    if (!lamp || !app) throw new Error('light-life: two frames are needed');

    // The app tells the lamp the sun's times with everything else: listen in at the lamp's door.
    lamp.contentWindow?.addEventListener('message', (event: MessageEvent) => {
      const sky = (event.data as { type?: string; sky?: Sun } | null) ?? {};
      if (event.origin !== location.origin || sky.type !== 'light-life' || !sky.sky) return;
      const sun = sky.sky;
      if (sun.polar || (Number.isFinite(sun.rise) && Number.isFinite(sun.set))) onSun?.(sun);
    });

    const { show, agrees } = drive(app);
    const doc = app.contentDocument;
    const screen = doc?.getElementById('screen');
    const weather = doc?.getElementById('weather-use');
    if (!screen) throw new Error('light-life: the app is not as expected');
    show(at());

    // Ready when the app has lit up (it does the first time half of it is in view), the lamp
    // has come up out of its black (a second after the app first speaks to it), and the forecast
    // has come or is not coming: then what the stills give way to is already standing still.
    const began = performance.now();
    for (;;) {
      await wait(120);
      check();
      const waited = performance.now() - began;
      const lit = !screen.classList.contains('is-intro') && !screen.classList.contains('is-waking');
      const forecast = weather?.getAttribute('href') !== '#i-pin' || waited > 2600;
      if (lit && forecast && waited > 1200) break;
    }
    show(at());
    // The app must now say the time it was given, or it is not being driven at all.
    if (!agrees()) throw new Error('light-life: the app does not follow');
    await wait(60); // one more frame for the lamp, which hears of it by message
    check();
    return { show, stop };
  } catch (error) {
    stop();
    throw error;
  }
}
