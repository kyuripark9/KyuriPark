// The footer's mail: a click copies the address, and the copy sign over its end turns into a check for
// a moment, with a small POP! (pop.ts). Where the browser can't copy, it stays the mailto link it is in the HTML, with no sign.
import { onPage } from './lifecycle';
import { pop } from './pop';

onPage(() => {
  const mail = document.querySelector<HTMLAnchorElement>('.footer-mail a[data-copy]');
  const copied = document.querySelector<HTMLElement>('[data-copied]');
  const address = mail?.dataset.copy;
  if (!mail || !copied || !address || !navigator.clipboard) return;
  const stop = new AbortController();
  const { signal } = stop;
  let timer = 0;
  mail.classList.add('is-copy');
  mail.setAttribute('role', 'button');
  mail.setAttribute('aria-label', `Copy email address, ${address}`);

  const copy = async (event: Event): Promise<void> => {
    event.preventDefault();
    try {
      await navigator.clipboard.writeText(address);
    } catch {
      location.href = mail.href;
      return;
    }
    if (signal.aborted) return;
    copied.textContent = 'Copied'; // for screen readers
    mail.classList.add('is-copied');
    if (event instanceof MouseEvent && event.detail > 0) pop(event.clientX, event.clientY); // not from the keyboard
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      copied.textContent = '';
      mail.classList.remove('is-copied');
    }, 1800);
  };
  mail.addEventListener('click', (event) => void copy(event), { signal });
  mail.addEventListener('keydown', (event) => event.key === ' ' && void copy(event), { signal }); // as a button does
  return () => {
    stop.abort();
    clearTimeout(timer);
  };
});
