// Clack's Try it (components/bespoke/Clack.astro): one wait, in the place it happens in. The question is asked and
// the real Clack (assets/prototypes/clack) is open beside it, so there is nothing to press: moved over, it plays.
//
//   rest    Claude thinks. Nothing on Clack moves by itself, or it would be taken for a film: it answers the
//           visitor. Wherever their cursor is, Clack's own ring is its reflection in Clack's nearest edge, and
//           the two meet there. The page scrolled under a cursor, or by a finger, moves it too.
//   load    the cursor is on Clack (or a finger drawn across it, a tap, Enter) and the playable is not ready yet.
//   live    Clack is the visitor's, and the answer is written, over seven seconds.
//   letgo   it is told the answer is done, and goes gray.
//   gone    FRONT later: the answer comes over it (in the menu bar, beside it: Clack stays open, gray), and it
//           can be played again. Clack's sound has the rest of its own five seconds to fade in.
//
// Browsers allow sound only once the visitor has pressed something on the site: then it plays from the first move
// over Clack, else from the first press on Clack or on the sound's button, which shows it off until then.
//
// data-mode: "browser" (the extension's side panel) or "menubar" (the Mac app it first was).
// Changing it, Esc, scrolling it out of view and leaving the page take the iframe away and close the sound.
//
// What the playable is driven by, all of it its own (assets/prototypes/clack/clack.js): its message
// { clack: 'ready' }, our messages { clack: { type: 'start' | 'done' } }, window.__clack, __clackAgent.AG.state.
import { onPage, reducedMotion } from '@/scripts/lifecycle';

/** How long "Claude is writing": the piece's one invention. */
const WRITE = 7000;
/** Clack's own release, RELEASE_MS in clack.js: only kept time with. */
const RELEASE = 5000;
/** A playable that has not answered by now is taken away again. */
const PATIENCE = 20000;

/** A cursor that has come this far over Clack (px) is playing; one the page scrolled under is not. */
const MEANT = 8;

/** From Clack going gray to the answer in front. */
const FRONT = 900;
/** A page's first AudioContext holds it for a tenth of a second, which showed as the cursor came over Clack; those
    after it cost nothing. So one is made as the page arrives, never used and never heard. */
let primed: AudioContext | undefined;
const prime = (): void => {
  try {
    primed ??= new AudioContext({ latencyHint: 'interactive' });
    if (primed.state === 'running') void primed.suspend();
  } catch {
    // no sound here: the playable says so itself
  }
};

type State = 'rest' | 'load' | 'live' | 'letgo' | 'gone';

interface Playable extends Window {
  __clack?: {
    initAudio(context?: AudioContext): void;
    set(patch: { muted?: boolean; sound?: string }): void;
  };
  __clackAgent?: { AG: { state: string } };
}

/** Every answer in its words, each a span: write(share) shows that share of them. */
function answersIn(root: HTMLElement): { write(share: number): void } {
  const answers = [...root.querySelectorAll<HTMLElement>('[data-wait-answer]')].map((answer) => {
    const words: HTMLElement[] = [];
    const walk = document.createTreeWalker(answer, NodeFilter.SHOW_TEXT);
    const texts: Text[] = [];
    while (walk.nextNode()) texts.push(walk.currentNode as Text);
    for (const text of texts) {
      const parts = text.data.split(/(?<=\s)/).map((part) => {
        const word = document.createElement('span');
        word.textContent = part;
        if (part.trim()) words.push(word);
        return word;
      });
      text.replaceWith(...parts);
    }
    return words;
  });
  return {
    write(share) {
      for (const words of answers) {
        const shown = Math.round(words.length * share);
        words.forEach((word, i) => word.toggleAttribute('data-unwritten', i >= shown));
      }
    },
  };
}

