// The pointer on trial (2026-12-14, the user's asks: "B, C 시험용 보여줘", then "깔끔하고 디자인적으로는
// B가 나은데, 직관적으로 알아보기 쉬운건 A야", then "하나로 통일하면 좋겠는데"): drafts A (a dot), B (the
// pointer's own shapes in the logo's dots: arrow, hand, I, x), C (the site's marks: + → ↗ ×) and B+C
// (C's marks in B's dots: "b 와 같은 픽셀 스타일을 유지하되, c와 같이 모양을 좀 더 깔끔한 모양으로"), drawn
// by tools/cursor/make.py into assets/cursors/ with their rules in cursor.css. Then B+C 1-8, B+C with
// eight shapes over a link ("원이 잘 어울리는 데 다른 디자인은 없을까", "8개 다 시험용으로 보여줘").
// Off unless asked for: ?cursor=bc1 to bc8 (bc is bc1), a, b or c in the address turns one on for the
// tab (kept as the pages change), ?cursor=off turns it off. A small switch at the window's foot,
// right, changes it while it's on: 1 to 8, each shape's name on hover (and A, B or C while that is on).
//
// The rules know a link from the page's own markup. What they can't know, this marks, read at the
// pointer as it moves (and every READ_AGAIN ms over a video or a canvas, which change under a
// still pointer):
//   html.cursor-dark  the cursor in white stands out more than in ink: what is painted under its
//                     dots (nine points round the tip, AROUND) from the top down
//                     (elementsFromPoint), a picture by its own pixels through its filters, the
//                     header's black layer, anything else by its background color, down to the
//                     window's white; each point's contrast with ink and with white (as WCAG
//                     measures it), summed; turning with a little give (GIVE) so a photo's grain
//                     doesn't flicker it (since "배경에 따라 커서 흑백 바뀌는 걸 좀 더 잘 해줘. 잘
//                     안보이는 부분들이 있어": until then one 3px spot at the tip in lightness,
//                     turning at 0.5, the header passed over, and a srcset image's pixels read in
//                     the wrong place)
//   .cursor-text      on the element whose words the pointer is on, over a letter's own box only
//                     (as the browser's own I-beam), not in a link
(() => {
  const KEY = "cursor-trial";
  const LINK_SHAPES = ["원 + 점", "원", "겹원", "채운 원", "하프톤 원", "마름모 + 점", "네모 + 점", "모서리 + 점"];
  const SHAPES = LINK_SHAPES.map((_, i) => `bc${i + 1}`);
  const DRAFTS = [...SHAPES, "a", "b", "c"];
  const NAMES = { a: "A", b: "B", c: "C" };
  const TITLES = { a: "A", b: "B", c: "C" };
  SHAPES.forEach((d, i) => { NAMES[d] = String(i + 1); TITLES[d] = `B+C ${i + 1}: ${LINK_SHAPES[i]}`; });
  const root = document.documentElement;
  let draft = null;
  try {
    let asked = new URLSearchParams(location.search).get("cursor");
    if (asked === "bc") asked = "bc1";
    if (sessionStorage.getItem(KEY) === "bc") sessionStorage.setItem(KEY, "bc1");
    if (asked === "off") sessionStorage.removeItem(KEY);
    else if (DRAFTS.includes(asked)) sessionStorage.setItem(KEY, asked);
    draft = sessionStorage.getItem(KEY);
  } catch (e) { /* storage blocked: no trial */ }
  if (!DRAFTS.includes(draft)) return;
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  root.dataset.cursor = draft;

  // the switch
  const ready = (fn) => (document.body ? fn() : addEventListener("DOMContentLoaded", fn));
  ready(() => {
    const bar = document.createElement("div");
    bar.className = "cursor-switch";
    bar.setAttribute("aria-label", "Cursor trial");
    bar.innerHTML = '<span>Cursor</span>'
      + (SHAPES.includes(draft) ? SHAPES : [draft, ...SHAPES])
        .map((d) => `<button type="button" data-draft="${d}" title="${TITLES[d]}">${NAMES[d]}</button>`).join("")
      + '<button type="button" data-draft="off">Off</button>';
    bar.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const d = b.dataset.draft;
      if (d === "off") {
        sessionStorage.removeItem(KEY);
        delete root.dataset.cursor;
        root.classList.remove("cursor-dark");
        bar.remove();
        return;
      }
      sessionStorage.setItem(KEY, d);
      root.dataset.cursor = d;
      mark();
    });
    const mark = () => bar.querySelectorAll("button").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.draft === root.dataset.cursor)));
    mark();
    document.body.append(bar);
  });

  // luminance (relative, linear, as contrast is measured), and the ink's
  const LINEAR = new Float32Array(256).map((_, i) => {
    const v = i / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const lum = (r, g, b) => 0.2126 * LINEAR[r] + 0.7152 * LINEAR[g] + 0.0722 * LINEAR[b];
  const Y_INK = lum(22, 22, 22), Y_WHITE = 1;
  const GIVE = 0.12, READ_AGAIN = 200, MAP = 160, CAP = 4.5;
  // where the cursor's dots fall round its tip (CSS px; the marks are 18 to 23px across, the tip
  // in their middle), and how much each counts: the tip twice
  const AROUND = [[0, 0, 2], [-9, -9, 1], [0, -9, 1], [9, -9, 1], [-9, 0, 1], [9, 0, 1],
    [-9, 9, 1], [0, 9, 1], [9, 9, 1]];
  const DARK_BANDS = ".cover-media.is-dark, .collection-opener, .project-blocks > .is-dark, .page-not-found";
  const LINKS = "a[href], button, [role='button'], summary, label[for], select, input, textarea, "
    + ".ring-object, .chapter-open, .play-pick, .qa-q, .film-play, .sound-toggle, .cursor-switch";

  const swatch = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  swatch.canvas.width = swatch.canvas.height = 1;
  const colors = new Map();
  const color = (css) => {  // a CSS color as [luminance, opacity]
    if (!colors.has(css)) {
      swatch.clearRect(0, 0, 1, 1);
      swatch.fillStyle = "#0000";
      swatch.fillStyle = css;
      swatch.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = swatch.getImageData(0, 0, 1, 1).data;
      colors.set(css, [lum(r, g, b), a / 255]);
    }
    return colors.get(css);
  };

  // A picture's map: the whole of what it shows, drawn small (MAP px on its long side) through
  // its CSS filters and its ancestors', as luminance and opacity, kept while it shows the same
  // (a video's or a canvas's for READ_AGAIN ms). Drawn whole, not a piece cut by coordinates: an
  // image from a srcset has its natural size scaled by the density the browser chose, and a piece
  // cut by that size lands in the wrong place in its pixels.
  const mapper = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const maps = new WeakMap();
  const posters = new Map();
  const shown = (el) => {  // what a picture shows now: itself, or a video's poster before it plays
    if (el.tagName === "VIDEO") {
      if (el.poster && (el.readyState < 2 || (el.paused && !el.currentTime))) {
        if (!posters.has(el.poster)) {
          const img = new Image();
          img.src = el.poster;
          posters.set(el.poster, img);
        }
        const img = posters.get(el.poster);
        return img.complete && img.naturalWidth ? img : null;
      }
      return el.readyState >= 2 && el.videoWidth ? el : null;
    }
    if (el.tagName === "IMG") return el.complete && el.naturalWidth ? el : null;
    return el.width && el.height ? el : null;
  };
  const filters = (el) => {
    const all = [];
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const f = getComputedStyle(e).filter;
      if (f && f !== "none") all.push(f.replace(/url\([^)]*\)/g, ""));
    }
    return all.join(" ").trim() || "none";
  };
  const mapOf = (el) => {
    const src = shown(el);
    if (!src) return null;
    const live = src.tagName === "VIDEO" || src.tagName === "CANVAS";
    const key = src.currentSrc || src.src || "";
    const now = performance.now();
    let m = maps.get(el);
    if (m && m.src === src && m.key === key && !(live && now - m.at > READ_AGAIN)) return m;
    const nw = src.videoWidth || src.naturalWidth || src.width;
    const nh = src.videoHeight || src.naturalHeight || src.height;
    const k = Math.min(1, MAP / Math.max(nw, nh));
    const w = Math.max(1, Math.round(nw * k)), h = Math.max(1, Math.round(nh * k));
    mapper.canvas.width = w;
    mapper.canvas.height = h;
    mapper.filter = filters(el);
    mapper.imageSmoothingQuality = "high";
    try {
      mapper.drawImage(src, 0, 0, w, h);
      const d = mapper.getImageData(0, 0, w, h).data;
      const Y = new Float32Array(w * h), A = new Float32Array(w * h);
      for (let i = 0; i < w * h; i++) {
        Y[i] = lum(d[4 * i], d[4 * i + 1], d[4 * i + 2]);
        A[i] = d[4 * i + 3] / 255;
      }
      m = { src, key, at: now, w, h, nw, nh, Y, A };
      maps.set(el, m);
      return m;
    } catch (e) {
      return null;
    }
  };
  // a picture at a point of the window, as [luminance, opacity], or null
  const pictureAt = (el, st, x, y) => {
    const m = mapOf(el);
    if (!m) return null;
    const r = el.getBoundingClientRect();
    let kx = r.width / m.nw, ky = r.height / m.nh;
    const fit = st.objectFit;
    if (fit === "cover") kx = ky = Math.max(kx, ky);
    else if (fit === "contain") kx = ky = Math.min(kx, ky);
    else if (fit === "scale-down") kx = ky = Math.min(kx, ky, 1);
    else if (fit === "none") kx = ky = 1;
    const [px, py = px] = st.objectPosition.split(" ");
    const at = (v, free) => (v.endsWith("%") ? (free * parseFloat(v)) / 100 : parseFloat(v) || 0);
    const sw = m.nw * kx, sh = m.nh * ky;
    const u = (x - r.left - at(px, r.width - sw)) / sw, v = (y - r.top - at(py, r.height - sh)) / sh;
    if (u < 0 || v < 0 || u >= 1 || v >= 1) return null;  // a contained one's bars
    const i = Math.floor(v * m.h) * m.w + Math.floor(u * m.w);
    return [m.Y[i], m.A[i]];
  };

  // what the page shows at a point, from the top down to the window's white, as luminance
  let moving = false;  // a video or a canvas under the pointer: read again while it stays
  const luminance = (x, y) => {
    let l = 0, left = 1;
    const layer = (y, a) => {
      l += y * a * left;
      left *= 1 - a;
    };
    for (const el of document.elementsFromPoint(x, y)) {
      const st = getComputedStyle(el);
      const opacity = parseFloat(st.opacity);
      if (!opacity || st.visibility === "hidden") continue;
      if (el.matches(DARK_BANDS)) return l;  // (some drawn by a ::before, unseen here)
      if (el.matches(".site-header.can-tone")) {  // its black layer over a black band (main.js)
        const a = parseFloat(getComputedStyle(el, "::before").opacity) || 0;
        const to = parseFloat(st.getPropertyValue("--dark-to")) || 0;
        if (a && y < el.getBoundingClientRect().bottom + 1 - to) layer(0, a * opacity);
      }
      if (el.matches("img, video, canvas")) {
        if (el.tagName !== "IMG") moving = true;
        const p = pictureAt(el, st, x, y);
        if (p) layer(p[0], p[1] * opacity);
      }
      const [bl, ba] = color(st.backgroundColor);
      if (ba) layer(bl, ba * opacity);
      if (left < 0.02) break;
    }
    return l + left * Y_WHITE;
  };
  // how much the cursor in ink and in white would stand out over its dots: the contrast at
  // each point round its tip (AROUND), each up to CAP (enough to see), summed
  const standout = (x, y) => {
    let ink = 0, white = 0;
    moving = false;
    for (const [dx, dy, w] of AROUND) {
      const px = x + dx, py = y + dy;
      if (px < 0 || py < 0 || px >= innerWidth || py >= innerHeight) continue;
      const v = luminance(px, py);
      ink += w * Math.min((v + 0.05) / (Y_INK + 0.05), CAP);
      white += w * Math.min((Y_WHITE + 0.05) / (v + 0.05), CAP);
    }
    return [ink, white];
  };

  // the letter under a point, if any: its element
  const range = document.createRange();
  const wordsAt = (x, y) => {
    let node, offset;
    if (document.caretPositionFromPoint) {
      const p = document.caretPositionFromPoint(x, y);
      if (p) [node, offset] = [p.offsetNode, p.offset];
    } else if (document.caretRangeFromPoint) {
      const r = document.caretRangeFromPoint(x, y);
      if (r) [node, offset] = [r.startContainer, r.startOffset];
    }
    if (!node || node.nodeType !== 3) return null;
    const el = node.parentElement;
    if (!el || el.closest(LINKS)) return null;
    const top = document.elementFromPoint(x, y);
    if (!top || !(top === el || top.contains(el))) return null;
    if (getComputedStyle(el).userSelect === "none") return null;
    for (const o of [offset - 1, offset]) {
      if (o < 0 || o >= node.length || !node.data[o].trim()) continue;
      range.setStart(node, o);
      range.setEnd(node, o + 1);
      for (const b of range.getClientRects()) {
        if (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom) return el;
      }
    }
    return null;
  };

  let x = -1, y = -1, queued = false, dark = false, words = null, again = 0;
  const read = () => {
    queued = false;
    if (!root.dataset.cursor || x < 0) return;
    const [ink, white] = standout(x, y);
    const now = dark ? ink < white * (1 + GIVE) : white > ink * (1 + GIVE);
    if (now !== dark) root.classList.toggle("cursor-dark", (dark = now));
    const w = wordsAt(x, y);
    if (w !== words) {
      if (words) words.classList.remove("cursor-text");
      if (w) w.classList.add("cursor-text");
      words = w;
    }
    clearTimeout(again);
    if (moving) again = setTimeout(ask, READ_AGAIN);
  };
  const ask = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(read);
  };
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    x = e.clientX;
    y = e.clientY;
    ask();
  }, { passive: true });
  addEventListener("scroll", ask, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => clearTimeout(again));
})();
