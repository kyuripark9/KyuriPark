/* Pencil marks over a row's pictures (build.py's row "sketch", style.css .sketch), since 2026-12-01: on TypeLab's
   page, a loose ring round AMIBES in the editor, another round the Work page's sentence in the small picture beside
   it, and an arrow from the one to the other, so the eye sees the same letters made there and used here (the user's
   asks: "화살표 너무 어색해! 자연스럽게 잘 알아볼 수 있게 스케치 느낌으로 폰트가 같은 폰트라는 걸 느껴지게!").

   A row's data-sketch names its two pictures ("image", the row's large one; "aside", the small one under its words)
   and a box on each in percent of the picture (x0, y0, x1, y1), so the marks stay on the words at any size. The
   pictures move against each other as the page reflows (side by side from 768px, one over the other on phones),
   so the marks are drawn here, from where the pictures sit in the layout (offsets, not the screen: the images
   rise into place as they come on screen), again on every resize: one SVG over the row, in the ink, a little
   uneven as a hand is (a seeded wobble, the same on every visit), each line over a thin line of the paper so it
   reads on a dark picture too. A ring hugs its words as a rounded box, as one rings a phrase on a page: an oval
   round a long line cuts its first and last letters. No motion.

   Since 2026-12-04 both ends may sit on the one picture (TypeLab's other rows: the control rung, an arrow, the
   letters or button it changes; the user's ask: "Typelab 03에 화살표나 줄 등으로 표시한 것처럼, 다른 섹션들에도
   설명하는 주요 기능들을 표시/강조/가이드 등을 추가해줘"): then the arrow runs straight from ring to ring, bowed to
   one side by the row's "bend" (a share of its length, to the left of its way; less than 0, to the right), or, where
   one bow would cross the picture's words, along the row's "curve": its two Bézier handles, [x1, y1, x2, y2] in
   percent of the picture, the arrow leaving its first ring towards the one and coming in to its end from the other
   (02, the user's ask, 2026-12-04: "이 화살표 모양을 자연스럽게 수정", of a bow that rose over the cards and came
   down across their words: now it runs down past the Industrial card's words and under the Superellipse card into
   Customize, from its left). An end's
   "round": true rings a round thing (a grid's circle, a square tile) with a circle, close round it.

   An end's "mark": "point" (2026-12-04, the user's ask, of the rings round Download 5 fonts, the Q's tail and the
   grid's circle: "이 부분들은 동그라미 대신에 다른 더 자연스러운 방법으로 표시해줘") draws no ring: the arrow
   comes on to the thing and its head touches it, as one points at a shape that has its own outline (a button, a
   contour, a circle) rather than ringing it again; on a "round" box the head touches the circle, on a box its edge,
   on a box of no size that very point. Words keep their rings. (A pencil line under the button was tried and read
   as two marks for one thing.)

   A row of two images, each under its name, takes "between": "names" instead of "from" and "to" (2026-12-04, row 10,
   the user's ask: "10 번에도 before -> after 인 걸 알아볼 수 있게 화살표 추가"): one arrow along the names' line,
   from just past the first name to just before the second, Early draft ⟶ Final, bowed up a touch, over no picture
   (the two meet at a 1px line, with no room between them, at every width). */
