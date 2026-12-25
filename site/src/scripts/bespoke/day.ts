// Light Life's day (components/work/Prototype.astro). The lamp and the app load once the page has and
// the visitor rests, neither scrolling nor pointing (starting them takes a fifth of a second, which
// either would show), as the page nears them, or, whatever the visitor does, once they are in the window.
// Until then their stills stand in their place, at the hour the day starts from. The day plays by itself, over and over, while they
// are in view. The sun can be taken at any time, by pointer or keyboard: the day waits on it and goes
// on a moment after it is let go. The button holds it. With reduced motion it does not start by
// itself. If the app cannot be driven (live.ts), its own demo plays in its place and the line is not
// shown.
import { onPage, reducedMotion, saveData } from '../lifecycle';
import { clock, FIRST, LAST, START } from './hours';
import { load, type Live } from './live';

const DAY = 18000; // ms for the day, first light to night
const NIGHT = 1200; // ms at its end before it begins again
const AFTER = 1600; // ms after the sun is let go before the day goes on
const REST = 700; // ms without a scroll or a move of the pointer before the two are loaded
const CALM = 120; // ms without a scroll before they are loaded as the page nears them
const STEP = 1000 / 30; // the app redraws its whole screen: 30 times a second is smooth and leaves room

onPage(() => {
  const band = document.querySelector<HTMLElement>('[data-day]');
  const row = band?.querySelector<HTMLElement>('.day');
  const line = band?.querySelector<HTMLElement>('.day-line');
  const time = band?.querySelector<HTMLElement>('[data-day-time]');
  const button = band?.querySelector<HTMLButtonElement>('.day-play');
  if (!band || !row || !line || !time || !button) return;

  const stop = new AbortController();
  const { signal } = stop;
  const frames = [...band.querySelectorAll<HTMLElement>('[data-ll-src]')];
  let live: Live | undefined;
  let at = START;
  let playing = !reducedMotion();
  let inView = false;
  let held = false;
  let resume = 0; // the day waits until then
  let raf = 0;
  let last = 0;
  let idle = 0;

  row.hidden = false;
  const put = (t: number): void => {
    at = Math.min(LAST, Math.max(FIRST, t));
    line.style.setProperty('--at', `${((at - FIRST) / (LAST - FIRST)) * 100}%`);
    line.classList.toggle('is-night', at < 6.75 * 60 || at > 19 * 60);
    time.textContent = clock(at);
    live?.show(at);
  };
  const say = (): void => {
    line.setAttribute('aria-valuenow', String(Math.round(at)));
    line.setAttribute('aria-valuetext', clock(at));
  };
  const tick = (now: number): void => {
    raf = 0;
    if (!live || !playing || !inView) return;
    raf = requestAnimationFrame(tick);
    const passed = now - last;
    if (passed < STEP - 2) return;
    last = now;
    if (held || now < resume) return;
    if (at >= LAST) return put(FIRST);
    put(at + (Math.min(passed, 100) / DAY) * (LAST - FIRST));
    if (at >= LAST) resume = now + NIGHT;
  };
  const go = (): void => {
    if (!raf) raf = requestAnimationFrame(tick);
  };
  const label = (): void => {
    button.toggleAttribute('data-playing', playing);
    button.setAttribute('aria-label', playing ? 'Pause the day' : 'Play the day');
  };
  label();
  put(at);

  button.addEventListener(
    'click',
    () => {
      playing = !playing;
      resume = 0;
      label();
      say();
      go();
    },
    { signal },
  );

  const follow = (e: PointerEvent): void => {
    const { left, width } = line.getBoundingClientRect();
    put(FIRST + ((e.clientX - left) / width) * (LAST - FIRST));
  };
  line.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button) return;
      held = true;
      line.setPointerCapture(e.pointerId);
      line.classList.add('is-held');
      follow(e);
    },
    { signal },
  );
  line.addEventListener('pointermove', (e) => held && follow(e), { signal });
  // Light Life's own page: the lamp and the app are taken along too, from where they are pressed.
  const field = band.querySelector<HTMLElement>('[data-day-field]');
  let from: { x: number; at: number } | undefined;
  field?.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button) return;
      from = { x: e.clientX, at };
      held = true;
      field.setPointerCapture(e.pointerId);
      line.classList.add('is-held');
    },
    { signal },
  );
  field?.addEventListener(
    'pointermove',
    (e) => from && put(from.at + ((e.clientX - from.x) / line.clientWidth) * (LAST - FIRST)),
    { signal },
  );
  const letGo = (): void => {
    from = undefined;
    if (!held) return;
    held = false;
    line.classList.remove('is-held');
    resume = performance.now() + AFTER;
    say();
  };
  line.addEventListener('pointerup', letGo, { signal });
  line.addEventListener('pointercancel', letGo, { signal });
  field?.addEventListener('pointerup', letGo, { signal });
  field?.addEventListener('pointercancel', letGo, { signal });
  line.addEventListener(
    'keydown',
    (e) => {
      const to = {
        ArrowRight: at + 15,
        ArrowUp: at + 15,
        ArrowLeft: at - 15,
        ArrowDown: at - 15,
        PageUp: at + 60,
        PageDown: at - 60,
        Home: FIRST,
        End: LAST,
      }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      put(to);
      say();
      resume = performance.now() + 2 * AFTER;
    },
    { signal },
  );

  const demo = (): void => {
    row.hidden = true;
    for (const frame of frames) {
      const el = document.createElement('iframe');
      el.title = frame.dataset.llTitle ?? '';
      el.tabIndex = -1;
      el.src = frame.dataset.llDemo ?? '';
      frame.classList.add('is-live');
      frame.prepend(el);
    }
  };
  let asked = false;
  const begin = (): void => {
    if (asked || signal.aborted) return;
    asked = true;
    near.disconnect();
    clearTimeout(idle);
    load({ frames, at: () => at, signal }).then(
      (ready) => {
        if (signal.aborted) return ready.stop();
        live = ready;
        live.show(at);
        for (const frame of frames) frame.classList.add('is-live');
        go();
      },
      () => signal.aborted || demo(),
    );
  };
  // Starting them shows in a scroll, so a scroll on its way past or to them ends first.
  let close = false;
  let calm = 0;
  const settle = (): void => {
    clearTimeout(calm);
    if (close && !asked) calm = window.setTimeout(begin, CALM);
  };
  const near = new IntersectionObserver(
    (entries) => {
      close = entries.at(-1)?.isIntersecting ?? false;
      settle();
    },
    { rootMargin: '150% 0px' },
  );
  near.observe(band);
  /** Once the page has loaded and rested. */
  const rest = (): void => {
    clearTimeout(idle);
    if (!asked && !saveData()) idle = window.setTimeout(() => (document.querySelector('a:hover') ? rest() : begin()), REST);
  };
  if (document.readyState === 'complete') rest();
  else addEventListener('load', rest, { once: true, signal });
  addEventListener(
    'scroll',
    () => {
      if (idle) rest();
      settle();
    },
    { passive: true, signal },
  );
  addEventListener('pointermove', () => idle && rest(), { passive: true, signal });
  // Nor when a press or a click may be taking the visitor away: the page's transition comes first.
  addEventListener('pointerdown', () => idle && rest(), { passive: true, signal });
  document.addEventListener('astro:before-preparation', () => idle && rest(), { signal });
  const seen = new IntersectionObserver(
    ([entry]) => {
      inView = entry?.isIntersecting === true;
      if (inView) go();
    },
    { threshold: 0.15 },
  );
  seen.observe(band);
  // Come to before they were loaded: now, in a scroll or not.
  const come = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && begin());
  come.observe(band);

  return () => {
    stop.abort();
    near.disconnect();
    seen.disconnect();
    come.disconnect();
    clearTimeout(idle);
    clearTimeout(calm);
    cancelAnimationFrame(raf);
    live?.stop();
  };
});
