// Home's opening, the first time Home opens in a browser tab (since 2026-12-13, the user's asks:
// the scene they drew, as a film, tools/opening/; then "위아래 검은 띠 잘리는 건 없애줘. 그리고
// 웹사이트에 적용해서"): the film over the whole window, cut to fill it (object-fit: cover; its
// figure sits in the middle of the frame, so a window of any shape keeps it):
//   Black. The magpie's dots light up out of focus, the focus pulls in: "Hi, I'm Kyuri". As its
//   wings pass level it spins into an orange persimmon: "I'll make your products". It swells,
//   trembles, ripens redder and bursts: "Pop!". The burst's light floods the window and burns
//   it out to the page's white.
// The film stops there (assets/images/opening/opening.mp4, cine.py --web, about 5.5 s), and the
// page itself develops out of the white, as Home did in the film: out of focus and a little
// close at first, settling, its darks coming up last (a white layer over the page in lighten,
// going to black, so each part of the page shows once the layer is darker than it), the film's
// grain and fall-off going with the last frame as it fades.
// A click or tap, a key or the wheel jumps to the burst, played quicker. Later arrivals at Home
// in the tab come straight to the page; so does a reduced-motion setting, blocked storage, a
// browser that won't play it (iOS's Low Power Mode won't play video by itself), or a film that
// hasn't started within WAIT ms or stops to load for STALL ms. ?opening in the address plays it
// again.
// The words are not in the film (since 2026-12-14, the user's ask: "오프닝 페이지의 자막을 about
// 페이지의 자막과 사이즈를 맞춰줘"): the page sets them over it as About's film's are (style.css's
// .film-line: the same size at any window's), each on for its times (data-at, data-to, from
// tools/opening/cine.py's assets/images/opening/opening.json), "Pop!" fading as the burn takes the frame.
// Loaded at the start of Home's main (build.py's opening), so it decides before the rest of the
// page is read; style.css (Home's opening) keeps the page hidden until it has.
(() => {
  const JUMP = 0.2;          // a jump lands this long before it, at the swell's height
  const QUICK = 1.4;         // how much quicker the end plays when cut short
  const WAIT = 3500;         // ms at most for the film to start
  const STALL = 2500;        // ms at most for it to load more once started
  const FILM_OUT = 380;      // ms: the last frame (white, its grain and fall-off) fades
  const WHITE = 950;         // ms: the white layer goes to black, the darks last
  const BLUR = [8, 850];     // px the page starts out of focus, ms it takes to come in
  const CLOSE = [1.06, 1050];// how close the page starts, ms it takes to settle
  const KEY = "opening-seen";

  const root = document.documentElement;
  const cover = document.querySelector(".opening");
  if (!cover) return;
  const video = cover.querySelector("video");
  const BURST = Number(cover.dataset.burst) || 4.65;  // s into the film: the persimmon bursts

  // the subtitles, as about-film.js shows About's
  const lines = [...cover.querySelectorAll(".film-line")]
    .map((el) => ({ el, at: Number(el.dataset.at), to: Number(el.dataset.to) }));
  const pop = cover.querySelector(".film-line.is-pop");
  const [burn0, burn1] = (cover.dataset.burn || "0,0").split(",").map(Number);
  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  let raf = 0;
  const words = () => {
    const t = video.currentTime;
    for (const { el, at, to } of lines) el.classList.toggle("is-on", t >= at && t < to);
    if (pop && burn1 > burn0) {
      pop.style.opacity = t > burn0 ? String((1 - ease((t - burn0) / (burn1 - burn0))) ** 2) : "";
    }
    raf = requestAnimationFrame(words);
  };

  const settle = () => {
    cancelAnimationFrame(raf);
    cover.remove();
    root.classList.remove("opening-on");
    root.classList.add("opening-done");
  };

  let seen = true;
  try {
    seen = sessionStorage.getItem(KEY) === "1";
    sessionStorage.setItem(KEY, "1");
  } catch (e) { /* storage blocked: no opening */ }
  const again = new URLSearchParams(location.search).has("opening");
  if (!video || (seen && !again) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    settle();
    return;
  }

  root.classList.add("opening-on");
  document.body.append(cover);  // out of main, which moves as it develops
  scrollTo(0, 0);

  let state = "waiting", timer = 0;
  const later = (ms, fn) => {
    clearTimeout(timer);
    timer = setTimeout(fn, ms);
  };

  // the page out of the white
  const develop = () => {
    if (state === "developing") return;
    const played = state !== "waiting";  // if the film never showed, its black just fades
    state = "developing";
    clearTimeout(timer);
    cutters.forEach(([type]) => removeEventListener(type, cut, { capture: true }));
    const light = document.createElement("div");
    if (played) {
      light.className = "opening-light";
      document.body.append(light);
    }
    root.classList.add("opening-developing");
    const page = document.querySelectorAll(".site-header, main");
    const moves = [];
    page.forEach((el) => {
      // closer about the window's middle, not the page's
      el.style.transformOrigin = `50% ${innerHeight / 2 - el.getBoundingClientRect().top}px`;
      moves.push(el.animate(
        [{ transform: `scale(${CLOSE[0]})` }, { transform: "none" }],
        { duration: CLOSE[1], easing: "cubic-bezier(.25,.6,.4,1)", fill: "both" }));
      moves.push(el.animate(
        [{ filter: `blur(${BLUR[0]}px)` }, { filter: "blur(0px)" }],
        { duration: BLUR[1], easing: "cubic-bezier(.45,0,.55,1)", fill: "both" }));
    });
    const last = [cover.animate([{ opacity: 1 }, { opacity: 0 }],
      { duration: played ? FILM_OUT : CLOSE[1] / 2, easing: "ease-out", fill: "both" })];
    if (played) {
      last.push(light.animate(
        [{ backgroundColor: getComputedStyle(light).backgroundColor }, { backgroundColor: "#000" }],
        { duration: WHITE, easing: "cubic-bezier(.4,0,.6,1)", fill: "both" }));
    }
    Promise.all([...moves, ...last].map((a) => a.finished)).catch(() => {}).then(() => {
      moves.forEach((a) => a.cancel());
      page.forEach((el) => { el.style.transformOrigin = ""; });
      light.remove();
      root.classList.remove("opening-developing");
      settle();
      dispatchEvent(new Event("scroll"));  // the header's words read the page again (main.js)
    });
  };

  // a click, a key or the wheel: on to the burst, quicker
  const cut = (e) => {
    if (state !== "playing") return;
    if (e.type === "keydown" && (e.metaKey || e.ctrlKey || e.altKey)) return;
    e.preventDefault();
    if (video.currentTime < BURST - JUMP) video.currentTime = BURST - JUMP;
    video.playbackRate = QUICK;
    state = "cut";
  };
  const cutters = [["pointerdown"], ["keydown"], ["wheel"], ["touchmove"]];
  cutters.forEach(([type]) => addEventListener(type, cut, { capture: true, passive: false }));

  video.addEventListener("playing", () => {
    if (state === "waiting") state = "playing";
    clearTimeout(timer);
    if (!raf) words();
  });
  video.addEventListener("waiting", () => {
    if (state !== "waiting") later(STALL, develop);  // (before it starts, WAIT holds)
  });
  video.addEventListener("ended", develop);
  video.addEventListener("error", develop);
  video.muted = true;
  video.src = video.dataset.src;
  later(WAIT, develop);
  const p = video.play();
  if (p) p.catch(develop);  // not allowed to play by itself
})();
