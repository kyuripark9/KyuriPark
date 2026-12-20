// The intro itself (brief 5.2). Fetched by ./index.ts beside the engine, on a first visit to Home.
//
//   1. Night. Out-of-focus dots drift in and gather into the magpie; a wingbeat. "Hi, I'm Kyuri."
//   2. The magpie spins into the persimmon, which ripens as it swells, dot by dot, and squishes
//      under the pointer. "I'll make your products"
//   3. POP! By itself, or at once on a click, a tap, a key or the wheel. The light floods to paper.
//   4. The hand-off. Some dots fly up and become the header's logo, some land as the statement's
//      POP!, the rest fall away. Each target is shown under its dots when they have landed.
//
// The two lines are the page's own h1 ([data-say], in src/pages/index.astro), standing above the
// night where they will stand on the page: they are never swapped for anything, and the light
// turns them from paper to ink as it passes (mix-blend-mode: difference, in the page's CSS).
//
// Time is counted from the page's first frame (boot.t0, set by the inline script in the head).
// The story is written for an engine that arrives within 0.2 s of it and then ends, at the last
// landed dot, inside 3.2 s. An engine that comes later plays the same story faster, up to 1.35
// times, which holds the 3.2 s for an engine 0.94 s late; later still (up to the 1.2 s fallback),
// the story also begins further in: the dots gather in less time and the first cues come sooner.
import type { Field, Sprite } from '@/dotfield';
import magpie from '@/dotfield/maps/magpie.json';
import persimmon from '@/dotfield/maps/persimmon.json';
import { LOGO_WEIGHT } from '@/dotfield/maps';
import { pop as popSound, soundOn } from '@/scripts/site/sound';

/** What the inline script in Home's head leaves on window.__intro. */
export interface Boot {
  /** The page's first frame (performance.now()); 0 until there has been one. */
  t0: number;
  /** The engine has the night: the 1.2 s fallback stands down. */
  live: boolean;
  /** The visitor clicked, typed or scrolled before the page's scripts ran. */
  early: boolean;
  /** When things happened, for the lab: engine, pop, landed, done (performance.now()), and rate. */
  at: Record<string, number>;
  /** Give up: fade the night out and show the page. */
  lift(): void;
}

export interface Intro {
  /** POP now. */
  pop(): void;
  /** The page is leaving: take everything away at once. */
  stop(): void;
}

// The story, in seconds from the engine's first frame.
const HELLO = 0.3; // "Hi, I'm Kyuri."
const BEAT = 0.6; // the wingbeat
const TURN = 1.15; // the magpie spins into the persimmon
const PROMISE = 1.35; // "I'll make your products"
const SWELL = 1.52; // it ripens as it swells, and is whole and ripe a breath before it bursts
const POP = 2.45; // and bursts by itself (2.55 s after the first frame, with an engine 0.1 s behind it)
const GATHER_MS = 560;
// The map's twelve frames in 545 ms. Not faster: the engine stiffens a playing sprite's springs
// with its frame rate, and from 25 frames a second they are too stiff for its 1/120 s step.
const BEAT_FPS = 22;
const TURN_MS = 580;
const RIPEN_MS = 860;
// What the engine is asked for. Measured, its last dot is in place 1.07 to 1.15 times as long
// after the burst (each dot waits a random moment before it turns for home).
const FLIGHT_MS = 500;
const FLOOD_MS = 520;
/** The whole of it, first frame to last landed dot, and what the story itself needs. */
const TOTAL = 3.2;
const STORY = POP + (FLIGHT_MS * 1.15) / 1000 + 0.03; // and a frame or two between a cue and its effect
const FASTEST = 1.35;
/** Reduced motion: how long the still frame stands. */
const HOLD_MS = 900;

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
const TAU = Math.PI * 2;
const inout = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const sine = (t: number): number => 0.5 - 0.5 * Math.cos(Math.PI * t);
// While it spins the dots ride stiffer springs, or the turn would outrun them and the figure fold
// into its middle; afterwards they are the engine's own again, soft under the pointer.
const STIFF = { stiffness: 900 };
const SOFT = { stiffness: 170 };

/**
 * Play it. `tell` hears of the burst (popped), of the last landed dot (landed: the logo and POP!
 * are the page's own again) and of the end (done: no dot is left).
 */
