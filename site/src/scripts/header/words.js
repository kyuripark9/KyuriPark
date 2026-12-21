// Words sliding under the clear header fade out as they reach it, so they never run into its own.
// Big words (a project's title) are not faded: the header answers them instead (tone.js), so this
// hands them over as it finds them.
import { BIG_TEXT } from "./tone.js";

// The page's words fade out as they go under the header (since 2026-12-13, the user's ask, with
// a screenshot of TypeLab's cell names, 01 START, 02 GRID and 03 POINTS, running under WORK,
// ARCHIVE and RESUME in the clear header: "글자들이 겹치는 경우는 어떻게하지", and, of the way
// put to them, words only, pictures running on under it as they are: "그렇게 해줘"). Each box
// holding words (the nearest one round each run of text that isn't inline, and holds no
// picture, video, canvas or frame) is masked (style.css's .under-header) from FADE_ABOVE px
// over the header's foot, gone above it, to FADE_BELOW px under it, whole below it: the words
// are gone before they reach the header's own, which end some 15px over its foot. Only the
// boxes near the header are masked, watched as they come within NEAR px of the fade
// (IntersectionObserver); not in a layer over the page (the lightbox, the films) or one held
// in the window (position: fixed). Looked for again as the page changes (an Archive story
// opening, About's steps coming). A box with big words in it (BIG_TEXT px and up) isn't
// masked: the header's words split black and white over their letters instead (above).
const FADE_ABOVE = 10;
const FADE_BELOW = 14;
const NEAR = 120;

/**
 * @param {HTMLElement} siteHeader
 * @param {(list: { el: Element, em: number }[]) => void} onBig given the big words, each time they are found
 * @param {AbortSignal} signal
 */
export function wordsUnder(siteHeader, onBig, signal) {
  const NOT = ".site-header, .lightbox, .opening, .about-film";
  const MEDIA = "img, video, canvas, iframe";
  let texts = [];
  const active = new Set();
  const clear = (el) => {
    el.classList.remove("under-header");
    el.style.removeProperty("--fade-from");
    el.style.removeProperty("--fade-to");
  };
  let asked = false;
  const fade = () => {
    asked = false;
    if (signal.aborted) return;
    const foot = siteHeader.getBoundingClientRect().bottom;
    active.forEach((el) => {
      const r = el.getBoundingClientRect();
      const from = foot - FADE_ABOVE - r.top;  // gone above this, in its own pixels
      if (from + FADE_ABOVE + FADE_BELOW <= 0 || r.bottom <= 0) {
        clear(el);
        return;
      }
      el.style.setProperty("--fade-from", `${from.toFixed(1)}px`);
      el.style.setProperty("--fade-to", `${(from + FADE_ABOVE + FADE_BELOW).toFixed(1)}px`);
      el.classList.add("under-header");
    });
  };
  const ask = () => {
    if (asked) return;
    asked = true;
    requestAnimationFrame(fade);
  };
  let io = null;
  const watch = () => {
    if (io) io.disconnect();
    const keep = new Set(texts);
    active.forEach((el) => {
      if (keep.has(el)) return;
      active.delete(el);
      clear(el);
    });
    const reach = Math.ceil(siteHeader.getBoundingClientRect().bottom + FADE_BELOW + NEAR);
    io = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) active.add(target);
        else if (active.delete(target)) clear(target);
      });
      ask();
    }, { rootMargin: `0px 0px ${-Math.max(0, innerHeight - reach)}px 0px` });
    texts.forEach((el) => io.observe(el));
  };
  const find = () => {
    if (signal.aborted) return;
    const styles = new Map();
    const style = (el) => {
      if (!styles.has(el)) styles.set(el, getComputedStyle(el));
      return styles.get(el);
    };
    const held = new Map();  // in a box held in the window
    const isHeld = (el) => {
      if (!el || el === document.body) return false;
      if (!held.has(el)) held.set(el, style(el).position === "fixed" || isHeld(el.parentElement));
      return held.get(el);
    };
    const found = new Set();
    const big = new Map();  // (a box with big words in it, and their size: not faded)
    document.querySelectorAll("main, .site-footer").forEach((root) => {
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => (/\S/.test(n.data) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
      });
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        let el = n.parentElement;
        while (el && el !== root && ["inline", "contents"].includes(style(el).display)) el = el.parentElement;
        if (!el || el.closest(NOT) || el.querySelector(MEDIA)) continue;
        if (style(el).display === "none" || isHeld(el)) continue;
        if (style(el).maskImage !== "none" && !el.classList.contains("under-header")) continue;  // (its own)
        const em = parseFloat(style(n.parentElement).fontSize) || 0;
        if (em >= BIG_TEXT) big.set(el, Math.max(em, big.get(el) || 0));
        else found.add(el);
      }
    });
    texts = [...found].filter((el) => !big.has(el));
    watch();
    onBig([...big].map(([el, em]) => ({ el, em })));
  };
  let again = 0;
  const findAgain = () => {
    clearTimeout(again);
    again = setTimeout(find, 250);
  };
  const roots = document.querySelectorAll("main, .site-footer");
  const changed = new MutationObserver(findAgain);
  roots.forEach((root) => changed.observe(root, { childList: true, subtree: true }));
  addEventListener("scroll", ask, { passive: true, signal });
  addEventListener("resize", findAgain, { signal });
  signal.addEventListener("abort", () => {
    io?.disconnect();
    changed.disconnect();
    clearTimeout(again);
  });
  find();
}
