// The header's words and logo, black or white by what is under them, to the pixel: a letter half over
// a black picture is half white. Version 1's own reading (main.js), as a module with a lifetime: it
// reads the pictures, videos, colors and big words under each item, cuts a white copy of the header
// to the dark parts (clip-path) and gives the black one a soft halo in the color it stands on.
// Plain JavaScript, not TypeScript, so it stays line for line comparable with the original.

// The header, clear (since 2026-12-13, the user's ask, with a screenshot of TypeLab's
// checkerboard under its tracing paper: "상단 헤더가 반투명한 배경 말고 아예 투명하게 하고
// 글자를 흰/검 으로 배경에 따라 바뀌게"): the page shows through it as it is, and its words and
// the logo are black over what is light and white over what is dark, split where the two meet,
// inside a letter too (since that evening, the user's ask, with a screenshot of a black band's
// foot running through WORK and ARCHIVE, their lower halves lost in white on the white: "헤더
// 흑백을 흑 또는 백으로 통일하는게 아니라, 배경에 따라 벡터단위로 배경이 걸쳐있는 경우에도 그
// 걸쳐져 있는 경계선에 따라 한 글자 안에서도 흑백 나뉘게"; until then each word and the logo was
// all black or all white, by the average under it). The nav stays black, and over it lies a
// copy of it in white (.site-nav-light, style.css: hidden from screen readers, inert, its hover
// and focus following the nav's, its logo's shape too), clipped (clip-path: path()) to where
// the page under the words is dark. That is read under each word and the logo, through what is
// painted there from the top down (elementsFromPoint): its box is cut along the edges of
// everything found under it, so a band's or a cell's edge splits a letter where it runs; in
// each piece, a picture, a video or a canvas by its own pixels, one to a CSS pixel (smoothed
// over SMOOTH pixels each way, so a photo's grain doesn't speckle a letter; a sharp edge in it
// stays where it is), anything else by its background color, each as opaque as it is, down to
// the window's white, in lightness as the eye sees it (CIE L*, 0 black to 1 white). Darker than
// INK_TURN (where black and white words read alike, luminance 0.18), it's white. Read again with
// the scroll, as pictures load, and every READ_AGAIN ms while a video plays or a canvas draws
// under a word.
//
// Its own place at the page's head keeps the black of a black band right under it (since
// 2026-12-12, the user's ask, of Editorial Collection's book on its black band: "이렇게
// 이미지가 검은 색인 경우, 상단 메뉴바 부분을 검은 색으로"), so the band and the header are one
// black field from the first screen: a black layer (style.css's .site-header.can-tone::before)
// over the part of it with nothing of the page under it yet (--dark-to: from its foot up), as
// strong as --dark, going from paper to black as a band's edge comes up to its foot within
// TONE_REACH header heights. Read at the window's left edge (the bands run edge to edge).
// (A strip of tracing paper from 2026-11-23 to 2026-12-13, black over the black bands from
// 2026-12-12, their edges wiping through it with the scroll.)
//
// The page's big words, BIG_TEXT px and up (a project's title, the display sentences), are read
// by their letters' own shapes (since 2026-12-13, the user's ask, with a screenshot of
// TypeLab's title fading out under WORK and ARCHIVE: "이렇게 헤더 글자가 크고 부피감 있는 타이틀
// 글자 위를 지나갈때는 그라데이션을 적용하지 말아줘. 헤더 글자를 흑백효과로"): they don't fade
// out under the header as the smaller words do (below), and a word of the header is white
// where it crosses their strokes, split along a stroke's edge inside its letters. Each letter
// is drawn again from its font where the page sets it (its place from a Range, its baseline
// from the font's own height in that place), in a canvas the size of the piece being read, at
// TEXT_RES samples to a CSS pixel, and taken as a layer over its box and all it is in.
//
// Each word and the logo have a halo of what is under them (since 2026-12-15, the user's ask,
// with a screenshot of WORK and ARCHIVE run through by TypeLab's window's cards, "Design
// everything" and its chips: "상단 헤더 글자가 배경에 있는 이미지의 요소들과 겹치며 잘
// 안보이게 되는 경우 해결"; and of pictures fading out under the header, tried first: "넘
// 극잔적이고 티가 많이 나는 방식이야"): a soft rim a few pixels round their letters
// (style.css's --halo), in the color the page has round them where it is light, read with their
// black and white. On a plain ground it is that ground, unseen; where a picture's own letters
// and lines run into them, it pushes those back a few pixels, so the header's own letters stand
// clear. It is drawn by a third copy of the nav under it (.site-nav-halo), its letters in the
// halo's color, the nav's own black letters over them. The black letters only: the halo's copy
// is clipped to outside the white copy's dark rects, so the halo is never round a white letter.
// (On the 15th the nav itself was clipped, and a clip-path clips where it can be clicked too:
// its words could not be clicked; since 2026-12-16 the copy, the user's ask: "Editorial 페이지
// 상단 헤더 버튼들이 작동을 안해".) (One round the white letters, in the dark round
// them, drew a dark outline where a white letter reaches a little onto the light, as it does by
// its smoothing; tried and left out.) Each word is read HALO px round its
// letters, as far as the halo reaches, so it never ends in a line where the dark begins.
import { filmFrame, filmMoves } from "../film-frame.js";