export function play(field: Field, boot: Boot, tell: { popped(): void; landed(): void; done(): void }): Intro {
  const root = document.documentElement;
  const says = [...document.querySelectorAll<HTMLElement>('[data-say]')];
  const word = document.querySelector<SVGSVGElement>('[data-dot-target="pop"]');
  const mark = document.querySelector<HTMLElement>('[data-dot-target="logo"]');
  const lit: (Animation | undefined)[] = [];
  const began = performance.now();
  const at = boot.at;
  at.engine = began;

  // The page under the night is at its top, and stays there: the targets are in the first screen.
  scrollTo(0, 0);
  field.flood.set({ color: '--night', alpha: 1 });

  // The figure stands in the room under the statement, as large as a whole multiple of the dot allows.
  const unit = field.pitch;
  const under = says[0]?.closest('h1')?.getBoundingClientRect().bottom ?? 0;
  const room = innerHeight - under;
  const fit = Math.min((innerWidth * 0.84) / (persimmon.cols * unit), (room * 0.78) / (persimmon.rows * unit));
  const scale = fit >= 2 ? Math.min(4, Math.floor(fit)) : fit >= 1.5 ? 1.5 : 1;
  const wide = persimmon.cols * unit * scale;
  const place = { x: innerWidth / 2, y: fit >= 1 ? under + room / 2 : innerHeight / 2 };

  let over = false;
  let timer = 0;
  let raf = 0;
  let figure: Sprite | undefined;

  /** One of the two lines comes up, where it will stay. */
  const say = (i: number, ms: number): void => {
    const el = says[i];
    if (!el || lit[i]) return;
    lit[i] = el.animate({ opacity: [0, 1] }, { duration: ms, easing: EASE, fill: 'forwards' });
  };

  let handed = false;
  /** The story is over: the page is itself again, though the last loose dots may still be falling. */
  const hand = (): void => {
    if (handed) return;
    handed = true;
    at.done = performance.now();
    // The page is itself again: <html> says so, and what dressed the words for the night goes.
    // They are already what they will be (ink on paper, by the blend), so nothing may ease into
    // it: with reduced motion the site eases every change of colour and opacity over 150 ms, and
    // the words would pale for that long.
    for (const el of says) el.style.setProperty('transition', 'none', 'important');
    tell.done();
    for (const line of lit) line?.cancel();
    for (const el of says) el.style.mixBlendMode = el.style.color = '';
    if (mark) mark.style.opacity = '';
    requestAnimationFrame(() => requestAnimationFrame(() => says.forEach((el) => el.style.removeProperty('transition'))));
  };
  /** Nothing is left: every dot is given back. */
  const end = (): void => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    figure?.release();
    field.flood.set({ alpha: 0 });
    hand();
  };

  // ───────────── reduced motion: one still frame, then the page ─────────────
  if (field.reduced) {
    figure = field.sprite(persimmon, { at: place, scale, z: 10, glow: 0.45 });
    say(0, 150);
    say(1, 150);
    const leave = (): void => {
      if (over || at.pop) return;
      at.pop = performance.now();
      tell.popped();
      clearTimeout(timer);
      // a crossfade inside 200 ms: the night and the persimmon out, the page as it is under them
      delete root.dataset.night;
      if (word) word.dataset.pop = 'still';
      if (mark) mark.style.opacity = '1';
      tell.landed();
      void field.flood.to(0, { duration: 180 });
      void figure?.morph(null, { duration: 180 });
      timer = window.setTimeout(end, 200);
    };
    timer = window.setTimeout(leave, HOLD_MS);
    return { pop: leave, stop: end };
  }

  // ───────────── the story ─────────────
  const late = boot.t0 ? Math.max(0, (began - boot.t0) / 1000) : 0;
  const rate = Math.min(FASTEST, Math.max(1, STORY / Math.max(0.1, TOTAL - late)));
  at.rate = rate;
  // what is still over, in story seconds, is begun from: nothing, unless the engine is very late
  const skip = Math.max(0, STORY - FASTEST * (TOTAL - late));

  const bird = (figure = field.sprite(magpie, {
    at: place,
    scale,
    z: 10,
    colors: ['--fg-mute', null], // on night its ink is the dim one, and its white stays white
    enter: 'scatter',
    duration: Math.max(240, GATHER_MS - skip * 1000) / rate,
    stagger: 0.4,
    blur: 1,
    glow: 0.5,
    pointer: { radius: wide * 0.3, push: wide * 0.07, light: 0.3 }, // it squishes under the pointer, or a finger
  }));
  bird.set({ blur: 0 }); // they come into focus as they gather

  // Dev only: a test may ask to be told, with the sprite, at the moment each target takes over.
  const probe = import.meta.env.DEV ? (window as Window & { __introProbe?: (name: string, sprite: Sprite, target: Element) => void }).__introProbe : undefined;
  let ripeness: ReturnType<Sprite['tint']> | undefined;
  // The spin and the swell are driven from here, a frame at a time, through these two (reused).
  const spin = { rotation: 0 };
  const swell = { scale };
  const small = scale * 0.72;
  let turning = -1; // 0 to 1 while it spins
  let swelling = -1;

  const burst = (): void => {
    if (over || at.pop) return;
    at.pop = performance.now();
    next = cues.length;
    turning = swelling = -1;
    tell.popped();
    if (soundOn()) popSound();
    scrollTo(0, 0);
    say(0, 200);
    say(1, 200);
    // the night is the canvas's alone now, and the light opens it from where the fruit burst
    delete root.dataset.night;
    const origin = { x: bird.cx, y: bird.cy };
    const flight = bird.burst({
      origin,
      power: Math.min(1400, Math.max(700, Math.hypot(innerWidth, innerHeight) * 0.85)),
      flight: FLIGHT_MS / rate,
      // the loose dots fall and are gone within a few frames of the last landing
      fade: [200, 300],
      // The swap. The engine tells us when a target's last dot is in place, after it has drawn
      // that frame, and takes the dots away in its next one (hold: 1 ms). The target is shown
      // after that next frame is drawn, so in the same frame the dots leave: never both (drawn
      // twice, a dot's soft edge is a third heavier, which shows as a blink), and never neither.
      home: [
        ...(mark ? [{ to: mark, hold: 1, weight: LOGO_WEIGHT, onLanded: () => (probe?.('logo', bird, mark), field.after(() => !over && (mark.style.opacity = '1'))) }] : []),
        ...(word ? [{ to: word, hold: 1, onLanded: () => (probe?.('pop', bird, word), field.after(() => !over && (word.dataset.pop = 'still'))) }] : []),
      ],
    });
    // When the light has reached everything the words are ink on paper: they take the page's own
    // colour then, and stop blending (dots still falling pass under them, and would tint them).
    void field.flood.open({ origin, duration: FLOOD_MS / rate }).then(() => {
      if (over) return;
      for (const el of says) {
        el.style.mixBlendMode = 'normal';
        el.style.color = 'inherit';
      }
    });
    // The story ends with the last landed dot: the page is the visitor's from then on, while
    // the loose dots finish falling by themselves.
    void flight.landed.then(() => {
      at.landed ??= performance.now();
      tell.landed();
      if (!over) hand();
    });
    void flight.finished.then(end);
  };

  const cues: [number, () => void][] = [
    [HELLO, () => say(0, 600 / rate)],
    [BEAT, () => void bird.play({ times: 1, fps: BEAT_FPS })],
    [
      TURN,
      () => {
        void bird.morph(persimmon, { duration: TURN_MS / rate, stagger: 0.3, order: 'angle', pair: 'angle', scale: small });
        ripeness = bird.tint(['--unripe', '--persimmon', '--ripe'], { only: 0, spread: 0.7 });
        swell.scale = small;
        bird.set(STIFF);
        turning = 0;
      },
    ],
    [PROMISE, () => say(1, 600 / rate)],
    [
      SWELL,
      () => {
        void ripeness?.to(1, RIPEN_MS / rate);
        swelling = 0;
      },
    ],
    [POP, burst],
  ];
  let next = 0;
  let clock = skip;
  let last = began;

  const tick = (now: number): void => {
    raf = requestAnimationFrame(tick);
    // The clock is the engine's: real time, but a gap of a quarter second (a hidden tab) counts
    // as one frame, so the story goes on where it was.
    const gap = Math.max(0, (now - last) / 1000);
    const dt = (gap > 0.25 ? 0.017 : gap) * rate;
    last = now;
    clock += dt;
    for (let cue = cues[next]; cue && clock >= cue[0]; cue = cues[next]) {
      next += 1;
      cue[1]();
    }
    if (turning >= 0) {
      turning = Math.min(1, turning + dt / (TURN_MS / 1000));
      spin.rotation = turning < 1 ? TAU * sine(turning) : 0; // a whole turn ends where it began
      bird.set(spin);
      if (turning >= 1) {
        turning = -1;
        bird.set(SOFT);
      }
    }
    if (swelling >= 0) {
      swelling = Math.min(1, swelling + dt / (RIPEN_MS / 1000));
      swell.scale = small + (scale - small) * inout(swelling);
      bird.set(swell);
      if (swelling >= 1) swelling = -1;
    }
    if (at.pop) cancelAnimationFrame(raf); // from the burst on, the engine flies the dots by itself
  };
  raf = requestAnimationFrame(tick);

  return { pop: burst, stop: end };
}
