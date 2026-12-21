// The flick-stack: the Editorial Collection's posters as a pile in the viewer (brief, 5.4).
//
// The viewer (scripts/archive/viewer.ts) loads this file for a group marked
// data-viewer-mode="stack", when motion is wanted, and gives it its stage. The slides are the
// viewer's own; here they are cards:
//
//   the top card   lies straight. Under a finger it follows on a spring and leans with the pull.
//   a flick left   sends it off the left edge with the speed it was let go at, and the pile
//                  comes up: the next card straightens, grows and brightens as the top one goes.
//   a flick right  brings the card that last left back in from the left, onto the pile.
//   a small drag   springs back.
//
// Everything is a spring from where it is to where it should be, so a card can be caught in
// flight and a second flick can follow the first. The pile's rise is read off the travelling
// card's place, not off a clock: hold the card half out and the pile waits half risen.
// A sideways swipe on a trackpad is the same gesture. A mouse has the arrows and the buttons,
// which throw and fetch the same cards. Only transform and opacity change while it moves.
export interface Deck {
  /** Piece i is the current one. dir is 1 after a step on, -1 after a step back, 0 for a fresh pile. */
  show(i: number, dir: number): void;
  /** The viewer has closed: the stage is empty again. */
  clear(): void;
  /** The page is leaving. */
  destroy(): void;
}

export interface DeckHost {
  stage: HTMLElement;
  dialog: HTMLElement;
  /** The open group's pieces. */
  items(): HTMLElement[];
  /** A slide for a piece, as the viewer makes them: .vw-slide > .vw-media. */
  slide(el: HTMLElement): HTMLElement;
  /** Start or stop a slide's film. */
  film(box: HTMLElement, on: boolean): void;
  /** The visitor has flicked: the viewer steps (caption, address) and calls show() back. */
  go(dir: number): void;
}

/** Stiffness, and damping for a ratio (1 is critical: no overshoot). */
type Spring = readonly [number, number];
const spring = (k: number, ratio: number): Spring => [k, 2 * ratio * Math.sqrt(k)];
const FOLLOW = spring(2200, 1); // under the finger: close behind it, never ahead
const AWAY = spring(90, 1); // let go: off the edge, the flick's speed on top
const HOME = spring(260, 0.78); // a small drag: back, a little past, and still
const LAND = spring(200, 0.85); // the card that returns
const PILE = spring(300, 1); // the cards under it

/** How each card lies in the pile, in degrees; nearly doubled one further down. */
const TILT = [-1.6, 1.2, -1, 1.5, -1.3, 0.9, -1.4];
/** How a card leans once it is off the edge. */
const LEAN = -8;
/** Room kept above the top card, in px, for the edges of the cards under it. */
const ROOM = 30;

interface Card {
  i: number;
  box: HTMLElement;
  /** Over its picture: the dark of lying further down, and the line of its edge there. */
  shade: HTMLElement;
  edge: HTMLElement;
  /** Its picture's size on the stage; 0 until measured. */
  w: number;
  h: number;
  /** Where it belongs: 0 the top, 1 and 2 under it, 3 slipping off the pile's foot, -1 off to the left. */
  slot: number;
  /** Its depth in the pile as drawn, and how fast that is changing. */
  p: number;
  vp: number;
  /** Its own travel from where the pile would have it: px, px, degrees, and their speeds. */
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  vr: number;
  /** Where that travel is heading, and on which spring. */
  tx: number;
  ty: number;
  tr: number;
  s: Spring;
  /** At rest off the edge, hidden. */
  out: boolean;
}

const clamp = (value: number, low = 0, high = 1): number => Math.min(high, Math.max(low, value));

/** Whether the visitor has flicked the pile this visit; true where it cannot be remembered. */
function flicked(now = false): boolean {
  try {
    if (now) sessionStorage.setItem('flicked', '1');
    return sessionStorage.getItem('flicked') !== null;
  } catch {
    return true;
  }
}

