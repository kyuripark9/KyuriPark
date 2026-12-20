// Light Life's piece: drag the sun (components/bespoke/LightLife.astro).
//
// One control, a sun on the day's line from 6:00 to 23:00, sets the time of day for everything
// in the piece: the readout, the lamp and the app in their two frames, and the ground's tint.
//
//   [data-ll]                       the piece. data-start: the time it opens at (minutes after
//                                   midnight), data-rise / data-set: the sun's times on the day the
//                                   stills were taken. data-ll="live" once the prototype has taken
//                                   over from the stills.
//   [data-ll-day]                   the line: the slider (it takes the pointer and the keys)
//   [data-ll-sun]                   the sun on it, placed by --p (0 to 1) on the line
//   [data-ll-time]                  the readout
//   [data-ll-src]                   a frame, the lamp's then the app's
//   [data-ll-stills]                in it: its stills. The attribute holds their times (t) and their
//                                   addresses, small (s) and large (l)
//   [data-ll-load]                  the button that loads the prototype; [data-ll-status] says how it went
//
// Before the prototype is loaded the frames show stills of it, taken from the prototype itself,
// driven as live.ts drives it (components/bespoke/light-life/capture.mjs). Between two stills the
// later lies over the earlier at the share of the way gone, which is a straight blend of the two,
// as the app's own sky is between its stops. The app's numbers do not blend, so the app has a
// still for every quarter of an hour and the sun comes to rest on the quarter hours: at rest the
// app's picture is one still, whole.
//
// The stills are fetched when the piece comes near: the lamp's, and the app's for each hour. The
// rest of the app's come at the first sign that the sun will be moved. With Save-Data nothing is
// fetched until then. Whatever is there is used: a time is shown with the nearest stills that
// have come, before it and after it.
//
// Loaded, the two pages stand under the stills at the same time of day and the stills fade off.
//
// The tint: the sky at the shown time (sky.ts), a little of it over the page's ground (night, or
// paper where a page opts in), set as --bg on <html> so the header and everything else on the
// ground take it with no seam. How much of it
// follows the scroll: all of it while the piece fills the window, none once it has left.
import { onPage, reducedMotion, saveData } from '../../lifecycle';
import type { Live } from './live';
import { clock, skyAt, tintOf, type RGB, type Sun } from './sky';

const FIRST = 360; // 6:00
const LAST = 1380; // 23:00
const REST = 15; // the sun rests on the quarter hours
const KEYS: Record<string, number> = {
  ArrowRight: REST,
  ArrowUp: REST,
  ArrowLeft: -REST,
  ArrowDown: -REST,
  PageUp: 60,
  PageDown: -60,
  Home: -Infinity,
  End: Infinity,
};
const FOLLOW = 70; // ms: how soon the shown time reaches a time stepped or jumped to
const RISE = 700; // ms: the sunrise, the first time the piece is seen
const TINT = 90; // ms: how soon the ground reaches its tint

interface Frame {
  el: HTMLElement;
  times: number[];
  urls: string[];
  /** One for each time, in the order of the day: a later still lies over an earlier one. */
  imgs: HTMLImageElement[];
  asked: boolean[];
  ready: boolean[];
  /** Asked for once the first still has come: a browser that cannot show it is sent no more. */
  held: number[];
  /** The two stills showing, or -1. */
  low: number;
  up: number;
}

const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));

