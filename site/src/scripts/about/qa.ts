// About's six answers: one open at a time. Opening and closing is CSS (grid-template-rows,
// keyed on [data-open] in Qa.astro); this keeps the state, the keyboard, and the room.
//
// The room: the list is given the height of its questions plus its tallest answer, measured,
// so whatever is open the block is as tall and nothing under it moves (the footer least of all).
// Measured again whenever a question or an answer changes size.
import { onPage } from '@/scripts/lifecycle';

onPage(() => {
  const list = document.querySelector<HTMLElement>('[data-qa]');
  if (!list) return;
  const items = [...list.querySelectorAll<HTMLElement>('.qa-item')];
  const buttons = items.map((item) => item.querySelector<HTMLButtonElement>('.qa-q button'));
  const stop = new AbortController();
  const { signal } = stop;

  const show = (index: number, open: boolean) => {
    items[index]?.toggleAttribute('data-open', open);
    buttons[index]?.setAttribute('aria-expanded', String(open));
  };
  items.forEach((item, index) => show(index, item.hasAttribute('data-open')));

  const reserve = () => {
    let questions = 0;
    let tallest = 0;
    for (const item of items) {
      const panel = item.querySelector<HTMLElement>('.qa-a');
      const body = item.querySelector<HTMLElement>('.qa-body');
      if (!panel || !body) continue;
      // a row without its answer, whatever the answer is doing just now
      questions += item.getBoundingClientRect().height - panel.getBoundingClientRect().height;
      tallest = Math.max(tallest, body.getBoundingClientRect().height);
    }
    list.style.minHeight = `${Math.ceil(questions + tallest)}px`;
  };
  reserve();
  // A question or an answer changes size when the window does, when a font arrives, when the
  // visitor makes the text larger. Opening and closing changes neither, so this never runs mid-move.
  const watch = new ResizeObserver(reserve);
  for (const part of list.querySelectorAll('.qa-q, .qa-body')) watch.observe(part);
  // Arrived at a place under the list (#contact): the room has just pushed it down. Go there again.
  const target = document.getElementById(location.hash.slice(1));
  if (target && list.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) target.scrollIntoView();

  list.addEventListener(
    'click',
    (event) => {
      const button = (event.target as Element).closest<HTMLButtonElement>('.qa-q button');
      const index = button ? buttons.indexOf(button) : -1;
      if (index < 0) return;
      const open = !items[index]?.hasAttribute('data-open');
      items.forEach((_, other) => show(other, open && other === index));
    },
    { signal },
  );

  // Up, Down, Home and End walk the questions.
  list.addEventListener(
    'keydown',
    (event) => {
      const index = buttons.indexOf(event.target as HTMLButtonElement);
      if (index < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
      const last = buttons.length - 1;
      const next =
        event.key === 'ArrowDown' ? (index === last ? 0 : index + 1)
        : event.key === 'ArrowUp' ? (index === 0 ? last : index - 1)
        : event.key === 'Home' ? 0
        : event.key === 'End' ? last
        : -1;
      if (next < 0) return;
      event.preventDefault();
      buttons[next]?.focus();
    },
    { signal },
  );

  return () => {
    stop.abort();
    watch.disconnect();
  };
});
