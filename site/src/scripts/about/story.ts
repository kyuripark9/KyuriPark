// The story, scrubbed (Home's opening): the three chapters lie over each other in one stage that
// stays put for 2.6 screens of scroll, and that scroll is the playhead. The lines come and go
// with it, and the figure in the Dot Field is the magpie, the persimmon or on its way between
// them, exactly as far as the visitor has scrolled. Scroll back and it runs backwards.
//
// A click or a tap on the stage (not on a link), or Enter or Space while it has the focus, goes
// on to the next chapter by scrolling there (Shift+Space goes back): scroll stays the playhead,
// so the two never disagree. At the last chapter a click sets off the POP; the next goes on to
// the work.
//
// The POP. Where the playhead passes MARKS.pop the persimmon bursts, on its own clock and not the
// scroll's (an explosion scrubbed by a wheel would only ever be as quick as the wheel): its dots
// fly out over 0.9 s and drift out of focus while POP! pops in, a bloom of light opens where it
// burst, and the portrait develops in that light, its darks last; then its caption and the lines
// under the lead. 1.7 s in all. Every part of it is an animation of the same length, paused at 0;
// the POP plays them forward, and the playhead going back above the mark plays them backward,
// a little faster, from wherever they are: the picture goes back into the light and the fruit
// re-forms from its dots. The dots read the same clock (figure.burst).
//
// The form of the page is not chosen here: Story.astro's gate does that before the first paint
// (html[data-story]), measuring in the first frame. This file starts in that frame, after it,
// runs the stage when it is there, asks the gate again when the window changes, and keeps the
// visitor's place when the form does change.
//
// What draws the figure:
//   the still SVGs    before the engine has arrived, while the phone's menu is open and while the
//                     page is leaving (they are under the header and the menu; the canvas is over
//                     everything). One a chapter, crossfaded half way.
//   the Dot Field     once figure.ts and the engine are in: the stills are hidden and the dots
//                     take their place, dot for dot when a figure is whole. Once the POP has
//                     played and the stage is out of sight, the dots are given back; they are
//                     paired again before it comes back.
import { finePointer, onPage } from '@/scripts/lifecycle';
import { scrollTo as glide } from '@/scripts/site/scroll';
import { pop as popSound, soundOn } from '@/scripts/site/sound';
import type { Figure } from './figure';

declare global {
  interface Window {
    /** Story.astro's gate: chooses the story's form (html[data-story] is the scrubbed one) and says which. */
    storyGate?: (measure?: boolean) => boolean;
  }
}

/** How many screens of scroll the stage stands for (Story.astro: the story is this much taller than it). */
const SCREENS = 2.6;
const screens = (n: number): number => n / SCREENS;

/** The playhead's marks, as shares of the story's scroll. */
export const MARKS = {
  /** Until here the magpie is parked. */
  rest: screens(0.22),
  /** From rest to here it turns into the persimmon: a short way, so a visitor who stops rests on a whole figure. */
  formed: screens(0.55),
  /** From formed to here the persimmon ripens. */
  ripe: screens(1.2),
  /** From here it swells, throbbing and trembling, */
  swell: screens(1.32),
  /** to here. */
  swollen: screens(1.85),
  /** And here it bursts: the POP. */
  pop: screens(2),
};
/** Where a click goes: each chapter whole, then the POP's end (the end of the story's scroll). */
const HOLDS = [0, screens(0.9), screens(1.88), 1];

/** How much of the scroll a line takes to come or to go, and how far it travels as it does, in px. */
const FADE = screens(0.14);
const SWAP = screens(0.06);
const RISE = 12;
/** The POP's length, and how much faster it runs backwards. */
const T = 1700;
const BACK = 1.6;
const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
/** The picture as the light first shows it: its lights its own, its darks lifted far up, in amber. */
const WASHED = 'contrast(0.3) brightness(1.4) sepia(0.8) saturate(1.6)';
const CLEAR = 'contrast(1) brightness(1) sepia(0)';

const clamp = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

interface Line {
  el: HTMLElement;
  /** The playhead at which it starts to come, and at which it starts to go; and how long each takes. */
  on: number;
  off: number;
  fin: number;
  fout: number;
}

