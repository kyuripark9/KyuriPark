// The cursor: a dot that follows the pointer on a spring. On a link or a button it opens into a
// ring; over the picture of media that says what a click does (data-cursor="view", "play", or any
// short word) it is a persimmon disc with that word, and there alone the system's cursor is hidden.
// Over the rest of such a plate (its caption, its title) it is the link's ring: the words stay
// readable, with the system's cursor on them.
//
//   <article data-cursor="view">   the word, on a disc (the plates carry "view", players "play")
//   <div data-cursor="none">       no dot here, and the system's cursor as it is
//
// Only on a fine pointer that can hover, never on touch and never under reduced motion. It shows
// when the pointer first moves, goes when the pointer leaves the window, and waits for the intro.
// It never takes a click (pointer-events: none), and it stays out of the way where the system's
// cursor has work to do: form fields, sliders, iframes, a modal dialog.
//
// It is one small element, not a sprite of the Dot Field: at rest it costs nothing (no frame runs
// once the spring has settled, and only its own 72 px layer moves when it does), it does not need
// the engine to have loaded, it does not keep the full-window canvas composited over the page for
// one dot, and its word is real type. Its styles are in components.css (.cursor).
import type { TransitionBeforeSwapEvent } from 'astro:transitions/client';
import { finePointer, onPage, reducedMotion } from '../lifecycle';

type State = '' | 'link' | 'word' | 'off';

/** Where the system's cursor is needed for fine work: the dot goes. */
const QUIET = 'input, select, textarea, iframe, [contenteditable], [role="slider"]';
const CONTROL = `button, ${QUIET}`;
const LINK = 'a[href], summary, label, [role="button"]';
/** The dot's width as a share of the disc's: 2 dots at rest, 10 as a ring, 24 with a word. */
const SCALE: Record<State, number> = { '': 2 / 24, link: 10 / 24, word: 1, off: 2 / 24 };
/** The springs, critically damped: position, and size (quicker: it is feedback). In rad/s. */
const FOLLOW = 30;
const GROW = 42;

const root = document.documentElement;
let el: HTMLElement | undefined;
let dot: HTMLElement | undefined;
let word: HTMLElement | undefined;
let live = false; // a fine pointer, and motion allowed
let seen = false; // the pointer has moved in this window, and has not left it
let state: State = '';
let label = '';
let pressed = false;
let frame = 0;
let last = 0;
// position and size: where they are, how fast they go, where they are going
let x = 0;
let y = 0;
let vx = 0;
let vy = 0;
let tx = 0;
let ty = 0;
let s = SCALE[''];
let vs = 0;

function tick(now: number): void {
  frame = 0;
  if (!el || !dot) return;
  const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
  last = now;
  // a critically damped spring, stepped exactly: steady at any frame rate
  let k = Math.exp(-FOLLOW * dt);
  let d = x - tx;
  let n = (vx + FOLLOW * d) * dt;
  x = tx + (d + n) * k;
  vx = (vx - FOLLOW * n) * k;
  d = y - ty;
  n = (vy + FOLLOW * d) * dt;
  y = ty + (d + n) * k;
  vy = (vy - FOLLOW * n) * k;
  const ts = SCALE[state] * (pressed ? 0.84 : 1);
  k = Math.exp(-GROW * dt);
  d = s - ts;
  n = (vs + GROW * d) * dt;
  s = ts + (d + n) * k;
  vs = (vs - GROW * n) * k;

  const still = Math.abs(x - tx) + Math.abs(y - ty) < 0.1 && Math.abs(vx) + Math.abs(vy) < 2 && Math.abs(s - ts) < 0.002;
  if (still) {
    x = tx;
    y = ty;
    s = ts;
    vx = vy = vs = last = 0;
  }
  place();
  if (!still) frame = requestAnimationFrame(tick);
}

