// The opened page, dressed in the site's own system.
//
// What /legacy/lock.js puts in the gate's place is the old site's markup, sealed as build.py wrote
// it (lock_project: the private blocks rendered "as TypeLab's", every <img src> swapped for
// data-lock="NN"). It cannot be rewritten without the password, so it is dressed where it lands:
// each old block is given the classes the other case studies are built from (.section, .wrap,
// .plates, .plate, .frame, .plate-cap, .label-row, .cs-parts, the type utilities), and what those
// cannot say is in LockSlot.astro's small stylesheet. Nothing is added but the site's own
// interface words ("A closer look", a count) and nothing sealed is changed or left out.
//
// Old markup → new look (build.py's function in brackets):
//   .media-picks > .picks-row > figure.pick > img + figcaption.cell-bar > .cell-name   [picks_block]
//       → a section headed "A closer look (n)"; each pick a plate: its picture whole in a frame of
//         its own shape, the name on one rule with "i / n"; a row's frames one height
//   .project-notes > .note > h2.note-label + .note-body > p                             [notes_block]
//   .row > .row-text > h2.row-heading + .row-body > p                                   [text_block → row_block]
//       → .cs-parts, as Challenge and Process on the open pages: a mono label on a rule, lead text
//   .project-line > p                                                                   [text_block, "line"]
//       → the line in the title's size
//   section.deck > p.deck-head + ol.deck-list > li.deck-chapter > details.deck-row      [chapters_block]
//       summary: .deck-cover, .deck-no, .deck-name, .deck-sub, .deck-count, .deck-go (.is-view / .is-close)
//       ul.deck-grid > li > button.deck-open > img; details.deck-research (the same, nested)
//       → a label row; each chapter a row between rules that opens in place onto its pages as
//         plates, three across (two on a phone); a page opens in the site's viewer, which steps
//         through its chapter only (as the old lightbox did)
//   anything else with pictures (figure.media, .row-media, .grid-cell)                  [block, row_block, grid_block]
//       → a section, the picture whole, its words under a rule
//
// It runs inside lock.js's "lock:opened" event, before lock.js collects the pictures and the
// <details> it will open, so it may wrap and move them: the <img> and <details> elements
// themselves, and their data-lock numbers, are kept.

const add = (el: Element | null | undefined, names: string): void => {
  if (el) el.classList.add(...names.split(' '));
};
const all = <T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T[] => [
  ...root.querySelectorAll<T>(selector),
];
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, names: string, text = ''): HTMLElementTagNameMap[K] => {
  const el = document.createElement(tag);
  el.className = names;
  el.textContent = text;
  return el;
};

/** A picture into a frame of its own shape (its width and height attributes are the file's). */
function frame(img: HTMLImageElement): HTMLElement {
  const box = make('span', 'frame');
  box.style.display = 'block'; // a span: it may stand inside a button
  box.style.setProperty('--ratio', `${img.getAttribute('width') || 16} / ${img.getAttribute('height') || 9}`);
  img.replaceWith(box);
  box.append(img);
  return box;
}

function labelRow(text: string, count: number): HTMLElement {
  const row = make('div', 'label-row');
  const heading = make('h2', '', `${text} `);
  heading.append(make('span', '', `(${count})`));
  row.append(heading);
  return row;
}

function picks(el: HTMLElement): void {
  const figures = all(el, '.pick');
  el.prepend(labelRow('A closer look', figures.length));
  // A row: its pictures whole and one height, each as wide as its shape makes it (--r, its width
  // over its height, is on the figure). Where the row is narrower than 38rem (a phone) the basis
  // turns huge and each picture takes a row of its own. Rows stand a plate row apart, as everywhere.
  all(el, '.picks-row').forEach((row, index) => {
    row.style.cssText = `display:flex;flex-wrap:wrap;gap:var(--row) var(--gutter)${index ? ';margin-top:var(--row)' : ''}`;
  });
  figures.forEach((figure, index) => {
    add(figure, 'plate');
    figure.style.flex = 'var(--r) 1 calc((38rem - 100%) * 999)';
    all<HTMLImageElement>(figure, 'img').forEach(frame);
    const cap = figure.querySelector('figcaption');
    add(cap, 'plate-cap');
    add(cap?.querySelector('.cell-name'), 'plate-title');
    cap?.append(make('span', 'plate-meta t-num', `${index + 1} / ${figures.length}`));
  });
}

/** A passage in parts: a mono label on a rule and lead text, as Notes.astro sets them. */
function parts(el: HTMLElement, part: string, label: string): void {
  add(el, 'grid cs-parts');
  const list = all(el, part);
  // one part keeps to a reading measure; several share the twelve columns
  const span = list.length === 1 ? 8 : Math.max(3, Math.floor(12 / list.length));
  for (const item of list) {
    add(item, 'cs-part');
    item.style.setProperty('--span', String(span));
    add(item.querySelector(label), 't-label mute');
    for (const p of all(item, 'p')) add(p, 't-lead');
  }
}

