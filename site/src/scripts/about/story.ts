// The story as a film (Home's opening), in the original opening's manner: one screen, the figure
// in the middle, one line of words at a time under it, and it plays by itself (timeline.ts has
// the times). The magpie lights up, says who she is and where from, turns into the persimmon,
// which ripens; she types "I'll make your products", then "...", as it swells and throbs; it
// bursts, its dots gather into POP!, large, and the word lands at the end of her line; her
// portrait unfurls out of it, and the links come up under the line.
//
// It starts when at least half of the stage is in view and the dots are ready (or soon after,
// with the stills), holds while it is out of view or the tab is hidden, and goes on from there.
// A click or a tap on the stage (not on a link), or Enter or Space while it has the focus, goes
// on to the next line. A visitor who arrives under it (a reload, a link to #work) finds it told.
// At its end "Play again" plays it from the start.
//
// The form of the page is not chosen here: Story.astro's gate does that before the first paint
// (html[data-story]), measuring in the first frame. This file starts in that frame, after it,
// runs the film when it is there, and asks the gate again when the window changes.
//
// What draws the figure:
//   the still SVGs    before the engine has arrived, while the phone's menu is open and while the
//                     page is leaving (they are under the header and the menu; the canvas is over
//                     everything): each as far as the film has come to it.
//   the Dot Field     once figure.ts and the engine are in: the stills are hidden and the dots
//                     take their place, dot for dot when a figure is whole. Once the film has
//                     been told and the stage is out of sight, the dots are given back; they are
//                     paired again before it comes back.
import { finePointer, onPage } from '@/scripts/lifecycle';
import { pop as popSound, soundOn } from '@/scripts/site/sound';
import type { Figure } from './figure';
import { timeline } from './timeline';

declare global {
  interface Window {
    /** Story.astro's gate: chooses the story's form (html[data-story] is the film) and says which. */
    storyGate?: (measure?: boolean) => boolean;
  }
}

/** A line's coming and going (ms), and how far it rises as it comes (px). */
const IN = 180;
const OUT = 140;
const RISE = 8;
/** How long the film waits for the dots before it plays with the stills. */
const WAIT = 1400;

const clamp = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (t: number): number => t * t * (3 - 2 * t);
const easeOut = (t: number): number => 1 - (1 - t) ** 3;