const DARK_BANDS = ".cover-media.is-dark, .collection-opener, .project-blocks > .is-dark, "
  + ".page-not-found";  // (the 404, black since 2026-12-12)
const TONE_REACH = 2;
const INK_TURN = 0.5;   // lightness (0 black to 1 white)
const SMOOTH = 2;       // CSS pixels each way
const READ_AGAIN = 100;
export const BIG_TEXT = 40;    // px
const HALO = 10;        // px, how far round a letter its halo reaches (style.css's drop-shadows)
const TEXT_RES = Math.min(2, Math.max(1, Math.round(window.devicePixelRatio || 1)));

/**
 * @param {HTMLElement} siteHeader
 * @param {AbortSignal} signal ends it: listeners, observers and timers go with it
 */
export function headerTone(siteHeader, signal) {
  const siteNav = siteHeader.querySelector(".site-nav");
  let bigTexts = [];  // the big words' boxes, [{ el, em }], found by words.js
  const items = [...siteNav.querySelectorAll(".site-menu a, .identity")];
  const bands = Boolean(document.querySelector(DARK_BANDS));

  // a copy of the nav, only to be seen: hidden from screen readers, inert, taking no pointer
  const copy = (name) => {
    const c = siteNav.cloneNode(true);
    c.classList.add(name);
    c.removeAttribute("aria-label");
    c.setAttribute("aria-hidden", "true");
    c.inert = true;
    c.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
    c.querySelectorAll("a").forEach((a) => a.setAttribute("tabindex", "-1"));
    siteHeader.append(c);
    return c;
  };
  // the halo's copy, under the nav (style.css), clipped to outside the white copy's dark rects:
  // the halo there and not on the nav itself, since a clip-path on the nav clips where it can
  // be clicked as well (since 2026-12-16, the user's ask: "Editorial 페이지 상단 헤더 버튼들이
  // 작동을 안해"; the nav clipped from the 15th's halo on, its words could not be clicked)
  const haloNav = copy("site-nav-halo");
  const haloTwins = [...haloNav.querySelectorAll(".site-menu a, .identity")];
  // the copy in white, over the nav
  const light = copy("site-nav-light");
  const NONE = "inset(50%)";
  light.style.clipPath = NONE;
  const twins = [...light.querySelectorAll(".site-menu a, .identity")];
  // (a word set white as a whole before this, about-film.js's: the copy does it now)
  [...items, ...twins, ...haloTwins].forEach((el) => el.classList.remove("is-light"));
  items.forEach((item, i) => {
    const twin = twins[i];
    if (!twin) return;
    item.addEventListener("pointerenter", () => twin.classList.add("is-hover"));
    item.addEventListener("pointerleave", () => twin.classList.remove("is-hover"));
    item.addEventListener("focus", () => twin.classList.toggle("is-focus", item.matches(":focus-visible")));
    item.addEventListener("blur", () => twin.classList.remove("is-focus"));
  });
  // the logo's shape as it moves (its wingbeat, below), and read again under it (a wing
  // down reaches out under its box at rest)
  const shapes = [...siteNav.querySelectorAll("svg path")];
  const lightShapes = [...light.querySelectorAll("svg path")];
  const haloShapes = [...haloNav.querySelectorAll("svg path")];
  const redrawn = new MutationObserver((changes) => {
    changes.forEach(({ target }) => {
      const k = shapes.indexOf(target);
      [lightShapes[k], haloShapes[k]].forEach((twin) => {
        if (twin) twin.setAttribute("d", target.getAttribute("d"));
      });
    });
    ask();
  });
  redrawn.observe(siteNav, { subtree: true, attributes: true, attributeFilter: ["d"] });

  const ease = (t) => t * t * (3 - 2 * t);
  const edge = (a, b, at) => {  // where at() changes between a and b, to half a pixel
    const from = at(a);
    while (b - a > 0.5) {
      const mid = (a + b) / 2;
      if (at(mid) === from) a = mid;
      else b = mid;
    }
    return (a + b) / 2;
  };

  // lightness, sRGB's 0 to 255 in
  const LINEAR = new Float32Array(256).map((_, i) => {
    const v = i / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const lum = (r, g, b) => {
    const y = 0.2126 * LINEAR[r] + 0.7152 * LINEAR[g] + 0.0722 * LINEAR[b];
    return y > 0.008856 ? 1.16 * Math.cbrt(y) - 0.16 : 9.033 * y;
  };
  const swatch = document.createElement("canvas");
  swatch.width = 1;
  swatch.height = 1;
  const swatchCtx = swatch.getContext("2d", { willReadFrequently: true });
  const colors = new Map();
  const color = (css) => {  // a CSS color, any syntax, as [lightness, opacity, r, g, b]
    if (!colors.has(css)) {
      swatchCtx.clearRect(0, 0, 1, 1);
      swatchCtx.fillStyle = "#0000";
      swatchCtx.fillStyle = css;
      swatchCtx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = swatchCtx.getImageData(0, 0, 1, 1).data;
      colors.set(css, [lum(r, g, b), a / 255, r, g, b]);
    }
    return colors.get(css);
  };

  // a picture's pixels as it shows them, copied small (FRAME pixels at most on its long side,
  // about one to a CSS pixel), as RGBA (d), none where it isn't drawn (a contained one's bars),
  // with where it is shown now; or null if it has none yet. Copied once (the last KEEP pictures
  // read are kept); and again when it has changed: a still when its file does, a
  // film when film-frame.js has a newer frame of it (every READ_AGAIN ms, four times that while
  // the page scrolls), a canvas as often (each copy waits for the GPU, a millisecond or two); the scroll reads the copy. A still or a film's frame
  // whole, drawn into a canvas kept in memory and read; of a canvas only the band of it by the
  // header (BAND px over and under it; again at once when the scroll has carried it off), drawn
  // into a canvas the GPU draws, which is never read itself (read, Chrome moves it into memory),
  // then copied into one in memory and read there.
  const FRAME = 1024;
  const KEEP = 8;
  const BAND = 160;
  const hard = document.createElement("canvas").getContext("2d");
  const soft = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const kept = new Map();  // (the last read last)
  let seen = new Map();    // (this read's)
  const fitTo = (ctx, w, h) => {
    if (ctx.canvas.width !== w || ctx.canvas.height !== h) {
      ctx.canvas.width = w;
      ctx.canvas.height = h;
      ctx.imageSmoothingQuality = "high";
    } else ctx.clearRect(0, 0, w, h);
  };
  const pixels = (el, s) => {
    if (seen.has(el)) return seen.get(el);
    seen.set(el, null);
    // (`src`: what its pixels are read off, itself or a film's frame, copied by film-frame.js)
    const often = performance.now() - scrolled < READ_AGAIN ? 4 * READ_AGAIN : READ_AGAIN;
    const film = el.tagName === "VIDEO" ? filmFrame(el, often) : null;
    const src = film ? film.from : el;
    if (src.tagName === "VIDEO") return null;
    const nw = el.videoWidth || src.naturalWidth || src.width;
    const nh = el.videoHeight || src.naturalHeight || src.height;
    if (!nw || !nh) return null;
    const still = src.tagName === "IMG" || !!film;  // (read whole, when it has changed)
    if (src.tagName === "IMG" && !src.complete) return null;
    const r = el.getBoundingClientRect();
    let kx = r.width / nw, ky = r.height / nh;  // fill
    if (s.fit === "cover") kx = ky = Math.max(kx, ky);
    else if (s.fit === "contain") kx = ky = Math.min(kx, ky);
    else if (s.fit === "scale-down") kx = ky = Math.min(kx, ky, 1);
    else if (s.fit === "none") kx = ky = 1;
    const [px, py = px] = s.position.split(" ");
    const at = (v, free) => (v.endsWith("%") ? (free * parseFloat(v)) / 100 : parseFloat(v) || 0);
    const sw = nw * kx, sh = nh * ky;
    const k = Math.min(1, FRAME / Math.max(sw, sh));
    const fw = Math.max(1, Math.round(sw * k)), fh = Math.max(1, Math.round(sh * k));
    const left = r.left + at(px, r.width - sw), top = r.top + at(py, r.height - sh);
    // its rows by the header (all of a still's)
    const near = (y) => Math.min(fh, Math.max(0, Math.floor(((y - top) / sh) * fh)));
    const from = still ? 0 : near(headerTop - 2), to = still ? fh : near(headerBottom + 2) + 1;
    if (to <= from) return null;
    const now = performance.now();
    const time = film ? film.stamp : still ? el.currentSrc || el.src : now;
    let f = kept.get(el);
    if (!f || f.fw !== fw || f.fh !== fh || from < f.row || to > f.row + f.rows
        || (f.time !== time
            && (still || now - f.at >= (now - scrolled < READ_AGAIN ? 4 : 1) * READ_AGAIN))) {
      const row = still ? 0 : near(headerTop - BAND), rows = still ? fh : near(headerBottom + BAND) + 1 - row;
      try {
        if (still) {
          fitTo(soft, fw, fh);
          soft.drawImage(src, 0, 0, fw, fh);
        } else {
          fitTo(hard, fw, rows);
          hard.drawImage(el, 0, (row / fh) * nh, nw, (rows / fh) * nh, 0, 0, fw, rows);
          fitTo(soft, fw, rows);
          soft.drawImage(hard.canvas, 0, 0);
        }
        f = { d: soft.getImageData(0, 0, fw, rows).data, fw, fh, row, rows, time, at: now };
      } catch {
        return null;
      }
    }
    kept.delete(el);
    kept.set(el, f);
    if (kept.size > KEEP) kept.delete(kept.keys().next().value);
    const got = { d: f.d, fw, fh, row: f.row, rows: f.rows, sw, sh, left, top };
    seen.set(el, got);
    return got;
  };
  // a line of samples averaged over `by` each way, along rows (step 1) or columns
  const blur = (v, n, count, step, stride, by) => {
    const line = new Float32Array(n);
    for (let k = 0; k < count; k++) {
      const base = k * stride;
      for (let i = 0; i < n; i++) line[i] = v[base + i * step];
      for (let i = 0; i < n; i++) {
        let sum = 0;
        for (let o = -by; o <= by; o++) sum += line[Math.min(n - 1, Math.max(0, i + o))];
        v[base + i * step] = sum / (2 * by + 1);
      }
    }
  };

  // a big words' box's letters: each one's character, font, color, its pen's place (x, its
  // baseline y) and its ink's box (l, t, r, b, a pixel out), from the box's top left; kept
  // while the box keeps its size and words (and the fonts are the ones they were)
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  let letterSets = new WeakMap();
  const letters = (block, r) => {
    const words = block.textContent;
    let set = letterSets.get(block);
    if (set && set.w === r.width && set.h === r.height && set.words === words) return set;
    const glyphs = [];
    const range = document.createRange();
    const walk = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const host = n.parentElement;
      if (!host || host.closest(".visually-hidden")) continue;
      if (host.checkVisibility && !host.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const st = getComputedStyle(host);
      const font = `${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
      const color = st.webkitTextFillColor || st.color;
      const upper = st.textTransform === "uppercase", lower = st.textTransform === "lowercase";
      pen.font = font;
      for (let i = 0; i < n.data.length;) {
        const len = n.data.codePointAt(i) > 0xffff ? 2 : 1;
        let ch = n.data.slice(i, i + len);
        range.setStart(n, i);
        range.setEnd(n, i + len);
        i += len;
        if (!/\S/.test(ch)) continue;
        const box = [...range.getClientRects()].find((b) => b.width && b.height);
        if (!box) continue;
        const cased = upper ? ch.toUpperCase() : lower ? ch.toLowerCase() : ch;
        if (cased.length === ch.length) ch = cased;
        const m = pen.measureText(ch);
        const up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent;
        const x = box.left - r.left;
        const y = box.top - r.top + (box.height - up - down) / 2 + up;
        glyphs.push({
          ch, font, color, x, y,
          l: x - m.actualBoundingBoxLeft - 1, r: x + m.actualBoundingBoxRight + 1,
          t: y - m.actualBoundingBoxAscent - 1, b: y + m.actualBoundingBoxDescent + 1,
        });
      }
    }
    // only what shows inside its own box and each round it that cuts off what overflows it (a
    // sentence kept for screen readers in a pixel, a box hiding words till they rise)
    let clip = null;
    for (let a = block; a && a !== document.body; a = a.parentElement) {
      const st = getComputedStyle(a);
      if (st.clip === "auto" && st.overflowX === "visible" && st.overflowY === "visible") continue;
      const b = a.getBoundingClientRect();
      const c = [b.left - r.left, b.top - r.top, b.right - r.left, b.bottom - r.top];
      clip = clip ? [Math.max(clip[0], c[0]), Math.max(clip[1], c[1]), Math.min(clip[2], c[2]),
        Math.min(clip[3], c[3])] : c;
    }
    let ink = glyphs.length ? glyphs.reduce((a, g) => [Math.min(a[0], g.l), Math.min(a[1], g.t),
      Math.max(a[2], g.r), Math.max(a[3], g.b)], [Infinity, Infinity, -Infinity, -Infinity]) : null;
    if (ink && clip) {
      ink = [Math.max(ink[0], clip[0]), Math.max(ink[1], clip[1]), Math.min(ink[2], clip[2]),
        Math.min(ink[3], clip[3])];
      if (ink[2] - ink[0] < 1 || ink[3] - ink[1] < 1) ink = null;
    }
    set = { w: r.width, h: r.height, words, glyphs, ink, clip };
    letterSets.set(block, set);
    return set;
  };
  // a big words' box's letters in a piece of the window, drawn at cols x rows, as RGBA; null
  // if none of them reach into it
  const draw = (t, x0, y0, x1, y1, cols, rows) => {
    const hits = t.set.glyphs.filter((g) => t.left + g.l < x1 && t.left + g.r > x0
      && t.top + g.t < y1 && t.top + g.b > y0);
    if (!hits.length) return null;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    if (pen.canvas.width !== cols || pen.canvas.height !== rows) {
      pen.canvas.width = cols;
      pen.canvas.height = rows;
    } else pen.clearRect(0, 0, cols, rows);
    const kx = cols / (x1 - x0), ky = rows / (y1 - y0);
    pen.setTransform(kx, 0, 0, ky, (t.left - x0) * kx, (t.top - y0) * ky);
    pen.textAlign = "left";
    pen.textBaseline = "alphabetic";
    const clip = t.set.clip;
    if (clip) {
      pen.save();
      pen.beginPath();
      pen.rect(clip[0], clip[1], clip[2] - clip[0], clip[3] - clip[1]);
      pen.clip();
    }
    let font = "", color = "";
    for (const g of hits) {
      if (g.font !== font) pen.font = font = g.font;
      if (g.color !== color) pen.fillStyle = color = g.color;
      pen.fillText(g.ch, g.x, g.y);
    }
    if (clip) pen.restore();
    return pen.getImageData(0, 0, cols, rows).data;
  };
  // the big words by the header now, with where their box and their ink are in the window
  let near = [];
  const findNear = () => {
    near = [];
    bigTexts.forEach(({ el, em }) => {
      if (!el.isConnected) return;
      const r = el.getBoundingClientRect();
      if (!r.width || r.bottom + em < headerTop - 2 || r.top - em > headerBottom + 2) return;
      const set = letters(el, r);
      if (!set.ink) return;
      const x0 = r.left + set.ink[0], y0 = r.top + set.ink[1];
      const x1 = r.left + set.ink[2], y1 = r.top + set.ink[3];
      if (y1 < headerTop - 2 || y0 > headerBottom + 2) return;
      near.push({ el, set, left: r.left, top: r.top, x0, y0, x1, y1 });
    });
  };

  // what is painted at a point, from the top down, as layers: [lightness, opacity], or a
  // picture's own pixels
  let looks = new Map();
  let live = false;
  const look = (el) => {
    let s = looks.get(el);
    if (!s) {
      const st = getComputedStyle(el);
      s = {
        opacity: parseFloat(st.opacity),
        bg: color(st.backgroundColor),
        picture: el.matches("img, video, canvas"),
        band: el.matches(DARK_BANDS),  // (some drawn by a ::before, unseen here)
        fit: st.objectFit,
        position: st.objectPosition,
      };
      looks.set(el, s);
    }
    return s;
  };
  // What could be painted by the header: every picture, ground and dark band, topmost first, with
  // the boxes that cut each off. Asked of the browser (elementsFromPoint) at some forty points a
  // frame, this was most of a scroll's work; here the list is made when the page changes, and a
  // scroll only reads where those few boxes are.
  let painted = [];
  let order = new Map();  // (each one's place in it, and each big words' box's)
  let stale = true;
  const listPainted = () => {
    stale = false;
    const rank = new Map();  // its place in the stack: [z, place in the page] of each layer it is in
    let n = 0;
    const list = [];
    const big = new Set(bigTexts.map(({ el }) => el));
    for (const el of document.body.querySelectorAll("*")) {
      if (siteHeader.contains(el)) continue;
      const st = getComputedStyle(el);
      if (st.display === "none") continue;
      const held = st.position !== "static" || st.opacity !== "1" || st.transform !== "none" || st.zIndex !== "auto";
      const over = rank.get(el.parentElement) || { at: [], cuts: [] };
      const at = [...over.at, [held ? parseInt(st.zIndex, 10) || 0 : -0.5, n++]];
      const cuts = st.overflowX !== "visible" || st.overflowY !== "visible" ? [...over.cuts, el] : over.cuts;
      rank.set(el, { at: held ? at : over.at, cuts });
      if (big.has(el)) list.push({ el, at, cuts: [], words: true });
      if (st.pointerEvents === "none" || st.visibility === "hidden") continue;
      if (el.matches("img, video, canvas") || color(st.backgroundColor)[1] || el.matches(DARK_BANDS)) {
        list.push({ el, at, cuts: over.cuts });
      }
    }
    const above = (a, b) => {
      for (let i = 0; i < Math.min(a.at.length, b.at.length); i++) {
        if (a.at[i][0] !== b.at[i][0]) return b.at[i][0] - a.at[i][0];
        if (a.at[i][1] !== b.at[i][1]) return b.at[i][1] - a.at[i][1];
      }
      return b.at.length - a.at.length;
    };
    list.sort(above);
    order = new Map(list.map(({ el }, i) => [el, i]));
    painted = list.filter(({ words }) => !words);
  };
  let boxes = [];  // (this read's: those by the header, as the window shows them)
  const placePainted = () => {
    if (stale) listPainted();
    boxes = [];
    for (const { el, cuts } of painted) {
      const r = el.getBoundingClientRect();
      if (r.bottom <= headerTop - HALO || r.top >= headerBottom + HALO || !r.width) continue;
      const b = { el, left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      for (const cut of cuts) {
        const c = cut.getBoundingClientRect();
        b.left = Math.max(b.left, c.left);
        b.top = Math.max(b.top, c.top);
        b.right = Math.min(b.right, c.right);
        b.bottom = Math.min(b.bottom, c.bottom);
      }
      if (b.right > b.left && b.bottom > b.top) boxes.push(b);
    }
  };
  const under = (x, y) => boxes.filter((b) => x >= b.left && x < b.right && y >= b.top && y < b.bottom);
  const layersAt = (x, y, own) => {
    const layers = own ? [own] : [];
    let left = own ? 1 - own[1] : 1;
    const words = near.filter((t) => x >= t.x0 && x < t.x1 && y >= t.y0 && y < t.y1);
    for (const { el } of under(x, y)) {
      // big words over their box and all that is under it (their letters reach out of their
      // box: read where their ink is, not where the box is)
      for (let k = 0; k < words.length; k++) {
        const t = words[k];
        if (order.get(t.el) <= order.get(el) || t.el.contains(el)) {
          layers.push({ el: t.el, s: look(t.el), text: t });
          words.splice(k--, 1);
        }
      }
      const s = look(el);
      if (!s.opacity) continue;
      if (s.picture) layers.push({ el, s });  // its own pixels over its background
      const bg = s.bg[1] * s.opacity;
      if (bg) layers.push([s.bg[0], bg, s.bg[2], s.bg[3], s.bg[4]]);
      if (s.band) layers.push([0, 1, 0, 0, 0]);
      left *= s.band ? 0 : 1 - bg;
      if (left < 0.02) return layers;
    }
    for (const t of words) layers.push({ el: t.el, s: look(t.el), text: t });  // (on the bare page)
    return layers;
  };
  const flat = (layers) => {
    let l = 0, left = 1;
    for (const [lightness, a] of layers) {
      l += lightness * a * left;
      left *= 1 - a;
    }
    return l + left;  // the window's own white under all
  };
  const tint = (layers) => {  // (their color, as r, g, b, 0 to 255)
    let r = 0, g = 0, b = 0, left = 1;
    for (const [, a, lr = 0, lg = 0, lb = 0] of layers) {
      r += lr * a * left;
      g += lg * a * left;
      b += lb * a * left;
      left *= 1 - a;
    }
    return [r + 255 * left, g + 255 * left, b + 255 * left];
  };
  // (a piece's color added to what is light under a word, by its area)
  const addTo = (halo, dark, r, g, b, area) => {
    if (dark) return;
    halo[0] += r * area;
    halo[1] += g * area;
    halo[2] += b * area;
    halo[3] += area;
  };

  // where a piece of a box (all of one stack) is dark, as rects of the window; and the color of
  // what is light in it added to `halo`
  const piece = (x0, y0, x1, y1, own, rects, halo) => {
    const layers = layersAt((x0 + x1) / 2, (y0 + y1) / 2, own);
    if (!layers.some((layer) => layer.el)) {
      const dark = flat(layers) < INK_TURN;
      if (dark) rects.push([x0, y0, x1 - x0, y1 - y0]);
      addTo(halo, dark, ...tint(layers), (x1 - x0) * (y1 - y0));
      return;
    }
    const w = x1 - x0, h = y1 - y0;
    // (a picture's grain smoothed; big words' edges sharp, read finer)
    const res = layers.some((layer) => layer.text) ? TEXT_RES : 1;
    const smooth = layers.some((layer) => layer.el && !layer.text) ? SMOOTH * res : 0;
    const cols = Math.max(1, Math.round(w * res)), rows = Math.max(1, Math.round(h * res));
    const fx = w / cols, fy = h / rows;
    const n = cols * rows;
    const l = new Float32Array(n), left = new Float32Array(n).fill(1);
    const R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n);
    for (const layer of layers) {
      if (layer.text) {
        const d = draw(layer.text, x0, y0, x1, y1, cols, rows);
        if (!d) continue;
        const o = layer.s.opacity;
        for (let i = 0, k = 0; i < n; i++, k += 4) {
          const a = (d[k + 3] / 255) * o;
          if (!a) continue;
          const t = a * left[i];
          l[i] += lum(d[k], d[k + 1], d[k + 2]) * t;
          R[i] += d[k] * t;
          G[i] += d[k + 1] * t;
          B[i] += d[k + 2] * t;
          left[i] *= 1 - a;
        }
      } else if (layer.el) {
        const { el, s } = layer;
        if (el.tagName === "CANVAS" || (el.tagName === "VIDEO" && filmMoves(el))) live = true;
        const p = pixels(el, s);
        if (!p) continue;
        for (let i = 0; i < n; i++) {
          const u = (x0 + ((i % cols) + 0.5) * fx - p.left) / p.sw;
          const v = (y0 + (Math.floor(i / cols) + 0.5) * fy - p.top) / p.sh;
          const row = Math.floor(v * p.fh) - p.row;
          if (u < 0 || u >= 1 || v < 0 || v >= 1 || row < 0 || row >= p.rows) continue;  // (off it)
          const k = (row * p.fw + Math.floor(u * p.fw)) * 4;
          const a = (p.d[k + 3] / 255) * s.opacity;
          if (!a) continue;
          const t = a * left[i];
          l[i] += lum(p.d[k], p.d[k + 1], p.d[k + 2]) * t;
          R[i] += p.d[k] * t;
          G[i] += p.d[k + 1] * t;
          B[i] += p.d[k + 2] * t;
          left[i] *= 1 - a;
        }
      } else {
        const [lightness, a, lr = 0, lg = 0, lb = 0] = layer;
        for (let i = 0; i < n; i++) {
          const t = a * left[i];
          l[i] += lightness * t;
          R[i] += lr * t;
          G[i] += lg * t;
          B[i] += lb * t;
          left[i] *= 1 - a;
        }
      }
    }
    for (let i = 0; i < n; i++) {
      l[i] += left[i];
      R[i] += 255 * left[i];
      G[i] += 255 * left[i];
      B[i] += 255 * left[i];
    }
    if (smooth && cols > 1) blur(l, cols, rows, 1, cols, smooth);
    if (smooth && rows > 1) blur(l, rows, cols, cols, 1, smooth);
    for (let i = 0; i < n; i++) addTo(halo, l[i] < INK_TURN, R[i], G[i], B[i], fx * fy);
    // runs of dark along each row, a run going on down while the next row has it too
    let open = new Map();
    for (let j = 0; j < rows; j++) {
      const next = new Map();
      for (let i = 0; i < cols;) {
        if (l[j * cols + i] >= INK_TURN) {
          i++;
          continue;
        }
        const i0 = i;
        while (i < cols && l[j * cols + i] < INK_TURN) i++;
        const key = i0 * 4096 + i;
        let r = open.get(key);
        if (r) r[3] += fy;
        else rects.push((r = [x0 + i0 * fx, y0 + j * fy, (i - i0) * fx, fy]));
        next.set(key, r);
      }
      open = next;
    }
  };

  // a box of the window cut along the edges of everything under it, each piece read
  const cut = (lo, hi, at) => [lo, ...[...new Set(at)].filter((v) => v > lo + 0.25 && v < hi - 0.25)
    .sort((a, b) => a - b), hi];
  const read = (box, own, ownTo, rects, halo) => {
    const x0 = box.x, y0 = box.y, x1 = box.x + box.w, y1 = box.y + box.h;
    const xs = [], ys = [ownTo];
    for (const b of boxes) {
      if (b.left >= x1 || b.right <= x0 || b.top >= y1 || b.bottom <= y0) continue;
      xs.push(b.left, b.right);
      ys.push(b.top, b.bottom);
    }
    near.forEach((t) => {  // (and along big words' ink)
      if (t.x1 <= x0 || t.x0 >= x1 || t.y1 <= y0 || t.y0 >= y1) return;
      xs.push(t.x0, t.x1);
      ys.push(t.y0, t.y1);
    });
    const cx = cut(x0, x1, xs), cy = cut(y0, y1, ys);
    for (let j = 0; j + 1 < cy.length; j++) {
      for (let i = 0; i + 1 < cx.length; i++) {
        piece(cx[i], cy[j], cx[i + 1], cy[j + 1], cy[j] < ownTo ? own : null, rects, halo);
      }
    }
  };
  // a word's or the logo's box, with what of it reaches out (its count, its arrow, a wing)
  const boxOf = (item) => {
    if (!item.getClientRects().length || getComputedStyle(item).visibility === "hidden") return null;
    let { left, top, right, bottom } = item.getBoundingClientRect();
    item.querySelectorAll("*").forEach((el) => {
      if (el.closest(".visually-hidden")) return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      left = Math.min(left, r.left);
      top = Math.min(top, r.top);
      right = Math.max(right, r.right);
      bottom = Math.max(bottom, r.bottom);
    });
    const pad = HALO;  // (read as far out as its halo reaches)
    return { x: left - pad, y: top - pad, w: right - left + 2 * pad, h: bottom - top + 2 * pad };
  };
  // a halo's color, from what `read` added up: the light under a word, on the whole
  const haloOf = (halo) => (halo[3]
    ? `rgb(${[0, 1, 2].map((c) => Math.round(halo[c] / halo[3])).join(" ")})` : "transparent");
  const setHalo = (el, c) => {
    if (el.style.getPropertyValue("--halo") !== c) el.style.setProperty("--halo", c);
  };

  let asked = false, again = 0, shown = NONE, navShown = "", headerTop = 0, headerBottom = 0, scrolled = 0;
  const tone = () => {
    asked = false;
    if (signal.aborted) return;
    const { top, bottom, height } = siteHeader.getBoundingClientRect();
    headerTop = top;
    headerBottom = bottom;
    // its own place at the page's head, from its top down to `end`, in black as strong as dark
    let dark = 0, end = top;
    if (bands) {
      const bare = (y) => {
        const hit = document.elementsFromPoint(1, y).find((el) => !siteHeader.contains(el));
        return !hit || hit.matches("html, body, main");
      };
      if (bare(top + 0.5)) {
        // (a pixel over, so no line of paper is left between it and the band)
        end = bare(bottom - 1) ? bottom : Math.min(bottom, edge(top + 0.5, bottom - 1, bare) + 1);
        const darkAt = (y) => {
          const hit = document.elementFromPoint(1, y);
          return Boolean(hit && hit.closest(DARK_BANDS));
        };
        const foot = bottom + 1;
        const far = Math.min(foot + TONE_REACH * height, innerHeight - 1);
        const here = foot < innerHeight && darkAt(foot);
        dark = here ? 1 : 0;
        if (far > foot && darkAt(far) !== here) {
          const reach = far - foot;
          const come = ease(Math.max(0, 1 - (edge(foot, far, darkAt) - foot) / reach));
          dark = here ? 1 - come : come;
        }
      }
      siteHeader.style.setProperty("--dark", dark.toFixed(3));
      siteHeader.style.setProperty("--dark-to", `${Math.max(0, bottom - end).toFixed(1)}px`);
    }
    // where under the words and the logo it's dark
    looks = new Map();
    live = false;
    const own = dark > 0 ? [0, dark] : null;
    const rects = [];
    seen = new Map();
    findNear();
    placePainted();
    const words = items.map(boxOf);
    // (two side by side, a phone's, each read only to the middle of what is between them, so
    // their dark rects don't overlap: see the nav's clip, below)
    const across = words.filter(Boolean).sort((a, b) => a.x - b.x);
    for (let k = 1; k < across.length; k++) {
      const a = across[k - 1], b = across[k];
      if (a.x + a.w <= b.x || a.y >= b.y + b.h || b.y >= a.y + a.h) continue;
      const mid = (a.x + a.w + b.x) / 2;
      a.w = mid - a.x;
      b.w = b.x + b.w - mid;
      b.x = mid;
    }
    items.forEach((_, i) => {
      if (!words[i]) return;
      const halo = [0, 0, 0, 0];
      const before = rects.length;
      read(words[i], own, own ? end + 1 : -Infinity, rects, halo);
      // No halo at a page's head, where a cover may still be coming in, nor by anything dark: it
      // is only for black letters over a light picture (the user's ask of 2026-12-21: a page
      // opened with a white glow round its words).
      const clear = scrollY > innerHeight / 2 && rects.length === before;
      if (haloTwins[i]) setHalo(haloTwins[i], clear ? haloOf(halo) : "transparent");
    });
    // (side by side pieces of a row as one)
    rects.sort((a, b) => a[1] - b[1] || a[3] - b[3] || a[0] - b[0]);
    const joined = [];
    for (const r of rects) {
      const last = joined[joined.length - 1];
      if (last && last[1] === r[1] && last[3] === r[3] && Math.abs(last[0] + last[2] - r[0]) < 0.01) {
        last[2] = r[0] + r[2] - last[0];
      } else joined.push(r.slice());
    }
    const o = light.getBoundingClientRect();
    const f = (v) => +v.toFixed(2);
    const path = joined.map(([x, y, w, h]) => `M${f(x - o.left)} ${f(y - o.top)}h${f(w)}v${f(h)}h${f(-w)}z`)
      .join("");
    const clip = path ? `path("${path}")` : NONE;
    if (clip !== shown) light.style.clipPath = shown = clip;
    // the halo everywhere else, so it in the paper's color isn't round the white (the halo's
    // copy clipped, never the nav, which would be clipped for the pointer too)
    const n = haloNav.getBoundingClientRect();
    const holes = joined.map(([x, y, w, h]) => `M${f(x - n.left)} ${f(y - n.top)}h${f(w)}v${f(h)}h${f(-w)}z`)
      .join("");
    const navClip = holes
      ? `path(evenodd, "M-60 -60H${f(n.width + 60)}V${f(n.height + 60)}H-60z${holes}")` : "";
    if (navClip !== navShown) haloNav.style.clipPath = navShown = navClip;
    clearTimeout(again);
    if (live && !document.hidden) again = setTimeout(ask, READ_AGAIN);
  };
  const ask = () => {
    if (asked) return;
    asked = true;
    requestAnimationFrame(tone);
  };
  if (bands) siteHeader.classList.add("can-tone");
  let rested = 0;
  const changed = () => {
    stale = true;
    ask();
  };
  addEventListener("scroll", () => {
    scrolled = performance.now();
    ask();
    clearTimeout(rested);
    rested = setTimeout(changed, 200);  // (what a scroll brought in, a figure risen: listed once it rests)
  }, { passive: true, signal });
  addEventListener("resize", changed, { signal });
  const remade = new MutationObserver(changed);
  remade.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["open", "hidden"] });
  document.addEventListener("load", ask, { capture: true, signal });  // a picture loaded
  document.addEventListener("loadeddata", ask, { capture: true, signal });
  document.addEventListener("play", ask, { capture: true, signal });
  document.addEventListener("visibilitychange", ask, { signal });
  if (document.fonts) {
    document.fonts.ready.then(ask);
    document.fonts.addEventListener("loadingdone", () => {  // (big words' letters measured again)
      letterSets = new WeakMap();
      ask();
    }, { signal });
  }
  signal.addEventListener("abort", () => {
    redrawn.disconnect();
    remade.disconnect();
    clearTimeout(rested);
    clearTimeout(again);
  });
  tone();
  return {
    ask,
    /** The page's big words have been found (words.js): read what is under the header with them. */
    found(list) {
      bigTexts = list;
      letterSets = new WeakMap();
      stale = true;
      ask();
    },
  };
}
