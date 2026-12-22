// TypeLab's specimen (components/bespoke/TypeLab.astro): the sliders, the typed word, the choice
// of typeface, and the two font files.
//
// A slider writes its axis to a custom property on the word (--wght, --opsz), which
// font-variation-settings reads: the letters change in the same frame, and nothing else on the
// page is laid out again. Its value is said in words (aria-valuetext): Regular, SemiBold, Black.
//
// The word's size is fitted once per word and typeface, to the width it has at its widest
// setting, so moving a slider never resizes it; the band's height does not depend on it at all.
//
// The fonts are fetched when the piece comes within a window's height of the window (46 KB: there
// before the visitor is), never before and on no other page: a FontFace handed to the document, display
// swap, under a family name of its own. With Save-Data they wait for the visitor to touch the
// piece. A face stays in the document once it is there, so coming back costs nothing.
//
// The tour (the user's asks, 2026-12-20): once the piece is in view with its font, the sliders
// move by themselves for about three seconds, all at once, slowly, part of the way toward their
// far ends and back to where they stood (not one after another, end to end, as first made), with
// the construction lines drawn, so the piece shows what it does and that it
// is there to be used. A slider it moves wears the ring of one being held (data-tl-held, the
// same as :active), so the visitor's own drag looks like the tour's. It gives way at the
// visitor's first press, key or focus in the piece and leaves the sliders where they are. Out of
// view it stops and puts them back, to play again when the piece comes back, as the demo film
// does; once it has run to its end or the visitor has taken over, it does not come back. Not
// under reduced motion, and not before the font is there (under Save-Data, never: the font waits
// for a touch).
import { FACES, heightOf, valueOf, wordOf, type Axis, type Face } from '@/lib/faces';
import { onPage, reducedMotion, saveData } from '@/scripts/lifecycle';

/** The word's largest size, in hundredths of the band's width, and the share of the width it may fill. */
const LARGEST = 17;
const ROOM = 78;
/** Of the five lines, the one whose name stands apart (faces.ts, LINES), and a name's height in px. */
const CAP = 1;
const NAME = 11;
/** A band this wide or narrower has no room for a second column of names beside the word. */
const NARROW = 640;
/** The tour: how far each slider goes toward its far end (of 100), and, in seconds, the way
    there, the hold, the way back, and the ring's lead before the sliders move and its stay after.
    Every slider moves at once. */
const TOUR = { reach: 60, out: 1.2, hold: 0.4, back: 1.2, press: 0.08, release: 0.12 };
/** It starts once the piece has been in view this long (ms): nearly at once (the user's ask,
    2026-12-21, it answered too late; 500 before). */
const DWELL = 80;

/** Slow out of the start, slow into the end, as a hand moves a slider; gentle at its quickest. */
const easeInOut = (k: number): number => (1 - Math.cos(Math.PI * k)) / 2;

const files = new Map<string, Promise<boolean>>();

/** Hand a face's file to the document. Resolves true when it is there to be used. */
function fetchFace(face: Face): Promise<boolean> {
  let ready = files.get(face.id);
  if (!ready) {
    const font = new FontFace(face.family, `url(${face.url}) format("woff2")`, { weight: face.weight, display: 'swap' });
    document.fonts.add(font);
    ready = font.load().then(
      () => true,
      () => {
        // not there: the stand-in stays, and the next visit to the piece may try again
        document.fonts.delete(font);
        files.delete(face.id);
        return false;
      },
    );
    files.set(face.id, ready);
  }
  return ready;
}

/** A slider position (0 to 100) from an axis value: valueOf, the other way round. */
function positionOf(axis: Axis, value: number): number {
  const v = Math.min(axis.max, Math.max(axis.min, value));
  const t = axis.curve === 'log' ? Math.log(v / axis.min) / Math.log(axis.max / axis.min) : (v - axis.min) / (axis.max - axis.min);
  return Math.round(t * 100);
}