onPage(() => {
  const root = document.querySelector<HTMLElement>('[data-ll]');
  const day = root?.querySelector<HTMLElement>('[data-ll-day]');
  const disc = day?.querySelector<HTMLElement>('[data-ll-sun]');
  const readout = root?.querySelector<HTMLElement>('[data-ll-time]');
  if (!root || !day || !disc || !readout) return;

  const button = root.querySelector<HTMLButtonElement>('[data-ll-load]');
  const status = root.querySelector<HTMLElement>('[data-ll-status]');
  const start = clamp(Number(root.dataset.start) || 720, FIRST, LAST);
  const html = document.documentElement;
  const stop = new AbortController();
  const { signal } = stop;

  let sun: Sun = { rise: Number(root.dataset.rise) || 420, set: Number(root.dataset.set) || 1080 };
  let target = start;
  let shown = start;
  let follow = 0; // ms; 0 while the sun is dragged: the time is the pointer's
  let rising = 0; // when the sunrise began (a frame's time), or 0
  let said = -1;
  let told = start;
  let placed = '';
  let live: Live | undefined;
  let busy = false;
  let touched = false; // the visitor has moved the sun
  let armed = false; // the sunrise will play at the first look (until then the piece shows where the day opens)

  // ── the stills ──
  const frames: Frame[] = [...root.querySelectorAll<HTMLElement>('[data-ll-src]')].map((el) => {
    const stack = el.querySelector<HTMLElement>('[data-ll-stills]');
    let set: { t?: number[]; s?: string[]; l?: string[] } = {};
    try {
      set = JSON.parse(stack?.dataset.llStills ?? '{}') as typeof set;
    } catch {
      /* no stills: the frame keeps its one picture */
    }
    const times = set.t ?? [];
    // The large ones for a frame over 400 px tall on a screen of twice the pixels or more.
    const urls = (el.clientHeight * Math.min(devicePixelRatio || 1, 2) > 800 ? set.l : set.s) ?? [];
    const frame: Frame = { el, times, urls, imgs: [], asked: [], ready: [], held: [], low: -1, up: -1 };
    if (!stack || urls.length !== times.length) return { ...frame, times: [] };
    frame.imgs = times.map((_, i) => {
      const img = new Image();
      img.alt = '';
      img.decoding = 'async';
      img.style.visibility = 'hidden';
      img.addEventListener(
        'load',
        () => {
          frame.ready[i] = true;
          for (const next of frame.held.splice(0)) ask(frame, next);
          arm();
          kick();
        },
        { once: true },
      );
      return img;
    });
    stack.append(...frame.imgs);
    return frame;
  });

  function ask(frame: Frame, i: number): void {
    const img = frame.imgs[i];
    const src = frame.urls[i];
    if (!img || !src || frame.asked[i]) return;
    frame.asked[i] = true;
    img.src = src;
  }

  /** Fetch the stills: the lamp's and the app's hours, or (all) every one. Nearest the shown time first. */
  let filled = 0;
  function fill(all: boolean): void {
    const level = all ? 2 : 1;
    if (filled >= level) return;
    filled = level;
    for (const frame of frames) {
      const { times } = frame;
      const order = times
        .map((_, i) => i)
        .filter((i) => all || times.length < 40 || (times[i] ?? 0) % 60 === 0 || Math.abs((times[i] ?? 0) - shown) <= 30)
        .filter((i) => !frame.asked[i] && !frame.held.includes(i))
        .sort((a, b) => Math.abs((times[a] ?? 0) - shown) - Math.abs((times[b] ?? 0) - shown));
      if (frame.ready.some(Boolean)) for (const i of order) ask(frame, i);
      else {
        if (!frame.asked.some(Boolean)) {
          const first = order.shift();
          if (first !== undefined) ask(frame, first);
        }
        frame.held.push(...order);
      }
    }
  }

  function stills(t: number): void {
    for (const frame of frames) {
      const { times, imgs, ready } = frame;
      // The nearest still that has come at or before t, and the nearest after it.
      let low = -1;
      let up = -1;
      for (let i = 0; i < times.length; i += 1) {
        if (!ready[i]) continue;
        if ((times[i] ?? 0) <= t) low = i;
        else {
          up = i;
          break;
        }
      }
      if (low < 0) [low, up] = [up, -1];
      if (low < 0) continue; // none yet: the frame's own picture stands
      const a = times[low] ?? 0;
      const share = up < 0 ? 0 : clamp((t - a) / ((times[up] ?? a + 1) - a), 0, 1);
      if (share === 0) up = -1;
      if (low !== frame.low || up !== frame.up) {
        for (const old of [frame.low, frame.up]) {
          const img = imgs[old];
          if (img && old !== low && old !== up) img.style.visibility = 'hidden';
        }
        frame.low = low;
        frame.up = up;
      }
      const lower = imgs[low];
      const upper = imgs[up];
      if (lower) {
        lower.style.visibility = '';
        lower.style.opacity = '1';
      }
      if (upper) {
        upper.style.visibility = '';
        upper.style.opacity = share.toFixed(3);
      }
    }
  }

  // The sunrise at the first look: only if the morning's stills are there while the piece is
  // still under the window. Until it begins the piece stands where the day opens (noon); it is
  // put at 6:00 in the frame the rise begins, and no sooner, so it is never left standing there.
  const morning = (): boolean =>
    frames.length > 0 &&
    frames.every(
      (f) =>
        f.ready[0] === true &&
        f.ready[f.times.indexOf(start)] === true &&
        f.times.every((at, i) => at > start || !f.asked[i] || f.ready[i]),
    );
  function arm(): void {
    if (armed || touched || reducedMotion() || !morning()) return;
    if (root!.getBoundingClientRect().top < innerHeight) return; // in sight already: leave it be
    armed = true;
  }

  // ── the tint ──
  // The page's own ground, read before any tint is set: --bg is "#050505" on night.
  const ground = ((): RGB => {
    const hex = getComputedStyle(html).getPropertyValue('--bg').trim().replace('#', '');
    const n = Number.parseInt(hex.length === 6 ? hex : '050505', 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  })();
  let strength = 0; // how much of the tint the ground takes, from where the piece is in the window
  let paint: RGB = [...ground];
  let painted = '';

  function measure(): void {
    const box = root!.getBoundingClientRect();
    const seen = Math.min(box.bottom, innerHeight) - Math.max(box.top, 0);
    const x = clamp(seen / Math.min(box.height, innerHeight), 0, 1);
    // All of it once most of the piece is in the window. With reduced motion, all or none.
    const y = clamp((x - 0.3) / 0.5, 0, 1);
    const next = reducedMotion() ? Math.round(y) : y * y * (3 - 2 * y);
    if (next === strength) return;
    strength = next;
    kick();
  }

  /** Move the ground toward its tint. Returns true once it is there. */
  function tintTo(dt: number): boolean {
    const sky = strength > 0 ? tintOf(ground, skyAt(shown, sun)) : ground;
    const goal = ground.map((c, i) => c + ((sky[i] ?? c) - c) * strength);
    const k = reducedMotion() ? 1 : 1 - Math.exp(-dt / TINT);
    const next = paint.map((c, i) => c + ((goal[i] ?? c) - c) * k);
    const there = next.every((c, i) => Math.abs((goal[i] ?? c) - c) < 0.3);
    paint = (there ? goal : next) as RGB;
    const css = paint.map(Math.round).join(' ');
    if (css !== painted) {
      painted = css;
      if (css === ground.join(' ')) html.style.removeProperty('--bg');
      else html.style.setProperty('--bg', `rgb(${css})`);
    }
    return there;
  }

  // ── one frame ──
  let raf = 0;
  let last = 0;
  function tick(now: number): void {
    const dt = last ? Math.min(64, now - last) : 16;
    last = now;
    if (rising) {
      // The entrance: 6:00 to where the day opens, on the site's one curve (expo out).
      if (rising < 0) rising = now;
      const x = Math.min(1, (now - rising) / RISE);
      shown = FIRST + (target - FIRST) * (x < 1 ? 1 - 2 ** (-10 * x) : 1);
      if (x === 1) rising = 0;
    } else if (shown !== target) {
      const k = follow && !reducedMotion() ? 1 - Math.exp(-dt / follow) : 1;
      shown += (target - shown) * k;
      if (Math.abs(target - shown) < 1) shown = target;
    }
    const place = ((shown - FIRST) / (LAST - FIRST)).toFixed(4);
    if (place !== placed) day!.style.setProperty('--p', (placed = place));
    const minute = Math.round(shown);
    if (minute !== said) {
      said = minute;
      readout!.textContent = clock(minute);
    }
    // The slider says where the sun is going, at once, so a key press is announced as its time.
    if (target !== told) {
      told = target;
      day!.setAttribute('aria-valuenow', String(target));
      day!.setAttribute('aria-valuetext', clock(target));
    }
    if (live) live.show(shown);
    else stills(shown);
    const there = tintTo(dt);
    if (shown !== target || !there) raf = requestAnimationFrame(tick);
    else {
      raf = 0;
      last = 0;
    }
  }
  function kick(): void {
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function set(t: number, ms: number): void {
    target = clamp(Math.round(t), FIRST, LAST);
    follow = ms;
    rising = 0;
    touched = true;
    fill(true);
    kick();
  }

  // ── the sun: pointer and keys ──
  // The line is the slider, so a press anywhere on it gives it the focus as the browser would
  // (and no ring for a mouse). A press on the sun takes it where it is; a press elsewhere on
  // the line brings it there. Let go, it settles on the nearest quarter hour.
  let drag: { x: number; grip: number; moved: boolean } | undefined;
  const timeAt = (x: number): number => {
    const box = day.getBoundingClientRect();
    return FIRST + clamp((x - box.left) / box.width, 0, 1) * (LAST - FIRST);
  };
  day.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button) return;
      day.setPointerCapture(event.pointerId);
      const box = disc.getBoundingClientRect();
      const onSun = event.target === disc;
      drag = { x: event.clientX, grip: onSun ? event.clientX - (box.left + box.width / 2) : 0, moved: false };
      if (onSun) fill(true);
      else set(timeAt(event.clientX), FOLLOW);
    },
    { signal },
  );
  day.addEventListener(
    'pointermove',
    (event) => {
      if (!drag) return;
      if (!drag.moved && Math.abs(event.clientX - drag.x) < 3) return;
      drag.moved = true;
      set(timeAt(event.clientX - drag.grip), 0);
    },
    { signal },
  );
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    day.addEventListener(
      type,
      () => {
        if (drag) set(Math.round(target / REST) * REST, FOLLOW);
        drag = undefined;
      },
      { signal },
    );
  }
  day.addEventListener(
    'keydown',
    (event) => {
      const step = KEYS[event.key];
      if (step === undefined || event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault();
      set(Math.round((target + step) / REST) * REST, FOLLOW);
    },
    { signal },
  );
  // A sign that the sun will be moved: the pointer over the line, or the focus on it.
  day.addEventListener('pointerenter', () => fill(true), { signal });
  day.addEventListener('focus', () => fill(true), { signal });
  day.tabIndex = 0;
  day.removeAttribute('aria-disabled');
  disc.hidden = false;

  // ── coming near, and the first time it is seen ──
  // Near (a window's height away): the first stills are fetched, unless the visitor is saving
  // data. If the morning's are there while the piece is still under the window, the first time
  // two fifths of it are seen the sun comes up from 6:00 to where the day opens. Otherwise it
  // stays where the page was written, and nothing moves. Never with reduced motion, nor once the
  // visitor has moved the sun, nor while the site's intro plays.
  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      near.disconnect();
      if (!saveData()) fill(false);
    },
    { rootMargin: '100% 0px' },
  );
  near.observe(root);
  let blocked = false; // seen while the intro played
  const seen = new IntersectionObserver(
    (entries) => {
      const enough = entries.some(
        (entry) => entry.isIntersecting && (entry.intersectionRatio >= 0.4 || entry.intersectionRect.height >= innerHeight * 0.4),
      );
      if (!enough) return;
      if (html.dataset.intro === 'playing') {
        blocked = true;
        return;
      }
      seen.disconnect();
      if (!armed || touched) return;
      target = start;
      rising = -1; // from the next frame, which puts it at 6:00 and begins the rise
      kick();
    },
    { threshold: [0, 0.1, 0.2, 0.3, 0.4] },
  );
  seen.observe(root);
  // Seen while the intro played: look again once it is over (observing anew reports at once).
  document.addEventListener(
    'intro:done',
    () => {
      if (!blocked) return;
      seen.unobserve(root);
      seen.observe(root);
    },
    { once: true, signal },
  );

  addEventListener('scroll', measure, { passive: true, signal });
  addEventListener('resize', measure, { passive: true, signal });
  measure();

  // ── the prototype, when it is asked for ──
  if (button) {
    const label = button.textContent ?? '';
    button.hidden = false;
    button.addEventListener(
      'click',
      async () => {
        if (busy || live) return;
        busy = true;
        button.disabled = true;
        button.textContent = button.dataset.wait ?? label;
        if (status) status.textContent = '';
        // The app lights up only once half of it is in the window.
        frames[1]?.el.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
        try {
          const { load } = await import('./live');
          let theirs: Sun | undefined;
          const pages = await load({
            frames: frames.map((f) => f.el),
            at: () => shown,
            onSun: (told) => {
              theirs = told;
              if (!live) return;
              sun = told;
              kick();
            },
            signal,
          });
          live = pages;
          if (theirs) sun = theirs;
          live.show(shown);
          root.dataset.ll = 'live';
          button.hidden = true;
          if (status) status.textContent = status.dataset.live ?? '';
          kick();
        } catch (error) {
          if (signal.aborted) return;
          console.warn(error);
          button.disabled = false;
          button.textContent = label;
          if (status) status.textContent = status.dataset.failed ?? '';
        } finally {
          busy = false;
        }
      },
      { signal },
    );
  }

  return () => {
    stop.abort();
    near.disconnect();
    seen.disconnect();
    cancelAnimationFrame(raf);
    live?.stop();
    html.style.removeProperty('--bg');
  };
});
