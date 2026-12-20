// The Light Life prototype (components/work/Prototype.astro). Its two pages, the lamp and the
// app, are heavy and run all the time, so they are made only when the visitor asks:
//
//   [data-proto]                 the block
//   [data-proto-src]             a frame: where its iframe goes, with data-proto-title
//   [data-proto-load]            the button: "Load the prototype", then data-stop's words
//
// Loaded, the block has [data-on]. Pressing the button again takes the iframes away, and the
// stills under them show again. Leaving the page does the same.
import { onPage } from '../lifecycle';

onPage(() => {
  const root = document.querySelector<HTMLElement>('[data-proto]');
  const button = root?.querySelector<HTMLButtonElement>('[data-proto-load]');
  if (!root || !button) return;

  const frames = [...root.querySelectorAll<HTMLElement>('[data-proto-src]')];
  const load = button.textContent ?? '';
  const stop = new AbortController();
  const { signal } = stop;
  let on = false;

  const set = (next: boolean): void => {
    if (next === on) return;
    on = next;
    for (const frame of frames) {
      frame.querySelector('iframe')?.remove();
      if (!on) continue;
      const page = document.createElement('iframe');
      page.src = frame.dataset.protoSrc ?? '';
      page.title = frame.dataset.protoTitle ?? '';
      // Both pages are there to be watched: the app plays its day by itself and takes no keys.
      page.tabIndex = -1;
      frame.append(page);
    }
    root.toggleAttribute('data-on', on);
    button.textContent = on ? (button.dataset.stop ?? load) : load;
  };

  button.hidden = false;
  button.addEventListener('click', () => set(!on), { signal });
  for (const frame of frames) frame.addEventListener('click', () => set(true), { signal });

  return () => {
    stop.abort();
    set(false);
  };
});
