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

  // Arriving at Work or Archive, the grid fades in whole (style.css's "Arriving at Work and
  // Archive"): once it has, html.is-arrived ends it, so a tile shown again (Work's filter)
  // doesn't come on again. Under Home's opening, which develops the whole page itself, it
  // doesn't at all.
  if (document.querySelector(".page-work, .page-archive")) {
    const root = document.documentElement;
    const arrived = () => {
      root.classList.add("is-arrived");
      dispatchEvent(new Event("scroll"));  // the header's words read the page again (below)
    };
    if (root.classList.contains("opening-on")) {
      root.classList.add("is-arrived");
    } else {
      const arriving = document.getAnimations().filter((a) => a.animationName?.startsWith("arrive-"));
      Promise.allSettled(arriving.map((a) => a.finished)).then(arrived);
    }
  }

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
  // item's [data-lightbox-name] and [data-lightbox-meta] text under them. Esc, Close (unseen till
  // Tab comes to it), or a click outside the images and caption closes it, and focus goes back
  // to that tile. Left/right arrow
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
      // Each image's shape from its width and height, for the CSS to size it by (since
      // 2026-12-14): a copy of a tile's image could keep the size the tile's srcset picked for it
      // (Chrome), 475px wide in a window that holds 506 (195px on a phone, not 358), so images came
      // out smaller after stepping round, and not every time.
      images.querySelectorAll("img, video").forEach((media) => {
        const w = Number(media.getAttribute("width"));
        const h = Number(media.getAttribute("height"));
        if (w && h) media.style.setProperty("--ratio", w / h);
      });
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
      // The dialog itself, not Close: Close shows only when Tab comes to it (since 2026-12-14,
      // no Close in sight; a click on the paper round the image closes it, its pointer an ×).
      lightbox.focus();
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
      // A deck's page steps through its own chapter only (build.py's chapters_block): the
      // pages of it that show, its research too once that's open.
      const scope = thumb.closest(".deck-chapter") || document;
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
    // fetched whole only once it is a window away (build.py gives it preload="metadata")
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      video.preload = "auto";
      near.disconnect();
    }, { rootMargin: "100% 0px" });
    near.observe(video);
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

  // The motion below (images fading up, numbers counting, loops playing), never with reduced
  // motion or without IntersectionObserver. (Until 2026-12-14 a return here, which skipped all
  // the rest of this file too: with reduced motion a project page's header kept its black from
  // before this script, over the paper all the way down, its tone never read, below.)
  if (!reduceMotion.matches && "IntersectionObserver" in window) {
    // Project pages (a row's image too, since 2026-11-26), and Archive's images (since 2026-11-24, its sequence's stations or its map's
    // images): images below the fold fade up as they come on screen. On About (since 2026-11-26,
    // the user's go-ahead: nothing happened as the page scrolled) the globe key's parts and the
    // Q&A's questions too, the ones that come on screen together one after another, 90 ms apart.
    const STAGGER = ".globe-key-part, details.qa-item";  // not the Q&A's unseen copy (.qa-ghost)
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
      // a project page's sheets, bands from edge to edge, come as they are (until 2026-12-13 each
      // came over the one under it, opaque)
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
    // Work tiles' detail loops (build.py's tile_motion) too (with reduced motion style.css hides
    // them, and the still detail under each shows).
    document.querySelectorAll(".tile-motion").forEach((video) => looper.observe(video));
  }

  // Archive's sheets (since 2026-11-23; style.css's Archive as a binder), and About's parts
  // (since 2026-11-26, ABOUT_SHEETS): each stays as the page scrolls on, so the next is laid
  // over it. A sheet shorter than the window under the header stops under the header; a taller
  // one stops once its foot reaches the window's foot, so all of it has been seen before the
  // next covers it. Set again when the window or a sheet changes size.
  const sheets = [...document.querySelectorAll(".sheet, .about-sheets > :is(.wrap, .scales, .about-list)")];
  if (sheets.length) {
    const header = document.querySelector(".site-header");
    const place = () => {
      const under = header ? header.getBoundingClientRect().height : 0;
      sheets.forEach((sheet) => {
        sheet.style.setProperty("--sheet-top", `${Math.min(under, innerHeight - sheet.offsetHeight)}px`);
      });
    };
    place();
    addEventListener("resize", place);
    if ("ResizeObserver" in window) {
      const watch = new ResizeObserver(place);
      sheets.forEach((sheet) => watch.observe(sheet));
    }
  }

  // A project page of sheets (since 2026-12-11, TypeLab's): its hero a bar's height shorter than
  // the window (--cover-bar-h), so the title's bar is in view under it on the first screen, and
  // the paper with the bar and the words scrolls up after it (since 2026-12-13, the user's ask,
  // "겹쳐 올라오는 효과 없애고 모두 스크롤링으로 통일해줘": nothing held; until then the hero and
  // the paper were held under the header, the paper over the hero's lower part, stopping on the
  // iMac's screen's foot, and the first block came up over the two as they darkened, --recede).
  const coverBars = [...document.querySelectorAll(".is-sheets > .cover-layer .cover-bar")];
  if (coverBars.length) {
    const measure = () => coverBars.forEach((bar) => bar.closest(".is-sheets")
      .style.setProperty("--cover-bar-h", `${bar.getBoundingClientRect().height}px`));
    measure();
    // Arriving, the paper with the bar rises into place over the hero's foot (style.css's
    // paper-rise, since 2026-12-13); opened at an anchor or scrolled down, in place at once.
    if (location.hash || scrollY > 2) {
      coverBars.forEach((bar) => bar.closest(".is-sheets").classList.add("is-risen"));
    }
    addEventListener("resize", measure);
    if ("ResizeObserver" in window) {
      const watch = new ResizeObserver(measure);
      coverBars.forEach((bar) => watch.observe(bar));
    }
  }

  // (Until 2026-12-13 a dot for each part of a project page of sheets at the window's right edge,
  // style.css's .sheet-dots: off since the user's ask of TypeLab's, "응 빼줘", once its features ran
  // to the window's edge and the dots lay on them.)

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
  const DARK_BANDS = ".cover-media.is-dark, .collection-opener, .project-blocks > .is-dark, "
    + ".page-not-found";  // (the 404, black since 2026-12-12)
  const TONE_REACH = 2;
  const INK_TURN = 0.5;   // lightness (0 black to 1 white)
  const SMOOTH = 2;       // CSS pixels each way
  const READ_AGAIN = 100;
  const BIG_TEXT = 40;    // px
  const HALO = 10;        // px, how far round a letter its halo reaches (style.css's drop-shadows)
  const TEXT_RES = Math.min(2, Math.max(1, Math.round(window.devicePixelRatio || 1)));
  let bigTexts = [];      // the big words' boxes, [{ el, em }], found with the fade's (below)
  let bigTextsFound = () => {};
  const siteHeader = document.querySelector(".site-header");
  const siteNav = siteHeader && siteHeader.querySelector(".site-nav");
  if (siteHeader && siteNav) {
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
    new MutationObserver((changes) => {
      changes.forEach(({ target }) => {
        const k = shapes.indexOf(target);
        [lightShapes[k], haloShapes[k]].forEach((twin) => {
          if (twin) twin.setAttribute("d", target.getAttribute("d"));
        });
      });
      ask();
    }).observe(siteNav, { subtree: true, attributes: true, attributeFilter: ["d"] });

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
    // read are kept), and again when it has changed: a still when its file does, a video when its
    // frame has and READ_AGAIN ms have gone by, a canvas every READ_AGAIN ms (four times that while
    // the page scrolls: each copy waits for the GPU, a millisecond or two); the scroll reads the
    // copy. A still whole, drawn into a canvas kept in memory and read; of a video's frame or a
    // canvas only the band of it by the header (BAND px over and under it; again at once when the
    // scroll has carried it off), drawn into a canvas the GPU draws, which is never read itself
    // (read, Chrome moves it into memory, and then turns each whole video frame over there
    // first, 5 to 7 ms a time), then copied into one in memory and read there.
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
      const nw = el.videoWidth || el.naturalWidth || el.width;
      const nh = el.videoHeight || el.naturalHeight || el.height;
      if (!nw || !nh) return null;
      const still = el.tagName === "IMG";
      if (still && !el.complete) return null;
      if (el.tagName === "VIDEO" && el.readyState < 2) return null;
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
      const time = still ? el.currentSrc || el.src : el.tagName === "VIDEO" ? el.currentTime : now;
      let f = kept.get(el);
      if (!f || f.fw !== fw || f.fh !== fh || from < f.row || to > f.row + f.rows
          || (f.time !== time
              && (still || el.paused || now - f.at >= (now - scrolled < READ_AGAIN ? 4 : 1) * READ_AGAIN))) {
        const row = still ? 0 : near(headerTop - BAND), rows = still ? fh : near(headerBottom + BAND) + 1 - row;
        try {
          if (still) {
            fitTo(soft, fw, fh);
            soft.drawImage(el, 0, 0, fw, fh);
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
    const under = (x, y) => document.elementsFromPoint(x, y).filter((el) => !siteHeader.contains(el));
    const layersAt = (x, y, own) => {
      const layers = own ? [own] : [];
      let left = own ? 1 - own[1] : 1;
      const words = near.filter((t) => x >= t.x0 && x < t.x1 && y >= t.y0 && y < t.y1);
      for (const el of under(x, y)) {
        // big words over their box, all it is in and what is in it (their letters reach out
        // of their box: read where their ink is, not where the box is)
        for (let k = 0; k < words.length; k++) {
          const t = words[k];
          if (el === t.el || el.contains(t.el) || t.el.contains(el)) {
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
        if (left < 0.02) break;
      }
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
          if (el.tagName === "CANVAS" || (el.tagName === "VIDEO" && !el.paused)) live = true;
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
      const seen = new Set();
      const across = Math.max(2, Math.ceil((x1 - x0) / 80) + 1);
      const down = y1 - y0 > 20 ? 3 : 2;
      for (let j = 0; j < down; j++) {
        const y = y0 + 0.5 + ((y1 - y0 - 1) * j) / (down - 1);
        for (let i = 0; i < across; i++) {
          const x = x0 + 0.5 + ((x1 - x0 - 1) * i) / (across - 1);
          for (const el of under(x, y)) {
            if (seen.has(el)) continue;
            seen.add(el);
            const r = el.getBoundingClientRect();
            xs.push(r.left, r.right);
            ys.push(r.top, r.bottom);
          }
        }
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
      const boxes = items.map(boxOf);
      // (two side by side, a phone's, each read only to the middle of what is between them, so
      // their dark rects don't overlap: see the nav's clip, below)
      const across = boxes.filter(Boolean).sort((a, b) => a.x - b.x);
      for (let k = 1; k < across.length; k++) {
        const a = across[k - 1], b = across[k];
        if (a.x + a.w <= b.x || a.y >= b.y + b.h || b.y >= a.y + a.h) continue;
        const mid = (a.x + a.w + b.x) / 2;
        a.w = mid - a.x;
        b.w = b.x + b.w - mid;
        b.x = mid;
      }
      items.forEach((item, i) => {
        if (!boxes[i]) return;
        const halo = [0, 0, 0, 0];
        read(boxes[i], own, own ? end + 1 : -Infinity, rects, halo);
        if (haloTwins[i]) setHalo(haloTwins[i], haloOf(halo));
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
    addEventListener("scroll", () => {
      scrolled = performance.now();
      ask();
    }, { passive: true });
    addEventListener("resize", ask);
    document.addEventListener("load", ask, true);  // a picture loaded
    document.addEventListener("loadeddata", ask, true);
    document.addEventListener("play", ask, true);
    document.addEventListener("visibilitychange", ask);
    if (document.fonts) {
      document.fonts.ready.then(ask);
      document.fonts.addEventListener("loadingdone", () => {  // (big words' letters measured again)
        letterSets = new WeakMap();
        ask();
      });
    }
    bigTextsFound = () => {
      letterSets = new WeakMap();
      ask();
    };
    tone();
  }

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
  if (siteHeader && "IntersectionObserver" in window) {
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
      bigTexts = [...big].map(([el, em]) => ({ el, em }));
      bigTextsFound();
    };
    let again = 0;
    const findAgain = () => {
      clearTimeout(again);
      again = setTimeout(find, 250);
    };
    const roots = document.querySelectorAll("main, .site-footer");
    const changed = new MutationObserver(findAgain);
    roots.forEach((root) => changed.observe(root, { childList: true, subtree: true }));
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", findAgain);
    find();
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
  // The footer's magpie, About's in two colors (since 2026-12-14, the user's ask: "Footer 에
  // 있는 까치, Footer 섹션에 커서를 올리면 나는 에니메이션을 보여줘"; build.py's footer_logo,
  // tools/logo/pair.py's frames), flies in place while the pointer is anywhere on the footer:
  // a frame there is a d for each of its paths, in their order. Since 2026-12-15 the footer's is
  // a persimmon in its place, turning on its stem (tools/logo/kam.py's frames), played the same
  // way: let go, it ends its quarter turn.
  const flapping = [...document.querySelectorAll("svg[data-flap]")]
    .filter((mark) => !mark.closest(".site-nav-light, .site-nav-halo"));  // (the header's copies follow)
  if (flapping.length && fineHover.matches && !reduceMotion.matches) {
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1200));
    flapping.forEach((mark) => {
      const shapes = [...mark.querySelectorAll("path")];
      if (!shapes.length) return;
      const rest = shapes.map((shape) => shape.getAttribute("d"));
      const show = (frame) => {
        shapes.forEach((shape, k) => {
          const d = Array.isArray(frame) ? frame[k] : k ? null : frame;
          if (typeof d === "string") shape.setAttribute("d", d);
        });
      };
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
          show(rest);
          shown = 0;
          raf = 0;
          return;
        }
        if (i !== shown) show(frames[i]);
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
      const target = mark.closest("a, .site-footer") || mark;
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