export default function stack(host: DeckHost): Deck {
  const { stage, dialog } = host;
  const stop = new AbortController();
  const { signal } = stop;
  const cards = new Map<number, Card>();
  let items: HTMLElement[] = [];
  let n = 0;
  let top = 0;
  let on = false;
  let z = 20;
  let raf = 0;
  let then = 0;
  let nudge = 0;
  // The stage: its middle from the window's left edge, and its size.
  let cx = 0;
  let W = 1;
  let H = 1;

  const prev = (): number => (top - 1 + n) % n;

  function measure(): void {
    const box = stage.getBoundingClientRect();
    cx = box.left + box.width / 2;
    W = box.width || 1;
    H = box.height || 1;
    for (const card of cards.values()) card.w = 0;
  }

  function sized(card: Card): Card {
    if (!card.w) {
      const media = card.box.firstElementChild as HTMLElement;
      card.w = media.offsetWidth;
      card.h = media.offsetHeight;
    }
    return card;
  }

  /** How far left of the stage's middle a card is wholly out of the window, leaning. */
  const away = (card: Card): number => -(cx + sized(card).w / 2 + card.h * 0.12 + 8);

  /** A card further down the pile is smaller and darker, lies a little askew, and stands higher:
      its top edge shows above the card over it, drawn as a line where the picture is dark. */
  function paint(card: Card): void {
    const q = clamp(card.p, 0, 2);
    const scale = 1 - 0.04 * q;
    const up = (sized(card).h * (1 - scale)) / 2 + q * (14 - 2 * q) - ROOM / 2;
    const turn = card.r + (TILT[card.i % TILT.length] ?? 0) * q * (1.15 - 0.15 * q);
    const { style } = card.box;
    style.transform = `translate3d(${card.x.toFixed(1)}px,${(card.y - up).toFixed(1)}px,0) rotate(${turn.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    style.opacity = card.p > 2 ? clamp(3 - card.p).toFixed(3) : '1';
    card.shade.style.opacity = (q * (0.76 - 0.18 * q)).toFixed(3);
    card.edge.style.opacity = (Math.min(q, 1) * (1 - 0.3 * q)).toFixed(3);
  }

  /** At rest off the left edge: the card a flick to the right would bring back. */
  function park(card: Card): Card {
    card.out = true;
    card.slot = -1;
    card.x = card.tx = away(card);
    card.y = card.ty = card.vx = card.vy = card.vr = card.p = card.vp = 0;
    card.r = card.tr = LEAN;
    card.box.style.visibility = 'hidden';
    paint(card);
    return card;
  }

  function drop(card: Card): void {
    card.box.remove();
    cards.delete(card.i);
  }

  function mount(i: number, slot: number, depth: number): Card {
    const box = host.slide(items[i] as HTMLElement);
    box.style.cssText = 'translate:none;transition:none;will-change:transform,opacity';
    const over = 'position:absolute;inset:0;opacity:0;pointer-events:none;will-change:opacity;';
    const shade = document.createElement('div');
    shade.style.cssText = `${over}background:var(--bg)`;
    const edge = document.createElement('div');
    edge.style.cssText = `${over}border:1px solid var(--fg-mute)`;
    box.firstElementChild?.append(shade, edge);
    stage.append(box);
    const rest = { x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, tx: 0, ty: 0, tr: 0, vp: 0, w: 0, h: 0 };
    const card: Card = { i, box, shade, edge, slot, p: depth, s: HOME, out: false, ...rest };
    cards.set(i, card);
    box.inert = true;
    box.style.zIndex = String(10 - Math.max(slot, 0));
    button(card, false);
    return card;
  }

  /** At rest: the two cards the next step may need are made now, out of sight, so that no
      picture has to be decoded while cards are moving. One waits under the pile's foot, the
      other off the left edge. */
  function prepare(): void {
    const foot = (top + 3) % n;
    if (!cards.has(foot)) paint(mount(foot, 3, 3));
    if (!cards.has(prev())) park(mount(prev(), -1, 0));
  }

  /** Every card to its place for the current top; the ones the pile now needs are made. */
  function assign(step: boolean): void {
    for (const card of cards.values()) {
      const d = (card.i - top + n) % n;
      if (d <= 2) card.slot = d;
      else if (card.slot >= 0) card.slot = 3; // off the pile's foot: it fades there, and goes
      else if (card.out && d !== n - 1) drop(card); // parked, and no longer the one before
      // In the pile a card lies under the one before it. A card in the air keeps its height,
      // and so does the top one if it flew in.
      if (card.slot > 0 || (card.slot === 0 && Number(card.box.style.zIndex) < 10)) {
        card.box.style.zIndex = String(10 - card.slot);
      }
    }
    for (let d = 0; d <= 2; d += 1) {
      const i = (top + d) % n;
      // A new foot fades in from under; in a fresh pile the cards under the top one settle up into place.
      if (!cards.has(i)) mount(i, d, step ? 3 : d && d + 1);
    }
    for (const card of cards.values()) {
      const current = card.i === top;
      card.box.classList.toggle('is-current', current);
      card.box.inert = !current;
      host.film(card.box, false); // the top card's plays once the pile is at rest
      button(card, false);
    }
  }

  /** A film runs only while the pile lies still: a card in the hand, or in the air, holds its
      frame. Its Pause button is the top card's alone, and shows while that card lies still. */
  function films(play: boolean): void {
    const card = cards.get(top);
    if (!card) return;
    host.film(card.box, play);
    button(card, play);
  }
  function button(card: Card, shown: boolean): void {
    const control = card.box.querySelector<HTMLElement>('.vid-btn');
    if (control) control.style.visibility = shown ? '' : 'hidden';
  }

  // ── the springs ─────────────────────────────────────────────────────────────────────────────

  function tick(now: number): void {
    const dt = Math.min(now - then, 34) / 1000;
    then = now;
    const steps = Math.max(1, Math.ceil(dt / 0.004));
    const h = dt / steps;
    // The pile rises as the top card leaves and sinks as the one before comes in: half the way
    // to the edge is a whole place.
    const span = 0.5 * (cx + W / 2);
    const leaving = cards.get(top);
    const coming = cards.get(prev());
    const shift =
      (coming && !coming.out ? 1 - clamp(-coming.x / span) : 0) - (leaving ? clamp(-leaving.x / span) : 0);
    let busy = drag?.live === true;

    for (const card of cards.values()) {
      if (card.out) continue;
      const depth = card.slot < 0 ? 0 : clamp(card.slot + shift, 0, 3);
      const [k, c] = card.s;
      for (let step = 0; step < steps; step += 1) {
        card.vx += (k * (card.tx - card.x) - c * card.vx) * h;
        card.vy += (k * (card.ty - card.y) - c * card.vy) * h;
        card.vr += (k * (card.tr - card.r) - c * card.vr) * h;
        card.vp += (PILE[0] * (depth - card.p) - PILE[1] * card.vp) * h;
        card.x += card.vx * h;
        card.y += card.vy * h;
        card.r += card.vr * h;
        card.p += card.vp * h;
      }
      // Gone: past the edge and meant to be. The one before waits there; another is done with.
      if (card.slot < 0 && card.tx <= away(card) && card.x <= away(card) + 0.5) {
        if (card.i === prev()) park(card);
        else drop(card);
        continue;
      }
      // Faded out under the foot: done with, unless it is the next one down, which waits there.
      if (card.slot === 3 && depth > 2.99 && card.p > 2.98 && (card.i - top + n) % n !== 3) {
        drop(card);
        continue;
      }
      const far = Math.abs(card.tx - card.x) + Math.abs(card.ty - card.y) + Math.abs(card.tr - card.r) * 10 + Math.abs(depth - card.p) * 100;
      const fast = Math.abs(card.vx) + Math.abs(card.vy) + Math.abs(card.vr) * 10 + Math.abs(card.vp) * 100;
      if (far < 0.2 && fast < 2) {
        card.x = card.tx;
        card.y = card.ty;
        card.r = card.tr;
        card.p = depth;
        card.vx = card.vy = card.vr = card.vp = 0;
      } else busy = true;
      paint(card);
    }
    raf = busy && on ? requestAnimationFrame(tick) : 0;
    if (!busy && on) {
      films(true);
      prepare();
    }
  }

  function wake(): void {
    if (raf || !on) return;
    then = performance.now();
    raf = requestAnimationFrame(tick);
  }

  // ── a gesture: a finger, a pen, or two fingers on a trackpad ────────────────────────────────

  /** A drag in progress: where it started, what it caught, and the finger's last few places. */
  let drag: { id: number; x: number; y: number; live: boolean; base: number; grip: number; trail: number[] } | undefined;

  /** What a new gesture takes hold of: a top card not yet home; or, if it sets off to the right,
      the card still on its way out, which it brings back. Setting off to the left it lets that
      one fly: a second flick is for the next card. */
  function caught(way: number): number {
    const leaving = cards.get(top);
    const coming = cards.get(prev());
    if (leaving && leaving.x < -1) return leaving.x;
    if (way > 0 && coming && !coming.out) return Math.max(0, coming.x - away(coming));
    return 0;
  }

  /** The gesture stands at u: left of nought the top card is pulled out, right of it the one before is pulled in. */
  function drive(u: number, dy: number, grip: number): void {
    const leaving = cards.get(top);
    if (u > 0 && !cards.has(prev())) park(mount(prev(), -1, 0));
    const coming = cards.get(prev());
    if (leaving) {
      leaving.s = FOLLOW;
      leaving.tx = Math.min(u, 0);
      leaving.ty = u < 0 ? dy * 0.3 : 0;
      leaving.tr = (leaving.tx / W) * 14 * grip;
    }
    // The one before: pulled in, or pushed back out by the same gesture. If it is only flying
    // away from an earlier flick, it is left to.
    if (coming && (u > 0 || coming.s === FOLLOW) && (u > 0 || !coming.out)) {
      const edge = away(coming);
      if (coming.out) {
        coming.out = false;
        coming.x = edge;
        coming.box.style.visibility = '';
        coming.box.style.zIndex = String((z += 1));
      }
      coming.s = FOLLOW;
      coming.tx = edge + Math.max(u, 0);
      coming.ty = u > 0 ? dy * 0.3 : 0;
      coming.tr = LEAN * clamp(coming.tx / edge);
    }
    wake();
  }

  /** Let go at u with the finger's speed (px a second). A third of the stage, reached or about to be, is a step. */
  function release(u: number, vx: number, vy: number, forced = 0): void {
    const leaving = cards.get(top);
    const coming = cards.get(prev());
    const reach = u + vx * 0.18;
    const dir = forced || (u < -8 && reach < -W * 0.3 ? 1 : u > 8 && reach > W * 0.3 ? -1 : 0);
    if (dir > 0 && leaving) {
      leaving.vx = Math.min(leaving.vx, vx);
      leaving.vy = vy;
    }
    if (dir < 0 && coming) {
      coming.vx = Math.max(coming.vx, vx);
      coming.vy = vy;
    }
    if (dir) host.go(dir); // comes back as show(): the top card is thrown, or the one before lands
    if (dir <= 0 && leaving) {
      leaving.s = HOME;
      leaving.tx = leaving.ty = leaving.tr = 0;
    }
    if (dir >= 0 && coming && !coming.out) {
      coming.s = AWAY;
      coming.tx = away(coming) * 1.25;
      coming.ty = 0;
      coming.tr = LEAN;
    }
    wake();
  }

  stage.addEventListener(
    'pointerdown',
    (event) => {
      // A mouse does not drag posters about: it has the arrows and the buttons.
      if (!on || drag?.live || event.pointerType === 'mouse' || event.button || (event.target as Element).closest('button')) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, live: false, base: 0, grip: 1, trail: [] };
    },
    { signal },
  );
  stage.addEventListener(
    'pointermove',
    (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      if (!drag.live) {
        const dx = event.clientX - drag.x;
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(event.clientY - drag.y)) return;
        drag.live = true;
        window.clearTimeout(nudge);
        films(false);
        try {
          stage.setPointerCapture(event.pointerId);
        } catch {
          // the pointer is already gone
        }
        // Held above its middle a card leans with the pull, below it against: as paper would.
        const high = (stage.getBoundingClientRect().top + H / 2 - event.clientY) / (H / 2);
        drag.grip = (high < 0 ? -1 : 1) * (0.4 + 0.6 * clamp(Math.abs(high)));
        drag.base = caught(dx);
        drag.x = event.clientX; // from here, not from where the finger first came down
        drag.y = event.clientY;
      }
      drag.trail.push(event.timeStamp, event.clientX, event.clientY);
      if (drag.trail.length > 18) drag.trail.splice(0, 3);
      drive(drag.base + event.clientX - drag.x, event.clientY - drag.y, drag.grip);
    },
    { signal },
  );
  const lift = (event: PointerEvent): void => {
    if (!drag || event.pointerId !== drag.id) return;
    const { live, base, x, trail } = drag;
    drag = undefined;
    if (!live) return;
    // The finger's speed over its last tenth of a second; none if it had stopped before lifting.
    let vx = 0;
    let vy = 0;
    const end = trail.length - 3;
    if (event.type === 'pointerup' && end >= 3 && event.timeStamp - (trail[end] as number) < 80) {
      let from = end - 3;
      while (from >= 3 && (trail[end] as number) - (trail[from] as number) < 100) from -= 3;
      const dt = ((trail[end] as number) - (trail[from] as number)) / 1000;
      if (dt > 0) {
        vx = ((trail[end + 1] as number) - (trail[from + 1] as number)) / dt;
        vy = ((trail[end + 2] as number) - (trail[from + 2] as number)) / dt;
      }
    }
    // Taken away by the browser (a scroll, a second finger): everything goes back.
    if (event.type === 'pointercancel') release(0, 0, 0);
    else release(base + event.clientX - x, vx, vy);
  };
  stage.addEventListener('pointerup', lift, { signal });
  stage.addEventListener('pointercancel', lift, { signal });

  // Two fingers sideways on a trackpad. The card follows them; past a short pull it is thrown,
  // and what the trackpad still sends of that swipe (its own coasting) is let pass.
  const wheel = { t: 0, u: 0, base: 0, last: 0, spent: true, timer: 0, v: 0 };
  dialog.addEventListener(
    'wheel',
    (event) => {
      const dx = event.deltaX * (event.deltaMode ? 16 : 1);
      if (!on || drag || Math.abs(dx) <= Math.abs(event.deltaY)) return;
      event.preventDefault(); // or the browser takes it for Back
      const size = Math.abs(dx);
      const now = event.timeStamp;
      // A new swipe: after a pause, or pushing harder than the coasting it interrupts.
      const fresh = now - wheel.t > 110 || (wheel.spent && size > wheel.last * 1.5 + 4);
      const dt = Math.max(4, now - wheel.t);
      wheel.t = now;
      wheel.last = size;
      if (fresh) {
        wheel.spent = false;
        wheel.u = 0;
        wheel.v = 0;
        wheel.base = caught(-dx);
        window.clearTimeout(nudge);
        films(false);
      } else if (wheel.spent) return;
      else wheel.v = 0.6 * wheel.v + 0.4 * ((-dx / dt) * 1000);
      wheel.u -= dx;
      const u = wheel.base + wheel.u;
      window.clearTimeout(wheel.timer);
      if (Math.abs(u) > Math.min(W * 0.3, 120)) {
        wheel.spent = true;
        release(u, wheel.v, 0, u < 0 ? 1 : -1);
      } else {
        drive(u, 0, 0.6);
        wheel.timer = window.setTimeout(() => {
          wheel.spent = true;
          release(u, 0, 0);
        }, 120);
      }
    },
    { signal, passive: false },
  );

  // A turned phone, a resized window: the cards find their places again.
  window.addEventListener(
    'resize',
    () => {
      measure();
      wake();
    },
    { signal },
  );

  // ── what the viewer asks for ────────────────────────────────────────────────────────────────

  function empty(): void {
    for (const card of cards.values()) card.box.remove();
    cards.clear();
  }

  function show(i: number, dir: number): void {
    items = host.items();
    n = items.length;
    if (!on) {
      on = true;
      // Cards fly over the stage's edge: the window is what cuts them off.
      stage.style.overflow = 'visible';
      stage.style.paddingTop = `${ROOM}px`;
      dialog.style.overflow = 'hidden';
      measure();
    }
    const from = cards.get(top);
    if (dir === 0 || !from || i !== (top + dir + n) % n) {
      // A fresh pile, at rest.
      empty();
      top = i;
      z = 20;
      assign(false);
      for (const card of cards.values()) if (!card.out) paint(card);
      wake();
      // Once a visit, on a phone: the top card stirs, to say the pile can be flicked.
      window.clearTimeout(nudge);
      if (matchMedia('(pointer: coarse)').matches && !flicked()) {
        nudge = window.setTimeout(() => {
          const card = cards.get(top);
          if (!on || drag || !card || card.x) return;
          flicked(true);
          card.vx = -900;
          card.vr = -24;
          wake();
        }, 1100);
      }
      return;
    }
    if (dir > 0) {
      // Thrown: off the left edge, as it was leaning, at the speed it has or a fair one.
      from.slot = -1;
      from.s = AWAY;
      from.tx = away(from) * 1.25;
      from.ty = clamp(from.y + from.vy * 0.25, -H * 0.3, H * 0.3);
      from.tr = from.r + (from.r > 0 ? 12 : -12);
      from.vx = Math.min(from.vx, -700);
      from.box.style.zIndex = String((z += 1));
    } else {
      // Fetched: the one before lands on the pile from the left, from wherever it has got to.
      const card = cards.get(i) ?? park(mount(i, -1, 0));
      if (card.out || card.slot >= 0) {
        card.out = false;
        card.x = away(card);
        card.r = LEAN;
        card.p = 0;
        card.box.style.visibility = '';
      }
      card.s = LAND;
      card.tx = card.ty = card.tr = 0;
      card.box.style.zIndex = String((z += 1));
    }
    top = i;
    assign(true);
    window.clearTimeout(nudge);
    flicked(true);
    wake();
  }

  function clear(): void {
    if (!on) return;
    on = false;
    drag = undefined;
    cancelAnimationFrame(raf);
    raf = 0;
    window.clearTimeout(nudge);
    window.clearTimeout(wheel.timer);
    empty();
    stage.style.overflow = stage.style.paddingTop = dialog.style.overflow = '';
  }

  return {
    show,
    clear,
    destroy() {
      clear();
      stop.abort();
    },
  };
}