function deck(el: HTMLElement): void {
  add(el.querySelector('.deck-head'), 'label-row');
  const heading = el.querySelector('#deck-heading');
  heading?.setAttribute('role', 'heading');
  heading?.setAttribute('aria-level', '2');
  const list = el.querySelector<HTMLElement>('.deck-list');
  list?.setAttribute('role', 'list');
  list?.style.setProperty('border-bottom', '1px solid var(--rule)');

  all(el, '.deck-row').forEach((row, chapter) => {
    const summary = row.querySelector<HTMLElement>(':scope > summary');
    const name = summary?.querySelector('.deck-name')?.textContent ?? '';
    // the row between rules; its parts, each to its place in the grid (the two templates, phone
    // and wide, are in the stylesheet)
    summary?.setAttribute(
      'style',
      'display:grid;gap:var(--s1) var(--s4);align-items:center;padding-block:var(--s3);border-top:1px solid var(--rule);cursor:pointer',
    );
    for (const [part, area, names] of [
      ['cover', 'c', 'frame'],
      ['no', 'n', 't-num mute plate-num'],
      ['name', 't', 't-head'],
      ['sub', 's', 't-small mute'],
      ['count', 'k', 't-num mute'],
      ['go', 'g', 't-label'],
    ] as const) {
      const span = summary?.querySelector<HTMLElement>(`:scope > .deck-${part}`);
      if (!span) continue;
      span.style.gridArea = area;
      add(span, names);
    }
    summary?.querySelector<HTMLElement>('.deck-go')?.style.setProperty('justify-self', 'end');
    summary?.querySelector<HTMLElement>('.deck-cover')?.style.setProperty('--ratio', '16 / 9');
    const more = row.querySelector<HTMLElement>('.deck-research > summary');
    add(more, 'label-row');
    more?.style.setProperty('cursor', 'pointer');

    for (const grid of all(row, '.deck-grid')) {
      const research = grid.parentElement?.matches('.deck-research') ?? false;
      add(grid, 'plates pair-sm');
      grid.setAttribute('role', 'list');
      // an index of pages with no captions: a gutter between its rows, not a plate row's air
      grid.style.cssText = 'row-gap:var(--gutter);margin-block:var(--s2) var(--s7)';
      // a group of the viewer's: it steps through this chapter's pages only. Its address
      // (#c1-3) says nothing of what is sealed.
      grid.dataset.viewer = `c${chapter + 1}${research ? 'r' : ''}`;
      grid.dataset.viewerLabel = research ? `${name} · Research` : name;
      for (const img of all<HTMLImageElement>(grid, 'img')) {
        frame(img);
        const item = img.closest<HTMLElement>('li');
        if (!item) continue;
        item.dataset.w = img.getAttribute('width') ?? '';
        item.dataset.h = img.getAttribute('height') ?? '';
      }
      for (const button of all(grid, '.deck-open')) {
        button.style.cssText = 'display:block;width:100%';
        button.dataset.cursor = 'view';
      }
    }
  });
}

/** Anything else with pictures: the picture whole, its words under a rule. */
function other(el: HTMLElement): void {
  for (const words of all(el, 'figcaption, .media-bar')) add(words, 'plate-cap');
}

/**
 * Dress what lock.js has just put into `root` (LockSlot's .project-blocks). Call it once, from
 * the "lock:opened" event.
 */
export function dress(root: HTMLElement): void {
  for (const el of [...root.children] as HTMLElement[]) {
    if (el.hasAttribute('data-nb')) continue; // the gate's own (its live region)
    add(el, 'section wrap');
    try {
      if (el.matches('.media-picks')) picks(el);
      else if (el.matches('.deck')) deck(el);
      else if (el.matches('.project-notes')) parts(el, '.note', '.note-label');
      else if (el.matches('.project-line')) for (const p of all(el, 'p')) add(p, 't-title');
      else {
        if (el.matches('.row')) parts(el, '.row-text', '.row-heading');
        other(el);
      }
    } catch (error) {
      // A block that is not as build.py wrote it: it stays as it came, in the page's margins,
      // and the blocks after it are still dressed.
      console.warn('[gate] a sealed block was left undressed', error);
    }
  }

  // A page of the deck is the viewer's once its picture is open (lock.js opens a chapter's when
  // its row is): until then its button does nothing. The viewer keeps a button's click for the
  // button, so the click is passed on to the item, which is what the viewer opens for.
  root.addEventListener(
    'load',
    (event) => {
      const item = (event.target as Element).closest?.('.deck-grid > li');
      if (item && event.target instanceof HTMLImageElement) item.setAttribute('data-viewer-item', '');
    },
    true,
  );
  root.addEventListener('click', (event) => {
    const button = (event.target as Element).closest('.deck-open');
    const item = button?.closest<HTMLElement>('[data-viewer-item]');
    if (item) item.click();
  });
}
