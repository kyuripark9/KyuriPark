// The site's pointer: the site's own marks in the logo's dots (+ at rest, a square's corners round a
// dot over a link, a work's own mark over a link to it, the corners round what a press does, an I over words, x over the lightbox's
// paper), drawn by tools/cursor/make.py into
// assets/cursors/ with their rules in cursor.css; on with a mouse (html.site-cursor), the system's
// pointer on touch. Picked from a trial on 2026-12-14; its switch and ?cursor= are gone since
// ("커서 모양을 정했으니 이 선택지는 안보여줘도 돼").
//
// The rules know a link from the page's own markup. What they can't know, this reads at the
// pointer as it moves (and every READ_AGAIN ms over a video or a canvas, which change under a
// still pointer), dot by dot of the cursor the rules show there (its drawing's own dots):
//   each dot's tone   what is painted under it from the top down (elementsFromPoint), a picture by
//                     its own pixels through its filters (a little softened, SOFT), big words
//                     (BIG_TEXT px and up: a project's title, the display sentences) by their
//                     letters' own shapes in their color, anything else
//                     by its background color, down to the window's white. The dots over one thing
//                     (a picture, a band, the paper, a big word's letters) take one tone together:
//                     the one that stands out more over them (each dot's contrast with ink and with
//                     white as WCAG measures it, up to CAP, summed); a dot where that tone stands out
//                     less than SEEN (3:1, as WCAG asks of a mark) and the other more takes the
//                     other (the lamp's dark foot in a sky). Each turns with a little give (GIVE),
//                     so a photo's grain doesn't flicker it.
//   html.cursor-dark  most of the dots in white: the rules' white cursor
//   a cursor made     where the dots' tones differ (the cursor over two pictures, a picture's edge
//                     on the paper, a lit screen in a dark photo): the rules' cursor made anew, each
//                     dot from its own tone's drawing, on the element under the pointer (inline,
//                     taken off as soon as the tones agree or the pointer leaves it). Since
//                     2026-12-15 ("커서가 여러 이미지에 걸쳐 있는 경우, 각 이미지 배경 색에 맞춰
//                     걸친 부분이 흑백으로 개별적으로 반응하게 해서 더 잘보이게"): until then the
//                     whole cursor took one tone (nine points round the tip, summed), and where it
//                     lay half on black and half on white, half of it was lost.
//   .cursor-text      on the element whose words the pointer is on, over a letter's own box only
//                     (as the browser's own I-beam), not in a link
import { filmFrame, filmMoves } from "./film-frame.js";
import { arrived } from "./transitions";