onPage(() => {
  const story = document.querySelector<HTMLElement>('.story');
  const stage = story?.querySelector<HTMLElement>('.story-stage');
  if (!story || !stage || !window.storyGate) return;
  const root = document.documentElement;
  const chapters = [...stage.querySelectorAll<HTMLElement>('.chap')];
  const figures = chapters.slice(0, 2).map((chapter) => chapter.querySelector<HTMLElement>('.dotfig'));
  const stills = figures.map((figure) => figure?.querySelector<SVGElement>('svg')).filter((svg) => !!svg);
  const last = chapters[2];
  const pic = last?.querySelector<HTMLElement>('.story-pic');
  const portrait = pic?.querySelector<HTMLElement>('.dotfig');
  const face = portrait?.querySelector<SVGSVGElement>('svg');
  const glow = pic?.querySelector<HTMLElement>('.story-glow');
  const word = last?.querySelector<SVGSVGElement>('.pop');
  const lead = last?.querySelector<HTMLElement>('.chap-lead');
  const typed = last?.querySelector<HTMLElement>('.typed');
  const after = last?.querySelector<HTMLElement>('.chap-after');
  const subs = [...stage.querySelectorAll<HTMLElement>('.story-sub')];
  const place = stage.querySelector<HTMLElement>('.story-place');
  const skip = story.querySelector<HTMLElement>('.story-skip');
  const replay = stage.querySelector<HTMLButtonElement>('.story-replay');
  if (chapters.length !== 3 || stills.length !== 2 || !last || !pic || !portrait || !face || !word || !lead || !typed || !after) return;

  /** Her lines, as the subtitles have them, and the clock they are on. */
  const said = typed.textContent ?? '';
  const sentences = [0, 1].map((chapter) => subs.filter((el) => el.dataset.chapter === String(chapter)).map((el) => el.textContent ?? ''));
  const tl = timeline(sentences, said);
  const T = tl.end;
  /** Where a click goes on to: the next line, her typed line, the burst, the portrait, the end. */
  const cues = [...tl.lines.map((line) => line.at), tl.start, tl.pop - 240, tl.photo, T];

  /** The film, running. Returns what the window's changes and the page's leaving ask of it. */
  function run(told: boolean): { resized(): void; stop(): void; told(): boolean } {
    const stop = new AbortController();
    const { signal } = stop;
    let tau = 0; // the clock now, ms
    let playing = false;
    let loop = 0;
    let then = 0; // the frame before's time
    let figure: Figure | undefined;
    let ready = false; // the dots are paired
    let veiled = root.hasAttribute('data-menu'); // the stills stand in: the menu is open, or the page is leaving
    let leaving = false;
    let near = false; // the stage is in or near the window
    let seen = false; // at least half of it is in view
    let asked = false;
    let drawn = false;
    let gone = false;
    let since = performance.now(); // when the film was first wanted: it waits WAIT ms for the dots

    // what each element was last given, so that a frame that changes nothing writes nothing
    const given = new Map<Element, Record<string, string>>();
    const style = (el: HTMLElement | SVGElement | null | undefined, key: 'opacity' | 'translate' | 'pointerEvents' | 'transform', value: string): void => {
      if (!el) return;
      const had = given.get(el) ?? {};
      if (had[key] === value) return;
      had[key] = value;
      given.set(el, had);
      el.style[key] = value;
    };
    /** A thing that comes at `at` and goes at `to` (no `to`: it stays): its opacity and its rise (it is centred by a
        translate, or not, as the page's --x says: the last frame's line and links stand at the left on a wide screen). */
    const show = (el: HTMLElement | null | undefined, at: number, to = Infinity, rise = RISE): void => {
      const come = easeOut(clamp((tau - at) / IN));
      const go = clamp((tau - (to - OUT)) / OUT);
      style(el, 'opacity', (come * (1 - go)).toFixed(3));
      style(el, 'translate', `var(--x, -50%) ${((1 - come) * rise).toFixed(1)}px`);
    };

    // Her line, a letter a span (read whole all the same: a copy of it for screen readers), and
    // the ellipsis after its last letter, out of the line's flow, where POP! will stand.
    const copy = document.createElement('span');
    copy.className = 'sr-only';
    copy.textContent = said;
    typed!.before(copy);
    typed!.setAttribute('aria-hidden', 'true');
    typed!.textContent = '';
    const keys: HTMLElement[] = [];
    const key = (text: string, into: HTMLElement): HTMLElement => {
      const el = document.createElement('span');
      el.className = 'ch';
      el.textContent = text;
      el.style.opacity = '0';
      into.append(el);
      keys.push(el);
      return el;
    };
    let tail: HTMLElement = typed!;
    for (const char of said) tail = key(char, typed!);
    const ellipsis = document.createElement('span');
    ellipsis.className = 'ell';
    tail.append(ellipsis);
    for (let i = 0; i < tl.dots.length; i += 1) key('.', ellipsis);
    const times = [...tl.keys, ...tl.dots];
    const letters = tl.keys.length;
    let caret: HTMLElement | undefined;
    let caretClass = '';

    /** The letters typed by now, and the caret after the last of them until the POP. */
    const type = (): void => {
      let count = 0;
      keys.forEach((el, i) => {
        const on = tau >= (times[i] ?? 0);
        if (on) count = i + 1;
        style(el, 'opacity', !on ? '0' : i < letters ? '1' : (1 - clamp((tau - tl.pop) / 180)).toFixed(3));
      });
      const live = tau >= tl.start && tau < tl.pop;
      // after a space the caret stands before the next letter (where a line breaks, on the next line)
      const space = count > 0 && count < letters && keys[count - 1]?.textContent === ' ';
      const next = live ? (count && !space ? keys[count - 1] : keys[count]) : undefined;
      const kind = count && !space ? 'is-at' : 'is-start';
      if (next === caret && kind === caretClass) return;
      if (caret && caretClass) caret.classList.remove(caretClass);
      caret = next;
      caretClass = kind;
      caret?.classList.add(kind);
    };

    /** Everything the clock decides. */
    function render(): void {
      tl.lines.forEach((line, i) => show(subs[i], line.at, line.to));
      show(place, tl.place[0], tl.place[1]);
      show(lead, tl.start - 60, Infinity, 0);
      type();
      style(word, 'opacity', tau >= tl.land + 20 ? '1' : '0');
      show(after, tl.after);
      const told = tau >= T;
      style(after, 'pointerEvents', tau > tl.after + IN ? '' : 'none');
      style(skip, 'opacity', (1 - clamp((tau - tl.pop - 300) / 400)).toFixed(3));
      style(skip, 'pointerEvents', tau > tl.pop + 300 ? 'none' : '');
      if (replay && replay.hidden === told) replay.hidden = !told;
      // the burst's light: a warm bloom where the fruit was, gone before the portrait comes
      const b = tau - tl.pop;
      const bloom = b < 0 ? 0 : b < 70 ? (b / 70) * 0.9 : b < 480 ? 0.9 - ((b - 70) / 410) * 0.5 : b < 1000 ? 0.4 * (1 - (b - 480) / 520) : 0;
      const grow = b < 0 ? 0.16 : b < 70 ? 0.16 + (b / 70) * 0.14 : b < 480 ? 0.3 + ((b - 70) / 410) * 0.55 : Math.min(1.1, 0.85 + ((b - 480) / 520) * 0.25);
      style(glow, 'opacity', bloom.toFixed(3));
      style(glow, 'transform', `scale(${grow.toFixed(3)})`);

      // the stills: hidden under the dots; otherwise each as far as the film has come to it
      const draw = drawn;
      const lit = smooth(clamp(tau / tl.lit));
      const second = clamp((tau - (tl.turn + tl.formed) / 2) / 120 + 0.5);
      style(figures[0], 'opacity', draw ? '0' : (lit * (1 - second)).toFixed(3));
      style(figures[1], 'opacity', draw ? '0' : (second * (1 - clamp((tau - tl.pop) / 260))).toFixed(3));
      style(portrait, 'opacity', draw ? '0' : clamp((tau - tl.photo) / tl.face).toFixed(3));
      style(pic, 'opacity', '1');

      const dots = !!figure?.ready && !veiled;
      if (figure) {
        figure.clock(tau);
        if (dots !== drawn) figure.show(dots);
        figure.idle(dots && near && playing && tau < tl.turn);
      }
      if (dots !== drawn) {
        drawn = dots;
        render();
      }
      // POP! as it was left: hovered, it pops again (src/scripts/site/pop.ts)
      if (told) word!.dataset.pop = 'still';
      else delete word!.dataset.pop;
    }

    /** A frame of the clock. */
    const tick = (now: number): void => {
      loop = 0;
      if (!playing) return;
      const was = tau;
      tau = Math.min(T, tau + Math.min(100, now - then));
      then = now;
      if (was < tl.pop && tau >= tl.pop && soundOn()) popSound();
      render();
      if (tau >= T) {
        playing = false;
        // told while the stage was already out of sight: the dots can go now
        if (!near) figure?.sleep();
        return;
      }
      loop = requestAnimationFrame(tick);
    };
    /** Play, or hold, as the stage's being seen, the tab and the dots say. */
    const decide = (): void => {
      const want = seen && !document.hidden && tau < T && (ready || performance.now() - since > WAIT);
      if (want === playing) return;
      playing = want;
      cancelAnimationFrame(loop);
      loop = 0;
      if (playing) {
        then = performance.now();
        loop = requestAnimationFrame(tick);
      }
    };
    const wait = window.setInterval(() => {
      if (!ready && seen) decide();
    }, 250);
    /** To a time at once: a click going on, or the film told. */
    const jump = (to: number): void => {
      tau = Math.max(0, Math.min(T, to));
      then = performance.now();
      render();
      decide();
    };

    function resized(): void {
      figure?.refit();
      render();
    }

    function end(): void {
      gone = true;
      stop.abort();
      watch.disconnect();
      look.disconnect();
      menu.disconnect();
      clearInterval(wait);
      cancelAnimationFrame(loop);
      figure?.release();
      delete word!.dataset.pop;
      copy.remove();
      typed!.removeAttribute('aria-hidden');
      typed!.textContent = said;
      if (replay) replay.hidden = true;
      for (const el of [...subs, place, lead, word, after, skip, pic, portrait, glow, ...figures]) {
        for (const key of ['opacity', 'translate', 'transform', 'pointer-events']) el?.style.removeProperty(key);
      }
    }

    /** The engine and the figure, once: when the stage is near the window. */
    async function begin(): Promise<void> {
      const { stageFigure } = await import('./figure');
      if (gone) return;
      // It tells when its dots are ready (and when a new window size has it pair them again): then they take the stage.
      figure = stageFigure(stills as SVGElement[], {
        timeline: tl,
        word: word!,
        face: face!,
        pointer: finePointer(),
        change: () => {
          ready = !!figure?.ready;
          render();
          decide();
        },
      });
      figure.clock(tau);
      render();
    }

    const onward = (): void => {
      const next = cues.find((cue) => cue > tau + 60);
      if (next !== undefined) jump(next);
    };
    stage!.addEventListener(
      'click',
      (event) => {
        // a link's, a double click's second, a selection's: not a step
        if (event.button !== 0 || event.detail > 1 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if ((event.target as Element).closest('a, button, input, select, textarea, label, summary')) return;
        onward();
      },
      { signal },
    );
    stage!.addEventListener(
      'keydown',
      (event) => {
        if (event.target !== stage || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key !== 'Enter' && event.key !== ' ') return;
        if (tau >= T) return; // told: Space is the page's again
        event.preventDefault();
        onward();
      },
      { signal },
    );
    replay?.addEventListener(
      'click',
      () => {
        since = performance.now();
        stage!.focus({ preventScroll: true });
        jump(0);
      },
      { signal },
    );
    // A link that takes the keyboard's focus before it has come up: the film is told at once.
    stage!.addEventListener(
      'focusin',
      (event) => {
        if (after!.contains(event.target as Node) && tau < tl.after + IN) jump(T);
      },
      { signal },
    );
    document.addEventListener('visibilitychange', decide, { signal });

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
        // them); they are paired again on the way back.
        if (near) figure?.wake();
        else if (tau >= T) figure?.sleep();
        render();
      },
      { rootMargin: '200px 0px' },
    );
    watch.observe(stage!);
    const look = new IntersectionObserver(
      (entries) => {
        seen = entries[entries.length - 1]?.isIntersecting ?? false;
        decide();
      },
      { threshold: 0.5 },
    );
    look.observe(stage!);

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

    // Arrived under it (a reload, a link to #work), or it was told before the window changed: told.
    const header = parseFloat(getComputedStyle(root).getPropertyValue('--header')) || 0;
    if (told || stage!.getBoundingClientRect().bottom < header + 1) tau = T;
    render();
    return { resized, stop: end, told: () => tau >= T };
  }

  let live: ReturnType<typeof run> | undefined;

  /** Ask the gate, and change form if it says so. */
  function sync(): void {
    const film = window.storyGate?.() ?? false;
    if (film === !!live) {
      live?.resized();
      return;
    }
    const told = live?.told() ?? false;
    live?.stop();
    live = film ? run(told) : undefined;
  }

  // After the gate's own first frame (it asked for it earlier, so it runs first).
  let first = requestAnimationFrame(() => {
    first = 0;
    if (root.hasAttribute('data-story') && !live) live = run(false);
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
