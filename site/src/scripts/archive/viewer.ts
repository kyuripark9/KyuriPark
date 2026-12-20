// The viewer (components/archive/Viewer.astro, where the markup contract is written down).
//
// Opening:  a click in a [data-viewer-item], or its link by keyboard. The plate's picture zooms
//           into place as a shared element (document.startViewTransition) where the browser has
//           it and motion is wanted; otherwise the viewer fades in 200 ms.
// Moving:   Previous and Next, the arrow keys, a swipe. The ends wrap round. Three slides are kept:
//           the current one and its two neighbours, which is also what preloads them.
// Closing:  Close, Esc, or Back. Focus returns to the plate of the piece that was showing.
// Address:  #<id> while a piece is open, so it can be linked to. Opening adds one history entry
//           (through the ClientRouter's own navigate(), so Back stays a move within the page);
//           stepping replaces it, so one Back always closes.
//
// On document: "viewer:change" ({ id, index, item }) when a piece shows, "viewer:close" after.
import { navigate } from 'astro:transitions/client';
import { onPage, reducedMotion, saveData } from '@/scripts/lifecycle';

const AV1 = 'video/mp4; codecs="av01.0.08M.08"';
/** The view-transition-name the plate's picture and the viewer's share. */
const NAME = 'vw-pic';

