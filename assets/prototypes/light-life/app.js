/* Light Life, phone prototype. Redrawn on 2026-12-08 (the user's asks: the last versions were
   hard to read, not well made, then "crude", not the moodboard's mood, not current; "intuitive
   and clean", after their moodboard).

   The idea it shows: the lamp runs a whole day of light from two times, wake-up and lights
   out, changing slowly from one part of the day to the next, and suggests each part's scene
   from the sun and the weather where you live (sky.js). One screen, top to bottom:
   - where you live and the time there;
   - what's playing, as a two-line title: the part of the day, then its scene (tap for the
     others);
   - where you live and the time showing;
   - the lamp as it's made, its round head over its long base: the head is the sunlight
     (which shines on you), a dial as bright as it's strong, with a knob to turn round it;
     the base is the color (which colors your space; turned by hand on the lamp itself,
     never in the app), its glass filled with the color as far as it's strong, with a knob
     to slide along it. Each sets that light for the part of the day showing;
   - your day as a dotted arc from the first light to after lights out, a dot at each part's
     start, a mark at the time showing; under it, the part before, Play (the whole day in
     12 seconds) and the part after.
   Every change keeps itself (in this browser); Undo, at the top, takes changes back.
   Scene names are the 2023 app's.

   Times are minutes after midnight in the city. The day is laid out from where Sunrise
   starts (wake-up minus its fade), so a lights-out after midnight still works. */
