// About's film (since 2026-12-13, the user's ask: "About 페이지를 오프닝 에니메이션처럼 영화처럼
// 에니메이션을 보여주는 방식으로 바꿔줘", and their pick: it plays by itself, as a film): the story
// told as Home's opening is, on a black screen a window tall at the page's top (build.py's
// about_film, tools/about/film.py):
//   Black. The magpie's dots light up out of focus and it beats its wings: "Hi, I'm Kyuri.",
//   "I grew up in a village full of magpies.", "Back home, they bring good luck.", the place's
//   name in the corner. It spins into the orange persimmon, which turns slowly through the
//   second step's lines. With "I'll make your products" it swells and bursts: "Pop!", and the
//   burst's light burns the frame out to white.
// The words are the page's, set over the film as subtitles, each on from its data-at to its
// data-to (seconds into the film), read from the film's own time every frame it plays.
//
// The screen stays (since later the same evening, the user's ask: "이 About 에니메이션을 원하면
// 언제든 다시 볼 수 있는 시스템으로. 지금은 Q&A 로 완전히 넘어가버려서. 그리고 에니메이션이 진행되고
// 있을때, 멈추거나 뒤로 갈 수 있도록 기능을 추가해줘"; until then the screen came off the page at the
// white and the Q&A developed in its place): at the white it develops back into a still of the
// magpie (data-still), as Home develops out of its opening's white (out of focus and a little
// close at first, its darks coming up last), and rests there, Replay under it, the Q&A below;
// once the still has come in, the screen lifts to 70% of the window
// (.is-peek, style.css), so the top of the Q&A rises into view under it and the visitor sees
// there's more below (the user's ask, the same evening: "영상이 다 재생되고나면, 화면을 내려서
// 아래에도 내용이 있다는 걸 알 수 있게 유도해줘"); a replay opens it to the whole window again.
// Its controls, at its foot: a line for where in the film it is, a mark where each scene after
// the first begins, its dot to drag; under its middle the player's icons (since later the same
// evening, the user's ask: "이 요소들을 좀 더 직관적으로", of the words Back / Play / Next):
// previous (to the start of the line being said, or, early in it, of the one before), pause /
// play / replay, next (to the next line's start; the scene's, when the line begins as its
// figure turns, so the turn plays); the time at the right. A click on the picture pauses
// it or plays it on (on a touch screen, while the controls are away, a tap first brings them).
// They show while the pointer moves over it, and go HIDE ms after it stops while it plays;
// paused or resting, they stay. Keys while it is in the window: ← Back, → Next, K pause / play.
//
// While it plays the header's logo goes quiet (the user's ask, the same evening: "영상이 진행되고
// 있을때는 상단 로고를 덜 보이게 해줘. 시선이 이 로고로 가지 않게"): html.film-playing.
//
// It plays while at least half of it is in the window, and waits while less is, so scrolling on
// to the Q&A pauses it and coming back goes on with it (unless the visitor paused it); it loads
// only once it is first seen. Where it can't play, the page is the story's steps (about.js) in
// its place: with reduced motion, where the browser won't play a video by itself (iOS's Low
// Power Mode), if it hasn't started within WAIT ms of being seen, or stops to load for STALL ms.
// Loaded at once, right after the screen, so it decides before the page shows.
(() => {
  const SEEN = 0.5;          // it plays while this much of it is in the window
  const WAIT = 4000;         // ms at most for the film to start once seen
  const STALL = 6000;        // ms at most for it to load more while playing
  const HIDE = 2500;         // ms after the pointer last moved, the controls go while it plays
  const BACK_IN = 1.0;       // s into a line, Back goes to its start; sooner, to the one before
  const WHITE = 950;         // ms: the white over the still goes to black, the darks last
  const BLUR = [8, 850];     // px the still starts out of focus, ms it takes to come in
  const CLOSE = [1.06, 1050];// how close the still starts, ms it takes to settle

  const film = document.querySelector(".about-film");
  if (!film) return;
  const main = film.closest("main");
  const video = film.querySelector(".film-video");
  const seek = film.querySelector(".film-seek");
  const playButton = film.querySelector(".film-play");
  const backButton = film.querySelector(".film-back");
  const nextButton = film.querySelector(".film-next");
  const time = film.querySelector(".film-time");

  const timed = (el) => ({ el, at: Number(el.dataset.at), to: Number(el.dataset.to) });
  const words = [...film.querySelectorAll(".film-line, .film-place")].map(timed);
  const pop = film.querySelector(".film-line.is-pop");
  const scenes = (film.dataset.scenes || "0").split(",").map(Number);
  const burst = Number(film.dataset.burst);
  const [burn0, burn1] = (film.dataset.burn || "0,0").split(",").map(Number);
  const length = Number(film.dataset.length);
  const still = Number(film.dataset.still);
  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const total = clock(Math.round(length));

  // where Back and Next go: each line's start, or its scene's if the scene began just before
  // it (so the spin into the persimmon plays), and for "Pop!" the swell's last moment
  const points = [0];
  for (const { el, at } of words) {
    if (el.classList.contains("film-place")) continue;
    const scene = scenes.filter((s) => s <= at && at - s < 1.2).pop();
    const p = el.classList.contains("is-pop") ? burst - 0.25 : scene ?? at;
    if (p - points[points.length - 1] > 0.5) points.push(p);
  }

  let state = "unseen";   // unseen, loading, on (it has started), off (no film)
  let held = false;       // paused by the visitor
  let rest = false;       // played to its end: resting on the still
  let inView = false, dragging = false, touch = false;
  let timer = 0, raf = 0, hideTimer = 0, light = null, settling = [];
  const later = (ms, fn) => {
    clearTimeout(timer);
    timer = setTimeout(fn, ms);
  };

  // the page as it was, the Q&A where it was in the window, for a change made above it
  const keepPlace = (change) => {
    const anchor = document.querySelector(".about-faq");
    const before = anchor && scrollY > 0 ? anchor.getBoundingClientRect().top : null;
    change();
    if (before !== null) scrollBy({ top: anchor.getBoundingClientRect().top - before, behavior: "instant" });
  };

  // no film: the story's steps in its place
  const off = () => {
    if (state === "off") return;
    state = "off";
    document.documentElement.classList.remove("film-playing");
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    removeEventListener("keydown", onKey);
    if (video) {
      video.pause();
      video.removeAttribute("src");
    }
    keepPlace(() => {
      film.remove();
      main.classList.remove("is-film");
    });
    // about.js, once the steps are all there (deciding at once, with reduced motion, comes
    // before the page under the screen has been read)
    const steps = () => {
      const s = document.createElement("script");
      s.src = film.dataset.storyJs;
      document.body.append(s);
      dispatchEvent(new Event("scroll"));  // the header's words read the page again (main.js)
    };
    if (document.readyState === "loading") addEventListener("DOMContentLoaded", steps, { once: true });
    else steps();
  };
  function onKey(e) { keys(e); }  // (hoisted: off() may come before keys is set)

  if (!video || !main || !seek || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    off();
    return;
  }
  // the header's words white over the black from the first paint (main.js, deferred, reads
  // what is under them only later)
  document.querySelectorAll(".site-menu a, .identity").forEach((el) => el.classList.add("is-light"));

  // -- what shows ------------------------------------------------------------------------------

  const show = () => {
    const t = rest ? length : video.currentTime;
    for (const { el, at, to } of words) el.classList.toggle("is-on", !rest && t >= at && t < to);
    if (pop) pop.style.opacity = t > burn0 ? String((1 - ease((t - burn0) / (burn1 - burn0))) ** 2) : "";
    if (!dragging) seek.value = String(t);
    seek.style.setProperty("--p", `${(100 * Math.min(1, t / length)).toFixed(2)}%`);
    seek.setAttribute("aria-valuetext", `${Math.round(t)} of ${Math.round(length)} seconds`);
    if (time) time.textContent = `${rest ? total : clock(Math.min(t, Math.round(length)))} / ${total}`;
  };
  const tick = () => {
    show();
    raf = video.paused ? 0 : requestAnimationFrame(tick);
  };

  // the middle button's icon and name; and the header's logo quiet while the film plays
  // (html.film-playing, style.css)
  const label = () => {
    const what = rest ? "replay" : held || video.paused ? "play" : "pause";
    playButton.dataset.state = what;
    playButton.setAttribute("aria-label", what[0].toUpperCase() + what.slice(1));
    nextButton.disabled = rest;
    document.documentElement.classList.toggle("film-playing", state === "on" && !video.paused && !rest);
  };

  const controlsAway = () => {
    if (held || rest || state !== "on" || film.matches(":focus-within")) return;
    film.classList.remove("is-controls");
  };
  const controls = (stay = false) => {
    film.classList.add("is-controls");
    clearTimeout(hideTimer);
    if (!stay) hideTimer = setTimeout(controlsAway, HIDE);
  };

  // -- playing ---------------------------------------------------------------------------------

  const wants = () => state === "on" && !held && !rest && inView;
  const play = () => {
    const p = video.play();
    if (p) {
      p.catch((e) => {
        if (e.name === "AbortError") return;
        if (state === "loading") off();  // not allowed to play by itself
        else {
          held = true;
          label();
          controls(true);
        }
      });
    }
  };
  const sync = () => {
    if (state !== "on") return;
    if (wants()) {
      if (video.paused) play();
    } else if (!video.paused) video.pause();
    label();
  };

  // the still out of the white, as Home develops out of its opening's
  const settle = () => {
    if (!rest) return;
    light = light || document.createElement("div");
    light.className = "film-light";
    video.after(light);
    const run = () => {
      if (!rest) return;
      settling = [
        light.animate(
          [{ backgroundColor: getComputedStyle(light).backgroundColor }, { backgroundColor: "#000" }],
          { duration: WHITE, easing: "cubic-bezier(.4,0,.6,1)", fill: "both" }),
        video.animate([{ transform: `scale(${CLOSE[0]})` }, { transform: "none" }],
          { duration: CLOSE[1], easing: "cubic-bezier(.25,.6,.4,1)", fill: "both" }),
        video.animate([{ filter: `blur(${BLUR[0]}px)` }, { filter: "blur(0px)" }],
          { duration: BLUR[1], easing: "cubic-bezier(.45,0,.55,1)", fill: "both" }),
      ];
      Promise.all(settling.map((a) => a.finished)).catch(() => {}).then(() => {
        if (!rest) return;
        unsettle();
        film.classList.add("is-peek");  // and it lifts, the page under it coming into view
        dispatchEvent(new Event("scroll"));  // the header's words read the still (main.js)
      });
    };
    video.addEventListener("seeked", run, { once: true });
    video.currentTime = still;
    dispatchEvent(new Event("scroll"));
  };
  const unsettle = () => {
    settling.forEach((a) => a.cancel());
    settling = [];
    if (light) light.remove();
  };

  const toRest = () => {
    if (rest) return;
    rest = true;
    held = false;
    film.classList.add("is-rest");
    label();
    show();
    controls(true);
    settle();
  };
  const leaveRest = () => {
    if (!rest) return;
    rest = false;
    film.classList.remove("is-rest", "is-peek");
    unsettle();
  };

  // -- the controls ----------------------------------------------------------------------------

  const jump = (t) => {
    video.currentTime = Math.max(0, Math.min(length, t));
    show();
    sync();
  };
  const toggle = () => {
    if (state !== "on") return;
    if (rest) {
      leaveRest();
      held = false;
      jump(0);
    } else {
      held = !held;
      sync();
    }
    controls(held);
  };
  const back = () => {
    if (state !== "on") return;
    if (rest) {
      leaveRest();
      jump(points[points.length - 1]);
      return;
    }
    const t = video.currentTime;
    let i = 0;
    points.forEach((p, n) => { if (p <= t + 0.05) i = n; });
    jump(t - points[i] > BACK_IN ? points[i] : points[Math.max(0, i - 1)]);
  };
  const next = () => {
    if (state !== "on" || rest) return;
    const t = video.currentTime;
    const to = points.find((p) => p > t + 0.1);
    jump(to !== undefined ? to : burn0);  // after "Pop!": on to the white, and the still
  };

  playButton.addEventListener("click", toggle);
  backButton.addEventListener("click", () => { back(); controls(held || rest); });
  nextButton.addEventListener("click", () => { next(); controls(held); });

  seek.addEventListener("pointerdown", () => { dragging = true; });
  addEventListener("pointerup", () => { dragging = false; });
  addEventListener("pointercancel", () => { dragging = false; });
  seek.addEventListener("input", () => {
    if (state !== "on") return;
    if (rest) {
      leaveRest();
      held = true;  // dragged back into it from the still: held where it is let go
    }
    video.currentTime = Number(seek.value);
    show();
    sync();
    controls(held);
  });

  film.addEventListener("pointerdown", (e) => { touch = e.pointerType !== "mouse"; });
  film.addEventListener("click", (e) => {
    if (e.target.closest(".film-controls")) return;
    if (touch && !film.classList.contains("is-controls")) {
      controls();
      return;
    }
    toggle();
  });
  film.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse" && state === "on") controls();
  });
  film.addEventListener("pointerleave", () => {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(controlsAway, 600);
  });
  film.addEventListener("focusin", () => controls(true));
  film.addEventListener("focusout", () => {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(controlsAway, HIDE);
  });

  const keys = (e) => {
    if (state !== "on" || !inView || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    if (t.closest && t.closest("textarea, select, [contenteditable], input:not(.film-seek)")) return;
    if (e.key === "ArrowRight") next();
    else if (e.key === "ArrowLeft") back();
    else if (e.key === "k" || e.key === "K") toggle();
    else return;
    e.preventDefault();
    controls(held || rest);
  };
  addEventListener("keydown", onKey);

  // -- the film's own events -------------------------------------------------------------------

  video.addEventListener("playing", () => {
    clearTimeout(timer);
    if (state === "loading") {
      state = "on";
      controls();  // shown for a moment as it starts, so the visitor knows they're there
    }
    sync();
    if (!raf) raf = requestAnimationFrame(tick);
  });
  video.addEventListener("waiting", () => {
    if (wants()) later(STALL, off);
  });
  ["pause", "seeked", "timeupdate"].forEach((type) => video.addEventListener(type, () => {
    if (state !== "on") return;
    if (type === "pause") {
      clearTimeout(timer);  // held or scrolled away: no wait to time out
      label();
    }
    show();
  }));
  video.addEventListener("ended", toRest);
  video.addEventListener("error", off);
  video.muted = true;

  // played while seen, loaded the first time it is
  new IntersectionObserver(([e]) => {
    inView = e.intersectionRatio >= SEEN;
    if (state === "unseen" && inView) {
      state = "loading";
      video.src = video.dataset.src;
      later(WAIT, off);
      play();
    } else {
      sync();
    }
  }, { threshold: [0, SEEN] }).observe(film);
})();
