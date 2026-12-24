// Clack's Try it (components/bespoke/Clack.astro): one wait, in the place it happens in. The visitor sends
// the question; the answer is written in words while they play the real Clack (assets/prototypes/clack); seven
// seconds on, Clack goes gray and the answer comes to the front, over it.
//
//   rest    the question typed, not sent. Nothing of the prototype has been asked for.
//   load    it is sent: an AudioContext is made at once (the click lets it sound), the playable put in an iframe.
//   live    the playable is ready and told that an answer is being written.
//   letgo   it is told the answer is done, and goes gray.
//   gone    FRONT later: the answer comes over it (in the menu bar, beside it: Clack stays open, gray), and the
//           question can be asked again at once. Clack's sound has the rest of its own five seconds to fade in.
//
// data-mode: "browser" (the extension's side panel) or "menubar" (the Mac app it first was).
// Changing it, Esc, scrolling it out of view and leaving the page take the iframe away and close the sound.
//
// What the playable is driven by, all of it its own (assets/prototypes/clack/clack.js): its message
// { clack: 'ready' }, our messages { clack: { type: 'start' | 'done' } }, window.__clack, __clackAgent.AG.state.
import { finePointer, onPage, reducedMotion } from '@/scripts/lifecycle';

/** How long "Claude is writing": the piece's one invention. */
const WRITE = 7000;
/** Clack's own release, RELEASE_MS in clack.js: only kept time with. */
const RELEASE = 5000;
/** A playable that has not answered by now is taken away again. */
const PATIENCE = 20000;