(() => {
  "use strict";

  const DAY = 1440;
  const W = 390, H = 844;   // the phone, in CSS px
  const mod = (n) => ((n % DAY) + DAY) % DAY;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

  const css = getComputedStyle(document.documentElement);
  const hex = (h) => { h = h.trim().replace("#", ""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
  const NAMES = { rose: "Rose", amber: "Gold", orange: "Orange", red: "Red", sand: "Sand", yellow: "Yellow", mint: "Mint", sky: "Blue", blossom: "Pink" };
  const COLOR = {};
  for (const name of Object.keys(NAMES)) COLOR[name] = hex(css.getPropertyValue(`--lamp-${name}`) || "#888888");

  // The day's parts and their scenes ---------------------------------------------------------
  // sun: the white light (0-1); color: the color light's color, c its strength (0-1).
  // tune: the strengths you set for the part, over its scene's ({ sun, c }).
  // fade: minutes a part takes to arrive (Sunrise: how long before wake-up it starts; Night:
  // how long before lights out it starts to dim).
  const scene = (name, sun, color, c) => ({ name, sun, color, c });
  const PARTS = [
    { id: "sunrise", name: "Sunrise", fade: 30, pick: null, rec: null, tune: null, scenes: [
      scene("Before sunrise", 0.25, "rose", 0.5),
      scene("Daybreak on the prairie", 0.35, "amber", 0.55),
      scene("Among misty mountains", 0.3, "sky", 0.4) ] },
    { id: "morning", name: "Morning", fade: 60, pick: null, rec: null, tune: null, scenes: [
      scene("Misty morning sands", 0.66, "sand", 0.4),
      scene("Morning walk in Sydney", 0.75, "sky", 0.4),
      scene("Cloudy but fresh", 0.7, "mint", 0.35) ] },
    { id: "day", name: "Daytime", fade: 120, pick: null, rec: null, tune: null, scenes: [
      scene("High blue sky", 0.92, "sky", 0.45),
      scene("Spring daylight in Seoul", 0.86, "blossom", 0.35),
      scene("Fresh cloud", 0.82, "mint", 0.35) ] },
    { id: "golden", name: "Golden hour", fade: 120, pick: null, rec: null, tune: null, scenes: [
      scene("Endless gold light", 0.45, "amber", 0.7),
      scene("It's your LA Golden hour", 0.4, "orange", 0.7),
      scene("Late time beach", 0.4, "yellow", 0.6) ] },
    { id: "wind", name: "Wind down", fade: 60, pick: null, rec: null, tune: null, scenes: [
      scene("Sunset", 0.06, "rose", 0.45),
      scene("Orange beach", 0.08, "orange", 0.5),
      scene("Red ocean", 0, "red", 0.3) ] },
    { id: "night", name: "Night", fade: 30, pick: null, rec: null, tune: null, scenes: [
      scene("Lights off", 0, "red", 0),
      scene("Night light", 0, "red", 0.1) ] },
  ];
  const part = (id) => PARTS.find((p) => p.id === id);
  // A part plays the scene you picked, or else the one suggested for where you live
  // (rec: { i, why }), or else its first; at the strengths you set, if you did.
  const sceneIndex = (p) => p.pick ?? p.rec?.i ?? 0;
  const sceneOf = (id) => { const p = part(id); return { ...p.scenes[sceneIndex(p)], ...p.tune }; };

  // Wake-up between 4:30 and 10:00 AM; lights out between 9:00 PM and 1:00 AM (1500 = 1:00 AM
  // the next day). That keeps at least 11 hours between them, so every part has room.
  const LIMITS = { wake: [270, 600], bed: [1260, 1500] };

  const state = {
    wake: 420,
    bed: 1380,
    city: Sky.CHICAGO,   // where you live
    sun: null,           // sunrise and sunset there today
    weather: null,       // the forecast there, once it arrives
    preview: null,       // a time you're looking at (a part, or a played day); null follows the clock
    playing: false,
    sheet: null,
  };

  // The day ---------------------------------------------------------------------------------

  function plan() {
    const sunriseLen = part("sunrise").fade;
    const origin = mod(state.wake - sunriseLen);
    const bed = mod(state.bed - origin) || DAY;
    return {
      origin,
      rel: { sunrise: 0, morning: sunriseLen, day: sunriseLen + 180, golden: bed - 360, wind: bed - 120, night: bed },
    };
  }
  const startOf = (id, p = plan()) => mod(p.origin + p.rel[id]);
  function endOf(id, p = plan()) {
    const next = PARTS[PARTS.findIndex((x) => x.id === id) + 1];
    return next ? startOf(next.id, p) : p.origin;
  }

  function partAt(t, p = plan()) {
    const d = mod(t - p.origin);
    let id = PARTS[0].id;
    for (const x of PARTS) if (d >= p.rel[x.id]) id = x.id;
    return id;
  }

  // A scene as a light: how strong the sunlight is, and the color light's color and strength.
  const OFF = 0.004;
  const asLight = (s) => ({ sun: s.sun, c: s.c, color: s.color, rgb: COLOR[s.color] });
  const blend = (a, b, x) => a.map((v, i) => v + (b[i] - v) * x);
  // Two lights in a straight line. A color that is off takes the other's color, so a color
  // fades in and out rather than through gray.
  function mix(a, b, x) {
    if (x <= 0) return a;
    if (x >= 1) return b;
    const aOn = a.c > OFF, bOn = b.c > OFF;
    return {
      sun: a.sun + (b.sun - a.sun) * x,
      c: a.c + (b.c - a.c) * x,
      rgb: !aOn ? b.rgb : !bOn ? a.rgb : blend(a.rgb, b.rgb, x),
      color: !aOn ? b.color : !bOn ? a.color : x < 0.5 ? a.color : b.color,
    };
  }
  // The light at time t, as a played day shows it. Each part fades in from the one before
  // over its own fade; Sunrise rises over its whole length, to be full at wake-up; Night dims
  // the last minutes before lights out, so the room is dark right at lights out.
  function lightAt(t) {
    const p = plan(), r = p.rel, d = mod(t - p.origin);
    const fade = (id) => part(id).fade;
    const L = (id) => asLight(sceneOf(id));
    const night = L("night");
    if (d < r.morning) return mix(night, L("sunrise"), ease(d / r.morning));
    if (d < r.day) return mix(L("sunrise"), L("morning"), ease((d - r.morning) / fade("morning")));
    if (d < r.golden) return mix(L("morning"), L("day"), ease((d - r.day) / fade("day")));
    if (d < r.wind) return mix(L("day"), L("golden"), ease((d - r.golden) / fade("golden")));
    if (d < r.night) {
      const wind = mix(L("golden"), L("wind"), ease((d - r.wind) / fade("wind")));
      return mix(wind, night, ease((d - (r.night - fade("night"))) / fade("night")));
    }
    return night;
  }

  // How a light shows on the screen: the sunlight as it is (a little light still shows at 1%);
  // the color brighter at low strengths, so a weak color still reads as that color.
  const strength = (v) => (v > OFF ? 0.06 + 0.94 * v : 0);
  const colorStrength = (v) => (v > OFF ? 0.42 + 0.58 * Math.pow(v, 0.6) : 0);

  // Words -----------------------------------------------------------------------------------

  function clock(t) {
    t = mod(Math.round(t));
    const h = Math.floor(t / 60), m = t % 60;
    return { hm: `${h % 12 || 12}:${String(m).padStart(2, "0")}`, ampm: h < 12 ? "AM" : "PM" };
  }
  const fmt = (t) => { const c = clock(t); return `${c.hm} ${c.ampm}`; };   // no break between time and AM
  const pct = (v) => Math.round(v * 100);
  const saySun = (v) => (v > OFF ? `Sunlight ${pct(v)}%` : "Sunlight off");
  const sayColor = (l) => (l.c > OFF ? `${NAMES[l.color]} ${pct(l.c)}%` : "Color off");
  const nowMinutes = () => Sky.clock(state.city.tz).minutes;
  const viewTime = () => (state.preview ?? nowMinutes());
  const rgbCss = (c) => `rgb(${c.map(Math.round).join(" ")})`;

  // The screen ------------------------------------------------------------------------------

  const device = $("device"), screen = $("screen");
  const sunLevel = $("sun-level"), colorLevel = $("color-level");
  const partsRow = $("parts");
  let scale = 1;

  // A small lamp, its head over its base, as the big one (in the scene sheet).
  const MINI_LAMP = '<span class="mini-lamp" aria-hidden="true"><span class="mini-head"></span><span class="mini-base"></span></span>';

  // The day's arc: a curve like the sun's path, low at its ends. t runs 0 to 1 along it,
  // from the first light before wake-up to an hour after lights out.
  const ARC_LOW = 52, ARC_TOP = 8;
  const arcY = (t) => ARC_LOW * ((1 - t) ** 2 + t ** 2) + 2 * t * (1 - t) * (2 * ARC_TOP - ARC_LOW);
  const place = (el, t) => {
    el.style.left = `calc(6px + ${(t * 100).toFixed(3)}% - ${(t * 12).toFixed(3)}px)`;
    el.style.top = `${arcY(t).toFixed(2)}px`;
  };
  const arc = $("arc");
  arc.querySelector(".arc-dots").innerHTML = Array.from({ length: 45 }, () => "<span></span>").join("");
  [...arc.querySelector(".arc-dots").children].forEach((d, i) => place(d, i / 44));

  partsRow.innerHTML = PARTS.map((x) =>
    `<button class="arc-part" type="button" role="radio" data-id="${x.id}" aria-checked="false" tabindex="-1"></button>`).join("");
  const partButtons = [...partsRow.children];

  // A small lamp, lit as a scene lights the big one.
  function paintLamp(el, s) {
    const l = asLight(s);
    el.style.setProperty("--sv", l.sun.toFixed(3));
    el.style.setProperty("--cv", l.c.toFixed(3));
    el.style.setProperty("--on", l.c > OFF ? "1" : "0");
    el.style.setProperty("--g", rgbCss(l.rgb));
  }
  const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };

  // Where a time is along the day's arc (0 to 1).
  const SPAN_AFTER = 60;   // the arc, and a played day, go on an hour after lights out
  const along = (t, p = plan()) => clamp(mod(t - p.origin) / (p.rel.night + SPAN_AFTER), 0, 1);

  // Your day's arc: a dot at each part's start, the mark at the time showing (in the light's
  // color), and the parts before and after the one showing. Only what changed is touched, as
  // this runs every frame while a day plays.
  function paintParts(showing, t, l) {
    const p = plan(), nowId = partAt(nowMinutes(), p);
    const mark = $("arc-mark");
    place(mark, along(t, p));
    mark.style.setProperty("--mark", l.c > OFF ? rgbCss(l.rgb) : "var(--ink)");
    const nowRing = $("arc-now");
    nowRing.hidden = state.preview === null;
    if (!nowRing.hidden) place(nowRing, along(nowMinutes(), p));
    const i = PARTS.findIndex((x) => x.id === showing);
    const prev = PARTS[i - 1], next = PARTS[i + 1];
    $("prev-part").disabled = !prev;
    $("next-part").disabled = !next;
    if (prev) { setText($("prev-name"), prev.name); $("prev-part").setAttribute("aria-label", `See ${prev.name.toLowerCase()}`); }
    if (next) { setText($("next-name"), next.name); $("next-part").setAttribute("aria-label", `See ${next.name.toLowerCase()}`); }
    for (const b of partButtons) {
      const id = b.dataset.id, x = part(id), on = id === showing;
      place(b, along(startOf(id, p), p));
      b.classList.toggle("is-now", id === nowId);
      if (b.getAttribute("aria-checked") !== String(on)) {
        b.setAttribute("aria-checked", String(on));
        b.tabIndex = on ? 0 : -1;
      }
      b.setAttribute("aria-label", `${x.name}, from ${fmt(startOf(id, p))}${id === nowId ? ", now" : ""}: ${sceneOf(id).name}`);
    }
  }

  // A light's number; the head's light and knob and the base's fill and knob follow --sv
  // and --cv on the screen.
  function paintLevel(level, v, text, number) {
    const n = String(pct(v));
    if (number.textContent !== n) number.textContent = n;
    level.classList.toggle("is-off", v <= OFF);
    level.setAttribute("aria-valuenow", n);
    level.setAttribute("aria-valuetext", text);
  }

  let titleFor = "";
  let glow = COLOR.amber;
  function render() {
    const p = plan(), t = viewTime(), id = partAt(t, p);
    // While a day plays, the light as it fades through the day; otherwise the part's own,
    // as you set it.
    const l = state.playing ? lightAt(t) : asLight(sceneOf(id));
    if (l.c > OFF) glow = l.rgb;   // an unlit color keeps the last one, so it fades out in it

    screen.style.setProperty("--cs", colorStrength(l.c).toFixed(3));
    screen.style.setProperty("--g", rgbCss(glow));
    screen.style.setProperty("--sv", l.sun.toFixed(3));
    screen.style.setProperty("--cv", l.c.toFixed(3));

    const x = part(id), i = sceneIndex(x), s = x.scenes[i];
    const suggested = x.rec && x.rec.i === i;
    const key = `${id}:${s.name}:${suggested}`;
    if (key !== titleFor) {
      titleFor = key;
      $("part").textContent = x.name;
      $("scene-name").textContent = s.name;
      $("scene").setAttribute("aria-label", `Scene: ${s.name}${suggested ? `, suggested for ${state.city.name}` : ""}. Change ${x.name.toLowerCase()} scene`);
    }

    setText($("place-time"), fmt(t));
    $("status-time").textContent = clock(nowMinutes()).hm;

    paintLevel(sunLevel, l.sun, saySun(l.sun), $("sun-value"));
    paintLevel(colorLevel, l.c, sayColor(l), $("color-value"));
    paintParts(id, t, l);
    // For screen readers, said again only when it changes (not on every tick of the clock).
    const says = `${x.name}, ${s.name}: ${saySun(l.sun)}, ${sayColor(l)}.`;
    if (!state.playing && $("lamp-says").textContent !== says) $("lamp-says").textContent = says;
  }

  // Where you live, at the top: the weather there now as an icon (the moon once it's dark
  // there), the city, and the time showing. A pin until the forecast arrives.
  function weatherIcon(code, day) {
    if (code == null) return "i-pin";
    if (code <= 1) return day ? "i-sun" : "i-moon";
    if (code === 2) return day ? "w-partly-day" : "w-partly-night";
    if (code === 45 || code === 48) return "w-fog";
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "w-rain";
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "w-snow";
    if (code >= 95) return "w-storm";
    return "w-cloud";
  }
  function paintPlace() {
    const code = state.weather?.code;
    const day = state.sun ? Sky.sunUp(state.sun, nowMinutes()) : true;
    const icon = `#${weatherIcon(code, day)}`, use = $("weather-use");
    if (use.getAttribute("href") !== icon) use.setAttribute("href", icon);
    const words = Sky.sayWeather(code);
    $("place-text").textContent = state.city.name;
    $("place").setAttribute("aria-label", `${state.city.name}${words ? `, ${words}` : ""}. Change where you live`);
  }

  function paintTimes() {
    $("wake-text").textContent = fmt(state.wake);
    $("bed-text").textContent = fmt(state.bed);
    $("times").setAttribute("aria-label", `Wake up ${fmt(state.wake)}. Change your times`);
    $("times-bed").setAttribute("aria-label", `Lights out ${fmt(state.bed)}. Change your times`);
  }

  // The lights ------------------------------------------------------------------------------
  // Turn the head's knob round it, or slide the base's along it (a tap sets it where you
  // tap), or use the arrow keys. It sets that light for the part showing, over the part's
  // scene; the same strengths as the scene's are no change.

  function setLight(id, key, v) {
    const x = part(id), base = x.scenes[sceneIndex(x)];
    const tune = { sun: x.tune?.sun ?? base.sun, c: x.tune?.c ?? base.c };
    tune[key] = Math.round(clamp(v, 0, 1) * 100) / 100;
    x.tune = tune.sun === base.sun && tune.c === base.c ? null : tune;
    render();
  }

  // Where a pointer sets a light, 0 to 1, or null for nowhere (the phone may be scaled in
  // its frame, so it's measured from the drawn box).
  // The head: the angle round its middle, clockwise from lower left (0) to lower right (1),
  // as the knob goes. Near the middle it's no angle yet; in the gap at the bottom, the end
  // the knob was nearer, so a turn past full doesn't jump to off.
  const turnAt = (e, last) => {
    const r = sunLevel.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < r.width * 0.16) return null;
    const deg = Math.atan2(dx, -dy) * 180 / Math.PI;
    let v = Math.abs(deg) > 135 ? (deg > 0 ? 1 : 0) : (deg + 135) / 270;
    if (last != null && Math.abs(v - last) > 0.5) v = last > 0.5 ? 1 : 0;
    return v;
  };
  // The base: how far along it, from the knob's place at off to its place at full.
  const slideAt = (e) => {
    const r = colorLevel.getBoundingClientRect();
    return (e.clientX - r.left - r.height / 2) / (r.width - r.height);
  };

  function makeLevel(level, key, at) {
    let drag = null;
    const follow = (e) => {
      const v = at(e, drag.v);
      if (v == null) return;
      drag.v = clamp(v, 0, 1);
      setLight(drag.id, key, v);
    };
    level.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      e.preventDefault();
      level.focus({ preventScroll: true });
      press();
      drag = { id: partAt(viewTime()), v: null };
      level.setPointerCapture(e.pointerId);
      screen.classList.add("is-instant");
      follow(e);
    });
    level.addEventListener("pointermove", (e) => {
      if (drag) follow(e);
    });
    const end = () => {
      if (!drag) return;
      drag = null;
      screen.classList.remove("is-instant");
      release();
    };
    level.addEventListener("pointerup", end);
    level.addEventListener("pointercancel", end);
    level.addEventListener("keydown", (e) => {
      const id = partAt(viewTime()), v = sceneOf(id)[key];
      const step = { ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05, PageUp: 0.1, PageDown: -0.1 }[e.key];
      const next = step != null ? v + step : e.key === "Home" ? 0 : e.key === "End" ? 1 : null;
      if (next == null) return;
      e.preventDefault();
      takeOver();
      begin();
      setLight(id, key, next);
      settle();
    });
  }
  makeLevel(sunLevel, "sun", turnAt);
  makeLevel(colorLevel, "c", slideAt);

  // Your day --------------------------------------------------------------------------------
  // Tap a part's dot on the arc, or step to the part before or after, to see it (its start
  // time shows in the dial); the one you're in goes back to now.

  function showPart(id) {
    stopPlay();
    state.preview = id === partAt(nowMinutes()) ? null : startOf(id);
    render();
  }
  partsRow.addEventListener("click", (e) => {
    const b = e.target.closest(".arc-part");
    if (b) showPart(b.dataset.id);
  });
  const showing = () => partAt(viewTime());
  const stepPart = (d) => {
    const i = PARTS.findIndex((x) => x.id === showing()), x = PARTS[i + d];
    if (x) showPart(x.id);
  };
  $("prev-part").addEventListener("click", () => stepPart(-1));
  $("next-part").addEventListener("click", () => stepPart(1));
  partsRow.addEventListener("keydown", (e) => {
    const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    const i = partButtons.indexOf(partsRow.querySelector("[aria-checked='true']"));
    const next = partButtons[(i + dir + PARTS.length) % PARTS.length];
    showPart(next.dataset.id);
    next.focus({ preventScroll: true });
  });

  // Play: the whole day, from the first light before wake-up to an hour after lights out,
  // in 12 seconds, then back to now. Press again to stop where it is.
  const PLAY_MS = 12000;
  let playRaf = 0;
  function setPlayButton() {
    $("play-icon").setAttribute("href", state.playing ? "#i-pause" : "#i-play");
    $("play-label").textContent = state.playing ? "Pause" : "Play";   // read by screen readers
    $("play").setAttribute("aria-label", state.playing ? "Pause the day" : "Play your day");
  }
  // keep: stay on the part the played day is at (stopped by hand), rather than going to now.
  function stopPlay(keep = false) {
    if (!state.playing) return;
    cancelAnimationFrame(playRaf);
    state.playing = false;
    screen.classList.remove("is-instant");
    if (keep && state.preview !== null) {   // null: stopped before its first frame, so still now
      const id = partAt(state.preview);
      state.preview = id === partAt(nowMinutes()) ? null : startOf(id);
    }
    setPlayButton();
  }
  function play() {
    if (state.playing) { stopPlay(true); render(); return; }
    commit();
    const p = plan(), from = p.origin, span = p.rel.night + SPAN_AFTER;
    state.playing = true;
    screen.classList.add("is-instant");
    setPlayButton();
    const t0 = performance.now();
    const step = (now) => {
      const x = Math.min(1, (now - t0) / PLAY_MS);
      state.preview = mod(from + span * x);
      if (x >= 1) {
        stopPlay();
        state.preview = null;
      } else {
        playRaf = requestAnimationFrame(step);
      }
      render();
    };
    playRaf = requestAnimationFrame(step);
  }
  $("play").addEventListener("click", play);
  // Something else taken in hand while a day plays stops it where it is.
  function takeOver() { stopPlay(true); }

  // Scenes, in their sheet ------------------------------------------------------------------
  // For the part showing when it opened: its hours, then one row per scene, each with its
  // small lamp; the suggested one says why. Picking one changes the lamp right away.

  let sheetPart = "golden";
  function renderScenes() {
    const x = part(sheetPart), on = sceneIndex(x), rec = x.rec ? x.rec.i : -1;
    $("scene-title").textContent = x.name;
    $("scene-when").textContent = `${fmt(startOf(sheetPart))} – ${fmt(endOf(sheetPart))}`;
    $("scenes").innerHTML = x.scenes.map((s, i) => {
      const lit = i === on ? { ...s, ...x.tune } : s;
      return `<button class="scene-option" type="button" role="radio" aria-checked="${i === on}" tabindex="${i === on ? 0 : -1}" data-i="${i}">
        ${MINI_LAMP}
        <span class="scene-text">
          ${i === rec ? `<span class="scene-tag">Suggested for ${esc(state.city.name)}</span>` : ""}
          <span class="scene-option-name">${esc(s.name)}</span>
          ${i === rec ? `<span class="scene-why">${esc(x.rec.why)}</span>` : ""}
        </span>
        <svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>
      </button>`;
    }).join("");
    [...$("scenes").children].forEach((b, i) => paintLamp(b.querySelector(".mini-lamp"), i === on ? { ...x.scenes[i], ...x.tune } : x.scenes[i]));
  }
  function pickScene(i) {
    const x = part(sheetPart);
    // The suggested scene again: follow the suggestion (and its updates) again.
    x.pick = x.rec && i === x.rec.i ? null : i;
    x.tune = null;   // a scene comes with its own strengths
    renderScenes();
    render();
    remember();   // kept at once, sheet open or not (Undo still takes the whole visit back)
  }
  for (const id of ["scene", "scene-more"]) {
    $(id).addEventListener("click", (e) => {
      sheetPart = partAt(viewTime());
      renderScenes();
      openSheet("scene-sheet", e.currentTarget);
    });
  }
  $("scenes").addEventListener("click", (e) => {
    const b = e.target.closest(".scene-option");
    if (!b) return;
    pickScene(+b.dataset.i);
    closeSheet();
  });
  $("scenes").addEventListener("keydown", (e) => {
    const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!dir) return;
    const rows = [...$("scenes").children], i = rows.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const next = (i + dir + rows.length) % rows.length;
    pickScene(next);
    $("scenes").children[next].focus({ preventScroll: true });
  });

  // Sheets ----------------------------------------------------------------------------------
  // Everything done in one visit to a sheet is one change, to undo at once.

  let opener = null;
  function openSheet(id, from) {
    stopPlay(true);
    render();
    commit();
    begin();
    opener = from;
    state.sheet = id;
    $(id).classList.add("is-open");
    screen.classList.add("has-sheet");
    const first = $(id).querySelector("input, [aria-checked='true']") || $(id).querySelector("h2");
    setTimeout(() => first.focus({ preventScroll: true }), 60);
  }
  function closeSheet() {
    if (!state.sheet) return;
    if (state.sheet === "city-sheet") stopSearch();
    $(state.sheet).classList.remove("is-open");
    screen.classList.remove("has-sheet");
    state.sheet = null;
    commit();
    if (opener) opener.focus({ preventScroll: true });
  }
  for (const b of document.querySelectorAll("[data-close]")) b.addEventListener("click", closeSheet);
  $("scrim").addEventListener("click", closeSheet);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });

  // Your times
  function renderTimes() {
    $("wake-value").textContent = fmt(state.wake);
    $("bed-value").textContent = fmt(state.bed);
    for (const b of document.querySelectorAll(".step")) {
      const [lo, hi] = LIMITS[b.dataset.field];
      const next = state[b.dataset.field] + +b.dataset.step;
      b.disabled = next < lo || next > hi;
    }
  }
  for (const id of ["times", "times-bed"]) {
    $(id).addEventListener("click", (e) => {
      renderTimes();
      openSheet("times-sheet", e.currentTarget);
    });
  }
  $("times-sheet").addEventListener("click", (e) => {
    const b = e.target.closest(".step");
    if (!b || b.disabled) return;
    const f = b.dataset.field;
    state[f] = clamp(state[f] + +b.dataset.step, ...LIMITS[f]);
    state.preview = null;
    renderTimes();
    paintTimes();
    replan();
  });

  // Where you live --------------------------------------------------------------------------
  // The sun's times in your city today, its forecast, and your times give each part of the
  // day a suggested scene and a sentence why (sky.js). Planned again when any of those
  // change, and when the city's date turns over.

  let plannedFor = "";
  const cityDate = () => { const c = Sky.clock(state.city.tz); return `${c.year}-${c.month}-${c.day}`; };
  function replan() {
    plannedFor = cityDate();
    state.sun = Sky.sun(state.city);
    const p = plan(), win = {};
    PARTS.forEach((x, n) => {
      const next = PARTS[n + 1];
      win[x.id] = [p.origin + p.rel[x.id], p.origin + (next ? p.rel[next.id] : DAY)];
    });
    const recs = Sky.recommend({ city: state.city, wake: state.wake, win, sun: state.sun, weather: state.weather, fmt });
    for (const x of PARTS) {
      const r = recs[x.id];
      const i = r ? x.scenes.findIndex((s) => s.name === r.scene) : -1;
      x.rec = i < 0 ? null : { i, why: r.why };
    }
    if (state.sheet === "scene-sheet") renderScenes();
    paintPlace();
    paintTimes();
    render();
  }

  // The forecast: when the city changes, and every half hour. Without it (offline, or the
  // service is down) the plan goes on the sun alone.
  let weatherCtrl = null, weatherTried = 0;
  async function loadWeather() {
    weatherCtrl?.abort();
    const ctrl = (weatherCtrl = new AbortController());
    const city = state.city;
    weatherTried = Date.now();
    try {
      const w = await Sky.weather(city, ctrl.signal);
      if (city !== state.city) return;
      state.weather = w;
      replan();
    } catch {
      /* keep the last forecast, if any */
    }
  }

  let chosen = false;   // the visitor picked a city (or one was saved): don't replace it with a guess
  // picked: a city the visitor chose, so a new place starts from its suggestions. A guess
  // keeps the scenes and strengths, which may have been recalled from the last visit.
  function setCity(city, picked = true) {
    state.city = city;
    state.weather = null;
    if (picked) {
      for (const x of PARTS) { x.pick = null; x.tune = null; }
    } else {
      // The guess stands in for the place the visit began with, so Undo doesn't go back to it.
      for (const u of [...undos, pending]) if (u && !u.chosen) u.state.city = city;
    }
    replan();
    loadWeather();
  }

  // Remembered between visits, in this browser only: where you live (once you chose it), your
  // two times, and each part's scene and strengths if you changed them.
  const KEY = "light-life";
  function remember() {
    const parts = {};
    for (const x of PARTS) if (x.pick !== null || x.tune) parts[x.id] = { scene: x.pick === null ? null : x.scenes[x.pick].name, tune: x.tune };
    try { localStorage.setItem(KEY, JSON.stringify({ city: chosen ? state.city : null, wake: state.wake, bed: state.bed, parts })); } catch { /* private mode */ }
  }
  function recall() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* nothing saved */ }
    if (!saved || typeof saved !== "object") return;
    for (const f of ["wake", "bed"]) {
      const v = saved[f];
      if (Number.isInteger(v) && v % 15 === 0 && v >= LIMITS[f][0] && v <= LIMITS[f][1]) state[f] = v;
    }
    const c = saved.city;
    if (c && typeof c.name === "string" && Number.isFinite(c.lat) && Number.isFinite(c.lon) && typeof c.tz === "string" && Sky.validZone(c.tz)) {
      state.city = { name: c.name, region: String(c.region || ""), country: String(c.country || ""), lat: c.lat, lon: c.lon, tz: c.tz };
      chosen = true;
    }
    const parts = saved.parts && typeof saved.parts === "object" ? saved.parts : {};
    for (const x of PARTS) {
      const p = parts[x.id];
      if (!p || typeof p !== "object") continue;
      const i = x.scenes.findIndex((s) => s.name === p.scene);
      if (i >= 0) x.pick = i;
      const tune = {};
      for (const k of ["sun", "c"]) {
        const v = p.tune?.[k];
        if (Number.isFinite(v) && v >= 0 && v <= 1) tune[k] = v;
      }
      if (Object.keys(tune).length === 2) x.tune = tune;
    }
  }

  // Undo ----------------------------------------------------------------------------------------
  // No Save: every change keeps itself, and Play is the preview, so a change goes: make it,
  // play the day to see it, and Undo if you don't like it. Undo takes back one change at a
  // time, back to how the visit began. A change is one gesture: a drag from press to let-go,
  // a run of arrow keys, or all you do in one visit to a sheet. Undo goes back to the time
  // that was showing when the change was made, so you see it come undone.
  const undos = [];
  let pending = null, settleTimer = 0;
  let held = false;   // a light is being dragged
  const snap = () => ({ city: state.city, chosen, wake: state.wake, bed: state.bed, parts: PARTS.map((x) => ({ pick: x.pick, tune: x.tune && { sun: x.tune.sun, c: x.tune.c } })) });
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function begin() { if (!pending) pending = { state: snap(), chosen, view: state.preview }; }
  function press() { takeOver(); commit(); begin(); held = true; }
  function release() { held = false; commit(); }
  function commit() {
    clearTimeout(settleTimer);
    if (!pending) return;
    const was = pending;
    pending = null;
    if (same(was.state, snap())) return;
    undos.push(was);
    if (undos.length > 50) undos.shift();
    remember();
    paintUndo();
  }
  function settle() { clearTimeout(settleTimer); settleTimer = setTimeout(commit, 700); }
  function undo() {
    commit();
    const was = undos.pop();
    if (!was) return;
    takeOver();
    const s = was.state, moved = s.city !== state.city;
    state.city = s.city;
    chosen = was.chosen;
    state.wake = s.wake;
    state.bed = s.bed;
    PARTS.forEach((x, n) => { x.pick = s.parts[n].pick; x.tune = s.parts[n].tune; });
    state.preview = was.view;
    if (moved) state.weather = null;
    remember();
    replan();
    if (moved) loadWeather();
    paintUndo();
  }
  function paintUndo() {
    const b = $("undo"), on = undos.length > 0;
    b.classList.toggle("is-on", on);
    // The button goes away with the last change: the day's row keeps the keyboard.
    if (!on && document.activeElement === b) partsRow.querySelector("[aria-checked='true']")?.focus({ preventScroll: true });
  }
  $("undo").addEventListener("click", undo);
  document.addEventListener("keydown", (e) => {
    if ((e.key || "").toLowerCase() !== "z" || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return;
    if (state.sheet || held || !(undos.length || pending)) return;   // in the city search, Undo is the field's
    e.preventDefault();
    undo();
  });

  // Where you live: the search ----------------------------------------------------------------

  const input = $("city-input"), results = $("city-results"), status = $("city-status");
  let found = [], active = -1, searchCtrl = null, searchTimer = 0;
  const sameCity = (a, b) => a.name === b.name && a.tz === b.tz && Math.abs(a.lat - b.lat) < 0.05 && Math.abs(a.lon - b.lon) < 0.05;

  function showCities(cities, note = "", first = 0) {
    found = cities;
    status.textContent = note;
    results.innerHTML = cities.map((c, i) => {
      const where = [c.region, c.country].filter(Boolean).join(", ");
      const current = sameCity(c, state.city);
      return `<li class="result" role="option" id="city-${i}" data-i="${i}" aria-selected="false">
        <span class="result-text"><span class="result-name">${esc(c.name)}</span>${where ? `<span class="result-where">${esc(where)}</span>` : ""}</span>
        ${current ? '<svg class="icon" aria-hidden="true"><use href="#i-check"/></svg><span class="visually-hidden">, where you live now</span>' : ""}
      </li>`;
    }).join("");
    input.setAttribute("aria-expanded", String(cities.length > 0));
    setActive(cities.length ? first : -1);
  }
  // The row Enter picks (and arrow keys move), kept in view by scrolling the list only:
  // scrollIntoView would scroll the portfolio page round the frame too.
  function setActive(i) {
    active = i;
    [...results.children].forEach((li, n) => {
      li.classList.toggle("is-active", n === i);
      li.setAttribute("aria-selected", String(n === i));
    });
    if (i < 0) { input.removeAttribute("aria-activedescendant"); return; }
    input.setAttribute("aria-activedescendant", `city-${i}`);
    const li = results.children[i];
    if (li.offsetTop < results.scrollTop) results.scrollTop = li.offsetTop;
    else if (li.offsetTop + li.offsetHeight > results.scrollTop + results.clientHeight) results.scrollTop = li.offsetTop + li.offsetHeight - results.clientHeight;
  }
  function stopSearch() {
    clearTimeout(searchTimer);
    searchCtrl?.abort();
  }
  function choose(city) {
    if (!city) return;
    chosen = true;
    state.preview = null;
    if (!sameCity(city, state.city)) setCity(city);
    closeSheet();
  }

  $("place").addEventListener("click", (e) => {
    input.value = "";
    showCities([state.city], "", -1);
    openSheet("city-sheet", e.currentTarget);
  });
  input.addEventListener("input", () => {
    stopSearch();
    const q = input.value.trim();
    if (q.length < 2) { showCities([state.city], "", -1); return; }
    searchTimer = setTimeout(async () => {
      const ctrl = (searchCtrl = new AbortController());
      try {
        const cities = await Sky.search(q, ctrl.signal);
        if (!ctrl.signal.aborted) showCities(cities, cities.length ? "" : `No city called “${q}”. Try another spelling.`);
      } catch {
        if (!ctrl.signal.aborted) showCities([], "Can't search right now. Check your connection and try again.");
      }
    }, 250);
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!found.length) return;
      e.preventDefault();
      const d = e.key === "ArrowDown" ? 1 : -1;
      setActive(active < 0 ? (d > 0 ? 0 : found.length - 1) : (active + d + found.length) % found.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (active >= 0) choose(found[active]);
    }
  });
  results.addEventListener("click", (e) => {
    const li = e.target.closest(".result");
    if (li) choose(found[+li.dataset.i]);
  });

  // Fit the phone to its frame -----------------------------------------------------------------
  // In the portfolio's frame, the 390 x 844 phone scales to fill it. Opened on its own: on a
  // phone the screen fills it; on a computer the phone stands in the window at up to full size.

  const inFrame = window.self !== window.top;
  function fit() {
    const root = document.documentElement;
    const fill = !inFrame && window.innerWidth <= 520;
    root.classList.toggle("is-fill", fill);
    root.classList.toggle("is-alone", !inFrame);
    if (fill) {
      scale = 1;
      device.style.transform = "";
    } else {
      const room = inFrame ? 0 : 48;
      scale = Math.min((window.innerWidth - room) / W, (window.innerHeight - room) / H, inFrame ? Infinity : 1);
      device.style.transform = `translate(-50%, -50%) scale(${scale})`;
    }
  }
  window.addEventListener("resize", fit);

  // Follow the clock while nothing else is showing; plan again when the city's day turns
  // over; fetch the forecast again every half hour.
  setInterval(() => {
    if (cityDate() !== plannedFor) replan();
    if (Date.now() - weatherTried > 30 * 60 * 1000) loadWeather();
    if (!state.playing) render();
  }, 15000);

  recall();
  fit();
  replan();
  loadWeather();

  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove("is-loading")));

  // The first time the screen is in view (the frame may load before it's scrolled to), the
  // lamp comes on and the rulers light up to where they are.
  function wake() {
    screen.classList.add("is-waking");
    screen.classList.remove("is-intro");
    setTimeout(() => screen.classList.remove("is-waking"), 1500);
  }
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    screen.classList.add("is-intro");
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { io.disconnect(); setTimeout(wake, 350); }
      }, { threshold: 0.5 });
      io.observe(screen);
    } else {
      setTimeout(wake, 350);
    }
  }
  // No city yet: guess it from the computer's time zone, without asking for location.
  if (!chosen) Sky.guess().then((city) => { if (!chosen && !sameCity(city, state.city)) setCity(city, false); });
})();
