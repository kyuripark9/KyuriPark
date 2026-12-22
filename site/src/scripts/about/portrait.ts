// Her portrait in dots (components/about/Me.astro). Every cell knows how much of it is photo, 0 a dot
// and 1 the photo whole, by its distance from the pointer, which carries a small round of photo with it.
// She blinks now and then, and smiles with her eyes when a question opens or she is touched. Drawn only
// while something changes. With reduced motion nothing plays by itself and changes are at once.
import art from '../../../../assets/about/kyuri-portrait.json';
import { finePointer, onPage, reducedMotion } from '@/scripts/lifecycle';

const { cols, rows, cells, shut } = art;
const inks: Record<string, string> = art.inks;
const DOT = 0.44; // a dot's radius, of its cell (the logo's)
const FULL = 0.75; // a circle that covers its cell's corners
const LENS = 21; // the round's radius, in cells
const BAND = 9; // over how many cells a dot grows into the photo
const ALL = Math.hypot(cols, rows) + BAND;
const FACE = { x: 80, y: 86 }; // where she starts from as she arrives

onPage(() => {
  const figure = document.querySelector<HTMLElement>('.me-portrait');
  const canvas = figure?.querySelector<HTMLCanvasElement>('.me-canvas');
  const ctx = canvas?.getContext('2d');
  if (!figure || !canvas || !ctx) return;

  const stop = new AbortController();
  const { signal } = stop;
  const still = reducedMotion();
  const photo = new Image();
  let u = 0; // a cell, in the canvas's pixels
  let open: HTMLCanvasElement;
  let closed: HTMLCanvasElement;
  let frame = 0;
  let blinkAt = 0;
  let openAt = 0;
  let last = 0;
  let seen = false;
  let blinking = false;
  let over = false;
  let arrive = still ? ALL : 0;
  let radius = 0;
  let aim = { ...FACE };
  let at = { ...FACE };

  const shutCells = cells.map((row) => [...row]);
  for (const [x, y, ink] of shut as [number, number, string][]) shutCells[y]![x] = ink;

  /** The dots of a drawing, each at the size `scale` gives it. */
  function dots(to: CanvasRenderingContext2D, from: ArrayLike<ArrayLike<string>>, scale?: (x: number, y: number) => number) {
    const paths = new Map<string, Path2D>();
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const ink = from[y]![x]!;
        if (ink === ' ') continue;
        const r = DOT * (scale ? scale(x, y) : 1) * u;
        if (r <= 0) continue;
        let path = paths.get(ink);
        if (!path) paths.set(ink, (path = new Path2D()));
        const cx = (x + 0.5) * u;
        const cy = (y + 0.5) * u;
        path.moveTo(cx + r, cy);
        path.arc(cx, cy, r, 0, 7);
      }
    }
    for (const [ink, path] of paths) {
      to.fillStyle = inks[ink]!;
      to.fill(path);
    }
  }

  function layer(from: ArrayLike<ArrayLike<string>>) {
    const sheet = document.createElement('canvas');
    sheet.width = canvas!.width;
    sheet.height = canvas!.height;
    dots(sheet.getContext('2d')!, from);
    return sheet;
  }

  function size() {
    const wide = canvas!.clientWidth * Math.min(devicePixelRatio || 1, 3);
    if (!wide || Math.round(wide) === canvas!.width) return;
    canvas!.width = Math.round(wide);
    u = canvas!.width / cols;
    canvas!.height = Math.round(u * rows);
    open = layer(cells);
    closed = layer(shutCells);
    draw();
  }

  const ease = (v: number) => (v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v));

  function draw() {
    if (!u) return;
    ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
    if (arrive < ALL) {
      dots(ctx!, cells, (x, y) => ease((arrive - Math.hypot(x - FACE.x, y - FACE.y)) / 26));
      return;
    }
    ctx!.drawImage(blinking ? closed : open, 0, 0);
    if (radius < 0.5 || !photo.complete || !photo.naturalWidth) return;

    // The photo shows through the cells it has reached: whole ones in runs, the rest as growing rounds.
    const through = new Path2D();
    const reach = radius + BAND / 2;
    const top = Math.max(0, Math.floor(at.y - reach));
    const end = Math.min(rows, Math.ceil(at.y + reach) + 1);
    for (let y = top; y < end; y += 1) {
      let run = -1;
      for (let x = 0; x <= cols; x += 1) {
        const far = x < cols ? Math.hypot(x + 0.5 - at.x, y + 0.5 - at.y) : Infinity;
        const share = ease((reach - far) / Math.min(BAND, reach));
        if (share === 1) {
          if (run < 0) run = x;
          continue;
        }
        if (run >= 0) {
          through.rect(run * u, y * u, (x - run) * u + 0.5, u + 0.5);
          run = -1;
        }
        if (share > 0) {
          const from = cells[y]![x] === ' ' ? 0 : DOT;
          const r = (from + (FULL - from) * share) * u;
          const cx = (x + 0.5) * u;
          const cy = (y + 0.5) * u;
          through.moveTo(cx + r, cy);
          through.arc(cx, cy, r, 0, 7);
        }
      }
    }
    ctx!.save();
    ctx!.clip(through);
    ctx!.drawImage(photo, 0, 0, canvas!.width, canvas!.height);
    ctx!.restore();
  }

  function step(now: number) {
    frame = 0;
    const dt = Math.min(now - last, 40) / 1000;
    last = now;
    let busy = false;
    if (arrive < ALL) {
      arrive += dt * 190;
      busy = true;
    } else {
      const goal = over ? LENS : 0;
      const pace = 1 - Math.exp(-dt * 11);
      radius += (goal - radius) * pace;
      if (Math.abs(goal - radius) < 0.3) radius = goal;
      const follow = 1 - Math.exp(-dt * 16);
      at.x += (aim.x - at.x) * follow;
      at.y += (aim.y - at.y) * follow;
      busy = radius !== goal || (radius > 0 && Math.hypot(aim.x - at.x, aim.y - at.y) > 0.05);
    }
    draw();
    if (busy) wake();
  }

  function wake() {
    if (frame) return;
    if (still) {
      radius = over ? LENS : 0;
      at = { ...aim };
      draw();
      return;
    }
    if (performance.now() - last > 100) last = performance.now();
    frame = requestAnimationFrame(step);
  }

  /** Her eyes shut, for so long. */
  function shutEyes(time: number) {
    clearTimeout(openAt);
    blinking = true;
    if (arrive >= ALL) draw();
    openAt = window.setTimeout(() => {
      blinking = false;
      if (arrive >= ALL) draw();
    }, time);
  }

  function blink() {
    blinkAt = window.setTimeout(() => {
      if (seen && !blinking && radius < 0.5 && arrive >= ALL) shutEyes(140);
      blink();
    }, 2800 + Math.random() * 3200);
  }

  function place(event: PointerEvent) {
    const box = canvas!.getBoundingClientRect();
    aim = { x: ((event.clientX - box.left) / box.width) * cols, y: ((event.clientY - box.top) / box.height) * rows };
    if (radius < 0.5) at = { ...aim };
  }

  const hovers = finePointer();
  figure.addEventListener('pointermove', (event) => {
    if (!hovers || event.pointerType === 'touch') return;
    place(event);
    over = true;
    wake();
  }, { signal });
  figure.addEventListener('pointerleave', () => {
    over = false;
    wake();
  }, { signal });
  figure.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch') shutEyes(900);
  }, { signal });
  document.querySelector('.about-me .faq-list')?.addEventListener('click', (event) => {
    const item = (event.target as Element).closest('summary')?.parentElement as HTMLDetailsElement | null;
    if (item && !item.open) shutEyes(1100); // about to open
  }, { signal });

  photo.addEventListener('load', () => wake(), { signal });
  const near = new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting) return;
    if (!photo.src) photo.src = figure.dataset.photo!;
    near.disconnect();
  }, { rootMargin: '600px' });
  near.observe(figure);
  const view = new IntersectionObserver(([entry]) => {
    seen = !!entry?.isIntersecting;
    if (seen && arrive < ALL) wake();
  }, { threshold: 0.3 });
  view.observe(figure);
  const resized = new ResizeObserver(size);
  resized.observe(canvas);

  size();
  figure.classList.add('is-live');
  if (!still) blink();

  return () => {
    stop.abort();
    near.disconnect();
    view.disconnect();
    resized.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(blinkAt);
    clearTimeout(openAt);
  };
});
