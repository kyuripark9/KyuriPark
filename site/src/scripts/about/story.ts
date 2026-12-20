// About's story, scrubbed (brief, section 6): the three chapters lie over each other in one stage
// that stays put for 2.75 screens of scroll, and that scroll is the playhead. The lines come and
// go with it, and the figure in the Dot Field is the magpie, the persimmon or POP!, or on its way
// between two of them, exactly as far as the visitor has scrolled. Scroll back and it runs
// backwards. Nothing here is on a clock.
//
// The form of the page is not chosen here: Story.astro's gate does that before the first paint
// (html[data-story]), measuring in the first frame. This file starts in that frame, after it,
// runs the stage when it is there, asks the gate again when the window changes, and keeps the
// visitor's place when the form does change.
//
// What draws the figure:
//   the still SVGs    before the engine has arrived, while the intro plays, while the phone's menu
//                     is open and while the page is leaving (they are under the header and the
//                     menu; the canvas is over everything). One a chapter, crossfaded half way.
//   the Dot Field     once figure.ts and the engine are in: the stills are hidden and the dots
//                     take their place, dot for dot when a figure is whole.
//   POP!'s still      again, once POP! has stood for a moment: from there on the stage scrolls
//                     away, and a real element keeps up with a phone's scroll where a canvas trails it.
import { finePointer, onPage } from '@/scripts/lifecycle';
import type { Figure } from './figure';

declare global {
  interface Window {
    /** Story.astro's gate: chooses the story's form (html[data-story] is the scrubbed one) and says which. */
    storyGate?: (measure?: boolean) => boolean;
  }
}

/** The playhead's marks, as shares of the story's scroll. */
export const MARKS = {
  /** Until here the magpie is parked. */
  rest: 0.2,
  /** From rest to here it turns into the persimmon: a short way, so a visitor who stops rests on a whole figure. */
  formed: 0.32,
  /** From formed to here the persimmon is parked, and ripens. */
  ripe: 0.68,
  /** From ripe to here it bursts into POP!, which is parked from here on. */
  popped: 0.8,
};