/** From Clack going gray to the answer in front. */
const FRONT = 900;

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
  const line = part('line');
  const mute = part<HTMLButtonElement>('mute');
  const again = part<HTMLButtonElement>('again');
  if (!frame || !play || !say || !time || !line || !mute || !again) return;

  const how = (!finePointer() && line.dataset.touch) || line.textContent || '';
  const answer = answersIn(root);
  const modes = [...root.querySelectorAll<HTMLInputElement>('input[name="clk-mode"]')];
  const abort = new AbortController();
  const { signal } = abort;
  let state: State = 'rest';
  let page: HTMLIFrameElement | undefined;
  let audio: AudioContext | undefined;
  let muted = false;
  let since = 0; // when the chat started writing
  let doneAt = 0; // when it was done
  let timer = 0;
  let moves = 0;
  let hush = 0; // the sound's own end, after the answer has come

  const inner = (): Playable | undefined => (page?.contentWindow as Playable | null) ?? undefined;

  /** So many milliseconds of the answer written: its dots and the clock. */
  const written = (ms: number): void => {
    // ten times a second, or with less motion once a second
    answer.write((reducedMotion() ? Math.floor(ms / 1000) * 1000 : ms) / WRITE);
    time.textContent = `0:0${Math.floor(ms / 1000)}`;
    root.style.setProperty('--at', String(ms / WRITE));
  };

  /** Everything shown for a state. */
  const show = (next: State): void => {
    state = next;
    root.dataset.state = next;
    const over = next === 'letgo' || next === 'gone';
    say.textContent = say.dataset[over ? 'gone' : next] ?? '';
    written(over ? WRITE : 0);
    play.hidden = next !== 'rest';
    if (next === 'rest') frame.removeAttribute('data-keys');
    frame.toggleAttribute('data-gray', over);
    root.toggleAttribute('data-front', next === 'gone');
    if (next !== 'live') root.removeAttribute('data-played');
    mute.hidden = next === 'rest' || next === 'gone';
    again.hidden = next !== 'gone';
    line.textContent = how;
  };

  /** As the extension's panel tells Clack what the chat is doing. */
  const tell = (type: 'start' | 'done', working: number, at: number): void => {
    inner()?.postMessage(
      { clack: { type, at: Date.now(), session: 'tab-1', site: root.dataset.mode === 'menubar' ? 'Claude Code' : 'claude.ai', working, since: at, prompted: at } },
      location.origin,
    );
  };

  const start = (event: MouseEvent): void => {
    if (state !== 'rest') return;
    try {
      audio = new AudioContext({ latencyHint: 'interactive' });
    } catch {
      audio = undefined; // the playable makes its own at the first key or press inside it
    }
    // An iframe never matches :focus-visible, so a visitor who came by the keyboard is marked
    // (a click with no pointer behind it) and the frame draws their focus ring.
    frame.toggleAttribute('data-keys', event.detail === 0);
    show('load');
    // Until the playable is ready its keys would go nowhere: the focus waits on Mute.
    mute.focus({ preventScroll: true });
    timer = window.setTimeout(() => stop(), PATIENCE);
    const mine = (page = document.createElement('iframe'));
    mine.title = 'Clack';
    // "Loading…" is painted first, so the playable's own script never holds the click's paint back.
    requestAnimationFrame(() =>
      window.setTimeout(() => {
        if (page !== mine || state !== 'load') return;
        mine.src = root.dataset.wait ?? '';
        frame.append(mine);
      }),
    );
  };

  /** A wait begins: the first, when the playable is ready, and every Play again. */
  const begin = (): void => {
    if (!page || !inner()) return;
    window.clearTimeout(timer);
    window.clearTimeout(hush);
    since = Date.now();
    tell('start', 1, since);
    page.inert = false;
    page.style.pointerEvents = '';
    page.style.opacity = '1';
    moves = 0;
    show('live');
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
    if (state === 'rest') return;
    window.clearTimeout(timer);
    window.clearInterval(timer);
    window.clearTimeout(hush);
    const held = root.contains(document.activeElement);
    page?.remove();
    page = undefined;
    void audio?.close().catch(() => {});
    audio = undefined;
    show('rest');
    if (refocus && held) play.focus({ preventScroll: true });
  };

  const escape = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') stop();
  };

  window.addEventListener(
    'message',
    (event: MessageEvent<{ clack?: unknown } | null>) => {
      const clack = inner();
      if (state !== 'load' || !clack || event.source !== clack || event.data?.clack !== 'ready') return;
      if (audio) clack.__clack?.initAudio(audio);
      if (muted) clack.__clack?.set({ muted });
      if (root.dataset.mode === 'menubar') clack.__clack?.set({ sound: 'gummy' });
      else clack.document.getElementById('next')?.click();
      clack.addEventListener('keydown', escape);
      // Played: the words on Clack that say how have done their work.
      const played = (): void => {
        moves += 1;
        if (moves > 12) root.toggleAttribute('data-played', state === 'live');
      };
      clack.addEventListener('pointermove', played);
      clack.addEventListener('keydown', played);
      const waiting = document.activeElement;
      begin();
      if (waiting === mute || waiting === document.body) page?.focus({ preventScroll: true });
    },
    { signal },
  );

  for (const mode of modes) {
    mode.addEventListener(
      'change',
      () => {
        stop(false);
        root.dataset.mode = mode.value;
      },
      { signal },
    );
  }
  // Clack itself, pressed before anything is sent, sends it too.
  frame.addEventListener('click', (event) => event.target !== mute && start(event), { signal });
  play.addEventListener('click', start, { signal });
  root.addEventListener('keydown', escape, { signal });
  again.addEventListener(
    'click',
    (event) => {
      if (state !== 'gone') return;
      void audio?.resume();
      begin();
      frame.toggleAttribute('data-keys', event.detail === 0);
      page?.focus({ preventScroll: true });
    },
    { signal },
  );
  mute.addEventListener(
    'click',
    () => {
      muted = !muted;
      mute.toggleAttribute('data-muted', muted);
      mute.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
      inner()?.__clack?.set({ muted });
      if (state === 'live') page?.focus({ preventScroll: true }); // back to playing, by the keys too
    },
    { signal },
  );

  // Out of view, nobody is playing: the wait is over and nothing keeps running.
  const watch = new IntersectionObserver((entries) => {
    if (entries.some((entry) => !entry.isIntersecting)) stop();
  });
  watch.observe(root.querySelector('.clk-screen') ?? frame);
  show('rest');

  return () => {
    stop(false);
    watch.disconnect();
    abort.abort();
  };
});
