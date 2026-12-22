// Clack's Try it (components/bespoke/Wait.astro): the real playable and one wait, told as the product
// tells it. Version 2's script, with the answer drawn in the logo's dots and a clock beside it.
//
//   rest    a still and Play. Nothing of the prototype has been asked for.
//   load    the click: an AudioContext is made at once (the click is the gesture that lets it
//           sound; Safari wants it made there), and the playable is put in an iframe over the still.
//   live    the playable said it is ready. It is given the AudioContext, turned to 02 Cyanotype
//           by its own Next button, and told a chat on claude.ai has started writing.
//   letgo   seven seconds on, it is told the answer is done. Clack lets go over its own five
//           seconds: the picture loses its color and the sound fades. The frame goes gray with it.
//   gone    the five are up, or the visitor left Clack before they were. Its sound is stopped and the
//           pointer no longer reaches it. Play again is the next wait, in the same playable: Clack
//           then says how fast the visitor went back, as it does.
//
// Esc, scrolling it out of view and leaving the page all take the iframe away and close the
// AudioContext: nothing is left running.
//
// What the playable is driven by, all of it its own (assets/prototypes/clack/clack.js):
//   - the message { clack: 'ready' } it posts to its parent when it runs as ?agent=panel in a frame
//   - messages { clack: { type: 'start' | 'done', ... } } from its parent, the extension's events
//   - window.__clack: initAudio(context), set({ muted }); window.__clackAgent.AG.state, read only
//   - its #next button
import { finePointer, onPage, reducedMotion } from '@/scripts/lifecycle';

/** How long "Claude is writing": the piece's one invention. */
const WRITE = 7000;
/** Clack's own release, RELEASE_MS in clack.js: only kept time with. */
const RELEASE = 5000;
/** A playable that has not answered by now is taken away again. */
const PATIENCE = 20000;

/** The answer: its words' lengths in dots. A line of it is three dots high, seven from the next. */
const WORDS = [14, 5, 19, 8, 11, 16, 5, 22, 8, 14, 11, 5, 17, 8, 19, 14, 6, 11, 24, 8, 16, 5, 13];
const CELL = 10 / 3;
const HIGH = 3;
const LEAD = 7;
const SPACE = 3;
/** Every so many lines a paragraph ends short. */
const PARAGRAPH = 5;

type State = 'rest' | 'load' | 'live' | 'letgo' | 'gone';

interface Playable extends Window {
  __clack?: {
    initAudio(context?: AudioContext): void;
    set(patch: { muted?: boolean }): void;
  };
  __clackAgent?: { AG: { state: string } };
}

/** The answer on its canvas: write(share) inks that share of it, the rest stays faint. */
function answerOn(canvas: HTMLCanvasElement | null): { write(share: number): void; stop(): void } {
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return { write() {}, stop() {} };
  let columns: { x: number; y: number }[] = []; // every column of three dots, in reading order
  let share = 0;
  let u = 1;

  const draw = (): void => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = getComputedStyle(canvas).color;
    const lit = Math.round(columns.length * share);
    for (const [alpha, some] of [
      [1, columns.slice(0, lit)],
      [0.16, columns.slice(lit)],
    ] as const) {
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (const { x, y } of some) {
        for (let row = 0; row < HIGH; row += 1) {
          const cx = (x + 0.5) * u;
          const cy = (y + row + 0.5) * u;
          ctx.moveTo(cx + 0.44 * u, cy);
          ctx.arc(cx, cy, 0.44 * u, 0, 7);
        }
      }
      ctx.fill();
    }
  };

  const size = (): void => {
    const dpr = Math.min(devicePixelRatio || 1, 3);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    u = CELL * dpr;
    const across = Math.floor(canvas.width / u);
    const lines = Math.floor((canvas.height / u + LEAD - HIGH) / LEAD);
    columns = [];
    let word = 0;
    for (let line = 0; line < lines; line += 1) {
      const last = line % PARAGRAPH === PARAGRAPH - 1 || line === lines - 1;
      const end = last ? Math.round(across * 0.55) : across;
      for (let x = 0; ; word += 1) {
        const length = WORDS[word % WORDS.length] ?? 8;
        if (x + length > end) break;
        for (let i = 0; i < length; i += 1) columns.push({ x: x + i, y: line * LEAD });
        x += length + SPACE;
      }
    }
    draw();
  };
  const sized = new ResizeObserver(size);
  sized.observe(canvas);
  return {
    write(next) {
      if (next === share) return;
      share = next;
      draw();
    },
    stop: () => sized.disconnect(),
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
  const answer = answerOn(part<HTMLCanvasElement>('answer'));
  const abort = new AbortController();
  const { signal } = abort;
  let state: State = 'rest';
  let page: HTMLIFrameElement | undefined;
  let audio: AudioContext | undefined;
  let muted = false;
  let since = 0; // when the chat started writing
  let doneAt = 0; // when it was done
  let timer = 0;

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
    const over = next === 'letgo' || next === 'gone';
    say.textContent = say.dataset[over ? 'gone' : next] ?? '';
    written(over ? WRITE : 0);
    play.hidden = next !== 'rest';
    if (next === 'rest') frame.removeAttribute('data-keys');
    // gray over Clack's own five seconds while it lets go; any other change is the stylesheet's quick one
    frame.toggleAttribute('data-gray', over);
    frame.style.transition = next === 'letgo' ? `filter ${RELEASE}ms ease-out` : '';
    mute.hidden = next === 'rest' || next === 'gone';
    again.hidden = next !== 'gone';
    line.textContent = over ? 'It lets go, even if you keep playing' : how;
  };

  /** As the extension's panel tells Clack what the chat is doing. */
  const tell = (type: 'start' | 'done', working: number, at: number): void => {
    inner()?.postMessage(
      { clack: { type, at: Date.now(), session: 'tab-1', site: 'claude.ai', working, since: at, prompted: at } },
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
    since = Date.now();
    tell('start', 1, since);
    page.inert = false;
    page.style.pointerEvents = '';
    page.style.opacity = '1';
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
      // Clack's five seconds are up; or it is no longer letting go, because the visitor left it
      const agent = inner()?.__clackAgent;
      if (now - doneAt >= RELEASE || (now - doneAt > 300 && agent && agent.AG.state !== 'done')) end();
    }
  };

  /** It has let go: no sound, and out of the pointer's reach (on a phone the page scrolls under a finger again). */
  const end = (): void => {
    window.clearInterval(timer);
    void audio?.suspend();
    const closed = page;
    if (closed) {
      closed.style.pointerEvents = 'none';
      // Taking the focus out of it would tell Clack the visitor had gone back: it is left where it is,
      // and when it leaves by itself the playable is shut to the keyboard too.
      const shut = (): void => {
        if (closed !== page || state !== 'gone') return;
        closed.inert = true;
        void audio?.suspend(); // a key pressed in it since will have woken the sound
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
      clack.document.getElementById('next')?.click();
      clack.addEventListener('keydown', escape);
      const waiting = document.activeElement;
      begin();
      if (waiting === mute || waiting === document.body) page?.focus({ preventScroll: true });
    },
    { signal },
  );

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
  watch.observe(frame);
  show('rest');

  return () => {
    stop(false);
    watch.disconnect();
    answer.stop();
    abort.abort();
  };
});
