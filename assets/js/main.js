// Enhancements on top of pages that already work without JavaScript:
// Work's sentence's size, Work's views, filter, and card videos, the lightbox, and project-page
// motion (image fade-up, count-up numbers, looping videos). (Display type broke into dots under
// the pointer from 2026-11-07 to 2026-11-11; see the README.) The track (Home's, or Work's
// slider) is in track.js.
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fineHover = window.matchMedia("(hover: hover) and (pointer: fine)");

  // Work's sentence fills its width in two lines from 768px (since 2026-11-15; style.css sizes
  // it, see Work): the size is the width over --statement-ems, the longer of its two lines in
  // ems. Measured here once the fonts are in, from a copy set on one line: of every place the
  // sentence could break, the one that makes its two lines most alike, 0.5% over so the longer
  // can't spill. The ems don't change with the window, so this runs once. .is-even when the two
  // are within 2% of each other: the last line fills too; .is-ragged when the first is the
  // shorter: it isn't justified.
  const statement = document.querySelector(".work-statement");
  if (statement) document.fonts.ready.then(() => {
    const copy = statement.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    copy.style.cssText = "position: absolute; visibility: hidden; white-space: nowrap; width: max-content";
    statement.after(copy);
    const size = parseFloat(getComputedStyle(copy).fontSize);
    const words = [];  // each word's [left, right], in px
    const lines = [];  // with a <br> in the sentence (site.json's "\n"), each given line's [left, right]
    const walker = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
    let top = -Infinity;
    for (let node; (node = walker.nextNode());) {
      for (const word of node.data.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        const box = range.getBoundingClientRect();
        words.push([box.left, box.right]);
        if (box.top - top > size / 2) {
          lines.push([box.left, box.right]);
          top = box.top;
        } else {
          lines[lines.length - 1][1] = box.right;
        }
      }
    }
    copy.remove();
    if (words.length < 2) return;
    const start = words[0][0];
    const end = words[words.length - 1][1];
    let longer = Infinity;
    let shorter = 0;
    let first = 0;  // the first line's length at that split
    if (lines.length > 1) {  // the sentence's own lines
      const lengths = lines.map(([left, right]) => right - left);
      [longer, shorter, first] = [Math.max(...lengths), Math.min(...lengths), lengths[0]];
    } else {
      for (let i = 1; i < words.length; i++) {
        const a = words[i - 1][1] - start;
        const b = end - words[i][0];
        if (Math.max(a, b) < longer) [longer, shorter, first] = [Math.max(a, b), Math.min(a, b), a];
      }
    }
    statement.style.setProperty("--statement-ems", (longer / size * 1.005).toFixed(3));
    const even = shorter / longer > 0.98;
    statement.classList.toggle("is-even", even);
    // A first line that comes out the shorter (Archive's, since 2026-11-22) would spread into wide
    // gaps, justified: it stays flush left, ragged, and the second line fills the width.
    statement.classList.toggle("is-ragged", !even && first < longer);
  });

  // Work: two views of the same items, GRID and SLIDER (WORK_VIEWS in build.py, since
  // 2026-11-10), or RING and GRID (WORK_RING, since 2026-11-12), one at a time: the one showing
  // fades out, and the other fades in. The pick is remembered in this browser, so Back from a
  // project page, or a later visit, opens the same view (work.html's script applies it before
  // the page shows). The slider is the track, which track.js sizes once it shows; the ring,
  // ring.js's.
  const viewButtons = [...document.querySelectorAll(".work-views [data-view]")];
  if (viewButtons.length) {
    const FADE_OUT = 150;  // ms, as the filters'
    const FADE_IN = 250;   // ms
    const KEY = "work-view";  // localStorage
    const html = document.documentElement;
    const panes = { grid: document.getElementById("work-panel"),
                    slider: document.querySelector(".page-work .track"),
                    ring: document.querySelector(".page-work .ring") };
    const others = ["slider", "ring"];  // a class on <html> for each: view-slider, view-ring
    let shown = others.find((name) => html.classList.contains(`view-${name}`)) || "grid";
    let wanted = shown;
    let fade = null;

    const mark = (name) => viewButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.view === name));
    });
    const show = (name) => {
      shown = name;
      others.forEach((other) => html.classList.toggle(`view-${other}`, name === other));
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    // Picking again while one fades out changes what comes on; picking the one showing then
    // keeps it.
    const pick = (name) => {
      if (name === wanted) return;
      wanted = name;
      mark(name);
      try {
        localStorage.setItem(KEY, name);
      } catch (e) {
        // Storage blocked: the pick holds until the page is left.
      }
      fade?.cancel();
      fade = null;
      if (reduceMotion.matches || name === shown) {
        show(name);
        return;
      }
      fade = panes[shown].animate({ opacity: [1, 0] },
        { duration: FADE_OUT, easing: "ease-in", fill: "forwards" });
      fade.onfinish = () => {
        fade.cancel();
        show(wanted);
        fade = panes[wanted].animate({ opacity: [0, 1] }, { duration: FADE_IN, easing: "ease-out" });
      };
    };
    viewButtons.forEach((button) => button.addEventListener("click", () => pick(button.dataset.view)));
    mark(shown);
  }

  // Work: All or one category at a time, on one grid. The tiles fade out, the filter's tiles
  // come on, and they fade in. The address says which (#all, #digital, ...),
  // so a link opens that filter, Back and Forward step through the ones picked, and Back from
  // a project page returns to the same one.
  const workTabs = [...document.querySelectorAll(".work-tab[data-filter]")];
  if (workTabs.length) {
    const FADE_OUT = 150;  // ms
    const FADE_IN = 250;   // ms
    const panel = document.getElementById("work-panel");
    const tiles = [...panel.querySelectorAll(".work-grid > li")];
    const empty = panel.querySelector(".work-empty");
    const filters = workTabs.map((tab) => tab.dataset.filter);
    let shown;           // the filter on screen
    let wanted;          // the filter picked last (it's on screen once a fade-out ends)
    let fade = null;     // the fade under way
    let fadingOut = false;

    const show = (name) => {
      shown = name;
      let n = 0;
      tiles.forEach((tile) => {
        tile.hidden = name !== "all" && !tile.dataset.categories.split(" ").includes(name);
        if (!tile.hidden) n++;
      });
      empty.hidden = n > 0;
    };
    // The filter picked is in the text color (style.css, aria-pressed).
    const mark = (name) => {
      wanted = name;
      workTabs.forEach((tab) => {
        tab.setAttribute("aria-pressed", String(tab.dataset.filter === name));
      });
    };

    // Picking again while the tiles fade out changes what comes on; while they fade in,
    // they fade out from there.
    const pick = (name) => {
      mark(name);
      if (reduceMotion.matches) {
        fade?.cancel();
        fadingOut = false;
        show(name);
        return;
      }
      if (fadingOut || name === shown) return;
      const from = Number(getComputedStyle(panel).opacity);
      fade?.cancel();
      fadingOut = true;
      fade = panel.animate({ opacity: [from, 0] },
        { duration: FADE_OUT * from, easing: "ease-in", fill: "forwards" });
      fade.onfinish = () => {
        fadingOut = false;
        show(wanted);
        fade.cancel();
        fade = panel.animate({ opacity: [0, 1] }, { duration: FADE_IN, easing: "ease-out" });
      };
    };

    // Filters that were merged into another: an old link to one opens the one it's part of now,
    // and the address is set to say so.
    const MERGED = { visual: "brand" };
    // The filter the address names. No hash or an unknown one means All, and the address is
    // set to say so. A hash for a spot on the page (the skip link's #main) isn't a
    // filter at all: null, and the grid stays as it is.
    const addressFilter = () => {
      const hash = location.hash.slice(1);
      if (filters.includes(hash)) return hash;
      if (filters.includes(MERGED[hash])) {
        history.replaceState(history.state, "", `#${MERGED[hash]}`);
        return MERGED[hash];
      }
      if (document.getElementById(hash)) return null;
      history.replaceState(history.state, "", "#all");
      return "all";
    };
    // A filter only changes the address; that's what switches the grid, so each pick is a step
    // for Back and Forward.
    window.addEventListener("hashchange", () => {
      const name = addressFilter();
      if (name) pick(name);
    });
    workTabs.forEach((tab) => tab.addEventListener("click", () => {
      location.hash = tab.dataset.filter;
    }));

    const start = addressFilter() || "all";
    mark(start);
    show(start);
  }

  // Work tiles: hovering (or focusing) one plays its cover's video, if it has one.
  document.querySelectorAll(".work-media[data-video]").forEach((media) => {
    const card = media.closest(".work-card");
    let video;
    const play = () => {
      if (!fineHover.matches || reduceMotion.matches) return;
      if (!video) {
        video = document.createElement("video");
        video.src = media.dataset.video;
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.setAttribute("muted", "");
        media.appendChild(video);
      }
      media.classList.add("is-playing");
      video.play().catch(() => {});
    };
    const stop = () => {
      if (!video) return;
      media.classList.remove("is-playing");
      video.pause();
    };
    card.addEventListener("mouseenter", play);
    card.addEventListener("mouseleave", stop);
    card.addEventListener("focus", play);
    card.addEventListener("blur", stop);
  });

  // Lightbox: a Work tile with no page of its own, or an Archive image, opens its item's images
  // (copied from the item's <template>, or else the tile's own image at full size) with the
  // item's [data-lightbox-name] and [data-lightbox-meta] text under them. Esc, Close, or a click
  // outside the images and caption closes it, and focus goes back to that tile. Left/right arrow
  // keys and buttons step through the items on screen, looping at the ends. An Archive cell
  // whose images take turns (data-frame, "cycle" in archive.json) is one stop per image, each
  // with its own caption, and opens on the one showing. A deck's slides (build.py's
  // chapters_block) are items too, each in its own <li>, the arrows stepping through its
  // chapter only. The items are found at the click (since 2026-11-29), so ones a page puts in
  // later open too: a locked project's, once its password opens it.
  const lightbox = document.getElementById("lightbox");
  if (lightbox) {
    document.body.append(lightbox);  // out of <main>, so the rest of the page can go inert
    const stage = lightbox.querySelector(".lightbox-stage");
    const images = lightbox.querySelector(".lightbox-images");
    const name = lightbox.querySelector(".lightbox-name");
    const meta = lightbox.querySelector(".lightbox-meta");
    const story = lightbox.querySelector(".lightbox-story");
    const closeButton = lightbox.querySelector(".lightbox-close");
    // A stop per item, or per image of a cell whose images take turns: { thumb, frame }.
    const stopsOf = (list) => list.flatMap((thumb) => {
      const frames = [...thumb.closest("li").querySelectorAll(".archive-media > [data-frame]")];
      return frames.length ? frames.map((img) => ({ thumb, frame: img.dataset.frame }))
                           : [{ thumb, frame: null }];
    });
    let entries = [];  // the ones on screen when the lightbox opened
    let current = -1;  // the stop shown, or -1 when closed
    let hiding;

    // Several images can run taller than the screen; then the stage takes a Tab stop
    // so the keyboard can scroll it.
    const fit = () => {
      stage.tabIndex = stage.scrollHeight > stage.clientHeight ? 0 : -1;
    };
    const show = (index) => {
      current = (index + entries.length) % entries.length;
      const { thumb, frame } = entries[current];
      const item = thumb.closest("li");
      const template = item.querySelector("template");
      const pick = frame === null ? "" : `[data-frame="${frame}"]`;
      if (template) {
        images.replaceChildren(template.content.cloneNode(true));
        // An Archive image's loop ("motion"), large: playing, or with reduced motion its
        // controls, waiting for a click.
        images.querySelectorAll("video").forEach((video) => {
          if (reduceMotion.matches) video.controls = true;
          else video.play().catch(() => {});
        });
      } else {
        const original = item.querySelector(frame === null ? "img"
                                                            : `.archive-media > img${pick}`);
        const image = original.cloneNode();
        ["srcset", "sizes", "loading", "style", "data-frame"]
          .forEach((attr) => image.removeAttribute(attr));
        // A cell showing a closer framing of its image (Archive's "cell", since 2026-12-01): the
        // lightbox shows the whole.
        if (original.dataset.full) {
          image.src = original.dataset.full;
          image.width = Number(original.dataset.fullWidth);
          image.height = Number(original.dataset.fullHeight);
          ["data-full", "data-full-width", "data-full-height"]
            .forEach((attr) => image.removeAttribute(attr));
        }
        image.classList.remove("is-opening");
        images.replaceChildren(image);
        // A locked page's image not open yet (lock.js): shown again once it is.
        if (!original.hasAttribute("src")) {
          const shown = current;
          original.addEventListener("load", () => {
            if (current === shown) show(shown);
          }, { once: true });
        }
      }
      const text = frame === null ? item : item.querySelector(`.archive-text${pick}`);
      const nameSource = text.querySelector("[data-lightbox-name]");
      name.innerHTML = nameSource.innerHTML;
      // A name only for screen readers stays that way, and takes no room in the caption.
      name.classList.toggle("visually-hidden", nameSource.classList.contains("visually-hidden"));
      meta.innerHTML = text.querySelector("[data-lightbox-meta]").innerHTML;
      // An Archive image's few lines about it ("story" in archive.json), under the caption.
      const storySource = text.querySelector("[data-lightbox-story]");
      story.innerHTML = storySource ? storySource.innerHTML : "";
      lightbox.classList.toggle("has-story", Boolean(storySource));
      // A link from text only the lightbox shows (the "link" of an image on Archive's map) was
      // kept out of the page's Tab order; here it's in sight, so it takes a stop.
      for (const a of lightbox.querySelectorAll(".lightbox-caption [tabindex]")) {
        a.removeAttribute("tabindex");
      }
      stage.scrollTop = 0;
      fit();
      // A deck's strip follows, its slide at the left, so the ones near it open (lock.js) and
      // closing finds it there.
      const strip = item.closest(".chapter-track");
      if (strip) moveTo(strip, [...strip.children].indexOf(item), true);
    };
    const setPageInert = (inert) => {
      for (const el of document.body.children) if (el !== lightbox) el.inert = inert;
      document.documentElement.classList.toggle("lightbox-open", inert);
    };
    const open = (index) => {
      clearTimeout(hiding);
      setPageInert(true);
      lightbox.hidden = false;
      show(index);
      void lightbox.offsetWidth;  // apply the starting opacity first, so the fade runs
      lightbox.classList.add("is-open");
      closeButton.focus();
    };
    const close = () => {
      if (current < 0) return;
      lightbox.classList.remove("is-open");
      setPageInert(false);
      entries[current].thumb.focus();
      current = -1;
      hiding = setTimeout(() => {
        lightbox.hidden = true;
        images.replaceChildren();
      }, reduceMotion.matches ? 0 : 200);
    };

    document.addEventListener("click", (e) => {
      const thumb = e.target instanceof Element && e.target.closest("[data-item]");
      if (!thumb || lightbox.contains(thumb)) return;
      // Archive's tiles are links to the image: with a modifier key they open it as usual.
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      // On screen: not under a filter that's off, nor in the view that's not showing (Work's
      // grid and slider each have a button per item with no page).
      // A deck's slide steps through its own chapter only.
      const scope = thumb.closest(".chapter") || document;
      entries = stopsOf([...scope.querySelectorAll("[data-item]")]  // one per item, in order
        .filter((other) => other.getClientRects().length > 0));
      // A cell whose images take turns opens on the one showing (the cell's own, when still).
      const showing = [...thumb.querySelectorAll(".archive-media > [data-frame]")]
        .find((img) => getComputedStyle(img).opacity !== "0");
      const frame = showing ? showing.dataset.frame : null;
      open(Math.max(0, entries.findIndex((e) => e.thumb === thumb
                                              && (e.frame === null || e.frame === frame))));
    });
    lightbox.addEventListener("click", (e) => {
      const arrow = e.target.closest(".lightbox-arrow");
      if (arrow) show(current + Number(arrow.dataset.step));
      else if (e.target === closeButton || !e.target.closest("img, video, .lightbox-caption, .lightbox-story")) close();
    });
    document.addEventListener("keydown", (e) => {
      if (current < 0) return;
      if (e.key === "Escape") {
        close();
      } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight")
                 && !(e.altKey || e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        show(current + (e.key === "ArrowLeft" ? -1 : 1));
      } else if (e.key === "Tab") {
        // Keep focus inside: past the last stop back to the first, and the other way.
        const stops = [...lightbox.querySelectorAll("button, a[href], [tabindex='0']")];
        const i = stops.indexOf(document.activeElement);
        if (e.shiftKey ? i <= 0 : i === stops.length - 1) {
          e.preventDefault();
          stops[e.shiftKey ? stops.length - 1 : 0].focus();
        }
      }
    });
    images.addEventListener("load", fit, true);  // sizes are final once each image is in
    window.addEventListener("resize", () => {
      if (current >= 0) fit();
    });
  }

  // A deck's chapters (build.py's chapters_block; on a locked page they come in once it's
  // open, so this listens on the document, and lock.js says when with "lock:opened"): each a
  // strip of slides, two and a half across (since 2026-11-30). Its arrows move it on or back by
  // as many slides as show whole; a tick in its bar brings that slide to the left; it also
  // scrolls or swipes sideways, snapping to a slide's edge. The left and right keys go from one
  // slide to the next (each a button, opening it in the lightbox), the strip following.
  // Wherever it comes to rest, the bar's count ("1–2 / 17"), its dark ticks, and which arrow
  // is off (none back at the start, none on at the end) follow.
  const chapterOf = (el) => el instanceof Element && el.closest(".chapter");
  const slideWidth = (track) => track.firstElementChild.getBoundingClientRect().width;
  const firstShown = (track) => Math.round(track.scrollLeft / slideWidth(track));
  const wholeShown = (track) =>
    Math.max(1, Math.floor((track.clientWidth + 1) / slideWidth(track)));
  const moveTo = (track, i, now = reduceMotion.matches) => {
    track.scrollTo({ left: Math.max(0, i) * slideWidth(track), behavior: now ? "instant" : "smooth" });
  };
  const follow = (chapter) => {
    const track = chapter.querySelector(".chapter-track");
    const first = firstShown(track);
    const last = Math.min(track.children.length, first + wholeShown(track));
    chapter.querySelector("[data-at]").textContent =
      last - first > 1 ? `${first + 1}–${last}` : `${first + 1}`;
    chapter.querySelectorAll(".chapter-tick").forEach((tick, j) => {
      tick.classList.toggle("is-shown", j >= first && j < last);
    });
    const [back, on] = chapter.querySelectorAll(".chapter-arrow");
    back.disabled = track.scrollLeft < 1;
    on.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 1;
  };
  const followAll = () => document.querySelectorAll(".chapter").forEach(follow);
  document.addEventListener("click", (e) => {
    const chapter = chapterOf(e.target);
    if (!chapter) return;
    const track = chapter.querySelector(".chapter-track");
    const arrow = e.target.closest(".chapter-arrow");
    const tick = e.target.closest(".chapter-tick");
    if (arrow) moveTo(track, firstShown(track) + Number(arrow.dataset.step) * wholeShown(track));
    else if (tick) moveTo(track, [...tick.parentElement.children].indexOf(tick));
  });
  document.addEventListener("keydown", (e) => {
    const slide = e.target instanceof Element && e.target.closest(".chapter-open");
    if (!slide || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const item = slide.parentElement;
    const to = e.key === "ArrowLeft" ? item.previousElementSibling : item.nextElementSibling;
    if (!to) return;
    e.preventDefault();
    to.querySelector(".chapter-open").focus();  // the strip scrolls to it
  });
  document.addEventListener("scroll", (e) => {
    if (e.target instanceof Element && e.target.matches(".chapter-track")) {
      follow(chapterOf(e.target));
    }
  }, true);  // scroll doesn't bubble
  window.addEventListener("resize", followAll);
  document.addEventListener("lock:opened", followAll);
  followAll();

  // Videos marked "autoplay" (TypeLab's page video since 2026-11-29) play muted, with their
  // controls, as they come on screen, from the end back to the start again (since 2026-11-30),
  // and pause when scrolled away (going on when they come back, unless paused by hand). Until
  // then they show their own first frame; with reduced motion, or where the browser won't play
  // them by itself, their poster instead, for a click.
  // (Here, before the motion below that reduced motion skips, so that its poster comes back.)
  document.querySelectorAll("video[data-autoplay]").forEach((video) => {
    const still = () => { if (video.dataset.still) video.poster = video.dataset.still; };
    if (reduceMotion.matches || !("IntersectionObserver" in window)) { still(); return; }
    video.muted = true;
    let resume = true;
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        if (resume) video.play().catch((e) => { if (e.name === "NotAllowedError") still(); });
      } else if (video.played.length) {
        resume = !video.paused;
        video.pause();
      }
    }, { threshold: 0.25 }).observe(video);
  });

  if (reduceMotion.matches || !("IntersectionObserver" in window)) return;

  // Project pages (a row's image too, since 2026-11-26), and Archive's images (since 2026-11-24, its sequence's stations or its map's
  // images): images below the fold fade up as they come on screen. On About (since 2026-11-26,
  // the user's go-ahead: nothing happened as the page scrolled) the globe key's parts and the
  // Q&A's questions too, the ones that come on screen together one after another, 90 ms apart.
  const STAGGER = ".globe-key-part, .qa-item";
  const revealer = new IntersectionObserver((entries) => {
    let n = 0;
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      if (target.matches(STAGGER)) target.style.setProperty("--reveal-delay", `${90 * n++}ms`);
      target.classList.add("is-visible");
      revealer.unobserve(target);
    });
  }, { rootMargin: "0px 0px -10% 0px" });
  document.querySelectorAll(`.project-blocks .media, .row-media, .seq-figure, .map-fig, ${STAGGER}`).forEach((figure) => {
    if (figure.getBoundingClientRect().top < window.innerHeight) return;  // already on screen
    // a project page's sheet itself stays opaque as it comes over the one under it
    if (figure.matches(".is-sheets > .project-blocks > *")) return;
    figure.classList.add("reveal");
    revealer.observe(figure);
  });

  // Impact numbers count up once, when they come on screen.
  const formatCount = (el, value) => {
    const digits = Number(el.dataset.decimals);
    return el.dataset.prefix
      + value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })
      + el.dataset.suffix;
  };
  const counter = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      counter.unobserve(target);
      const end = Number(target.dataset.value);
      const t0 = performance.now();
      const step = (now) => {
        const t = Math.min((now - t0) / 1200, 1);
        target.textContent = formatCount(target, end * (1 - (1 - t) ** 3));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.5 });
  document.querySelectorAll(".impact-count").forEach((el) => {
    el.textContent = formatCount(el, 0);
    counter.observe(el);
  });

  // Videos marked "loop" play muted while on screen.
  // With reduced motion they keep their controls and wait for a click.
  const looper = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) target.play().catch(() => {});
      else target.pause();
    });
  }, { threshold: 0.25 });
  document.querySelectorAll("video[data-loop]").forEach((video) => {
    video.controls = false;
    looper.observe(video);
  });
  // Work tiles' detail loops (build.py's tile_motion) too, but never with reduced motion:
  // style.css then hides them, and the still detail under each shows.
  if (!reduceMotion.matches) {
    document.querySelectorAll(".tile-motion").forEach((video) => looper.observe(video));
  }

  // Archive's sheets (since 2026-11-23; style.css's Archive as a binder), and About's parts
  // (since 2026-11-26, ABOUT_SHEETS): each stays as the page scrolls on, so the next is laid
  // over it. A sheet shorter than the window under the header stops under the header; a taller
  // one stops once its foot reaches the window's foot, so all of it has been seen before the
  // next covers it. Set again when the window or a sheet changes size.
  // A project page's parts too, when its "sheets" is on (since 2026-12-11, TypeLab's); its
  // tracing paper (.cover-layer) stops with its foot on the window's foot always; since
  // 2026-12-12 (style.css's .cover-paper) it is only as tall as its title's bar and its words,
  // so it stops over the hero's lower part, the hero held under the header. The hero is a bar's
  // height shorter than the window (--cover-bar-h), the bar in view under it on the first screen.
  // Where the hero shows the iMac and the phone side by side, the paper stops on the iMac's
  // screen's foot (SCREEN_FOOT of its loop down; the user, of the paper stopped where its words
  // ran out, over the screen's foot on some windows, under it on others: "안 이뻐"): as tall as
  // the room under that line (--cover-room), its words at its head, or, where they need more,
  // as tall as they are, over the line (since 2026-12-12, from the user's Figma frame of it at
  // 1440x900, the space under the title kept; until then given up first, --cover-squeeze).
  const SCREEN_FOOT = 0.665;
  const screenFoot = (cover, top) => {  // px from the window's top, the hero held at top
    const media = cover.querySelector(".cover-media");
    const loops = [...cover.querySelectorAll(".stage-loop")].filter((v) => v.offsetParent !== null);
    if (!media || loops.length < 2 || !media.offsetHeight) return null;  // (a phone alone: none)
    const box = media.getBoundingClientRect();
    const scale = box.height / media.offsetHeight || 1;  // (settling in, it is drawn larger)
    const tall = loops.map((v) => v.getBoundingClientRect()).reduce((a, b) => (b.height > a.height ? b : a));
    const up = (box.bottom - (tall.top + SCREEN_FOOT * tall.height)) / scale;
    return top + media.offsetTop + media.offsetHeight - up;
  };
  const sheets = [...document.querySelectorAll(
    ".sheet, .about-sheets > :is(.wrap, .scales, .about-list), "
    + ".is-sheets > :is(.cover, .cover-layer), .is-sheets > .project-blocks > *")];
  if (sheets.length) {
    const header = document.querySelector(".site-header");
    const place = () => {
      const under = header ? header.getBoundingClientRect().height : 0;
      document.querySelectorAll(".is-sheets > .cover").forEach((cover) => {
        const root = cover.parentElement;
        const bar = root.querySelector(".cover-layer .cover-bar");
        const paper = root.querySelector(".cover-paper");
        if (bar) root.style.setProperty("--cover-bar-h", `${bar.offsetHeight}px`);
        root.style.removeProperty("--cover-room");
        const foot = paper && screenFoot(cover, Math.min(under, innerHeight - cover.offsetHeight));
        if (!foot) return;
        root.style.setProperty("--cover-room", `${Math.round(innerHeight - foot)}px`);
      });
      sheets.forEach((sheet) => {
        const top = sheet.matches(".cover-layer") ? innerHeight - sheet.offsetHeight
          : Math.min(under, innerHeight - sheet.offsetHeight);
        sheet.style.setProperty("--sheet-top", `${top}px`);
      });
    };
    place();
    addEventListener("resize", place);
    document.querySelectorAll(".is-sheets > .cover .cover-media")
      .forEach((media) => media.addEventListener("animationend", place));
    if ("ResizeObserver" in window) {
      const watch = new ResizeObserver(place);
      sheets.forEach((sheet) => watch.observe(sheet));
    }
  }

  // A project page's sheet goes darker as the next comes over it (since 2026-12-11; style.css's
  // .is-receding): --recede runs 0 to 1 from the next one's top at the window's foot to its top
  // under the header, where it hides this one whole. The hero's tracing paper stands for the hero.
  // Eased in (RECEDE_EASE, a power): barely at first, most of it as the next nears the top (a
  // straight run took it too soon, the user: "흐려지는게 너무 빨리 흐려져").
  const RECEDE_EASE = 2.5;
  const stack = [...document.querySelectorAll(
    ".is-sheets > .cover-layer, .is-sheets > .project-blocks > *")];
  if (stack.length > 1) {
    const header = document.querySelector(".site-header");
    let asked = false;
    const recede = () => {
      asked = false;
      const under = header ? header.getBoundingClientRect().height : 0;
      stack.slice(0, -1).forEach((sheet, i) => {
        const top = stack[i + 1].getBoundingClientRect().top;
        const p = reduceMotion.matches ? 0
          : Math.min(1, Math.max(0, (innerHeight - top) / (innerHeight - under)));
        sheet.classList.toggle("is-receding", p > 0 && p < 0.995);
        sheet.style.setProperty("--recede", (p ** RECEDE_EASE).toFixed(3));
      });
    };
    const ask = () => {
      if (asked) return;
      asked = true;
      requestAnimationFrame(recede);
    };
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    recede();
  }

  // A dot for each part of a project page of sheets, in a column at the window's right edge
  // (since 2026-12-12, the user's ask, of TypeLab: how a visitor can tell there is more below,
  // "화면 한쪽에 섹션 갯수만큼 세로로 나열된 점이 있고 점이 채워지는 건 어때?"; every part held
  // still and filling the window, nothing of the next one showed, and for half a window to a
  // whole one of the scroll nothing moved). The hero and its paper are the first dot, filled
  // from the start; each next one darkens from faint to solid as its sheet comes: from when the
  // one before has settled (its beat, --sheet-hold, before it starts up) to when it stops under
  // the header, so the scroll shows somewhere even while the sheets stand still. The empty ones
  // under the last filled are what is still to come. A click goes to that part. Gone once the
  // last sheet goes up off the window, Previous / Next coming. style.css's .sheet-dots.
  const parts = [...document.querySelectorAll(".is-sheets > .cover-layer, .is-sheets > .project-blocks > *")];
  if (parts.length > 1) {
    const article = parts[0].closest(".is-sheets");
    const header = document.querySelector(".site-header");
    const nav = document.createElement("nav");
    nav.className = "sheet-dots";
    nav.setAttribute("aria-label", "Parts of this page");
    const dots = parts.map((part, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "sheet-dot";
      const name = part.querySelector(".project-title, .section-title");
      dot.setAttribute("aria-label",
        `${name ? `${name.textContent.trim()}, part` : "Part"} ${i + 1} of ${parts.length}`);
      dot.addEventListener("click", () => {
        let top = 0;
        if (i) {  // where its sheet has just stopped: its place in the page as if never held
          const held = part.style.position;
          part.style.position = "static";
          top = part.getBoundingClientRect().top + scrollY - stopAt(part);
          part.style.position = held;
        }
        scrollTo({ top: Math.max(0, top) });
      });
      nav.append(dot);
      return dot;
    });
    document.body.append(nav);
    const under = () => (header ? header.getBoundingClientRect().height : 0);
    const stopAt = (part) => (getComputedStyle(part).position === "sticky"
      ? parseFloat(part.style.getPropertyValue("--sheet-top")) || under() : under());
    let asked = false;
    const fill = () => {
      asked = false;
      let at = 0;
      parts.forEach((part, i) => {
        let p = 1;
        if (i) {
          const end = stopAt(part);
          const start = innerHeight + parseFloat(getComputedStyle(part).marginTop);
          const top = part.getBoundingClientRect().top;
          p = Math.min(1, Math.max(0, (start - top) / Math.max(1, start - end)));
        }
        if (p > 0.995) at = i;
        dots[i].style.setProperty("--fill", p.toFixed(3));
      });
      dots.forEach((dot, i) => (i === at ? dot.setAttribute("aria-current", "step")
        : dot.removeAttribute("aria-current")));
      nav.classList.toggle("is-gone", article.getBoundingClientRect().bottom < innerHeight - 1);
    };
    const ask = () => {
      if (asked) return;
      asked = true;
      requestAnimationFrame(fill);
    };
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    fill();
  }

  // The header in black while a black band is right under it (since 2026-12-12, the user's ask,
  // of Editorial Collection's book on its black band: "이렇게 이미지가 검은 색인 경우, 상단
  // 메뉴바 부분을 검은 색으로"): a project's hero on the black stage, a page of works' opener, a
  // black sheet or band mid-page; the header and the band one black field, back to the paper
  // once paper comes under it (style.css's .site-header.can-tone). Read at the window's left
  // edge (the bands run edge to edge), whatever is on top there.
  // Going over with the scroll, not at once (since 2026-12-12, the user's ask: "흰 화면에서 검은
  // 화면으로 바뀔때, 상단바가 검은색으로 바뀌는 걸 좀 더 자연스럽게"; it had turned whole, in
  // 200 ms, the moment an edge met its foot). Where the page scrolls on under the header, the
  // header shows what is under it in its own black or paper: the edge between them passes up or
  // down through it in step with the page, so the band seems to run on under it (--dark-from and
  // --dark-to, the black's top and bottom in it). Where nothing of the page is under it (its own
  // place at the page's head, over the hero; a stack of sheets, held under it, TypeLab's), it
  // takes the color just under its foot, and as an edge comes up to its foot within TONE_REACH
  // header heights it goes from the one to the other in step with that edge, as into the next
  // sheet's shadow (--dark, 0 paper to 1 black). Its words and logo turn as the black reaches its
  // middle (--dark-ink), so they are never gray on gray for long.
  const DARK_BANDS = ".cover-media.is-dark, .collection-opener, .project-blocks > .is-dark, "
    + ".page-not-found";  // (the 404, black since 2026-12-12)
  const TONE_REACH = 2;
  const siteHeader = document.querySelector(".site-header");
  if (siteHeader && document.querySelector(DARK_BANDS)) {
    const darkAt = (y) => {  // under the header's foot
      const hit = document.elementFromPoint(1, y);
      return Boolean(hit && hit.closest(DARK_BANDS));
    };
    // under the header itself: true, false, or null for nothing there, or for a sheet held in a
    // stack (TypeLab's hero, held under the header with only its foot below it, would keep the
    // header black under the sheets laid over it below)
    const HELD = ".is-sheets > :is(.cover, .cover-layer), .is-sheets > .project-blocks > *";
    const under = (y) => {
      const hit = document.elementsFromPoint(1, y).find((el) => !siteHeader.contains(el));
      if (!hit || hit.matches("html, body, main, .is-sheets")) return null;
      const held = hit.closest(HELD);
      if (held && getComputedStyle(held).position === "sticky") return null;
      return Boolean(hit.closest(DARK_BANDS));
    };
    const edge = (a, b, at) => {  // where at() changes between a and b, to half a pixel
      const from = at(a);
      while (b - a > 0.5) {
        const mid = (a + b) / 2;
        if (at(mid) === from) a = mid;
        else b = mid;
      }
      return (a + b) / 2;
    };
    const ease = (t) => t * t * (3 - 2 * t);
    let asked = false;
    const tone = () => {
      asked = false;
      const { top, bottom, height } = siteHeader.getBoundingClientRect();
      // the color under its foot, going over as an edge comes up to it
      const foot = bottom + 1;
      const far = Math.min(foot + TONE_REACH * height, innerHeight - 1);
      const here = foot < innerHeight && darkAt(foot);
      let footDark = here ? 1 : 0;
      if (far > foot && darkAt(far) !== here) {
        // (the hero's bar and its tracing paper rest a little under the header, the hero's foot
        // between: going over only within where the edge will rest, it never stops half way, gray)
        const at = edge(foot, far, darkAt);
        const past = document.elementFromPoint(1, Math.min(at + 1, innerHeight - 1));
        const held = past && past.closest(".is-sheets > :is(.cover, .cover-layer)");
        const rest = held ? at - held.getBoundingClientRect().top
          + parseFloat(held.style.getPropertyValue("--sheet-top")) - foot : NaN;
        const reach = Number.isFinite(rest) ? Math.min(far - foot, Math.max(0, rest)) : far - foot;
        const come = reach > 0 && at - foot < reach ? ease(1 - (at - foot) / reach) : 0;
        footDark = here ? 1 - come : come;
      }
      // what is under the header, nothing there standing for the color under its foot
      const at = (y) => {
        const u = under(y);
        return u === null ? footDark >= 0.5 : u;
      };
      // (nothing there as far as its middle: a sheet held under it may reach a pixel or so up
      // into its foot, and would otherwise turn it whole at once)
      const head = top + 0.5, sole = bottom - 0.5;
      let dark = 1, from = 0, to = 0, ink;
      if (under(top + height / 2) === null) {
        dark = footDark;
        ink = ease(Math.min(1, Math.max(0, (dark - 0.35) / 0.3)));
      } else {
        const up = at(head), down = at(sole);
        if (up === down) dark = up ? 1 : 0;
        else if (up) to = bottom - edge(head, sole, at);
        else from = edge(head, sole, at) - top;
        ink = dark && at(top + height / 2) ? 1 : 0;
      }
      siteHeader.style.setProperty("--dark", dark.toFixed(3));
      siteHeader.style.setProperty("--dark-from", `${from.toFixed(1)}px`);
      siteHeader.style.setProperty("--dark-to", `${to.toFixed(1)}px`);
      siteHeader.style.setProperty("--dark-ink", ink.toFixed(3));
      siteHeader.classList.toggle("is-on-dark", ink > 0.5);
    };
    const ask = () => {
      if (asked) return;
      asked = true;
      requestAnimationFrame(tone);
    };
    siteHeader.classList.add("can-tone");
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    tone();
  }

  // The work to play on the page (build.py's play_block, since 2026-12-11, Clack's): it opens on
  // its "start" material, and each button turns it to its own, through the frame's own __clack
  // (the frame is this site's page), sound on (the press is the visitor's); the one showing in
  // the ink, following the frame's own arrows and keys too.
  document.querySelectorAll("[data-play]").forEach((band) => {
    const frame = band.querySelector("iframe");
    const picks = [...band.querySelectorAll(".play-pick")];
    if (!frame) return;
    const toy = () => {
      try {
        return frame.contentWindow && frame.contentWindow.__clack;
      } catch (e) {
        return null;
      }
    };
    let shown = "";
    const mark = (id) => {
      shown = id;
      picks.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.sound === id)));
    };
    frame.addEventListener("load", () => {
      const c = toy();
      const start = frame.dataset.start;
      if (c && start) {
        c.set({ sound: start });
        mark(start);
      }
    });
    picks.forEach((b) => b.addEventListener("click", () => {
      const c = toy();
      if (!c) return;
      try { c.initAudio(); } catch (e) { /* the sound comes with the first press in the frame */ }
      c.set({ sound: b.dataset.sound });
      mark(b.dataset.sound);
    }));
    setInterval(() => {
      const c = toy();
      const id = c && c.S && c.S.sound;
      if (id && id !== shown) mark(id);
    }, 400);
  });

  // The header's magpie pecks when the pointer comes onto it (since 2026-12-11, the user's pick
  // of three drawn that day): twice, then up again, 0.75 s, and still. Its frames are the logo's
  // own parts in other poses (tools/logo/peck.py, build.py's read_mark gives their file as
  // data-peck), fetched once the page is idle, only with a mouse and with motion welcome. It
  // pecks once a visit, playing to its end even if the pointer leaves; keyboard focus pecks too.
  // Not while the opening is on (its mark flies into this place).
  const magpie = document.querySelector(".site-header .site-logo[data-peck]");
  const magpiePath = magpie && magpie.querySelector("path");
  if (magpiePath && fineHover.matches && !reduceMotion.matches) {
    const rest = magpiePath.getAttribute("d");
    let frames = null;
    let fps = 60;
    let pecking = false;
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1200));
    idle(() => fetch(magpie.dataset.peck)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.frames) && data.frames.length) {
          frames = data.frames;
          fps = data.fps || 60;
        }
      })
      .catch(() => {}));
    const peck = () => {
      if (!frames || pecking || reduceMotion.matches) return;
      pecking = true;
      const start = performance.now();
      const step = (now) => {
        const i = Math.floor((now - start) * fps / 1000);
        if (i >= frames.length) {
          magpiePath.setAttribute("d", rest);
          pecking = false;
          return;
        }
        magpiePath.setAttribute("d", frames[i]);
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const link = magpie.closest("a");
    if (link) {
      link.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "mouse" || e.pointerType === "pen") peck();
      });
      link.addEventListener("focus", () => {
        if (link.matches(":focus-visible")) peck();
      });
    }
  }

  // The magpie in dots beats its wings while the pointer is on it, the header's and the
  // footer's (since 2026-12-12, the user's ask, of a preview: "로고 이렇게"; build.py's
  // read_mark gives its frames, tools/logo/dots.py's, as data-flap): six frames at 12 fps,
  // round and round; let go, it beats on to the end of the wingbeat and is still again, its
  // wings up, as it rests. Fetched once the page is idle, only with a mouse and with motion
  // welcome; the header's keyboard focus beats it too, until the focus leaves.
  const flapping = [...document.querySelectorAll("svg[data-flap]")];
  if (flapping.length && fineHover.matches && !reduceMotion.matches) {
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1200));
    flapping.forEach((mark) => {
      const shape = mark.querySelector("path");
      if (!shape) return;
      const rest = shape.getAttribute("d");
      let frames = null;
      let fps = 12;
      let over = false;
      let raf = 0;
      let start = 0;
      let shown = 0;
      idle(() => fetch(mark.dataset.flap)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && Array.isArray(data.frames) && data.frames.length) {
            frames = data.frames;
            fps = data.fps || 12;
          }
        })
        .catch(() => {}));
      const step = (now) => {
        const i = Math.floor((now - start) * fps / 1000) % frames.length;
        if (!over && i === 0 && now - start >= 1000 / fps) {  // round to its rest: still
          shape.setAttribute("d", rest);
          shown = 0;
          raf = 0;
          return;
        }
        if (i !== shown) shape.setAttribute("d", frames[i]);
        shown = i;
        raf = requestAnimationFrame(step);
      };
      const go = () => {
        over = true;
        if (!frames || raf || reduceMotion.matches) return;
        start = performance.now();
        raf = requestAnimationFrame(step);
      };
      const stop = () => {
        over = false;
      };
      const target = mark.closest("a") || mark;
      target.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "mouse" || e.pointerType === "pen") go();
      });
      target.addEventListener("pointerleave", stop);
      if (target !== mark) {
        target.addEventListener("focus", () => {
          if (target.matches(":focus-visible")) go();
        });
        target.addEventListener("blur", stop);
      }
    });
  }
})();