onPage(() => {
  const root = document.querySelector<HTMLElement>('[data-wait]');
  if (!root) return;
  const part = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-wait-${name}]`);
  const frame = part('frame');
  const play = part<HTMLButtonElement>('play');
  const say = part('say');
  const time = part('time');
  const mute = part<HTMLButtonElement>('mute');
  const again = part<HTMLButtonElement>('again');
  if (!frame || !play || !say || !time || !mute || !again) return;

  const answer = answersIn(root);
  const modes = [...root.querySelectorAll<HTMLInputElement>('input[name="clk-mode"]')];
  const abort = new AbortController();
  const { signal } = abort;
  let state: State = 'rest';
  let page: HTMLIFrameElement | undefined;
  let audio: AudioContext | undefined;
  let muted = true;
  let chosen = false; // the sound's button has been pressed: what it says stays
  let ready = false; // the playable has answered
  let byKeys = false;
  let come = 0; // how far the cursor has come over Clack
  let near = false; // within a window of it
  let at: [number, number] | undefined; // the visitor's cursor, or finger, in the window
  let since = 0; // when the chat started writing
  let doneAt = 0; // when it was done
  let timer = 0;
  let hush = 0; // the sound's own end, after the answer has come

  const inner = (): Playable | undefined => (page?.contentWindow as Playable | null) ?? undefined;

  /** So many milliseconds of the answer written: its dots and the clock. */
  const written = (ms: number): void => {
    // ten times a second, or with less motion once a second
    answer.write((reducedMotion() ? Math.floor(ms / 1000) * 1000 : ms) / WRITE);
    time.textContent = `0:0${Math.floor(ms / 1000)}`;
  };

  /** Everything shown for a state. */
  const show = (next: State): void => {
    state = next;
    root.dataset.state = next;
    say.textContent = say.dataset[next === 'letgo' ? 'gone' : next] ?? '';
    come = 0;
    const over = next === 'letgo' || next === 'gone';
    written(over ? WRITE : 0);
    play.hidden = next !== 'rest';
    if (next === 'rest') frame.removeAttribute('data-keys');
    frame.toggleAttribute('data-gray', over);
    root.toggleAttribute('data-front', next === 'gone');
    mute.hidden = next === 'gone';
    again.hidden = next !== 'gone';
  };

  /** At rest: the visitor's cursor, reflected into Clack from its nearest edges. A finger that has just started
      it belongs to this page until it is lifted: it is passed on while Clack is live too. */
  const answerTo = (x: number, y: number, finger = false): void => {
    at = [x, y];
    const clack = inner();
    if (!(state === 'rest' || (finger && state === 'live')) || !ready || !clack) return;
    const box = frame.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) return;
    const into = (value: number, size: number): number => {
      const over = value < 0 ? -value : value > size ? value - size : 0;
      const depth = Math.min(over * 0.8, size * 0.92);
      return value < 0 ? depth : value > size ? size - depth : value;
    };
    const Move = (clack as Window & typeof globalThis).PointerEvent;
    clack.document.body.dispatchEvent(
      new Move('pointermove', {
        bubbles: true,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: into(x - box.left, box.width),
        clientY: into(y - box.top, box.height),
      }),
    );
  };

  /** As the extension's panel tells Clack what the chat is doing. */
  const tell = (type: 'start' | 'done', working: number, at: number): void => {
    inner()?.postMessage(
      { clack: { type, at: Date.now(), session: 'tab-1', site: root.dataset.mode === 'menubar' ? 'Claude Code' : 'claude.ai', working, since: at, prompted: at } },
      location.origin,
    );
  };

  /** The playable, asked for when the page comes near it. */
  const fetchIt = (): void => {
    if (page) return;
    page = document.createElement('iframe');
    page.title = 'Clack';
    page.inert = true;
    page.style.pointerEvents = 'none';
    page.src = root.dataset.wait ?? '';
    frame.append(page);
  };

  const makeAudio = (): AudioContext | undefined => {
    if (audio) return audio;
    try {
      audio = new AudioContext({ latencyHint: 'interactive' });
      if (ready) inner()?.__clack?.initAudio(audio);
    } catch {
      audio = undefined; // the playable makes its own at the first key or press inside it
    }
    return audio;
  };
  /** The sound, on or off. On, it needs a press behind it. */
  const sound = (on: boolean): void => {
    muted = !on;
    mute.toggleAttribute('data-muted', muted);
    mute.setAttribute('aria-label', muted ? 'Turn the sound on' : 'Turn the sound off');
    if (on) makeAudio();
    if (on) void audio?.resume();
    inner()?.__clack?.set({ muted });
  };
  const pressed = (): void => {
    if (!chosen && muted) sound(true);
  };

  const start = (): void => {
    if (state !== 'rest') return;
    fetchIt();
    if (ready) return begin();
    show('load');
    timer = window.setTimeout(() => stop(), PATIENCE);
  };

  /** A wait begins, where the answer has got to: the first, and every one after it. */
  const begin = (): void => {
    if (!page || !inner()) return;
    window.clearTimeout(timer);
    window.clearTimeout(hush);
    since = Date.now();
    tell('start', 1, since);
    page.inert = false;
    page.style.pointerEvents = '';
    if (!chosen && navigator.userActivation?.hasBeenActive) muted = false;
    sound(!muted);
    // An iframe never matches :focus-visible, so a visitor who came by the keyboard is marked
    // and the frame draws their focus ring.
    const held = byKeys || root.contains(document.activeElement);
    show('live');
    frame.toggleAttribute('data-keys', byKeys);
    if (held) page.focus({ preventScroll: true });
    timer = window.setInterval(tick, 100);
  };

  const tick = (): void => {
    const now = Date.now();
    if (state === 'live') {
      if (now - since < WRITE) return written(now - since);
      doneAt = now;
      tell('done', 0, 0);
      show('letgo');
    } else if (state === 'letgo') {
      if (now - doneAt >= FRONT) end();
    }
  };

  /** It has let go: no sound, and out of the pointer's reach (on a phone the page scrolls under a finger again). */
  const end = (): void => {
    window.clearInterval(timer);
    hush = window.setTimeout(() => void audio?.suspend(), RELEASE - FRONT);
    const closed = page;
    if (closed) {
      closed.style.pointerEvents = 'none';
      // Taking the focus out of it would tell Clack the visitor had gone back: it is left where it is,
      // and when it leaves by itself the playable is shut to the keyboard too.
      const shut = (): void => {
        if (closed !== page || state !== 'gone') return;
        closed.inert = true;
      };
      if (document.activeElement === closed) inner()?.addEventListener('blur', shut, { once: true });
      else closed.inert = true;
    }
    const held = document.activeElement === mute;
    show('gone');
    if (held) again.focus({ preventScroll: true });
  };

  const stop = (refocus = true): void => {
    if (state === 'rest' && !page) return;
    window.clearTimeout(timer);
    window.clearInterval(timer);
    window.clearTimeout(hush);
    const held = root.contains(document.activeElement);
    page?.remove();
    page = undefined;
    ready = byKeys = false;
    void audio?.close().catch(() => {});
    audio = undefined;
    show('rest');
    if (near) fetchIt();
    if (refocus && held) play.focus({ preventScroll: true });
  };

  const escape = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') stop();
  };

  window.addEventListener(
    'message',
    (event: MessageEvent<{ clack?: unknown } | null>) => {
      const clack = inner();
      if (ready || !clack || event.source !== clack || event.data?.clack !== 'ready') return;
      ready = true;
      // Silent until it is played (begin), whatever the sound's button says.
      clack.__clack?.set({ muted: true, sound: root.dataset.mode === 'menubar' ? 'gummy' : 'cyano' });
      tell('start', 1, Date.now());
      if (page) page.style.opacity = '1';
      clack.addEventListener('keydown', escape);
      clack.addEventListener('pointerdown', pressed, { capture: true });
      if (state === 'load') begin();
    },
    { signal },
  );

  for (const mode of modes) {
    mode.addEventListener(
      'change',
      () => {
        root.dataset.mode = mode.value;
        stop(false);
      },
      { signal },
    );
  }
  document.addEventListener('pointermove', (event) => answerTo(event.clientX, event.clientY), { signal, passive: true });
  document.addEventListener(
    'touchmove',
    ({ touches: [finger] }) => finger && answerTo(finger.clientX, finger.clientY, true),
    { signal, passive: true },
  );
  document.addEventListener('scroll', () => at && !reducedMotion() && answerTo(...at), { signal, passive: true });
  // Over Clack is playing it: a cursor, or a finger drawn across (up and down, the page scrolls).
  frame.addEventListener(
    'pointermove',
    (event) => {
      if (state !== 'rest' || mute.contains(event.target as Node)) return;
      come += Math.hypot(event.movementX, event.movementY);
      if (come > MEANT) start();
    },
    { signal },
  );
  play.addEventListener(
    'click',
    (event) => {
      byKeys = event.detail === 0;
      pressed();
      start();
    },
    { signal },
  );
  root.addEventListener('keydown', escape, { signal });
  again.addEventListener(
    'click',
    (event) => {
      if (state !== 'gone') return;
      byKeys = event.detail === 0;
      pressed();
      begin();
    },
    { signal },
  );
  mute.addEventListener(
    'click',
    () => {
      chosen = true;
      sound(muted);
      if (state === 'live') page?.focus({ preventScroll: true }); // back to playing, by the keys too
    },
    { signal },
  );

  // Out of view, nobody is playing: the wait is over and nothing keeps running.
  const watch = new IntersectionObserver((entries) => {
    if (state !== 'rest' && !entries.at(-1)?.isIntersecting) stop();
  });
  const approach = new IntersectionObserver(
    (entries) => {
      near = entries.at(-1)?.isIntersecting ?? false;
      if (near) fetchIt();
      else stop();
    },
    { rootMargin: '60% 0px' },
  );
  watch.observe(root.querySelector('.clk-screen') ?? frame);
  // Once the page has loaded: the cover comes first.
  const reach = (): void => {
    prime();
    approach.observe(root.querySelector('.clk-screen') ?? frame);
  };
  if (document.readyState === 'complete') reach();
  else addEventListener('load', reach, { once: true, signal });
  show('rest');

  return () => {
    near = false;
    stop(false);
    watch.disconnect();
    approach.disconnect();
    abort.abort();
  };
});