const start = () => {
  const root = document.documentElement;
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const on = () => root.classList.add("site-cursor");
  on();

  // luminance (relative, linear, as contrast is measured), and the ink's
  const LINEAR = new Float32Array(256).map((_, i) => {
    const v = i / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const lum = (r, g, b) => 0.2126 * LINEAR[r] + 0.7152 * LINEAR[g] + 0.0722 * LINEAR[b];
  const Y_INK = lum(22, 22, 22), Y_WHITE = 1;
  const GIVE = 0.12, READ_AGAIN = 500, MAP = 480, CAP = 4.5, SEEN = 3, SOFT = 2, BIG_TEXT = 40;
  // where to read before the cursor's own dots are known (its drawings loading): round the tip
  const AROUND = [[0, 0], [0, 0], [-9, -9], [0, -9], [9, -9], [-9, 0], [9, 0], [-9, 9], [0, 9], [9, 9]];
  const DARK_BANDS = ".cover-media.is-dark, .collection-opener, .project-blocks > .is-dark, .page-not-found";
  const LINKS = "a[href], button, [role='button'], summary, label, select, input, textarea, .day-line, "
    + ".ring-object, .chapter-open, .play-pick, .qa-q, .film-play, .sound-toggle";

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

  // A picture's map: the whole of what it shows, drawn small (a pixel to every 2 CSS px it shows
  // at, up to MAP on its long side: finer and an edge 3px off read as the other side) through
  // its CSS filters and its ancestors', as luminance and opacity, kept while it shows the same
  // (a film's until film-frame.js has a newer one, a canvas's for READ_AGAIN ms). Drawn whole, not a piece cut by coordinates: an
  // image from a srcset has its natural size scaled by the density the browser chose, and a piece
  // cut by that size lands in the wrong place in its pixels.
  // A canvas is made small on the GPU first (`small`, never read itself): read straight from it, the
  // browser moves the whole of it into memory each time.
  const mapper = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const small = document.createElement("canvas").getContext("2d");
  const maps = new WeakMap();
  const shown = (el) => {  // what a picture shows now: itself, or a film's frame (film-frame.js)
    if (el.tagName === "VIDEO") return filmFrame(el, READ_AGAIN)?.from ?? null;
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
  const mapOf = (el, box) => {
    const src = shown(el);
    if (!src) return null;
    const live = src === el && el.tagName === "CANVAS";
    const key = el.tagName === "VIDEO" ? filmFrame(el, READ_AGAIN).stamp : src.currentSrc || src.src || "";
    const side = Math.min(MAP, Math.max(32, Math.round(Math.max(box.width, box.height) / 2)));
    const now = performance.now();
    let m = maps.get(el);
    if (m && m.src === src && m.key === key && m.side === side && !(live && now - m.at > READ_AGAIN)) return m;
    const nw = el.videoWidth || src.naturalWidth || src.width;
    const nh = el.videoHeight || src.naturalHeight || src.height;
    const k = Math.min(1, side / Math.max(nw, nh));
    const w = Math.max(1, Math.round(nw * k)), h = Math.max(1, Math.round(nh * k));
    mapper.canvas.width = w;
    mapper.canvas.height = h;
    mapper.filter = filters(el);
    mapper.imageSmoothingQuality = "high";
    try {
      if (live) {
        small.canvas.width = w;
        small.canvas.height = h;
        small.drawImage(src, 0, 0, w, h);
        mapper.drawImage(small.canvas, 0, 0);
      } else mapper.drawImage(src, 0, 0, w, h);
      const d = mapper.getImageData(0, 0, w, h).data;
      const Y = new Float32Array(w * h), A = new Float32Array(w * h);
      for (let i = 0; i < w * h; i++) {
        Y[i] = lum(d[4 * i], d[4 * i + 1], d[4 * i + 2]);
        A[i] = d[4 * i + 3] / 255;
      }
      m = { src, key, side, at: now, w, h, nw, nh, Y, A };
      maps.set(el, m);
      return m;
    } catch (e) {
      return null;
    }
  };
  // Each element's style, read once a read (the dots share most of what's under them).
  let looks = new Map();
  const look = (el) => {
    let k = looks.get(el);
    if (!k) {
      const st = getComputedStyle(el);
      k = { st, opacity: parseFloat(st.opacity), hidden: st.visibility === "hidden",
        bg: color(st.backgroundColor), band: el.matches(DARK_BANDS),
        picture: el.matches("img, video, canvas"), box: null,
        big: parseFloat(st.fontSize) >= BIG_TEXT };
      looks.set(el, k);
    }
    return k;
  };
  const boxOf = (el, k) => k.box || (k.box = el.getBoundingClientRect());

  // a picture at a point of the window, as [luminance, opacity], or null: its map there and SOFT
  // px round it (inside it), so a dot takes the picture's tone there, not one speck's
  const pictureAt = (el, k, x, y) => {
    const r = boxOf(el, k), st = k.st;
    const m = mapOf(el, r);
    if (!m) return null;
    let kx = r.width / m.nw, ky = r.height / m.nh;
    const fit = st.objectFit;
    if (fit === "cover") kx = ky = Math.max(kx, ky);
    else if (fit === "contain") kx = ky = Math.min(kx, ky);
    else if (fit === "scale-down") kx = ky = Math.min(kx, ky, 1);
    else if (fit === "none") kx = ky = 1;
    const [px, py = px] = st.objectPosition.split(" ");
    const at = (v, free) => (v.endsWith("%") ? (free * parseFloat(v)) / 100 : parseFloat(v) || 0);
    const sw = m.nw * kx, sh = m.nh * ky;
    const left = r.left + at(px, r.width - sw), top = r.top + at(py, r.height - sh);
    const index = (x, y) => {
      const u = (x - left) / sw, v = (y - top) / sh;
      if (u < 0 || v < 0 || u >= 1 || v >= 1) return -1;  // past it, or a contained one's bars
      return Math.floor(v * m.h) * m.w + Math.floor(u * m.w);
    };
    if (index(x, y) < 0) return null;
    let Y = 0, A = 0, n = 0;
    for (const [dx, dy] of [[0, 0], [-SOFT, 0], [SOFT, 0], [0, -SOFT], [0, SOFT]]) {
      const i = index(x + dx, y + dy);
      if (i < 0) continue;
      Y += m.Y[i] * m.A[i];
      A += m.A[i];
      n++;
    }
    return [A ? Y / A : 0, A / n];
  };

  // A big word's letter at a point: [the element it's in, its luminance, how much of the point it
  // covers (0 to 1, its color's opacity in)], or null. The letter found by the caret (as the
  // I-beam's), its shape drawn here from its font into its own box, its baseline where main.js
  // puts it for the header's split, and read a little round the point (a dot is ~3px).
  const range = document.createRange();  // (wordsAt's too)
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const shapesOfLetters = new Map();
  const letterAt = (x, y) => {
    let node, offset;
    if (document.caretPositionFromPoint) {
      const p = document.caretPositionFromPoint(x, y);
      if (p) [node, offset] = [p.offsetNode, p.offset];
    } else if (document.caretRangeFromPoint) {
      const r = document.caretRangeFromPoint(x, y);
      if (r) [node, offset] = [r.startContainer, r.startOffset];
    }
    if (!node || node.nodeType !== 3 || !node.parentElement) return null;
    const host = node.parentElement, k = look(host);
    if (!k.big || !k.opacity || k.hidden) return null;
    for (const o of [offset - 1, offset]) {
      if (o < 0 || o >= node.length || !node.data[o].trim()) continue;
      range.setStart(node, o);
      range.setEnd(node, o + 1);
      const box = [...range.getClientRects()].find((b) => x >= b.left && x < b.right && y >= b.top && y < b.bottom);
      if (!box) continue;
      const st = k.st, font = `${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
      let ch = node.data[o];
      if (st.textTransform === "uppercase") ch = ch.toUpperCase();
      else if (st.textTransform === "lowercase") ch = ch.toLowerCase();
      const w = Math.ceil(box.width), h = Math.ceil(box.height), key = `${font}|${ch}|${w}x${h}`;
      let shape = shapesOfLetters.get(key);
      if (!shape) {
        pen.canvas.width = w;
        pen.canvas.height = h;
        pen.font = font;
        pen.textBaseline = "alphabetic";
        const m = pen.measureText(ch), up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent;
        pen.fillText(ch, 0, (box.height - up - down) / 2 + up);
        const d = pen.getImageData(0, 0, w, h).data;
        shape = { w, h, a: new Uint8Array(w * h).map((_, i) => d[4 * i + 3]) };
        if (shapesOfLetters.size > 200) shapesOfLetters.delete(shapesOfLetters.keys().next().value);
        shapesOfLetters.set(key, shape);
      }
      const cx = Math.floor(x - box.left), cy = Math.floor(y - box.top);
      let a = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const px = cx + dx, py = cy + dy;
          if (px < 0 || py < 0 || px >= shape.w || py >= shape.h) continue;
          a += shape.a[py * shape.w + px];
          n++;
        }
      }
      const [v, alpha] = color(st.webkitTextFillColor || st.color);
      return a ? [host, v, (a / n / 255) * alpha * k.opacity] : null;
    }
    return null;
  };
  const lettersOf = new WeakMap();  // a big word's letters, as a thing of their own under the dots

  // what the page shows at a point, from the top down to the window's white: [luminance, the
  // thing it mostly is (the first layer at least half opaque; PAPER, the window, if none)]
  const PAPER = {};
  let moving = false;  // a video or a canvas under the dots: read again while it stays
  const under = (x, y, stack = document.elementsFromPoint(x, y)) => {
    let l = 0, left = 1, thing = null;
    const layer = (v, a, el) => {
      if (!thing && a >= 0.5) thing = el;
      l += v * a * left;
      left *= 1 - a;
    };
    let letter = stack.some((el) => look(el).big) ? letterAt(x, y) : null;
    for (const el of stack) {
      const k = look(el);
      if (letter && el.contains(letter[0])) {  // over its element's own background
        const [host, v, a] = letter;
        if (!lettersOf.has(host)) lettersOf.set(host, {});
        layer(v, a, lettersOf.get(host));
        letter = null;
      }
      if (!k.opacity || k.hidden) continue;
      if (k.band) return [l, thing || el];  // (some drawn by a ::before, unseen here)
      if (k.picture) {
        if (el.tagName === "CANVAS" || (el.tagName === "VIDEO" && filmMoves(el))) moving = true;
        const p = pictureAt(el, k, x, y);
        if (p) layer(p[0], p[1] * k.opacity, el);
      }
      if (k.bg[1]) layer(k.bg[0], k.bg[1] * k.opacity, el);
      if (left < 0.02) break;
    }
    return [l + left * Y_WHITE, thing || PAPER];
  };

  // The rules' cursor on an element, as [its drawings' folder, its state, its hotspot], or null
  // where it isn't one of the site's (the cursor files are make.py's <state>-<tone>(@2x).png).
  const FILE = /url\("?([^")]*\/)([a-z0-9]+)-(?:light|dark)(?:@2x)?\.png"?\)/;
  const SPOT = /\)\s+(-?[\d.]+)\s+(-?[\d.]+)\s*(?:,|$)/;
  const ruleOf = (el) => {
    const c = getComputedStyle(el).cursor;
    const f = c.match(FILE), h = c.match(SPOT);
    return f && h ? [f[1], f[2], [+h[1], +h[2]]] : null;
  };

  // A state's dots, from its drawings: the blobs of the ink @2x drawing, each one's middle by its
  // ink (CSS px, from the hotspot); and for each drawing (1x, @2x) which dot each pixel is part of
  // (the nearest's), to make the cursor anew from the ink and the white drawings, dot by dot.
  // Read off the files, not drawn here, so the dots stay make.py's whatever their size.
  const shapes = new Map();
  const fetched = (src) => new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = no;
    img.src = src;
  });
  const pixels = (img) => {
    const g = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    g.canvas.width = img.naturalWidth;
    g.canvas.height = img.naturalHeight;
    g.drawImage(img, 0, 0);
    return g.getImageData(0, 0, g.canvas.width, g.canvas.height);
  };
  const shapeOf = ([dir, state, hot]) => {
    const key = `${dir}${state} ${hot}`;
    if (shapes.has(key)) return shapes.get(key);
    shapes.set(key, null);  // loading
    Promise.all(["light", "light@2x", "dark", "dark@2x"].map((t) => fetched(`${dir}${state}-${t}.png`)))
      .then((files) => {
        const [ink1, ink2, white1, white2] = files.map(pixels);
        const { width: W, height: H, data } = ink2;
        // a dot's own pixels: its core, not the soft rim two close dots share (200 to 230 parts
        // them at 2.6px apart as at 3.33; 160 ran some of the 2.6px ones together)
        const solid = (p) => data[4 * p + 3] >= 215;
        const blob = new Int32Array(W * H).fill(-1), mids = [];
        for (let start = 0; start < W * H; start++) {
          if (blob[start] >= 0 || !solid(start)) continue;
          let sx = 0, sy = 0, sa = 0;
          const todo = [start];
          blob[start] = mids.length;
          while (todo.length) {
            const p = todo.pop(), px = p % W, py = (p - px) / W, a = data[4 * p + 3];
            sx += (px + 0.5) * a;
            sy += (py + 0.5) * a;
            sa += a;
            for (const q of [px > 0 ? p - 1 : -1, px < W - 1 ? p + 1 : -1, p - W, p + W]) {
              if (q >= 0 && q < W * H && blob[q] < 0 && solid(q)) {
                blob[q] = mids.length;
                todo.push(q);
              }
            }
          }
          mids.push([sx / sa / 2, sy / sa / 2]);
        }
        if (!mids.length) throw new Error("no dots");
        const drawings = [[ink1, white1, 1], [ink2, white2, 2]].map(([ink, white, s]) => {
          const of = new Int16Array(ink.width * ink.height);
          for (let py = 0; py < ink.height; py++) {
            for (let px = 0; px < ink.width; px++) {
              let best = 0, far = Infinity;
              mids.forEach(([mx, my], i) => {
                const d = (px + 0.5 - mx * s) ** 2 + (py + 0.5 - my * s) ** 2;
                if (d < far) [far, best] = [d, i];
              });
              of[py * ink.width + px] = best;
            }
          }
          return { w: ink.width, h: ink.height, ink: ink.data, white: white.data, of };
        });
        // (files: held, so the browser has the rules' own drawings at hand and never shows its arrow)
        shapes.set(key, { key, state, hot, files, dots: mids.map(([mx, my]) => [mx - hot[0], my - hot[1]]), drawings });
        ask();
      })
      .catch(() => shapes.set(key, false));  // without them, one tone for the whole cursor
    return null;
  };

  // The state's cursor made from both drawings, dot by dot (whites: true where a dot is white),
  // as a cursor value; kept, as the same few come back along an edge. In the window's own density
  // only. Null until the browser has decoded it: set before, it shows the system's pointer first.
  const made = new Map();
  const maker = document.createElement("canvas").getContext("2d");
  const SET = ["image-set", "-webkit-image-set"]
    .find((f) => CSS.supports("cursor", `${f}(url("a.png") 1x, url("b.png") 2x) 1 1, auto`));
  let wanted = "";  // the one the pointer asked for last
  const make = (shape, whites, ahead) => {
    const fine = devicePixelRatio > 1 && SET ? 1 : 0;
    const key = shape.key + fine + whites.map(Number).join("");
    if (!ahead) wanted = key;
    let one = made.get(key);
    if (!one) {
      const { w, h, ink, white, of } = shape.drawings[fine];
      const out = new ImageData(w, h);
      const from = new Uint32Array(ink.buffer), other = new Uint32Array(white.buffer);
      const to = new Uint32Array(out.data.buffer);
      for (let p = 0; p < of.length; p++) to[p] = whites[of[p]] ? other[p] : from[p];
      maker.canvas.width = w;
      maker.canvas.height = h;
      maker.putImageData(out, 0, 0);
      const img = new Image();
      img.src = maker.canvas.toDataURL("image/png");
      const [hx, hy] = shape.hot;
      const fallback = { default: "auto", close: "auto", text: "text" }[shape.state] ?? "pointer";
      const url = `url("${img.src}")`;
      one = { img, value: `${fine ? `${SET}(${url} 2x)` : url} ${hx} ${hy}, ${fallback}`, ready: false };
      made.set(key, one);
      if (made.size > 600) made.delete(made.keys().next().value);
      img.decode().then(() => {
        one.ready = true;
        if (key === wanted) ask();
      }, () => {});
    }
    return one.ready ? one.value : null;
  };

  // the letter under a point, if any: its element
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

  // the made cursor on the element under the pointer, and the rules' cursor it stands for
  let painted = null, paintedRule = null, paintedValue = "";
  const unpaint = () => {
    if (painted) painted.style.removeProperty("cursor");
    painted = null;
    paintedValue = "";
  };
  const paint = (el, rule, value) => {
    if (painted && (painted !== el || !value)) unpaint();
    if (!value || !el || (el === painted && value === paintedValue)) return;
    if (el !== painted) [painted, paintedRule] = [el, rule];
    el.style.setProperty("cursor", value, "important");
    paintedValue = value;
  };

  // Read at every frame the pointer moves, so its tones are always those of what is under it. To be
  // light enough for that, its dots share one list of what lies there when their box's corners and
  // middle all say the same; once it rests (RESTED ms), each dot asks for itself.
  const RESTED = 70;
  let rested = false;
  const stacksFor = (spots) => {
    if (rested || spots.length < 6) return () => undefined;
    const xs = spots.map(([dx]) => dx), ys = spots.map(([, dy]) => dy);
    const l = x + Math.min(...xs), r = x + Math.max(...xs), t = y + Math.min(...ys), b = y + Math.max(...ys);
    if (l < 0 || t < 0 || r >= innerWidth || b >= innerHeight) return () => undefined;
    const [one, ...rest] = [[x, y], [l, t], [r, t], [l, b], [r, b]].map(([px, py]) => document.elementsFromPoint(px, py));
    const same = rest.every((s) => s.length === one.length && s.every((el, i) => el === one[i]));
    return () => (same ? one : undefined);
  };
  let movedAt = 0;
  let x = -1, y = -1, queued = false, dark = false, words = null, again = 0;
  let tones = new Map();  // the last read's things under the dots: white over each?
  let flips = [], flipsOf = null;  // the last read's dots that took the other tone, of which dots
  const read = () => {
    queued = false;
    if (x < 0) return;
    looks = new Map();
    moving = false;
    const w = wordsAt(x, y);
    if (w !== words) {
      unpaint();  // its rule may turn with the words
      if (words) words.classList.remove("cursor-text");
      if (w) w.classList.add("cursor-text");
      words = w;
    }

    const hit = document.elementFromPoint(x, y);
    const rule = !hit ? null : hit === painted ? paintedRule : ruleOf(hit);
    const shape = rule && shapeOf(rule);
    const spots = shape ? shape.dots : AROUND;

    // each dot: what it's over, and how it'd stand out there in ink and in white
    const dots = [], things = new Map(), stackFor = stacksFor(spots);
    for (const [dx, dy] of spots) {
      const px = x + dx, py = y + dy;
      if (px < 0 || py < 0 || px >= innerWidth || py >= innerHeight) {
        dots.push(null);
        continue;
      }
      const [v, thing] = under(px, py, stackFor());
      const d = { thing, ink: Math.min((v + 0.05) / (Y_INK + 0.05), CAP),
        white: Math.min((Y_WHITE + 0.05) / (v + 0.05), CAP) };
      dots.push(d);
      const t = things.get(thing) || { ink: 0, white: 0 };
      t.ink += d.ink;
      t.white += d.white;
      things.set(thing, t);
    }
    // each thing's tone, the one that stands out more over its dots
    const was = tones;
    tones = new Map();
    for (const [thing, t] of things) {
      const before = was.has(thing) ? was.get(thing) : dark;
      tones.set(thing, before ? t.ink < t.white * (1 + GIVE) : t.white > t.ink * (1 + GIVE));
    }
    // each dot's: its thing's, unless that one all but vanishes right there
    if (flipsOf !== spots) [flips, flipsOf] = [[], spots];
    let seen = 0, whites = 0;
    const each = dots.map((d, i) => {
      if (!d) return null;
      const white = tones.get(d.thing);
      const own = white ? d.white : d.ink, other = white ? d.ink : d.white;
      flips[i] = flips[i] ? own < SEEN * (1 + GIVE) && other > own : own < SEEN && other > own * (1 + GIVE);
      seen++;
      if (white !== flips[i]) whites++;
      return white !== flips[i];
    });

    const most = whites * 2 === seen ? dark : whites * 2 > seen;
    if (most !== dark) root.classList.toggle("cursor-dark", (dark = most));
    const mixed = shape && whites > 0 && whites < seen;
    const value = mixed ? make(shape, each.map((t) => (t === null ? most : t))) : "";
    paint(hit, rule, value ?? "");  // (while it is being made, the rules' own in the tone most dots take)
    clearTimeout(again);
    if (!rested) again = setTimeout(() => {
      rested = true;
      ask();
    }, RESTED);
    else if (moving) again = setTimeout(ask, READ_AGAIN);
  };
  const ask = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(read);
  };
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    rested = false;
    movedAt = performance.now();
    x = e.clientX;
    y = e.clientY;
    ask();
  }, { passive: true });
  // While the page scrolls, what is under it changes too: read every SCROLLED ms, and once it stops.
  const SCROLLED = 50;
  let readAt = 0;
  addEventListener("scroll", () => {
    rested = false;
    clearTimeout(again);
    const now = performance.now();
    if (now - readAt < SCROLLED) again = setTimeout(ask, SCROLLED);
    else {
      readAt = now;
      ask();
    }
  }, { passive: true });
  addEventListener("click", () => {  // a click can turn what's under it (a tab pressed, the lightbox)
    unpaint();
    ask();
  }, true);
  document.documentElement.addEventListener("pointerleave", () => clearTimeout(again));
  // The router writes the arriving page's own classes on <html>: say these again.
  document.addEventListener("astro:after-swap", () => {
    on();
    root.classList.toggle("cursor-dark", dark);
    [painted, words] = [null, null];
    if (x >= 0) read();  // now: while the page arrives, every point is on <html>
    arrived().then(ask);
    prepare();
  });
  // The drawings of every mark this page can show, once it has rested: a mark's first time is then
  // as quick as its next.
  const prepare = () => {
    clearTimeout(preparing);
    preparing = setTimeout(() => {
      const rules = new Map();
      const add = (el) => {
        const rule = el && ruleOf(el);
        if (rule) rules.set(rule.join(), rule);
      };
      document.querySelectorAll("body, a[href], button, input, label, summary").forEach(add);
      const text = document.querySelector("main p:not(.cursor-text)");
      if (text) {
        text.classList.add("cursor-text");
        add(text);
        text.classList.remove("cursor-text");
      }
      const jobs = [...rules.values()].map((rule) => () => shapeOf(rule));
      // the pictures in the window, so the pointer's way onto one does not wait for its map
      for (const el of document.querySelectorAll("main img, main video")) {
        const box = el.getBoundingClientRect();
        if (box.bottom > 0 && box.top < innerHeight && box.width > 40) jobs.push(() => mapOf(el, box));
      }
      // and the marks half on black and half on white, along a straight edge each way
      jobs.push(() => {
        for (const shape of shapes.values()) if (shape && EDGED.has(shape.state)) jobs.push(...edges(shape));
      });
      const work = () => {
        if (round !== rounds || !jobs.length) return;
        if (performance.now() - movedAt > 60) jobs.shift()();
        setTimeout(work, 12);
      };
      const round = ++rounds;
      work();
    }, 700);
  };
  let preparing = 0, rounds = 0;
  const EDGED = new Set(["default", "link", "text"]);
  const edges = (shape) => {
    const jobs = [];
    for (const axis of [0, 1]) {
      const places = [...new Set(shape.dots.map((d) => Math.round(d[axis])))].sort((a, b) => a - b).slice(1);
      for (const at of places) for (const side of [true, false]) {
        jobs.push(() => make(shape, shape.dots.map((d) => (Math.round(d[axis]) >= at) === side), true));
      }
    }
    return jobs;
  };
  if (document.readyState === "complete") prepare();
  else addEventListener("load", prepare, { once: true });
};
start();
