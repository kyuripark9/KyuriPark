// Clack's card (components/bespoke/Clack.astro): the real playable in a plate, and one wait of
// ten seconds told as the product tells it.
//
//   rest    a still and Play. Nothing of the prototype has been asked for.
//   load    the click: an AudioContext is made at once (the click is the gesture that lets it
//           sound; Safari wants it made there), and the playable is put in an iframe over the still.
//   live    the playable said it is ready. It is given the AudioContext, turned to 02 Cyanotype
//           by its own Next button (which plays its preview stroke), and told a chat on
//           claude.ai has started writing, as the extension tells it (the playable counts the time).
//   letgo   seven seconds on, it is told the answer is done. Clack lets go by itself, over its own
//           five seconds: the picture loses its colour and the sound fades, on a clock. The card
//           goes gray with it.
//   gone    the five are up, or the visitor left Clack before they were (for Clack that is going
//           back to work, and it takes hold again for the next wait). The card stays gray, its
//           sound is stopped and the pointer no longer reaches the playable. Keys still do while
//           the focus is in it, and Clack, having let go, answers them faintly and without a
//           sound; once the focus leaves, it cannot come back in. Play again is the next wait, in
//           the same playable: Clack then says how fast the visitor went back, as it does.
//
// Stop, Esc, scrolling the card out of view and leaving the page all take the iframe away and
// close the AudioContext: nothing is left running.
//
// What the playable is driven by, all of it its own (assets/prototypes/clack/clack.js):
//   - the message { clack: 'ready' } it posts to its parent when it runs as ?agent=panel in a frame
//   - messages { clack: { type: 'start' | 'done', ... } } from its parent, the extension's events
//   - window.__clack: initAudio(context), set({ muted })
//   - window.__clackAgent.AG.state ('idle' | 'wait' | 'done'), read only
//   - its #next button
// It keeps two things in localStorage, as it does anywhere: the count of clacks ("clack") and
// the visitor's return times ("clack-returns").
import { finePointer, onPage, reducedMotion } from '@/scripts/lifecycle';

/** How long "Claude is writing": the card's one invention. */
const WRITE = 7000;
/** Clack's own release, RELEASE_MS in clack.js: it cannot be changed from here, only kept time with. */
const RELEASE = 5000;
/** A playable that has not answered by now is taken away again. */
const PATIENCE = 20000;

/** The answer Claude writes, in the site's dots: the lengths of its words, and no letters. */
const WORDS = [5, 2, 7, 3, 4, 6, 2, 8, 3, 5, 4, 2, 6, 3, 7, 5, 2, 4, 9, 3, 6, 2, 5, 4, 7, 3, 2, 6, 5, 8, 4, 3];
const ANSWER = [...WORDS, ...WORDS].map((length) => '•'.repeat(length)).join(' ');

type State = 'rest' | 'load' | 'live' | 'letgo' | 'gone';

interface Playable extends Window {
  __clack?: {
    initAudio(context?: AudioContext): void;
    set(patch: { muted?: boolean }): void;
  };
  __clackAgent?: {
    AG: { state: string };
  };
}

