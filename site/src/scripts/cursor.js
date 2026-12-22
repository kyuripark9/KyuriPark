// The site's pointer: the site's own marks in the logo's dots (+ at rest, a square's corners round a
// dot over a link, a work's own mark over a link to it, the corners round what a press does, an I
// over words, x over the lightbox's paper), drawn by tools/cursor/make.py into assets/cursors/ with
// their rules in cursor.css; on with a mouse (html.site-cursor), the system's pointer on touch.
//
// Black over what is light and white over what is dark, pixel by pixel (the user's ask of
// 2026-12-22: "흰색 배경엔 검게 검은 배경엔 희게 픽셀단위도 촘촘하게 반응하도록"). Until then it was the
// system's cursor, its drawing changed by what this script worked out to lie under each dot; a
// drawing changed so comes late, and a dot is no pixel. Now it is an element of the page (.pointer,
// pointer.css): the browser hands it the picture it has just drawn behind it, turned to black or
// white and over (backdrop-filter), and the mark is cut out of that (mask). Nothing is worked out
// here, over a film or while the page scrolls neither.
//
// So this only puts it where the pointer is and gives it the mark of what it is over, which the
// rules say (--mark: its name and the point it points with):
//   html.cursor-drawn  it is there, and the system's is not shown
//   .cursor-text       on the element whose words the pointer is on, over a letter's own box only
//                      (as the browser's own I-beam), not in a link
// Without backdrop-filter, the system's cursor in ink, by the same rules.
import { arrived } from "./transitions";

const LINKS = "a[href], button, [role='button'], summary, label, select, input, textarea, .day-line, "
  + ".ring-object, .chapter-open, .play-pick, .qa-q, .film-play, .sound-toggle";

const start = () => {
  const root = document.documentElement;
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const drawn = ["backdrop-filter", "-webkit-backdrop-filter"].some((p) => CSS.supports(p, "invert(1)"));

  // beside <body>, not in it: the router takes the body away with each page
  const pointer = document.createElement("div");
  pointer.className = "pointer";
  pointer.setAttribute("aria-hidden", "true");
  pointer.hidden = true;
  if (drawn) root.append(pointer);

  // The marks' drawings, held once fetched. (@2x for every screen: it is only cut along.)
  const marks = new Map();
  const markOf = (name) => {
    let img = marks.get(name);
    if (!img) {
      img = new Image();
      img.fetchPriority = "low";
      img.src = `/cursors/${name}-light@2x.png`;
      img.onload = () => ask();
      marks.set(name, img);
    }
    return img;
  };

  // the words under a point, if any: their element
  const range = document.createRange();
  const wordsAt = (x, y, top) => {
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

  let x = -1, y = -1, queued = false, words = null, hot = [15, 15], shown = "";
  const place = () => {
    const d = devicePixelRatio || 1; // on whole pixels, so its dots stay sharp
    const at = (v) => Math.round(v * d) / d;
    pointer.style.transform = `translate(${at(x - hot[0])}px, ${at(y - hot[1])}px)`;
  };
  const show = (there) => {
    if (pointer.hidden === !there) return;
    pointer.hidden = !there;
    root.classList.toggle("cursor-drawn", there);
  };
  /** What the pointer is over: its mark. */
  const read = () => {
    queued = false;
    if (x < 0) return;
    const hit = document.elementFromPoint(x, y);
    const w = wordsAt(x, y, hit);
    if (w !== words) {
      words?.classList.remove("cursor-text");
      w?.classList.add("cursor-text");
      words = w;
    }
    if (!drawn) return;
    // (a page within the page has its own pointer, and tells nothing of where it is)
    // (nor does this show over a film that fills the screen: the system's pointer does)
    const full = document.fullscreenElement || document.webkitFullscreenElement;
    if (!hit || full || hit.tagName === "IFRAME") return show(false);
    const [name, hx, hy] = getComputedStyle(hit).getPropertyValue("--mark").trim().split(" ");
    if (name && name !== shown) {
      const img = markOf(name);
      if (img.complete && img.naturalWidth) {
        shown = name;
        hot = [+hx, +hy];
        pointer.style.setProperty("--cut", `url("${img.src}")`);
        pointer.style.width = `${img.naturalWidth / 2}px`;
        pointer.style.height = `${img.naturalHeight / 2}px`;
      }
    }
    if (!shown) return;
    place();
    show(true);
  };
  const ask = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(read);
  };

  const follow = (e) => {
    if (e.pointerType !== "mouse") return show(false);
    x = e.clientX;
    y = e.clientY;
    if (!pointer.hidden) place(); // at once: what it is over can wait for the frame
    ask();
  };
  for (const type of ["pointermove", "pointerover", "pointerdown"]) {
    addEventListener(type, follow, { passive: true, capture: true });
  }
  // A press that slips a little on a link or a picture is a click, not the start of dragging it away:
  // while something is dragged the browser tells nothing of where the pointer is, and shows its own.
  if (drawn) {
    document.addEventListener("dragstart", (e) => {
      if (e.target instanceof Element && e.target.closest("a, img, video")) e.preventDefault();
    });
  }
  addEventListener("scroll", ask, { passive: true });
  for (const type of ["fullscreenchange", "webkitfullscreenchange"]) document.addEventListener(type, ask);
  addEventListener("click", ask, true); // a click can change what is under it
  const gone = () => {
    x = -1;
    show(false);
  };
  // As one page becomes the next, Chrome says the pointer has left though it has not moved: whether it
  // has is asked once the page has arrived.
  root.addEventListener("pointerleave", () => {
    if (!root.dataset.nav) return gone();
    arrived().then(() => requestAnimationFrame(() => (root.matches(":hover") ? ask() : gone())));
  });
  addEventListener("blur", () => document.activeElement?.tagName === "IFRAME" && gone());

  // The marks this page can show, fetched ahead: some 2 KB each.
  const prepare = () => {
    if (!drawn) return;
    const names = new Set(["default", "link", "text"]);
    for (const el of document.querySelectorAll("a[href], button, input, label, summary")) {
      names.add(getComputedStyle(el).getPropertyValue("--mark").trim().split(" ")[0]);
    }
    names.delete("");
    names.forEach(markOf);
  };

  // The router writes the arriving page's own classes on <html>: say these again.
  const on = () => {
    root.classList.add("site-cursor");
    root.classList.toggle("cursor-drawn", drawn && !pointer.hidden);
  };
  on();
  document.addEventListener("astro:after-swap", () => {
    on();
    words = null;
    arrived().then(ask); // (until then every point is on <html>)
    prepare();
  });
  prepare();
};
start();
