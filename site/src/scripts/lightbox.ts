// The lightbox: a picture opened large over the page (components/Lightbox.astro). A click on any
// [data-item] opens it on that one; it steps through all the page shows, in order, or a deck
// chapter's own. The page behind goes inert; Escape, the paper and Close shut it, arrows step.
// Clicks are heard on the document, so a sealed page's pictures work as they arrive.
import { attach } from './media';
import { onPage, reducedMotion } from './lifecycle';

onPage(() => {
  const box = document.getElementById('lightbox');
  if (!box) return;
  const find = <T extends HTMLElement>(selector: string): T => {
    const el = box.querySelector<T>(selector);
    if (!el) throw new Error(`lightbox: no ${selector}`);
    return el;
  };
  const stage = find('.lightbox-stage');
  const images = find('.lightbox-images');
  const name = find('.lightbox-name');
  const meta = find('.lightbox-meta');
  const closeButton = find('.lightbox-close');

  const stop = new AbortController();
  const { signal } = stop;
  let items: HTMLElement[] = []; // the ones on screen when it opened
  let current = -1; // -1 when closed
  let hiding = 0;

  /** Too tall to fit, it scrolls: then the keyboard can reach it. */
  const fit = (): void => {
    stage.tabIndex = stage.scrollHeight > stage.clientHeight ? 0 : -1;
  };

  /** The item's film (its <template>), or its picture again, asked for at the window's size. */
  const picture = (li: HTMLElement): Node => {
    const template = li.querySelector('template');
    if (template) return template.content.cloneNode(true);
    const original = li.querySelector('picture') ?? li.querySelector('img');
    if (!original) return document.createDocumentFragment();
    const copy = original.cloneNode(true) as HTMLElement;
    for (const el of [copy, ...copy.querySelectorAll<HTMLElement>('source, img')]) {
      if (el.hasAttribute('sizes')) el.setAttribute('sizes', '100vw');
      el.removeAttribute('loading');
      el.removeAttribute('style');
      el.classList.remove('is-opening');
    }
    return copy;
  };

  const show = (index: number): void => {
    current = (index + items.length) % items.length;
    const li = items[current]?.closest('li');
    if (!li) return;
    images.replaceChildren(picture(li));
    for (const media of images.querySelectorAll<HTMLElement>('img, video')) {
      const ratio = Number(media.getAttribute('width')) / Number(media.getAttribute('height'));
      if (ratio) media.style.setProperty('--ratio', String(ratio));
    }
    for (const film of images.querySelectorAll('video')) {
      attach(film);
      if (reducedMotion()) film.controls = true;
      else film.play().catch(() => {});
    }
    name.innerHTML = li.querySelector('[data-lightbox-name]')?.innerHTML ?? '';
    meta.innerHTML = li.querySelector('[data-lightbox-meta]')?.innerHTML ?? '';
    // A sealed picture still opening has no address yet: shown when it comes.
    const original = li.querySelector('img');
    if (original && !original.hasAttribute('src')) {
      const at = current;
      original.addEventListener('load', () => current === at && show(at), { once: true, signal });
    }
    stage.scrollTop = 0;
    fit();
  };

  const setInert = (inert: boolean): void => {
    for (const el of document.body.children) if (el !== box && el instanceof HTMLElement) el.inert = inert;
    document.documentElement.classList.toggle('lightbox-open', inert);
  };
  const open = (index: number): void => {
    clearTimeout(hiding);
    setInert(true);
    box.hidden = false;
    show(index);
    void box.offsetWidth; // its starting opacity first, so the fade runs
    box.classList.add('is-open');
    box.focus();
  };
  const close = (): void => {
    if (current < 0) return;
    box.classList.remove('is-open');
    setInert(false);
    items[current]?.focus();
    current = -1;
    hiding = window.setTimeout(
      () => {
        box.hidden = true;
        images.replaceChildren();
      },
      reducedMotion() ? 0 : 200,
    );
  };

  document.addEventListener(
    'click',
    (e) => {
      const item = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-item]') : null;
      if (!item || box.contains(item) || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const scope = item.closest('.deck-chapter') ?? document;
      items = [...scope.querySelectorAll<HTMLElement>('[data-item]')].filter((el) => el.getClientRects().length > 0);
      // as they are seen: on a phone a gallery's order is not the markup's
      const at = new Map(items.map((el) => [el, el.getBoundingClientRect()]));
      items.sort((a, b) => Math.round(at.get(a)!.top - at.get(b)!.top) || at.get(a)!.left - at.get(b)!.left);
      open(Math.max(0, items.indexOf(item)));
    },
    // before the router's own click listener, which would follow the link to the file
    { capture: true, signal },
  );
  box.addEventListener(
    'click',
    (e) => {
      if (!(e.target instanceof Element)) return;
      const arrow = e.target.closest<HTMLElement>('.lightbox-arrow');
      if (arrow) show(current + Number(arrow.dataset.step));
      else if (e.target === closeButton || !e.target.closest('img, video, .lightbox-caption')) close();
    },
    { signal },
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (current < 0) return;
      if (e.key === 'Escape') close();
      else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !(e.altKey || e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        show(current + (e.key === 'ArrowLeft' ? -1 : 1));
      } else if (e.key === 'Tab') {
        // Tab goes round inside it.
        const stops = [...box.querySelectorAll<HTMLElement>("button, a[href], [tabindex='0']")];
        const i = stops.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey ? i <= 0 : i === stops.length - 1) {
          e.preventDefault();
          stops[e.shiftKey ? stops.length - 1 : 0]?.focus();
        }
      }
    },
    { signal },
  );
  images.addEventListener('load', fit, { capture: true, signal });
  addEventListener('resize', () => current >= 0 && fit(), { signal });

  return () => {
    stop.abort();
    clearTimeout(hiding);
    document.documentElement.classList.remove('lightbox-open');
  };
});