onPage(() => {
  const root = document.querySelector<HTMLElement>('[data-tl]');
  const word = root?.querySelector<HTMLElement>('.tl-word');
  const text = root?.querySelector<HTMLElement>('[data-tl-word]');
  const first = FACES[0];
  if (!root || !word || !text || !first) return;

  const stop = new AbortController();
  const { signal } = stop;
  const sliders = [...root.querySelectorAll<HTMLInputElement>('[type="range"]')];
  const lines = [...root.querySelectorAll<HTMLElement>('[data-tl-line]')];
  let face = first;
  let live = true;

  // The word again, out of sight, at 100 px and at the face's widest setting: its width there is
  // the word's width in hundredths of an em.
  const ruler = document.createElement('span');
  ruler.setAttribute('aria-hidden', 'true');
  ruler.style.cssText = 'position:absolute;visibility:hidden;font-size:100px';
  word.append(ruler);

  let size = LARGEST;
  const labels = [...root.querySelectorAll<HTMLElement>('.tl-name')];
  const cap = labels[CAP];
  const capText = cap?.querySelector<HTMLElement>('span');
  /** The names, placed for the band as it is. They show while there is room for them between
      their lines: the four at the band's right end need a name's height from one line to the
      next. The cap height's name stands left of that column; on a narrow band, where the word
      is in the way, at the start of its line and above it. */
  const names = (): void => {
    const width = word.parentElement?.clientWidth ?? 0;
    const heights = face.lines.filter((_, index) => index !== CAP).map((height) => heightOf(height, 50));
    const gap = Math.min(...heights.slice(1).map((height, index) => (heights[index] ?? 0) - height));
    const fits = (gap * size * width) / 100 >= NAME;
    for (const label of labels) label.style.visibility = fits ? '' : 'hidden';
    if (!cap || !capText) return;
    const narrow = width <= NARROW;
    cap.style.right = narrow ? 'auto' : '';
    cap.style.left = narrow ? '0' : '';
    cap.style.alignItems = narrow ? 'end' : '';
    capText.style.margin = narrow ? '0 0 3px' : '0 9em 0 0';
    capText.style.paddingLeft = narrow ? '0' : '';
  };
  const fit = (): void => {
    ruler.style.fontVariationSettings = face.widest;
    ruler.textContent = text.textContent;
    const em = ruler.getBoundingClientRect().width / 100;
    size = Math.min(LARGEST, ROOM / Math.max(em, 0.1));
    word.style.setProperty('--f', size.toFixed(2));
    names();
  };

  const axisOf = (slider: HTMLInputElement): Axis | undefined => face.axes.find((axis) => axis.tag === slider.name);

  /** The sliders, as they stand, to the letters and the lines. */
  const apply = (): void => {
    let weight = 0;
    for (const slider of sliders) {
      const axis = axisOf(slider);
      if (!axis) continue;
      const at = slider.valueAsNumber;
      if (axis.tag === 'wght') weight = at;
      word.style.setProperty(`--${axis.tag}`, String(valueOf(axis, at)));
      slider.setAttribute('aria-valuetext', wordOf(axis, at));
    }
    for (const line of lines) line.style.setProperty('--m', String(heightOf(face.lines[Number(line.dataset.tlLine)] ?? 0, weight)));
  };

  // ---- the tour ----
  let loaded = false; // the face on show has its file in the document
  let seen = false; // the piece is in view enough to be watched
  let done = false; // the tour ran to its end, or the visitor took over
  let wait = 0;
  let frame = 0;
  /** Stops the tour that is playing: back puts the sliders where it found them. */
  let halt: ((back: boolean) => void) | null = null;

  interface Move {
    slider: HTMLInputElement;
    from: number;
    to: number;
    at: number;
    length: number;
  }

  const play = (): void => {
    if (done || halt || !loaded || !seen || reducedMotion()) return;
    const moving = sliders.filter((slider) => !slider.disabled);
    if (!moving.length) return;
    const found = moving.map((slider) => slider.valueAsNumber);
    // Every slider at once, part of the way toward the end it is further from, a hold, and back.
    const turn = TOUR.press + TOUR.out + TOUR.hold;
    const moves: Move[] = moving.flatMap((slider, index) => {
      const from = found[index] ?? 0;
      const to = from <= 50 ? Math.min(100, from + TOUR.reach) : Math.max(0, from - TOUR.reach);
      return [
        { slider, from, to, at: TOUR.press, length: TOUR.out },
        { slider, from: to, to: from, at: turn, length: TOUR.back },
      ];
    });
    const end = turn + TOUR.back + TOUR.release;

    // Between whole steps while it plays, so the dots glide; whole steps again for the visitor.
    // Held from the start to the end, the hold too, as by a hand that does not let go.
    for (const slider of moving) {
      slider.step = 'any';
      slider.dataset.tlHeld = '';
    }
    root.dataset.tlTour = '';
    halt = (back) => {
      cancelAnimationFrame(frame);
      halt = null;
      delete root.dataset.tlTour;
      moving.forEach((slider, index) => {
        delete slider.dataset.tlHeld;
        slider.removeAttribute('step');
        slider.value = String(back ? (found[index] ?? 0) : Math.round(slider.valueAsNumber));
      });
      apply();
    };

    // Its own clock, a frame at most 50 ms on it, so a tab put away and back picks up where it was.
    let time = 0;
    let last = 0;
    const tick = (now: number): void => {
      time += last ? Math.min(now - last, 50) / 1000 : 0;
      last = now;
      // A slider's later move, once begun, is where it is.
      for (const move of moves) {
        if (time < move.at) continue;
        const k = Math.min(1, (time - move.at) / move.length);
        move.slider.value = String(move.from + (move.to - move.from) * easeInOut(k));
      }
      if (time >= end - TOUR.release) for (const slider of moving) delete slider.dataset.tlHeld;
      apply();
      if (time >= end) {
        done = true;
        halt?.(false);
      } else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  };

  // The visitor's own press, key or focus in the piece: the tour gives way, for good.
  const takeOver = (): void => {
    done = true;
    clearTimeout(wait);
    halt?.(false);
  };
  for (const type of ['pointerdown', 'keydown', 'focusin']) root.addEventListener(type, takeOver, { signal });

  // In view: the word and the sliders under it, nearly all of them or, where they are taller than
  // the window, most of the window. The two are watched, not the section: the empty paper under
  // the sliders is part of its height, and waiting for that held the tour back. Out of view: most
  // of them gone (a margin between, so a piece at the edge does not start and stop).
  const parts = new Map<Element, IntersectionObserverEntry>();
  const watch = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) parts.set(entry.target, entry);
      let height = 0;
      let visible = 0;
      for (const entry of parts.values()) {
        height += entry.boundingClientRect.height;
        visible += entry.intersectionRect.height;
      }
      const share = visible / Math.max(1, Math.min(height, window.innerHeight));
      const shown = share >= 0.85;
      const gone = share < 0.4;
      if (shown && !seen) {
        seen = true;
        clearTimeout(wait);
        wait = window.setTimeout(play, DWELL);
      } else if (gone && seen) {
        seen = false;
        clearTimeout(wait);
        halt?.(true);
      }
    },
    { threshold: Array.from({ length: 21 }, (_, index) => index / 20) },
  );
  for (const part of root.querySelectorAll('.tl-stage, .try-controls')) watch.observe(part);

  const fetched = (): void => {
    const asked = face;
    void fetchFace(asked).then((there) => {
      if (!there || !live) return;
      fit();
      if (asked !== face) return;
      loaded = true;
      // in view already, and past the wait: now
      if (seen) {
        clearTimeout(wait);
        wait = window.setTimeout(play, DWELL);
      }
    });
  };

  /** Another typeface: the settings it shares keep their values (unless the sliders already stand
      as that typeface left them), and a slider it has no axis for steps aside. */
  const choose = (id: string, carry = true): void => {
    const next = FACES.find((each) => each.id === id);
    if (!next || next === face) return;
    for (const slider of sliders) {
      const from = axisOf(slider);
      const to = next.axes.find((axis) => axis.tag === slider.name);
      const group = slider.closest<HTMLElement>('[data-tl-axis]');
      slider.disabled = !to;
      if (group) group.style.visibility = to ? '' : 'hidden';
      if (!to) continue;
      if (from && carry) slider.value = String(positionOf(to, valueOf(from, slider.valueAsNumber)));
      const ends = group?.querySelectorAll('.tl-ends span:not(.visually-hidden)');
      to.ends.forEach((end, index) => {
        const el = ends?.[index];
        if (el) el.textContent = end;
      });
    }
    face = next;
    loaded = false;
    word.style.fontFamily = `"${face.family}",var(${face.fallback})`;
    apply();
    fit();
    fetched();
  };

  root.addEventListener(
    'input',
    (event) => {
      const input = event.target as HTMLInputElement;
      if (input.type === 'range') apply();
      else if (input.type === 'radio') choose(input.value);
      else if (input.type === 'text') {
        text.textContent = input.value.trim() || root.dataset.tl || '';
        fit();
      }
    },
    { signal },
  );
  // The field holds the word that is set: a press on it takes the whole word, ready to be typed over.
  root.querySelector<HTMLInputElement>('[type="text"]')?.addEventListener('focus', (event) => (event.target as HTMLInputElement).select(), { signal });

  // The fonts: when the piece is near. With Save-Data, when the visitor first touches it.
  const begin = (): void => {
    if (saveData()) {
      for (const type of ['pointerdown', 'focusin']) root.addEventListener(type, fetched, { once: true, signal });
    } else fetched();
  };
  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      near.disconnect();
      begin();
    },
    { rootMargin: '100% 0px' },
  );
  near.observe(root);
  // A band that changes width (a phone turned) changes the room between the lines.
  const band = new ResizeObserver(names);
  if (word.parentElement) band.observe(word.parentElement);

  // The controls may not stand as the page was written: a browser puts back what a visitor had
  // set when the page is reloaded.
  const field = root.querySelector<HTMLInputElement>('[type="text"]');
  if (field?.value.trim()) text.textContent = field.value.trim();
  choose(root.querySelector<HTMLInputElement>('[type="radio"]:checked')?.value ?? '', false);
  apply();
  fit();

  return () => {
    live = false;
    clearTimeout(wait);
    cancelAnimationFrame(frame);
    stop.abort();
    watch.disconnect();
    near.disconnect();
    band.disconnect();
    ruler.remove();
  };
});
