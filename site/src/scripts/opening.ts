// Home's opening: the magpie, the persimmon, the pop; the magpie comes out of it and lands as the logo
// (home/land.ts), and it burns out to white and Work develops in its place. Once a visit (Opening.astro decides; ?opening plays it again). Any click, key, wheel or
// touch cuts it short: the film goes to just before the burst and runs quicker, so a visitor in a
// hurry still sees how the page comes. As it develops the page is theirs already: it scrolls, and
// its links work; the header is in its place, only the work coming into focus.
import { attach } from './media';
import { hatch, land, LEAVES } from './home/land';
import { onPage } from './lifecycle';
import { settleIn, SETTLE_MS, subtitles, whiteOut } from './develop';

const TALL = '(max-aspect-ratio: 3/4)'; // the window its tall cut is for
const JUMP = 0.2; // s before the burst a cut lands, in the dark just before it
const QUICK = 1.4; // the end's speed when cut short
const WAIT = 3500; // ms at most for the film to start
const STALL = 2500; // ms at most for it to load more once started
const FILM_OUT = 380; // ms, its last frame fading

onPage(() => {
  const root = document.documentElement;
  const cover = document.querySelector<HTMLElement>('.opening');
  const video = cover?.querySelector('video');
  if (!cover || !video || !root.classList.contains('opening-on')) return;
  cover.dataset.taken = '1';

  const stop = new AbortController();
  const { signal } = stop;
  const burst = Number(cover.dataset.burst);
  const say = subtitles(cover);
  let state: 'waiting' | 'playing' | 'cut' | 'developing' = 'waiting';
  let timer = 0;
  let raf = 0;
  const later = (ms: number, fn: () => void): void => {
    clearTimeout(timer);
    timer = window.setTimeout(fn, ms);
  };
  let magpie: Awaited<ReturnType<typeof hatch>> = null;
  const words = (): void => {
    say(video.currentTime);
    if (magpie && video.currentTime >= LEAVES) {
      land(magpie, video.playbackRate, signal);
      magpie = null;
    }
    raf = requestAnimationFrame(words);
  };

  const cutting = new AbortController();
  const develop = (): void => {
    if (state === 'developing' || signal.aborted) return;
    const played = state !== 'waiting'; // never shown: its black just fades
    state = 'developing';
    clearTimeout(timer);
    cutting.abort();
    const light = document.createElement('div');
    if (played) {
      light.className = 'opening-light';
      document.body.append(light);
    }
    root.classList.add('opening-developing');
    const page = [...document.querySelectorAll<HTMLElement>('main')];
    const moves = page.flatMap((el) => {
      el.style.transformOrigin = `50% ${innerHeight / 2 - el.getBoundingClientRect().top}px`;
      return settleIn(el);
    });
    const last = [
      cover.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: played ? FILM_OUT : SETTLE_MS / 2,
        easing: 'ease-out',
        fill: 'both',
      }),
    ];
    if (played) last.push(whiteOut(light));
    void Promise.allSettled([...moves, ...last].map((a) => a.finished)).then(() => {
      for (const move of moves) move.cancel();
      for (const el of page) el.style.transformOrigin = '';
      light.remove();
      cancelAnimationFrame(raf);
      cover.remove();
      root.classList.remove('opening-developing', 'opening-on');
      root.classList.add('opening-done');
      dispatchEvent(new Event('scroll')); // the header reads the page
    });
  };

  const cut = (e: Event): void => {
    if (state !== 'playing') return;
    if (e instanceof KeyboardEvent && (e.metaKey || e.ctrlKey || e.altKey)) return;
    e.preventDefault();
    if (video.currentTime < burst - JUMP) video.currentTime = burst - JUMP;
    video.playbackRate = QUICK;
    state = 'cut';
  };
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchmove']) {
    addEventListener(type, cut, { capture: true, passive: false, signal: cutting.signal });
  }

  video.addEventListener(
    'playing',
    () => {
      if (state === 'waiting') state = 'playing';
      clearTimeout(timer);
      if (raf) return;
      words();
      void hatch(signal).then((it) => (magpie = it)); // the film's own start comes first
    },
    { signal },
  );
  video.addEventListener('waiting', () => state !== 'waiting' && later(STALL, develop), { signal });
  video.addEventListener('ended', develop, { signal });
  scrollTo(0, 0);
  video.muted = true;
  const { tallSrc, tallAv1 } = video.dataset;
  if (tallSrc && matchMedia(TALL).matches) {
    video.dataset.src = tallSrc;
    if (tallAv1) video.dataset.av1 = tallAv1;
    else delete video.dataset.av1;
  }
  attach(video);
  // The last <source> failing is the film failing.
  video.lastElementChild?.addEventListener('error', develop, { signal });
  later(WAIT, develop);
  video.play().catch(develop); // not allowed to play by itself

  return () => {
    stop.abort();
    cutting.abort();
    clearTimeout(timer);
    cancelAnimationFrame(raf);
  };
});