/** How much of the scroll a line takes to come or to go, and how far it travels as it does, in px. */
const FADE = 0.055;
/** The same, for one chapter's words giving way to the next's in the middle of the figure's turn: quicker, one after the other. */
const SWAP = 0.022;
const RISE = 12;
/** ms POP! stands before its still takes over from the dots. */
const LAND = 600;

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
  const stage = story?.querySelector<HTMLElement>('.story-stage');
  if (!story || !stage || !window.storyGate) return;
  const root = document.documentElement;
  const chapters = [...stage.querySelectorAll<HTMLElement>('.chap')];
  const figures = chapters.map((chapter) => chapter.querySelector<HTMLElement>('.dotfig'));
  const stills = figures.map((figure) => figure?.querySelector<SVGElement>('svg')).filter((svg) => !!svg);
  if (chapters.length !== 3 || stills.length !== 3) return;

  const { rest, formed, ripe, popped } = MARKS;
  /** Where one chapter's still gives way to the next, and where each chapter is whole. */
  const turns = [(rest + formed) / 2, (ripe + popped) / 2];
  const holds = [0, (formed + ripe) / 2, (popped + 1) / 2];
  const header = (): number => parseFloat(getComputedStyle(root).getPropertyValue('--header')) || 0;
  const chapterAt = (p: number): number => (p < (turns[0] ?? 0) ? 0 : p < (turns[1] ?? 1) ? 1 : 2);

  /** The stage, running. Returns what the window's changes and the page's leaving ask of it. */
  function run(): { resized(): void; stop(): void; top: number; length: number } {
    const stop = new AbortController();
    const { signal } = stop;
    const state = { top: 0, length: 1, resized, stop: end };
    // One chapter's words give way to the next's in the middle of the figure's turn, quickly and
    // one after the other (two lines of type over each other read as neither), so the words are
    // with the figure all through its turn. The last line of the second and the third comes a
    // little later, with the ripening and after the POP. The first chapter is there from the start.
    const mids = [(rest + formed) / 2, (ripe + popped) / 2];
    const swap = (k: number): number => (mids[k] ?? 9) - SWAP; // the old words are gone at the middle; the new begin just before it
    const lines: Line[][] = chapters.map((chapter, i) => {
      const on = [-1, mids[0] ?? 9, mids[1] ?? 9][i] ?? -1;
      const later = [-1, formed + 0.05, popped][i] ?? -1;
      const off = [swap(0), swap(1), 9][i] ?? 9;
      return [...chapter.children]
        .filter((el): el is HTMLElement => el instanceof HTMLElement && !el.matches('.dotfig'))
        .map((el) => {
          const after = el.matches('.chap-after');
          return { el, on: after ? later : on - 0.004, off, fin: after ? FADE : SWAP, fout: SWAP };
        });
    });
    // A wheel moves the page in steps: the lines take 160 ms over each, as the dots' springs do.
    for (const line of lines.flat()) line.el.style.transition = 'opacity 160ms linear, translate 160ms linear';

    let figure: Figure | undefined;
    let veiled = root.hasAttribute('data-menu'); // the stills stand in: the menu is open, or the page is leaving
    let leaving = false;
    let landed = false; // POP!'s still has taken over
    let landing = 0;
    let near = false; // the stage is in or near the window
    let asked = false;
    let drawn = false;
    let gone = false;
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
      state.top = story!.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(stage!).top) || 0);
      state.length = Math.max(1, story!.offsetHeight - stage!.offsetHeight);
    }

    function render(): void {
      const p = clamp((scrollY - state.top) / state.length);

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
        // a chapter that is not showing is not in the way of the one that is, and its link cannot be clicked
        style(chapters[i], 'pointerEvents', most > 0.5 ? '' : 'none');
      });

      // POP! parked: after a moment its still takes over; scrolled back, the dots do again.
      if (p < popped) {
        clearTimeout(landing);
        landing = 0;
        landed = false;
      } else if (figure?.ready && !landed && !landing) {
        landing = window.setTimeout(() => {
          landing = 0;
          landed = true;
          render();
        }, LAND);
      }

      const draw = !!figure?.ready && !veiled && !landed;
      if (figure) {
        figure.at(p);
        if (draw !== drawn) figure.show(draw);
        figure.idle(draw && near && p < popped);
      }
      drawn = draw;
      // the stills: hidden under the dots; otherwise one a chapter, crossfaded where the figure turns
      const second = clamp((p - (turns[0] ?? 0)) / 0.06 + 0.5);
      const third = clamp((p - (turns[1] ?? 1)) / 0.06 + 0.5);
      [1 - second, second * (1 - third), third].forEach((weight, i) => style(figures[i], 'opacity', draw ? '0' : weight.toFixed(3)));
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
      clearTimeout(landing);
      figure?.release();
      for (const el of [...lines.flat().map((line) => line.el), ...figures, ...chapters]) {
        for (const key of ['opacity', 'translate', 'transition', 'pointer-events']) el?.style.removeProperty(key);
      }
    }

    /** The engine and the figure, once: when the stage is near the window and the intro has ended. */
    async function begin(): Promise<void> {
      if (root.dataset.intro === 'playing') {
        await new Promise<void>((resolve) => document.addEventListener('intro:done', () => resolve(), { once: true, signal }));
      }
      const { stageFigure } = await import('./figure');
      if (gone) return;
      // It tells when its dots are ready (and when a new window size has it pair them again): then they take the stage.
      figure = stageFigure(stills as SVGElement[], MARKS, { pointer: finePointer(), change: render });
      render();
    }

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
        render();
      },
      { rootMargin: '200px 0px' },
    );
    watch.observe(stage!);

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
    // A line that takes the keyboard's focus while its chapter is not showing: go to its chapter.
    stage!.addEventListener(
      'focusin',
      (event) => {
        const i = chapters.findIndex((chapter) => chapter.contains(event.target as Node));
        if (i >= 0 && chapters[i]?.style.pointerEvents === 'none') {
          scrollTo({ top: state.top + state.length * (holds[i] ?? 0), behavior: 'instant' });
        }
      },
      { signal },
    );

    measure();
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
      if (live) chapter = chapterAt(clamp((scrollY - live.top) / live.length));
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
    live = scrubbed ? run() : undefined;
    let top = -1;
    if (under !== null) top = story!.getBoundingClientRect().bottom + scrollY + under;
    else if (chapter >= 0) {
      top = live
        ? live.top + live.length * (holds[chapter] ?? 0)
        : (chapters[chapter]?.getBoundingClientRect().top ?? 0) + scrollY - head;
    }
    if (top >= 0) scrollTo({ top, behavior: 'instant' });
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