onPage(() => {
  const root = document.querySelector<HTMLElement>('[data-clack]');
  if (!root) return;
  const part = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-ck="${name}"]`);
  const frame = part('frame');
  const play = part<HTMLButtonElement>('play');
  const say = part('say');
  const answer = part('answer');
  const mute = part<HTMLButtonElement>('mute');
  const stopButton = part<HTMLButtonElement>('stop');
  const again = part<HTMLButtonElement>('again');
  if (!frame || !play || !say || !mute || !stopButton || !again) return;

  const lines = [...root.querySelectorAll<HTMLElement>('[data-ck-line]')];
  const how = lines.find((line) => line.dataset.ckLine === 'live');
  if (how?.dataset.touch && !finePointer()) how.textContent = how.dataset.touch;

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

  /** The answer so far: this share of its dots lit, the rest faint. */
  const write = (share: number): void => {
    const [lit, faint] = answer?.children ?? [];
    if (!lit || !faint) return;
    const at = Math.round(ANSWER.length * share);
    lit.textContent = ANSWER.slice(0, at);
    faint.textContent = ANSWER.slice(at);
  };

  /** Everything the card shows for a state. */
  const show = (next: State): void => {
    state = next;
    root.dataset.state = next;
    const over = next === 'letgo' || next === 'gone';
    say.textContent = say.dataset[over ? 'gone' : next] ?? '';
    write(over ? 1 : 0);
    play.hidden = next !== 'rest';
    // at rest the whole still starts it, and the site's cursor says so
    if (next === 'rest') {
      frame.dataset.cursor = 'play';
      frame.removeAttribute('data-keys');
    } else frame.removeAttribute('data-cursor');
    frame.style.cursor = next === 'rest' ? 'pointer' : '';
    // gray, over Clack's own five seconds while it lets go; any other change is the stylesheet's quick one
    frame.toggleAttribute('data-gray', over);
    frame.style.transition = next === 'letgo' ? `filter ${RELEASE}ms ease-out` : '';
    mute.hidden = stopButton.hidden = next === 'rest' || next === 'gone';
    again.hidden = next !== 'gone';
    // under the status: how to play while it can be played, what happened once it has let go
    const line = over ? 'gone' : next === 'rest' ? '' : 'live';
    for (const each of lines) each.hidden = each.dataset.ckLine !== line;
  };

  /** As the extension's panel tells Clack what the chat is doing. */
  const tell = (type: 'start' | 'done', working: number, at: number): void => {
    inner()?.postMessage(
      { clack: { type, at: Date.now(), session: 'tab-1', site: 'claude.ai', working, since: at, prompted: at } },
      location.origin,
    );
  };

  /**
   * The keys go to the playable (Esc comes back out, below). An iframe never matches
   * :focus-visible, so a visitor who came by the keyboard (a click with no pointer behind it)
   * is marked: the frame draws their focus ring while the playable holds the focus.
   */
  const enter = (event: MouseEvent): void => {
    frame.toggleAttribute('data-keys', event.detail === 0);
    page?.focus({ preventScroll: true });
  };

  const start = (event: MouseEvent): void => {
    if (state !== 'rest') return;
    try {
      audio = new AudioContext({ latencyHint: 'interactive' });
    } catch {
      audio = undefined; // the playable makes its own at the first key or press inside it
    }
    frame.toggleAttribute('data-keys', event.detail === 0);
    show('load');
    // Until the playable is ready its keys would go nowhere (not even Esc): the focus waits on
    // Stop, and goes into the playable when it says it is ready.
    stopButton.focus({ preventScroll: true });
    timer = window.setTimeout(() => stop(), PATIENCE);
    // The click's answer ("Loading…") is painted first; the playable (188 KB of its own script)
    // is put in after that frame, so its loading never holds the click's paint back.
    const mine = page = document.createElement('iframe');
    mine.title = 'Clack';
    requestAnimationFrame(() =>
      window.setTimeout(() => {
        if (page !== mine || state !== 'load') return;
        mine.src = root.dataset.clack ?? '';
        frame.append(mine);
      }),
    );
  };

  /** A wait begins: the first, when the playable is ready, and every Play again. */
  const begin = (): void => {
    const clack = inner();
    if (!page || !clack) return;
    window.clearTimeout(timer);
    since = Date.now();
    tell('start', 1, since);
    page.inert = false;
    page.style.pointerEvents = '';
    page.style.opacity = '1'; // over the still, by the stylesheet's fade
    show('live');
    timer = window.setInterval(tick, 100);
  };

  const tick = (): void => {
    const now = Date.now();
    if (state === 'live') {
      const written = now - since;
      if (written >= WRITE) {
        doneAt = now;
        tell('done', 0, 0);
        show('letgo');
        return;
      }
      // the answer is written as the time goes: ten times a second, or with less motion once a second
      write((reducedMotion() ? Math.floor(written / 1000) * 1000 : written) / WRITE);
    } else if (state === 'letgo') {
      // Clack's five seconds are up; or it is no longer letting go, because the visitor left it
      const agent = inner()?.__clackAgent;
      if (now - doneAt >= RELEASE || (now - doneAt > 300 && agent && agent.AG.state !== 'done')) end();
    }
  };

  /** It has let go: no sound, and out of the pointer's reach (on a phone, the page scrolls under a finger again). */
  const end = (): void => {
    window.clearInterval(timer);
    void audio?.suspend();
    const closed = page;
    if (closed) {
      closed.style.pointerEvents = 'none';
      // Taking the focus out of it would tell Clack the visitor had gone back. It is left where
      // it is; when it leaves by itself, the playable is shut to the keyboard too.
      const shut = (): void => {
        if (closed !== page || state !== 'gone') return;
        closed.inert = true;
        void audio?.suspend(); // a key pressed in it since will have woken the sound
      };
      if (document.activeElement === closed) inner()?.addEventListener('blur', shut, { once: true });
      else closed.inert = true;
    }
    const held = document.activeElement === mute || document.activeElement === stopButton;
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
    if (event.key === 'Escape' && state !== 'rest') stop();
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
      if (waiting === stopButton || waiting === document.body) page?.focus({ preventScroll: true });
    },
    { signal },
  );

  frame.addEventListener('click', start, { signal });
  root.addEventListener('keydown', escape, { signal });
  stopButton.addEventListener('click', () => stop(), { signal });
  again.addEventListener(
    'click',
    (event) => {
      if (state !== 'gone') return;
      void audio?.resume();
      begin();
      enter(event);
    },
    { signal },
  );
  mute.addEventListener(
    'click',
    () => {
      muted = !muted;
      [mute.textContent, mute.dataset.alt] = [mute.dataset.alt ?? '', mute.textContent ?? ''];
      inner()?.__clack?.set({ muted });
    },
    { signal },
  );

  // Out of view, nobody is playing: the wait is over and nothing keeps running.
  const watch = new IntersectionObserver((entries) => {
    if (entries.some((entry) => !entry.isIntersecting)) stop();
  });
  watch.observe(frame);

  for (const hid of [play, say.parentElement]) if (hid) hid.hidden = false;
  show('rest');

  return () => {
    stop(false);
    watch.disconnect();
    abort.abort();
  };
});