function place(): void {
  if (!el || !dot) return;
  el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`;
  dot.style.transform = `scale(${s.toFixed(4)})`;
}

const wake = (): void => {
  frame ||= requestAnimationFrame(tick);
};

function show(): void {
  if (!live || !seen) return;
  if (!el) {
    el = document.createElement('div');
    el.className = 'cursor';
    el.setAttribute('aria-hidden', 'true');
    dot = el.appendChild(document.createElement('i'));
    word = el.appendChild(document.createElement('b'));
    word.className = 't-label';
  }
  if (!el.isConnected) document.body.append(el);
  el.dataset.on = state;
  if (word && label && word.textContent !== label) word.textContent = label;
  const on = state !== 'off' && root.dataset.intro !== 'playing';
  if (on && !el.classList.contains('is-on')) {
    // it appears where the pointer is: it does not fly in from where it last was
    x = tx;
    y = ty;
    vx = vy = 0;
    place();
  }
  el.classList.toggle('is-on', on);
  sync();
  wake();
}

function hide(): void {
  seen = false;
  el?.classList.remove('is-on');
  sync();
}

/** The system's cursor is hidden (over the picture, components.css) only while the word stands in for it. */
const sync = (): void => {
  root.classList.toggle('has-cursor', live && seen && state === 'word' && root.dataset.intro !== 'playing');
};

/**
 * Media whose picture is only part of it (a plate: a frame and a caption, one link): the pointer
 * moves between the two without crossing an element, so its moves are read too.
 */
let split: HTMLElement | null = null;

/** What the pointer is over decides what the dot is. */
function read(target: EventTarget | null): void {
  let next: State = '';
  let text = '';
  split = null;
  if (target instanceof Element) {
    const control = target.closest(CONTROL);
    const media = target.closest<HTMLElement>('[data-cursor]');
    if (target.closest('dialog:modal')) next = 'off'; // a modal is drawn over the dot: the system's cursor has it
    else if (control && control !== media && (!media || media.contains(control))) next = control.matches(QUIET) ? 'off' : 'link';
    else if (media) {
      text = media.dataset.cursor ?? '';
      const frame = media.matches('.frame') ? media : media.querySelector<HTMLElement>('.frame');
      if (frame && frame !== media) split = media;
      const box = frame?.getBoundingClientRect();
      const onPicture = !box || (tx >= box.left && tx <= box.right && ty >= box.top && ty <= box.bottom);
      next = text === 'none' ? 'off' : text && onPicture ? 'word' : 'link';
    } else if (target.closest(LINK)) next = 'link';
  }
  if (next === state && (next !== 'word' || text === label)) return;
  state = next;
  if (next === 'word') label = text; // the last word stays while the disc closes
  show();
}

function setLive(): void {
  live = finePointer() && !reducedMotion();
  sync();
  if (!live) {
    hide();
    el?.remove();
  }
}

if (typeof document !== 'undefined') {
  setLive();
  for (const media of ['(prefers-reduced-motion: reduce)', '(hover: hover) and (pointer: fine)']) {
    matchMedia(media).addEventListener('change', setLive);
  }
  const passive = { passive: true } as const;
  document.addEventListener(
    'pointermove',
    (event) => {
      if (!live || event.pointerType !== 'mouse') return;
      tx = event.clientX;
      ty = event.clientY;
      if (!seen) {
        seen = true;
        read(event.target);
        show();
      } else if (split) read(event.target);
      wake();
    },
    passive,
  );
  document.addEventListener(
    'pointerover',
    (event) => {
      if (!live || !seen || event.pointerType !== 'mouse') return;
      tx = event.clientX; // it comes before the move that brought the pointer here
      ty = event.clientY;
      read(event.target);
    },
    passive,
  );
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (event.pointerType !== 'mouse') return hide(); // a finger or a pen: the dot goes
      pressed = true;
      wake();
    },
    passive,
  );
  document.addEventListener(
    'pointerup',
    () => {
      pressed = false;
      wake();
      // a click can change what is under the pointer (a film starts, a dialog opens)
      requestAnimationFrame(() => seen && read(document.elementFromPoint(tx, ty)));
    },
    passive,
  );
  root.addEventListener('pointerleave', hide, passive);
  addEventListener('blur', hide);
  // The intro has the window to itself: the dot goes when it begins and is back when it ends
  // (<html data-intro="playing">, taken off again at the end).
  new MutationObserver(show).observe(root, { attributes: true, attributeFilter: ['data-intro'] });
  // <html>'s attributes and <body> are replaced at a swap: the arriving page is given the class
  // before it is shown, and the dot is moved into its body.
  document.addEventListener('astro:before-swap', (event) => {
    if (root.classList.contains('has-cursor')) {
      (event as TransitionBeforeSwapEvent).newDocument.documentElement.classList.add('has-cursor');
    }
  });
  document.addEventListener('astro:after-swap', () => {
    if (el && live) document.body.append(el);
  });
  // A new page is under the pointer, which may not have moved.
  onPage(() => {
    if (seen) read(document.elementFromPoint(tx, ty));
  });
}