(() => {
  const rows = [...document.querySelectorAll(".row[data-sketch]")];
  if (!rows.length) return;
  const NS = "http://www.w3.org/2000/svg";
  const f = (n) => n.toFixed(1);

  // a seeded random, so a mark is drawn alike every time
  const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // where an element sits in the row's layout (transforms left out)
  function place(el, row) {
    let x = 0, y = 0, e = el;
    while (e && e !== row) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  }

  // a smooth path through points (Catmull-Rom as cubic Béziers)
  function through(pts) {
    let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ` +
           `${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
    }
    return d;
  }

  // a hand-drawn ring round a box: a rounded box a little more than once round, its ends passing each other,
  // drifting outward as it goes and wobbling a touch
  function ring(b, rnd, round) {
    const px = round ? 6 : Math.max(8, (b.y1 - b.y0) * 0.35), py = round ? 6 : Math.max(4, (b.y1 - b.y0) * 0.16);
    const x0 = b.x0 - px, y0 = b.y0 - py, x1 = b.x1 + px, y1 = b.y1 + py;
    const w = x1 - x0, h = y1 - y0, r = round ? Math.min(w, h) / 2 : Math.min(h / 2, 18);
    const sides = [w - 2 * r, (Math.PI * r) / 2, h - 2 * r, (Math.PI * r) / 2, w - 2 * r, (Math.PI * r) / 2, h - 2 * r, (Math.PI * r) / 2];
    const per = sides.reduce((a, c) => a + c, 0);
    // a point on the box's edge s along it from its top left (after the corner), and the way out from it
    function at(s) {
      s = ((s % per) + per) % per;
      const arcs = [[x1 - r, y0 + r, -Math.PI / 2], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, Math.PI / 2], [x0 + r, y0 + r, Math.PI]];
      const lines = [[x0 + r, y0, 1, 0, 0, -1], [x1, y0 + r, 0, 1, 1, 0], [x1 - r, y1, -1, 0, 0, 1], [x0, y1 - r, 0, -1, -1, 0]];
      for (let i = 0; i < 4; i++) {
        const L = lines[i];
        if (s <= sides[2 * i]) return [[L[0] + L[2] * s, L[1] + L[3] * s], [L[4], L[5]]];
        s -= sides[2 * i];
        if (s <= sides[2 * i + 1]) {
          const A = arcs[i], a = A[2] + s / r;
          return [[A[0] + Math.cos(a) * r, A[1] + Math.sin(a) * r], [Math.cos(a), Math.sin(a)]];
        }
        s -= sides[2 * i + 1];
      }
      return [[x0 + r, y0], [0, -1]];
    }
    const start = per - (h - 2 * r) * 0.35 - (Math.PI * r) / 2;   // on the left side, low: the overlap falls there
    const n = 64, phase = rnd() * 6.28, pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, [p, nrm] = at(start + per * 1.07 * t);
      const out = 1.2 * Math.sin(phase + t * 9.4) + 3.2 * t - 1.2;   // a wobble, and drifting outward as it goes round
      pts.push([p[0] + nrm[0] * out, p[1] + nrm[1] * out]);
    }
    return { d: through(pts), x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, r: round ? r : 0 };
  }

  // an end's mark: a ring round it, or with "mark": "point" none, the arrow's head touching it instead (on a round
  // box's circle, else on the box's edge, or on the box itself when it is a point)
  function mark(b, rnd, end) {
    if (end.mark === "point") {
      const r = end.round ? Math.min(b.x1 - b.x0, b.y1 - b.y0) / 2 : 0;
      return { d: null, point: true, ...b, cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, r };
    }
    return ring(b, rnd, end.round);
  }

  // the open head of two strokes at e, coming in from c
  function head(e, c) {
    const ang = Math.atan2(e[1] - c[1], e[0] - c[0]), len = 12;
    const wing = (w) => [e[0] - Math.cos(ang + w) * len, e[1] - Math.sin(ang + w) * len];
    const w1 = wing(0.52), w2 = wing(-0.44);
    return `M${f(w1[0])} ${f(w1[1])}L${f(e[0])} ${f(e[1])}L${f(w2[0])} ${f(w2[1])}`;
  }

  // a curved arrow between two rings on the one picture: from where the line between their middles leaves the
  // first ring to where it meets the second, a little off each, bowed to its left by bend; or, given its two
  // handles (ctrl, the row's "curve"), leaving the first ring towards the one and coming in to the second from the
  // other, for a way round what lies between
  function along(a, b, bend, ctrl) {
    const out = (q, toward, gap) => {
      const dx = toward[0] - q.cx, dy = toward[1] - q.cy, l = Math.hypot(dx, dy) || 1, sx = dx / l, sy = dy / l;
      const tx = sx ? Math.abs(((sx > 0 ? q.x1 : q.x0) - q.cx) / sx) : Infinity;
      const ty = sy ? Math.abs(((sy > 0 ? q.y1 : q.y0) - q.cy) / sy) : Infinity;
      const t = (q.r || Math.min(tx, ty)) + gap;
      return [q.cx + sx * t, q.cy + sy * t];
    };
    const ga = a.point ? 3 : 5, gb = b.point ? 3 : 8;   // a head touching, or off a mark
    let s, e, c1, c2;
    if (ctrl) {
      [c1, c2] = ctrl;
      s = out(a, c1, ga); e = out(b, c2, gb);
    } else {
      s = out(a, [b.cx, b.cy], ga); e = out(b, [a.cx, a.cy], gb);
      const ex = e[0] - s[0], ey = e[1] - s[1], bow = bend * Math.hypot(ex, ey), nx = ey / Math.hypot(ex, ey), ny = -ex / Math.hypot(ex, ey);
      c1 = [s[0] + ex * 0.28 + nx * bow, s[1] + ey * 0.28 + ny * bow];
      c2 = [s[0] + ex * 0.78 + nx * bow * 0.8, s[1] + ey * 0.78 + ny * bow * 0.8];
    }
    return [`M${f(s[0])} ${f(s[1])}C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(e[0])} ${f(e[1])}`, head(e, c2)];
  }

  // a curved arrow from one ring to the other, with an open head of two strokes at its end; pic, where the first
  // ring's picture sits, for a way round the words over that ring
  function arrow(a, b, side, pic) {
    let d, s, e, c2;
    if (side) {   // side by side: leave the large picture's ring low on its near side, come in level to the other's far side
      s = [a.x0 - 3, a.cy + (a.y1 - a.cy) * 0.55];
      e = [b.x1 + 7, b.cy];
      const dx = s[0] - e[0], dy = e[1] - s[1];
      const c1 = [s[0] - dx * 0.3, s[1] + dy * 0.6 + 18];
      c2 = [e[0] + dx * 0.42, e[1] + 3];
      d = `M${f(s[0])} ${f(s[1])}C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(e[0])} ${f(e[1])}`;
    } else {      // one over the other: leave the lower ring on its right, out past the line over it (70% across its
                  // picture, still in the editor's empty page), then up into the upper ring's foot
      s = [a.x1 + 3, a.cy];
      const p = [pic.x + pic.w * 0.7, a.y0 - (a.y1 - a.y0) * 0.9];
      e = [b.x0 + (b.x1 - b.x0) * 0.6, b.y1 + 7];
      const up = p[1] - e[1];
      const c1 = [s[0] + 40, s[1] + 2], c1b = [p[0], p[1] + 30];
      const c3 = [p[0], p[1] - up * 0.45];
      c2 = [e[0] + 30, e[1] + up * 0.35];
      d = `M${f(s[0])} ${f(s[1])}C${f(c1[0])} ${f(c1[1])} ${f(c1b[0])} ${f(c1b[1])} ${f(p[0])} ${f(p[1])}` +
          `C${f(c3[0])} ${f(c3[1])} ${f(c2[0])} ${f(c2[1])} ${f(e[0])} ${f(e[1])}`;
    }
    const ang = Math.atan2(e[1] - c2[1], e[0] - c2[0]), len = 12;
    const wing = (w) => [e[0] - Math.cos(ang + w) * len, e[1] - Math.sin(ang + w) * len];
    const w1 = wing(0.52), w2 = wing(-0.44);
    return [d, `M${f(w1[0])} ${f(w1[1])}L${f(e[0])} ${f(e[1])}L${f(w2[0])} ${f(w2[1])}`];
  }

  // an arrow along the line of the two images' names, from just past the first to just before the second, bowed up
  // a touch (a before and after: Early draft, then Final); null until both names are laid out
  function names(row) {
    const spans = [...row.querySelectorAll(".row-image .row-image-label")];
    if (spans.length < 2) return null;
    // the words' own extent, in the row's layout (their boxes run the column's width)
    const words = (el) => {
      const q = place(el, row), cs = getComputedStyle(el), range = document.createRange();
      range.selectNodeContents(el);
      const r = range.getBoundingClientRect(), x = q.x + parseFloat(cs.paddingLeft), y = q.y + parseFloat(cs.paddingTop);
      return { x0: x, x1: x + r.width, cy: y + r.height / 2 };
    };
    const a = words(spans[0]), b = words(spans[1]);
    if (!(b.x0 > a.x1)) return null;
    const gap = Math.min(14, (b.x0 - a.x1) / 6);
    const s = [a.x1 + gap, a.cy + 1], e = [b.x0 - gap, b.cy];
    const ex = e[0] - s[0], ey = e[1] - s[1], bow = Math.min(7, 0.05 * Math.hypot(ex, ey));
    const c1 = [s[0] + ex * 0.3, s[1] + ey * 0.3 - bow], c2 = [s[0] + ex * 0.75, s[1] + ey * 0.75 - bow * 0.9];
    return [`M${f(s[0])} ${f(s[1])}C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(e[0])} ${f(e[1])}`, head(e, c2)];
  }

  function draw(row) {
    const spec = JSON.parse(row.dataset.sketch);
    row.querySelector(":scope > .sketch")?.remove();
    let ds;
    if (spec.between === "names") {
      ds = names(row);
      if (!ds) return;
    } else {
      const pics = { image: row.querySelector(".row-media img"), aside: row.querySelector(".row-aside img") };
      const pa = pics[spec.from.on], pb = pics[spec.to.on];
      if (!pa || !pb || !pa.offsetWidth || !pb.offsetWidth) return;
      const box = (img, p) => {
        const q = place(img, row);
        return { x0: q.x + q.w * p[0] / 100, y0: q.y + q.h * p[1] / 100, x1: q.x + q.w * p[2] / 100, y1: q.y + q.h * p[3] / 100 };
      };
      const rnd = seeded(pa === pb ? 20261204 + 7 * rows.indexOf(row) : 20261201);   // each row its own hand; 03's as it was
      const a = mark(box(pa, spec.from.box), rnd, spec.from), b = mark(box(pb, spec.to.box), rnd, spec.to);
      const side = Math.abs(a.cx - b.cx) > Math.abs(a.cy - b.cy);
      const c = spec.curve && box(pa, spec.curve), ctrl = c && [[c.x0, c.y0], [c.x1, c.y1]];   // (the handles, as a box's corners)
      ds = [a.d, b.d, ...(pa === pb ? along(a, b, spec.bend ?? 0.2, ctrl) : arrow(a, b, side, place(pa, row)))].filter(Boolean);
    }
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "sketch");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("width", row.offsetWidth);
    svg.setAttribute("height", row.offsetHeight);
    for (const cls of ["sketch-under", "sketch-line"]) {
      for (const d of ds) {
        const p = document.createElementNS(NS, "path");
        p.setAttribute("class", cls);
        p.setAttribute("d", d);
        svg.append(p);
      }
    }
    row.append(svg);
  }

  const redraw = () => rows.forEach(draw);
  const ro = new ResizeObserver(() => requestAnimationFrame(redraw));
  rows.forEach((row) => {
    ro.observe(row);
    row.querySelectorAll("img").forEach((img) => img.complete || img.addEventListener("load", redraw, { once: true }));
  });
  redraw();
})();