onPage(() => {
  const host = document.querySelector<HTMLDialogElement>('dialog.vw');
  if (!host || !document.querySelector('[data-viewer]')) return;
  const dialog: HTMLDialogElement = host;

  const root = document.documentElement;
  const part = <T extends HTMLElement = HTMLElement>(name: string): T =>
    dialog.querySelector<T>(`[data-vw="${name}"]`) as T;
  const stage = part('stage');
  const closer = part<HTMLButtonElement>('close');
  const link = part<HTMLAnchorElement>('link');

  // Beside <main>, not inside it: everything else on the page can then be made inert.
  document.body.append(dialog);

  const stop = new AbortController();
  const { signal } = stop;
  let items: HTMLElement[] = [];
  let ids: string[] = [];
  let index = 0;
  let open = false;
  /** The slides on the stage, by their place: -1, 0, 1. */
  let slides = new Map<number, HTMLElement>();
  let inerted: HTMLElement[] = [];
  let closing = 0;

  const itemsOf = (group: HTMLElement): HTMLElement[] => [
    ...group.querySelectorAll<HTMLElement>('[data-viewer-item]'),
  ];
  const idsOf = (group: HTMLElement, list: HTMLElement[]): string[] =>
    list.map((el, i) => el.dataset.viewerId || `${group.dataset.viewer || 'item'}-${i + 1}`);
  /** What the zoom starts from and returns to: the plate's frame, which is the picture as shown. */
  const thumbOf = (el: HTMLElement): HTMLElement =>
    el.querySelector<HTMLElement>('.frame') ?? el.querySelector<HTMLElement>('img') ?? el;
  /** What gets the focus back: the item's own link, before any other control inside it. */
  const triggerOf = (el: HTMLElement): HTMLElement =>
    el.querySelector<HTMLElement>('a[href^="#"]') ?? el.querySelector<HTMLElement>('a, button') ?? el;
  const zooms = (): boolean => typeof document.startViewTransition === 'function' && !reducedMotion();
  /** One shared-element transition: dir says which way the crop opens (see the styles). */
  let morphs = 0;
  function morph(dir: 'in' | 'out', update: () => void, after?: () => void): void {
    const mine = ++morphs;
    root.setAttribute('data-vw-vt', dir);
    const transition = document.startViewTransition(update);
    transition.ready.catch(() => {}); // skipped (a navigation, a hidden tab): the update still ran
    const done = (): void => {
      after?.();
      if (mine === morphs) root.removeAttribute('data-vw-vt');
    };
    transition.finished.then(done, done);
  }
  const here = (): string => {
    try {
      return decodeURIComponent(location.hash.slice(1));
    } catch {
      return '';
    }
  };

  /** The piece an address names: by its viewer id, or by the id of its element ("piece-027"). */
  function find(hash: string): { group: HTMLElement; list: HTMLElement[]; at: number } | undefined {
    if (!hash) return undefined;
    for (const group of document.querySelectorAll<HTMLElement>('[data-viewer]')) {
      const list = itemsOf(group);
      const names = idsOf(group, list);
      const at = list.findIndex((el, i) => names[i] === hash || el.id === hash);
      if (at >= 0) return { group, list, at };
    }
    return undefined;
  }

  // Without scripts an item's link leads to its whole picture. With them it opens the viewer, and
  // its address is the piece's: #027.
  for (const group of document.querySelectorAll<HTMLElement>('[data-viewer]')) {
    const list = itemsOf(group);
    const names = idsOf(group, list);
    list.forEach((el, i) => {
      el.querySelector<HTMLAnchorElement>('a.plate-link')?.setAttribute('href', `#${encodeURIComponent(names[i] ?? '')}`);
    });
  }

  // ── slides ──────────────────────────────────────────────────────────────────────────────────

  function slide(el: HTMLElement): HTMLElement {
    const data = el.dataset;
    const w = Number(data.w) || 4;
    const h = Number(data.h) || 5;
    const thumb = el.querySelector('img');

    const box = document.createElement('div');
    box.className = 'vw-slide';
    const media = document.createElement('div');
    media.className = 'vw-media';
    media.style.setProperty('--r', String(w / h));
    media.style.setProperty('--w', `${w}px`);
    // Until the large file arrives the plate's own stands in, when it is the same picture.
    if (thumb?.currentSrc && Math.abs(thumb.naturalWidth / thumb.naturalHeight / (w / h) - 1) < 0.02) {
      media.style.backgroundImage = `url("${thumb.currentSrc.replace(/"/g, '%22')}")`;
    }

    // The browser picks its file by the width the picture will really have.
    const sizes = `${Math.ceil(Math.min(stage.clientWidth, (stage.clientHeight * w) / h, w))}px`;
    const picture = document.createElement('picture');
    if (data.fullAvif) {
      const source = document.createElement('source');
      source.type = 'image/avif';
      source.sizes = sizes;
      source.srcset = data.fullAvif;
      picture.append(source);
    }
    const image = new Image(w, h);
    picture.append(image); // in its <picture> before it has a file to ask for
    image.alt = data.alt ?? thumb?.alt ?? '';
    image.draggable = false;
    image.decoding = 'async';
    image.sizes = sizes;
    if (data.fullSrcset) image.srcset = data.fullSrcset;
    image.src = data.full ?? thumb?.currentSrc ?? '';
    media.append(picture);

    if (data.video) {
      const film = document.createElement('video');
      film.muted = true;
      film.loop = true;
      film.playsInline = true;
      film.preload = 'none';
      film.tabIndex = -1;
      film.disableRemotePlayback = true;
      film.setAttribute('aria-hidden', 'true'); // the picture under it carries the alt text
      film.dataset.src = data.video;
      if (data.videoAv1) film.dataset.av1 = data.videoAv1;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'vid-btn';
      button.textContent = 'Play';
      button.setAttribute('aria-describedby', 'vw-caption'); // what it plays: the piece's title
      film.addEventListener('play', () => (button.textContent = 'Pause'));
      film.addEventListener('pause', () => (button.textContent = 'Play'));
      button.addEventListener('click', () => (film.paused ? start(film) : film.pause()));
      media.append(film, button);
    }

    box.append(media);
    return box;
  }

  /** A film gets its files the first time it is wanted: AV1 first, where there is one. */
  function start(film: HTMLVideoElement): void {
    if (film.childElementCount === 0) {
      for (const [url, type] of [
        [film.dataset.av1, AV1],
        [film.dataset.src, 'video/mp4'],
      ] as const) {
        if (!url) continue;
        const source = document.createElement('source');
        source.src = url;
        source.type = type;
        film.append(source);
      }
      film.load();
    }
    film.play().catch(() => {}); // interrupted by a pause, or not allowed: the still stays
  }

  /** Show piece i. dir is 1 or -1 for a step (the slides travel), 0 for a fresh stage. */
  function show(i: number, dir: number): void {
    const n = items.length;
    index = (i + n) % n;
    const kept = new Map<number, HTMLElement>();
    for (const [place, box] of slides) {
      const to = place - dir;
      if (dir !== 0 && Math.abs(to) <= 1) kept.set(to, box);
      else box.remove();
    }
    for (const place of n > 1 ? [0, -1, 1] : [0]) {
      if (kept.has(place)) continue;
      const box = slide(items[(index + place + n) % n] as HTMLElement);
      box.style.setProperty('--x', String(place));
      stage.append(box);
      kept.set(place, box);
    }
    slides = kept;
    const still = reducedMotion() || saveData();
    for (const [place, box] of slides) {
      const current = place === 0;
      box.style.setProperty('--x', String(place));
      box.classList.toggle('is-current', current);
      box.inert = !current;
      const film = box.querySelector('video');
      if (!film) continue;
      if (current && !still) start(film);
      else film.pause();
    }
    caption();
  }

  function caption(): void {
    const el = items[index] as HTMLElement;
    const data = el.dataset;
    const n = items.length;
    const put = (name: string, text: string | undefined): void => {
      const node = part(name);
      node.textContent = text ?? '';
      node.hidden = !text;
    };
    const pad = (value: number): string => String(value).padStart(Math.max(2, String(n).length), '0');
    put('label', el.closest<HTMLElement>('[data-viewer]')?.dataset.viewerLabel);
    put('count', `${pad(index + 1)} / ${pad(n)}`);
    put('caption', data.caption);
    put('meta', data.meta);
    put('text', data.text);
    put('tags', data.tags);
    put('note', data.note);
    link.hidden = !data.link;
    if (data.link) link.href = data.link;
    else link.removeAttribute('href');
    (link.firstElementChild as HTMLElement).textContent = data.linkLabel ?? 'See more';
    // ↗ leaves the site, → stays on it.
    (link.lastElementChild as HTMLElement).textContent = /^https?:/.test(data.link ?? '') ? '↗' : '→';
    part('more').hidden = !(data.note || data.link);
    part('nav').hidden = n < 2;
    dialog.setAttribute('aria-label', data.caption || part('label').textContent || 'Viewer');
    part('status').textContent = `${index + 1} of ${n}${data.caption ? `: ${data.caption}` : ''}`;
    document.dispatchEvent(new CustomEvent('viewer:change', { detail: { id: ids[index], index, item: el } }));
  }

  // ── opening, closing, the address ───────────────────────────────────────────────────────────

  /** The scroll lock, and nothing but the viewer (and the Dot Field over it) within reach. */
  function lock(on: boolean): void {
    root.toggleAttribute('data-viewing', on);
    if (on) {
      for (const el of document.body.children) {
        if (!(el instanceof HTMLElement) || el === dialog || el.id === 'dotfield' || el.id === 'toast' || el.inert) continue;
        el.inert = true;
        inerted.push(el);
      }
    } else {
      for (const el of inerted) el.inert = false;
      inerted = [];
    }
  }

  function address(push: boolean): void {
    const hash = `#${encodeURIComponent(ids[index] ?? '')}`;
    if (location.hash === hash) return;
    // The ClientRouter must know of the new entry, or Back from it would reload the page.
    if (push) void navigate(hash, { state: { viewer: true } });
    else history.replaceState(history.state, '', hash);
  }

  function openAt(group: HTMLElement, list: HTMLElement[], at: number, fromPlate: boolean, push: boolean): void {
    window.clearTimeout(closing);
    // Known at once: the address is written, and may be read back, before the stage is built.
    items = list;
    ids = idsOf(group, list);
    index = at;
    open = true;
    const enter = (): void => {
      lock(true);
      if (!dialog.open) dialog.show();
      show(index, 0);
      // Opened by a plate: on to Close. Opened by the address: the viewer itself, with no ring.
      (fromPlate ? closer : dialog).focus({ preventScroll: true });
    };
    const thumb = thumbOf(list[at] as HTMLElement);
    if (fromPlate && zooms()) {
      thumb.style.viewTransitionName = NAME;
      morph('in', () => {
        thumb.style.viewTransitionName = '';
        if (!open) return; // closed again before it had opened
        dialog.classList.add('is-on');
        enter();
      });
    } else {
      enter();
      void dialog.offsetWidth; // the fade starts from nothing
      dialog.classList.add('is-on');
    }
    address(push);
  }

  /** Take the viewer away. The address is already right. */
  function shut(): void {
    if (!open) return;
    open = false;
    if (!dialog.open) return; // still on its way in: the transition's callback sees it is not wanted
    const el = items[index] as HTMLElement;
    const thumb = thumbOf(el);
    const exit = (): void => {
      window.clearTimeout(closing);
      dialog.classList.remove('is-on');
      if (dialog.open) dialog.close();
      lock(false);
      for (const box of slides.values()) box.remove();
      slides.clear();
      triggerOf(el).focus({ preventScroll: true });
      document.dispatchEvent(new CustomEvent('viewer:close'));
    };
    // The page waits at the piece that was showing.
    const settle = (): void => el.scrollIntoView({ block: 'nearest' });
    if (zooms()) {
      morph(
        'out',
        () => {
          exit();
          settle();
          thumb.style.viewTransitionName = NAME;
        },
        () => (thumb.style.viewTransitionName = ''),
      );
    } else {
      settle();
      dialog.classList.remove('is-on');
      closing = window.setTimeout(exit, 200);
    }
  }

  /** The visitor asks to close: Close, Esc. */
  function leave(): void {
    if (!open) return;
    if ((history.state as { viewer?: boolean } | null)?.viewer) {
      history.back(); // to the page as it was: popstate closes the viewer
    } else {
      history.replaceState(history.state, '', location.pathname + location.search);
      shut();
    }
  }

  /** Make the viewer agree with the address: at load, and on Back and Forward. */
  function sync(): void {
    const found = find(here());
    if (!found) {
      shut();
      return;
    }
    if (open && found.list[found.at] === items[index]) return;
    if (open) {
      items = found.list;
      ids = idsOf(found.group, found.list);
      show(found.at, 0);
    } else {
      openAt(found.group, found.list, found.at, false, false);
    }
    address(false); // "#piece-027" becomes "#027"
  }

  function go(dir: number): void {
    const n = items.length;
    if (!open || n < 2) return;
    if (dialog.open) show(index + dir, dir);
    else index = (index + dir + n) % n; // a key pressed while it is still opening
    address(false);
  }

  // ── listening ───────────────────────────────────────────────────────────────────────────────

  // On <body>, so it is heard before the ClientRouter's own click listener on document.
  document.body.addEventListener(
    'click',
    (event) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target as Element;
      const el = target.closest<HTMLElement>('[data-viewer-item]');
      const group = el?.closest<HTMLElement>('[data-viewer]');
      if (!el || !group) return;
      // A link that goes somewhere else, or a button (a loop's Pause), keeps its own click.
      const control = target.closest('a, button');
      if (control && !(control instanceof HTMLAnchorElement && control.getAttribute('href')?.startsWith('#'))) return;
      event.preventDefault();
      const list = itemsOf(group);
      openAt(group, list, list.indexOf(el), true, true);
    },
    { signal },
  );

  closer.addEventListener('click', leave, { signal });
  part('prev').addEventListener('click', () => go(-1), { signal });
  part('next').addEventListener('click', () => go(1), { signal });

  document.addEventListener(
    'keydown',
    (event) => {
      if (!open || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        leave();
      } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        go(event.key === 'ArrowRight' ? 1 : -1);
      } else if (event.key === 'Tab') {
        // Focus goes round the viewer and nowhere else.
        const stops = [...dialog.querySelectorAll<HTMLElement>('a[href], button')].filter(
          (el) => el.getClientRects().length > 0 && !el.closest('[inert]'),
        );
        const first = stops[0];
        const last = stops[stops.length - 1];
        const at = document.activeElement;
        if (!first || !last) return;
        const out = at === dialog || !dialog.contains(at);
        if (event.shiftKey ? at === first || out : at === last || !dialog.contains(at)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }
    },
    { signal },
  );

  // A swipe: the slides follow the finger, and a third of the way or a flick is a step.
  let drag: { id: number; x: number; y: number; t: number; on: boolean } | undefined;
  stage.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button || items.length < 2 || (event.target as Element).closest('button')) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, t: event.timeStamp, on: false };
    },
    { signal },
  );
  stage.addEventListener(
    'pointermove',
    (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x;
      if (!drag.on) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(event.clientY - drag.y)) return;
        drag.on = true;
        stage.classList.add('is-drag');
        try {
          stage.setPointerCapture(event.pointerId);
        } catch {
          // the pointer is already gone
        }
      }
      stage.style.setProperty('--drag', `${dx}px`);
    },
    { signal },
  );
  const release = (event: PointerEvent): void => {
    if (!drag || event.pointerId !== drag.id) return;
    const { on, x, t } = drag;
    drag = undefined;
    stage.classList.remove('is-drag');
    stage.style.removeProperty('--drag');
    if (!on || event.type === 'pointercancel') return;
    const dx = event.clientX - x;
    const flick = Math.abs(dx) > 24 && Math.abs(dx) / Math.max(1, event.timeStamp - t) > 0.5;
    if (Math.abs(dx) > stage.clientWidth / 3 || flick) go(dx < 0 ? 1 : -1);
  };
  stage.addEventListener('pointerup', release, { signal });
  stage.addEventListener('pointercancel', release, { signal });

  window.addEventListener('popstate', sync, { signal });
  sync(); // a link straight to a piece

  return () => {
    stop.abort();
    window.clearTimeout(closing);
    if (dialog.open) dialog.close();
    lock(false);
    open = false;
  };
});