onPage(() => {
  const story = document.querySelector<HTMLElement>('.story');
  const pin = story?.querySelector<HTMLElement>('.story-pin');
  const stage = pin?.querySelector<HTMLElement>('.story-stage');
  if (!story || !pin || !stage || !window.storyGate) return;
  const root = document.documentElement;
  const chapters = [...stage.querySelectorAll<HTMLElement>('.chap')];
  const figures = chapters.slice(0, 2).map((chapter) => chapter.querySelector<HTMLElement>('.dotfig'));
  const stills = figures.map((figure) => figure?.querySelector<SVGElement>('svg')).filter((svg) => !!svg);
  const last = chapters[2];
  const pic = last?.querySelector<HTMLElement>('.story-pic');
  const plate = pic?.querySelector<HTMLElement>('.plate');
  const word = last?.querySelector<SVGSVGElement>('.pop');
  if (chapters.length !== 3 || stills.length !== 2 || !last || !pic || !plate) return;

  const { rest, formed, ripe, swell } = MARKS;
  /** Where the magpie's still gives way to the persimmon's. */
  const turn = (rest + formed) / 2;
  const header = (): number => parseFloat(getComputedStyle(root).getPropertyValue('--header')) || 0;
  const chapterAt = (p: number): number => (p < turn ? 0 : p < (ripe + swell) / 2 ? 1 : 2);
  /** A chapter's place on the playhead: the last one is the POP's end, the portrait. */
  const holdOf = (chapter: number): number => [0, HOLDS[1] ?? 0, 1][chapter] ?? 0;

  /** The stage, running. Returns what the window's changes and the page's leaving ask of it. */
  function run(): { resized(): void; stop(): void; top: number; length: number; at(): number } {
    const stop = new AbortController();
    const { signal } = stop;
    const state = { top: 0, length: 1, resized, stop: end, at: (): number => clamp((scrollY - state.top) / state.length) };
    // One chapter's words give way to the next's in the middle of the figure's turn (or, from the
    // persimmon to POP, between its ripening and its swell), quickly and one after the other: two
    // lines of type over each other read as neither. The persimmon's last line comes a little
    // later, as it ripens. The first chapter is there from the start; the last one's lines under
    // its lead come with the POP, on its clock.
    const mids = [turn, (ripe + swell) / 2];
    const swap = (k: number): number => (mids[k] ?? 9) - SWAP; // the old words are gone at the middle; the new begin just before it
    const after = last!.querySelector<HTMLElement>('.chap-after');
    const lines: Line[][] = chapters.map((chapter, i) => {
      const on = [-1, mids[0] ?? 9, mids[1] ?? 9][i] ?? -1;
      const later = [-1, formed + FADE, 9][i] ?? -1;
      const off = [swap(0), swap(1), 9][i] ?? 9;
      return [...chapter.children]
        .filter((el): el is HTMLElement => el instanceof HTMLElement && !el.matches('.dotfig, .story-pic') && el !== after)
        .map((el) => {
          const late = el.matches('.chap-after');
          return { el, on: late ? later : on - 0.004, off, fin: late ? FADE : SWAP, fout: SWAP };
        });
    });
    // A wheel moves the page in steps: the lines take 160 ms over each, as the dots' springs do.
    for (const el of [...lines.flat().map((line) => line.el), ...figures]) el?.style.setProperty('transition', 'opacity 160ms linear, translate 160ms linear');
    pic!.style.opacity = '1';

    // ───────────── the POP: animations of one length, paused at 0 ─────────────
    const skip = pin!.querySelector<HTMLElement>('.story-skip');
    const pips = [...pin!.querySelectorAll<HTMLElement>('.story-dots i')];
    const glow = pic!.querySelector<HTMLElement>('.story-glow');
    const img = plate!.querySelector<HTMLElement>('img');
    const frame = plate!.querySelector<HTMLElement>('.frame');
    const cap = plate!.querySelector<HTMLElement>('.plate-cap');
    const anims: Animation[] = [];
    const add = (el: Element | null | undefined, frames: Keyframe[], delay = 0, duration = T - delay, easing = 'linear'): Animation | undefined => {
      if (!el) return undefined;
      const a = el.animate(frames, { delay, duration, endDelay: T - delay - duration, easing, fill: 'both' });
      a.pause();
      a.currentTime = 0;
      anims.push(a);
      return a;
    };
    const at = (ms: number): number => ms / T;
    // the clock the rest keep to: the bloom, from the burst to the end
    const master = add(glow, [
      { opacity: 0, transform: 'scale(0.16)' },
      { opacity: 1, transform: 'scale(0.3)', offset: at(70), easing: EASE },
      { opacity: 0.9, transform: 'scale(1)', offset: at(560), easing: 'ease-in-out' },
      { opacity: 0, transform: 'scale(1.5)', offset: at(1500) },
      { opacity: 0, transform: 'scale(1.5)' },
    ])!;
    // POP! pops in, dot by dot
    for (const dot of word?.querySelectorAll<SVGCircleElement>('circle') ?? []) {
      const i = Number(dot.style.getPropertyValue('--i')) || 0;
      add(dot, [{ transform: 'scale(0)' }, { transform: 'scale(1.35)', offset: 0.6 }, { transform: 'scale(1)' }], 40 + i * 12, 700, EASE);
    }
    // the portrait, in the light: it comes up washed out and warm inside a soft disc that opens
    // from where the fruit burst to the frame's corners, then develops, its darks last
    add(plate, [{ opacity: 0 }, { opacity: 1 }], 200, 160, 'ease-out');
    add(frame, [{ maskSize: '0% 0%' }, { maskSize: '300% 300%' }], 200, 1100, 'cubic-bezier(0.35, 0.1, 0.4, 1)');
    add(img, [{ filter: WASHED, transform: 'scale(1.08)' }, { filter: CLEAR, transform: 'scale(1)' }], 320, 1300, 'cubic-bezier(0.4, 0, 0.25, 1)');
    add(cap, [{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], 1050, 600, EASE);
    add(after, [{ opacity: 0, translate: `0 ${RISE}px` }, { opacity: 1, translate: '0 0' }], 950, 650, EASE);
    // the way out of the story goes once it has been told
    for (const el of [skip, pin!.querySelector('.story-dots')]) add(el, [{ opacity: 1 }, { opacity: 0 }], 650, 400, 'ease-out');

    let tau = 0; // the POP's time now
    let forward = false; // the POP is playing or has played
    let loop = 0;

    /** The POP's clock moved: the dots follow, and what may be clicked follows what is seen. */
    const tick = (): void => {
      loop = 0;
      tau = Number(master.currentTime ?? 0);
      figure?.burst(tau);
      paint();
      if (master.playState === 'running') {
        loop = requestAnimationFrame(tick);
        return;
      }
      // POP! as it was left: hovered, it pops again (src/scripts/site/pop.ts)
      if (word && tau >= T) word.dataset.pop = 'still';
      else if (word) delete word.dataset.pop;
      // told while the stage was already out of sight: the dots can go now
      if (tau >= T && !near) figure?.sleep();
    };
    /** Play the POP forward (it goes off), or backward (it is called back), from where it is. */
    const flip = (on: boolean): void => {
      forward = on;
      const now = Number(master.currentTime ?? 0);
      if (on ? now >= T : now <= 0) return;
      if (on && now < 50 && soundOn()) popSound();
      for (const a of anims) {
        a.playbackRate = on ? 1 : -BACK;
        if (a.playState !== 'running') a.play();
      }
      cancelAnimationFrame(loop);
      loop = requestAnimationFrame(tick);
    };
    /** At once, with no playing: where a visitor arrives with the story already told, or leaves it. */
    const jump = (on: boolean): void => {
      forward = on;
      for (const a of anims) {
        a.pause();
        a.currentTime = on ? T : 0;
      }
      tick();
    };

    let figure: Figure | undefined;
    let veiled = root.hasAttribute('data-menu'); // the stills stand in: the menu is open, or the page is leaving
    let leaving = false;
    let near = false; // the stage is in or near the window
    let asked = false;
    let drawn = false;
    let gone = false;
    let pip = -1;
    let heading = -1; // where a click has sent the playhead, until it gets there
    let headingAt = 0;
    // what each element was last given, so that a scroll that changes nothing writes nothing
    const given = new Map<HTMLElement, Record<string, string>>();
    const style = (el: HTMLElement | null | undefined, key: 'opacity' | 'translate' | 'pointerEvents', value: string): void => {
      if (!el) return;
      const had = given.get(el) ?? {};
      if (had[key] === value) return;
      had[key] = value;
      given.set(el, had);
      el.style[key] = value;
    };

    function measure(): void {
      state.top = story!.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(pin!).top) || 0);
      state.length = Math.max(1, story!.offsetHeight - pin!.offsetHeight);
    }

    /** What the POP's time decides: the stills, what may be clicked, the chapter's mark. */
    function paint(): void {
      const p = state.at();
      const told = tau > T * 0.55;
      style(after, 'pointerEvents', told ? '' : 'none');
      style(skip, 'pointerEvents', tau > 700 ? 'none' : '');
      // the stills: hidden under the dots; otherwise one a chapter, crossfaded where the figure
      // turns, and the persimmon gone into the light at the POP
      const draw = drawn;
      const second = clamp((p - turn) / 0.03 + 0.5);
      const fruit = second * (1 - clamp(tau / 260));
      style(figures[0], 'opacity', draw ? '0' : (1 - second).toFixed(3));
      style(figures[1], 'opacity', draw ? '0' : fruit.toFixed(3));
      const now = forward || tau > 0 ? 3 : p < (HOLDS[1]! + HOLDS[2]!) / 2 ? (p < HOLDS[1]! / 2 ? 0 : 1) : 2;
      if (now !== pip) {
        pips[pip]?.classList.remove('is-on');
        pips[now]?.classList.add('is-on');
        pip = now;
      }
    }

    function render(): void {
      const p = state.at();
      if (heading >= 0 && (Math.abs(p - heading) < 0.003 || performance.now() - headingAt > 1800)) heading = -1;

      lines.forEach((chapter, i) => {
        let most = 0;
        for (const { el, on, off, fin, fout } of chapter) {
          const come = clamp((p - on) / fin);
          const go = clamp((p - off) / fout);
          const opacity = come * (1 - go);
          style(el, 'opacity', opacity.toFixed(3));
          style(el, 'translate', `0 ${((1 - come - go) * RISE).toFixed(1)}px`);
          if (opacity > most) most = opacity;
        }
        // a chapter that is not showing is not in the way of the one that is, and its links cannot be clicked
        style(chapters[i], 'pointerEvents', most > 0.5 ? '' : 'none');
      });

      // The POP goes off where the playhead passes its mark, or where a click is taking it.
      const pop = p >= MARKS.pop || heading >= MARKS.pop;
      if (pop !== forward) flip(pop);

      const draw = !!figure?.ready && !veiled;
      if (figure) {
        figure.at(p);
        if (draw !== drawn) figure.show(draw);
        figure.idle(draw && near && !pop && tau === 0);
      }
      drawn = draw;
      paint();
    }

    function resized(): void {
      measure();
      figure?.refit();
      render();
    }

    function end(): void {
      gone = true;
      stop.abort();
      watch.disconnect();
      menu.disconnect();
      cancelAnimationFrame(loop);
      figure?.release();
      for (const a of anims) a.cancel();
      if (word) delete word.dataset.pop;
      for (const el of [...lines.flat().map((line) => line.el), ...figures, ...chapters, pic, after, skip]) {
        for (const key of ['opacity', 'translate', 'transition', 'pointer-events']) el?.style.removeProperty(key);
      }
      pips[pip]?.classList.remove('is-on');
    }

    /** The engine and the figure, once: when the stage is near the window. */
    async function begin(): Promise<void> {
      const { stageFigure } = await import('./figure');
      if (gone) return;
      // It tells when its dots are ready (and when a new window size has it pair them again): then they take the stage.
      figure = stageFigure(stills as SVGElement[], MARKS, { pointer: finePointer(), change: render });
      figure.burst(tau);
      render();
    }

    /** On to the next chapter, by scrolling there; after the POP, on to the work. Or back one. */
    const go = (by: 1 | -1): void => {
      const p = state.at();
      if (by > 0 && (forward || p >= MARKS.pop)) {
        heading = -1;
        glide('#work');
        return;
      }
      const to = by > 0 ? (HOLDS.find((h) => h > p + 0.004) ?? 1) : ([...HOLDS].reverse().find((h) => h < (forward ? MARKS.pop : p) - 0.004) ?? 0);
      heading = to;
      headingAt = performance.now();
      glide(state.top + state.length * to);
      render();
    };
    stage!.addEventListener(
      'click',
      (event) => {
        // a link's, a double click's second, a selection's: not a step
        if (event.button !== 0 || event.detail > 1 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if ((event.target as Element).closest('a, button, input, select, textarea, label, summary')) return;
        const chosen = getSelection();
        if (chosen && !chosen.isCollapsed && stage!.contains(chosen.anchorNode)) return;
        go(1);
      },
      { signal },
    );
    stage!.addEventListener(
      'keydown',
      (event) => {
        if (event.target !== stage || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key !== 'Enter' && event.key !== ' ') return;
        // scrolled on past the story, Space is the page's again
        if ((scrollY - state.top) / state.length > 1.002) return;
        event.preventDefault();
        go(event.shiftKey ? -1 : 1);
      },
      { signal },
    );
    // the visitor's own scrolling takes over from a click's
    const own = (): void => {
      heading = -1;
    };
    for (const type of ['wheel', 'touchstart'] as const) addEventListener(type, own, { passive: true, signal });
    addEventListener('keydown', (event) => event.target !== stage && own(), { signal });

    const watch = new IntersectionObserver(
      (entries) => {
        near = entries[entries.length - 1]?.isIntersecting ?? false;
        if (near && !asked) {
          asked = true;
          begin().catch((error: unknown) => {
            if (gone) return;
            // No engine: the still story is the page. The gate is told never, and asked again.
            console.warn('[story] the Dot Field did not start: the still story stands in', error);
            stage!.dataset.still = '';
            sync();
          });
        }
        // Told, and out of sight: the dots go back to the field (pictures further down want
        // them); they are paired again on the way back, long before the POP is called back.
        if (near) figure?.wake();
        else if (tau >= T) figure?.sleep();
        render();
      },
      { rootMargin: '200px 0px' },
    );
    watch.observe(pin!);

    const menu = new MutationObserver(() => {
      veiled = leaving || root.hasAttribute('data-menu');
      render();
    });
    menu.observe(root, { attributes: true, attributeFilter: ['data-menu'] });
    // The page is leaving: the stills are what the outgoing page's snapshot shows.
    document.addEventListener(
      'astro:before-preparation',
      () => {
        leaving = veiled = true;
        render();
      },
      { signal },
    );

    addEventListener('scroll', render, { passive: true, signal });
    // A link that takes the keyboard's focus while its chapter is not showing: go to its chapter.
    stage!.addEventListener(
      'focusin',
      (event) => {
        const i = chapters.findIndex((chapter) => chapter.contains(event.target as Node));
        const hidden = chapters[i]?.style.pointerEvents === 'none' || (i === 2 && after?.contains(event.target as Node) && tau < T * 0.55);
        if (i >= 0 && hidden) {
          heading = -1;
          glide(state.top + state.length * holdOf(i), { immediate: true });
        }
      },
      { signal },
    );

    measure();
    // Arrived with the story already told (a reload under it, a link to #work): no POP to play.
    if (state.at() >= MARKS.pop) jump(true);
    render();
    return state;
  }

  let live: ReturnType<typeof run> | undefined;

  /**
   * Ask the gate, and change form if it says so, keeping the visitor where they are: over the
   * story, in one of its chapters, or as far under its end as they were.
   */
  function sync(): void {
    const head = header();
    const box = story!.getBoundingClientRect();
    const under = box.bottom <= head ? scrollY - (box.bottom + scrollY) : null;
    let chapter = -1;
    if (under === null && box.top < head - 1) {
      if (live) chapter = live.at() >= MARKS.pop ? 2 : chapterAt(live.at());
      else {
        // still: the last chapter that has come up into the top of the window
        chapters.forEach((el, i) => {
          if (el.getBoundingClientRect().top < head + innerHeight * 0.4) chapter = i;
        });
      }
    }
    const scrubbed = window.storyGate?.() ?? false;
    if (scrubbed === !!live) {
      live?.resized();
      return;
    }
    live?.stop();
    let top = -1;
    if (under !== null) top = -2;
    else if (chapter >= 0 && !scrubbed) top = (chapters[chapter]?.getBoundingClientRect().top ?? 0) + scrollY - head;
    if (top >= 0) scrollTo({ top, behavior: 'instant' });
    live = scrubbed ? run() : undefined;
    if (under !== null) scrollTo({ top: story!.getBoundingClientRect().bottom + scrollY + under, behavior: 'instant' });
    else if (live && chapter >= 0) {
      scrollTo({ top: live.top + live.length * holdOf(chapter), behavior: 'instant' });
      live.resized();
    }
  }

  // After the gate's own first frame (it asked for it earlier, so it runs first).
  let first = requestAnimationFrame(() => {
    first = 0;
    if (root.hasAttribute('data-story') && !live) live = run();
  });

  const stop = new AbortController();
  let timer = 0;
  addEventListener(
    'resize',
    () => {
      clearTimeout(timer);
      timer = window.setTimeout(sync, 150);
    },
    { signal: stop.signal },
  );
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', sync, { signal: stop.signal });

  return () => {
    stop.abort();
    clearTimeout(timer);
    cancelAnimationFrame(first);
    live?.stop();
  };
});
