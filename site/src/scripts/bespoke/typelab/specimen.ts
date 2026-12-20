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
// The fonts are fetched when the piece comes within 300 px of the window (46 KB: there before the
// visitor is), never before and on no other page: a FontFace handed to the document, display
// swap, under a family name of its own. With Save-Data they wait for the visitor to touch the
// piece. If the intro is playing they wait for it to end. A face stays in the document once it is there, so coming back costs nothing.
import { FACES, heightOf, valueOf, wordOf, type Axis, type Face } from '@/components/bespoke/typelab/faces';
import { onPage, saveData } from '@/scripts/lifecycle';

/** The word's largest size, in hundredths of the band's width, and the share of the width it may fill. */
const LARGEST = 17;
const ROOM = 78;
/** Of the five lines, the one whose name stands apart (faces.ts, LINES), and a name's height in px. */
const CAP = 1;
const NAME = 11;
/** A band this wide or narrower has no room for a second column of names beside the word. */
const NARROW = 640;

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

  const fetched = (): void => {
    void fetchFace(face).then((there) => {
      if (there && live) fit();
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
      const ends = group?.querySelectorAll('.tl-ends span:not(.sr-only)');
      to.ends.forEach((end, index) => {
        const el = ends?.[index];
        if (el) el.textContent = end;
      });
    }
    face = next;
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
    if (document.documentElement.dataset.intro === 'playing') {
      document.addEventListener('intro:done', begin, { once: true, signal });
    } else if (saveData()) {
      for (const type of ['pointerdown', 'focusin']) root.addEventListener(type, fetched, { once: true, signal });
    } else fetched();
  };
  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      near.disconnect();
      begin();
    },
    { rootMargin: '300px 0px' },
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
    stop.abort();
    near.disconnect();
    band.disconnect();
    ruler.remove();
  };
});
