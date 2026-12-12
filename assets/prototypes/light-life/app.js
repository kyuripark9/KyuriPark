/* Light Life, phone prototype. Redrawn on 2026-12-08 (the user's asks: the last versions were
   hard to read, not well made, then "crude", not the moodboard's mood, not current; "intuitive
   and clean", after their moodboard).

   The idea it shows: the lamp runs a whole day of light from two times, wake-up and lights
   out, changing slowly from one part of the day to the next, and suggests each part's scene
   from the sun and the weather where you live (sky.js). One screen, top to bottom:
   - where you live: the weather there and the city;
   - what's playing, on one line: the part of the day (tap it for its scenes);
   - the lamp, its black head round a round glass lit by the sunlight over its long base
     the color full from the middle out, its two lights set the same way: a scale of close long ticks,
     solid as far as the light is strong, a needle at it, its number. The head is
     the sunlight (which shines on you), its scale round its glass, turned like a dimmer;
     the base is the color (which colors your space; turned by hand on the lamp itself,
     never in the app), its scale along its glass, slid. Each sets that light for the part of the day showing;
   - your day as a graph of its light from the first light to after lights out, a bar
     every few minutes as tall as the sunlight then, the part showing in its color, and a
     playhead at the time showing with the time over it in a black pill, to drag through
     the day; under it, the part before, Play (the whole day in 12 seconds) and the part
     after.
   Every change keeps itself (in this browser); Undo (an arrow at the top) takes changes
   back; Now, beside it, goes back to now from another time.
   Each scene (a light) has a name of its own, given 2026-12-11 for the title (the 2023 app's
   were place-and-moment names, such as "Morning walk in Sydney").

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
      scene("First blush", 0.25, "rose", 0.5),
      scene("Prairie dawn", 0.35, "amber", 0.55),
      scene("Blue mist", 0.3, "sky", 0.4) ] },
    { id: "morning", name: "Morning", fade: 60, pick: null, rec: null, tune: null, scenes: [
      scene("Soft sand", 0.66, "sand", 0.4),
      scene("Harbor morning", 0.75, "sky", 0.4),
      scene("Mint breeze", 0.7, "mint", 0.35) ] },
    { id: "day", name: "Daytime", fade: 120, pick: null, rec: null, tune: null, scenes: [
      scene("Open sky", 0.92, "sky", 0.45),
      scene("Cherry noon", 0.86, "blossom", 0.35),
      scene("Leaf light", 0.82, "mint", 0.35) ] },
    { id: "golden", name: "Golden hour", fade: 120, pick: null, rec: null, tune: null, scenes: [
      scene("Honey hour", 0.45, "amber", 0.7),
      scene("Tangerine drive", 0.4, "orange", 0.7),
      scene("Lemon shore", 0.4, "yellow", 0.6) ] },
    { id: "wind", name: "Wind down", fade: 60, pick: null, rec: null, tune: null, scenes: [
      scene("Pink dusk", 0.06, "rose", 0.45),
      scene("Campfire", 0.08, "orange", 0.5),
      scene("Embers", 0, "red", 0.3) ] },
    { id: "night", name: "Night", fade: 30, pick: null, rec: null, tune: null, scenes: [
      scene("Deep sleep", 0, "red", 0),
      scene("Firefly", 0, "red", 0.1) ] },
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
  // While the app shows itself at work on Light Life's page ("Shown at work", below): what it
  // changes then is never kept, nor put on Undo, and nothing takes the keyboard's focus.
  const demo = { on: false, run: 0, saved: null };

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
  const graph = $("graph");
  let scale = 1;

  // The two scales, as close long ticks (drawn here so each is a line): the head's 101 round
  // inside its glass, one a percent, every 2.7 degrees from lower left to lower right, in its
  // 100 x 100; the base's 41 along its glass, one every 2.5 percent. Each twice: the ticks
  // the light hasn't reached, in gray, and over them the lit ones, in the light's color,
  // shown as far as the light goes (app.css).
  const ticks = (lines, box, fit = "") => ["off", "on"].map((k) =>
    `<svg class="${k}" viewBox="${box}"${fit} aria-hidden="true">${lines}</svg>`).join("");
  const ring = Array.from({ length: 101 }, (_, i) => {
    const a = (-135 + i * 2.7) * Math.PI / 180, s = Math.sin(a), c = -Math.cos(a);
    return `<line x1="${(50 + s * 33.6).toFixed(2)}" y1="${(50 + c * 33.6).toFixed(2)}" x2="${(50 + s * 41.4).toFixed(2)}" y2="${(50 + c * 41.4).toFixed(2)}"/>`;
  }).join("");
  // The base's box reaches half a step past its first and last tick, so neither is cut.
  const row = Array.from({ length: 41 }, (_, i) => `<line x1="${i * 10}" y1="0" x2="${i * 10}" y2="10"/>`).join("");
  sunLevel.querySelector(".scale").innerHTML = ticks(ring, "0 0 100 100");
  colorLevel.querySelector(".scale").innerHTML = ticks(row, "-5 0 410 10", ' preserveAspectRatio="none"');

  // The day's graph: a bar every few minutes, from the first light before wake-up to an hour
  // after lights out.
  const BARS = 64;
  $("graph-bars").innerHTML = Array.from({ length: BARS }, (_, i) =>
    `<span style="left:${(i / (BARS - 1) * 100).toFixed(3)}%"></span>`).join("");
  const bars = [...$("graph-bars").children];
  // A light's piece of a bar: 3px at 1%, 28px at 100%; 3px between the two; a 2px stub when
  // both are off. Both pieces at their fullest fill the bars' 60px but for a pixel.
  const BAR_MIN = 3, BAR_PER = 25, BAR_GAP = 3, BAR_STUB = 2;

  // A scene's tile, lit as the scene lights the lamp.
  function paintLamp(el, s) {
    const l = asLight(s);
    el.style.setProperty("--sv", l.sun.toFixed(3));
    el.style.setProperty("--cv", l.c.toFixed(3));
    el.style.setProperty("--cs", colorStrength(l.c).toFixed(3));
    el.style.setProperty("--g", rgbCss(l.rgb));
  }
  const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };

  // Where a time is along the day's graph (0 to 1), and the time at a place along it.
  const SPAN_AFTER = 60;   // the graph, and a played day, go on an hour after lights out
  const spanOf = (p) => p.rel.night + SPAN_AFTER;
  const along = (t, p = plan()) => clamp(mod(t - p.origin) / spanOf(p), 0, 1);
  const timeAlong = (x, p = plan()) => mod(p.origin + clamp(x, 0, 1) * spanOf(p));

  // Your day: each bar the two lights then, stacked as the lamp stands, the sunlight under,
  // gray, and the color over it, in its color, each as tall as that light is strong, on one
  // scale (sized again only when the day or its scenes change); a light that's off leaves no
  // piece, and with both off a short stub keeps the day's line; the part showing darker and
  // fuller than the rest; the playhead at the time showing
  // (sweep: where the opening sweep has it), the time over it kept inside the graph; a tick
  // at now while another time shows; the parts before and after the one showing. Only what
  // changed is touched, as this runs every frame while a day plays.
  let barsFor = "";
  let sweep = null;
  function paintDay(showing, t) {
    const p = plan(), span = spanOf(p);
    const key = JSON.stringify([p, PARTS.map((x) => sceneOf(x.id))]);
    if (key !== barsFor) {
      barsFor = key;
      bars.forEach((b, i) => {
        const at = p.origin + span * i / (BARS - 1), l = lightAt(at), own = sceneOf(partAt(at, p));
        const sun = l.sun > OFF ? BAR_MIN + BAR_PER * l.sun : 0;
        const color = l.c > OFF ? BAR_MIN + BAR_PER * l.c : 0;
        b.style.setProperty("--s", `${(sun || color ? sun : BAR_STUB).toFixed(1)}px`);
        b.style.setProperty("--c", `${color.toFixed(1)}px`);
        b.style.setProperty("--c-at", `${(sun ? sun + BAR_GAP : 0).toFixed(1)}px`);
        // In its part's color (while it fades in from the part before, too), never a blend.
        b.style.setProperty("--k", rgbCss(COLOR[own.c > OFF ? own.color : l.color]));
      });
    }
    bars.forEach((b, i) => b.classList.toggle("is-showing", partAt(p.origin + span * i / (BARS - 1), p) === showing));

    const x = sweep ?? along(t, p);
    $("playhead").style.left = `${(x * 100).toFixed(3)}%`;
    const label = $("playhead-time");
    setText(label, fmt(sweep === null ? t : timeAlong(sweep, p)));
    // The time centered over the playhead, but never past the graph's ends.
    const w = graph.clientWidth, lw = label.offsetWidth;
    const shift = clamp(x * w - lw / 2, 0, Math.max(0, w - lw)) - x * w;
    label.style.setProperty("--shift", `${shift.toFixed(1)}px`);

    const nowTick = $("graph-now");
    nowTick.hidden = state.preview === null || sweep !== null;
    if (!nowTick.hidden) nowTick.style.left = `${(along(nowMinutes(), p) * 100).toFixed(3)}%`;
    $("back-now").classList.toggle("is-on", state.preview !== null && !state.playing);

    graph.setAttribute("aria-valuenow", String(Math.round(along(t, p) * 100)));
    graph.setAttribute("aria-valuetext", `${fmt(t)}, ${part(showing).name}${state.preview === null ? ", now" : ""}`);

    const i = PARTS.findIndex((x) => x.id === showing);
    const prev = PARTS[i - 1], next = PARTS[i + 1];
    $("prev-part").disabled = !prev;
    $("next-part").disabled = !next;
    if (prev) { setText($("prev-name"), prev.name); $("prev-part").setAttribute("aria-label", `See ${prev.name.toLowerCase()}`); }
    if (next) { setText($("next-name"), next.name); $("next-part").setAttribute("aria-label", `See ${next.name.toLowerCase()}`); }
  }

  // A light's number; the head's glass, scale and needle and the base's glass, scale and needle
  // follow --sv and --cv on the screen.
  function paintLevel(level, v, text, number) {
    const n = String(pct(v));
    if (number.textContent !== n) number.textContent = n;
    level.classList.toggle("is-off", v <= OFF);
    level.setAttribute("aria-valuenow", n);
    level.setAttribute("aria-valuetext", text);
  }

  // The sky outside, round the lamp's own light (the user's asks of 2026-12-11: the black
  // round the head may change with the situation; then, a dark tint being too little, the
  // day's situation must be felt): the head's frame is the sky where you live at the time
  // showing. Its colors from the top down to the horizon (black at night, indigo before
  // sunrise, peach on the horizon as it comes up, blue by day, gold low at golden hour, red
  // low as it sets, violet at dusk); the sun's light, a wide soft glow from where the sun
  // is (from the lower left corner at sunrise over the top at noon to the lower right at
  // sunset, as the head's needle turns), no disc; that hour's clouds gray it all and hide the
  // sun's glow, rain makes it darker and cooler, snow paler. Color and gradient only, no
  // pictures of things (the user found a sun disc and stars "유아틱"). The stops hold their places from sunrise and sunset; a short
  // winter day squeezes the blue between.
  const SKY = {
    night: [[7, 8, 13], [18, 22, 36]],
    before: [[18, 22, 51], [58, 52, 99]],
    rise: [[44, 58, 110], [240, 154, 120]],
    morning: [[63, 114, 182], [169, 205, 234]],
    day: [[47, 111, 194], [158, 200, 239]],
    golden: [[74, 95, 147], [244, 176, 98]],
    set: [[42, 44, 92], [238, 106, 69]],
    dusk: [[22, 25, 54], [91, 61, 108]],
  };
  const SUN_HIGH = [255, 243, 207], SUN_LOW = [255, 176, 112];
  const gray = (c, x) => { const y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return blend(c, [y, y, y], x); };
  function skyAt(t) {
    const s = state.sun;
    const hour = state.weather?.hours?.[Math.floor(t / 60)];
    const cloud = Number.isFinite(hour?.cloud) ? clamp(hour.cloud / 100, 0, 1) : 0, code = hour?.code ?? 0;
    const rain = (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;
    const snow = (code >= 71 && code <= 77) || code === 85 || code === 86;
    let sky = SKY.night, sun = null;
    if (s?.polar === "day") { sky = SKY.day; sun = 0.5; }
    else if (s && !s.polar) {
      const R = s.rise, S = s.set, mid = (R + S) / 2;
      const stops = [
        [R - 75, SKY.night], [R - 35, SKY.before], [R, SKY.rise],
        [Math.min(R + 45, mid), SKY.morning], [Math.min(R + 120, mid), SKY.day],
        [Math.max(S - 120, mid), SKY.day], [Math.max(S - 50, mid), SKY.golden],
        [S, SKY.set], [S + 30, SKY.dusk], [S + 75, SKY.night],
      ];
      if (t > stops[0][0] && t < stops[stops.length - 1][0]) {
        const i = stops.findIndex(([at]) => at > t);
        const [a, ca] = stops[i - 1], [b, cb] = stops[i];
        const x = b > a ? (t - a) / (b - a) : 1;
        sky = [blend(ca[0], cb[0], x), blend(ca[1], cb[1], x)];
      }
      if (t >= R - 8 && t <= S + 8) sun = clamp((t - R) / (S - R), 0, 1);
    }
    // Under clouds the sky goes gray, most of the way when it's overcast; in rain darker and
    // cooler, in snow paler toward a cold white.
    let top = gray(sky[0], cloud * 0.85), low = gray(sky[1], cloud * 0.85);
    if (rain) { top = blend(top, [46, 56, 70], 0.35).map((v) => v * 0.82); low = blend(low, [86, 98, 114], 0.35).map((v) => v * 0.82); }
    if (snow) { top = blend(top, [178, 188, 202], 0.4); low = blend(low, [226, 231, 238], 0.5); }
    // The sun's light: a wide soft glow centered just outside the head, round it as the
    // needle goes, so its light comes in from that side.
    let sunX = 50, sunY = 0, sunA = 0, sunC = SUN_HIGH;
    if (sun != null) {
      const th = (-135 + 270 * sun) * Math.PI / 180;
      const r = 0.62;
      sunX = 50 + r * 100 * Math.sin(th);
      sunY = 50 - r * 100 * Math.cos(th);
      const t0 = s?.polar ? 1 : clamp(Math.min(t - (s.rise - 8), s.set + 8 - t) / 16, 0, 1);
      sunA = t0 * (1 - cloud * 0.85);
      sunC = blend(SUN_LOW, SUN_HIGH, clamp(Math.sin(Math.PI * sun) * 2.2, 0, 1));
    }
    // In the lamp's frame the outside is told in light and dark, so the lamp's own lights (the
    // glass's white, the base's color) stay the only color on the screen (the user found a
    // colorful sky hard to tell from the color light, 2026-12-11): each tone most of the way
    // to a gray as light as it, and darkened, from black at night to a graphite by day; the
    // sun's glow a pale warm white.
    const tone = (c) => gray(c, 0.76).map((v) => v * 0.6);
    return { top: tone(top), low: tone(low), sunX, sunY, sunA: sunA * 0.6, sunC: gray(sunC, 0.6) };
  }
  let frameSky = null;   // as last painted, for the lamp beside (tell)
  function paintSky(t) {
    const k = frameSky = skyAt(t), st = screen.style;
    st.setProperty("--sky-top", rgbCss(k.top));
    st.setProperty("--sky-low", rgbCss(k.low));
    st.setProperty("--sun-x", `${k.sunX.toFixed(1)}%`);
    st.setProperty("--sun-y", `${k.sunY.toFixed(1)}%`);
    st.setProperty("--sun-a", k.sunA.toFixed(3));
    st.setProperty("--sun-c", rgbCss(k.sunC));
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
    paintSky(t);

    const x = part(id), i = sceneIndex(x), s = x.scenes[i];
    const suggested = x.rec && x.rec.i === i;
    const key = `${id}:${s.name}:${suggested}`;
    if (key !== titleFor) {
      titleFor = key;
      // The title is the light playing, by its own name (the user's ask of 2026-12-11: not
      // the part of the day, a plain fact, but the light you're using); the part names the
      // scene sheet and lights its stretch of the graph.
      $("part").textContent = s.name;
      $("scene").setAttribute("aria-label", `${s.name}, ${x.name}${suggested ? `, suggested for ${state.city.name}` : ""}. Change the light`);
    }

    $("status-time").textContent = clock(nowMinutes()).hm;

    paintLevel(sunLevel, l.sun, saySun(l.sun), $("sun-value"));
    paintLevel(colorLevel, l.c, sayColor(l), $("color-value"));
    paintDay(id, t);
    // For screen readers, said again only when it changes (not on every tick of the clock).
    const says = `${x.name}, ${s.name}: ${saySun(l.sun)}, ${sayColor(l)}.`;
    if (!state.playing && !demo.on && $("lamp-says").textContent !== says) $("lamp-says").textContent = says;
    tell(t, l);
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
  // Turn the head's needle round it, or slide the base's along it (a tap sets it where you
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
  // as the needle goes. Near the middle it's no angle yet; in the gap at the bottom, the end
  // the needle was nearer, so a turn past full doesn't jump to off.
  const turnAt = (e, last) => {
    const r = sunLevel.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < r.width * 0.16) return null;
    const deg = Math.atan2(dx, -dy) * 180 / Math.PI;
    let v = Math.abs(deg) > 135 ? (deg > 0 ? 1 : 0) : (deg + 135) / 270;
    if (last != null && Math.abs(v - last) > 0.5) v = last > 0.5 ? 1 : 0;
    return v;
  };
  // The base: how far along its scale, from the needle's place at off to its place at full.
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
  // Drag the playhead along the graph (a tap moves it there) to see any time of the day, or
  // step to the part before or after (its start). Now, at the top, goes back to now; so does
  // landing in now's own part by stepping.

  function showPart(id) {
    stopPlay();
    state.preview = id === partAt(nowMinutes()) ? null : startOf(id);
    render();
  }
  function showTime(t) {
    state.preview = t;
    render();
  }
  function backToNow() {
    stopPlay();
    state.preview = null;
    render();
  }
  const showing = () => partAt(viewTime());
  const stepPart = (d) => {
    const i = PARTS.findIndex((x) => x.id === showing()), x = PARTS[i + d];
    if (x) showPart(x.id);
  };
  $("prev-part").addEventListener("click", () => stepPart(-1));
  $("next-part").addEventListener("click", () => stepPart(1));
  $("back-now").addEventListener("click", backToNow);

  {
    let dragging = false;
    const at = (e) => {
      const r = graph.getBoundingClientRect();
      return timeAlong((e.clientX - r.left) / r.width);
    };
    graph.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      e.preventDefault();
      graph.focus({ preventScroll: true });
      stopPlay();
      dragging = true;
      graph.setPointerCapture(e.pointerId);
      showTime(at(e));
    });
    graph.addEventListener("pointermove", (e) => { if (dragging) showTime(at(e)); });
    const end = () => { dragging = false; };
    graph.addEventListener("pointerup", end);
    graph.addEventListener("pointercancel", end);
    // Arrow keys: 15 minutes; Page keys: the part before or after; Home and End: the day's ends.
    graph.addEventListener("keydown", (e) => {
      const p = plan(), t = viewTime();
      const step = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15 }[e.key];
      if (step != null) {
        e.preventDefault();
        stopPlay();
        showTime(timeAlong(along(t, p) + step / spanOf(p), p));
      } else if (e.key === "PageUp" || e.key === "PageDown") {
        e.preventDefault();
        stepPart(e.key === "PageDown" ? 1 : -1);
      } else if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        stopPlay();
        showTime(timeAlong(e.key === "End" ? 1 : 0, p));
      }
    });
  }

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
  // For the part showing when it opened: its hours, then its scenes as tiles side by side,
  // each lit by its light (app.css); the suggested one marked, and why under the tiles.
  // Picking one changes the lamp right away.

  let sheetPart = "golden";
  function renderScenes() {
    const x = part(sheetPart), on = sceneIndex(x), rec = x.rec ? x.rec.i : -1;
    $("scene-title").textContent = x.name;
    $("scene-when").textContent = `${fmt(startOf(sheetPart))} – ${fmt(endOf(sheetPart))}`;
    $("scenes").style.setProperty("--n", x.scenes.length);
    $("scenes").innerHTML = x.scenes.map((s, i) => {
      return `<button class="scene-option" type="button" role="radio" aria-checked="${i === on}" tabindex="${i === on ? 0 : -1}" data-i="${i}"${i === rec ? ' aria-describedby="scene-why"' : ""}>
        <span class="scene-option-name">${esc(s.name)}</span>
        ${i === rec ? '<span class="scene-tag">Suggested</span>' : ""}
        <span class="scene-check" aria-hidden="true"><svg class="icon"><use href="#i-check"/></svg></span>
      </button>`;
    }).join("");
    const why = $("scene-why");
    why.hidden = rec < 0;
    why.textContent = rec < 0 ? "" : x.rec.why;
    // Each tile carries its scene's light, as you set it if it's the one playing.
    [...$("scenes").children].forEach((b, i) => paintLamp(b, i === on ? { ...x.scenes[i], ...x.tune } : x.scenes[i]));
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
    setTimeout(() => { if (!demo.on) first.focus({ preventScroll: true }); }, 60);
  }
  function closeSheet() {
    if (!state.sheet) return;
    if (state.sheet === "city-sheet") stopSearch();
    $(state.sheet).classList.remove("is-open");
    screen.classList.remove("has-sheet");
    state.sheet = null;
    commit();
    if (opener && !demo.on) opener.focus({ preventScroll: true });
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
    if (demo.on) return;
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
    if (demo.on) pending = null;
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
    // The button goes away with the last change: the day's graph keeps the keyboard.
    if (!on && document.activeElement === b) graph.focus({ preventScroll: true });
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
  // On the black stage (?stage: beside the lamp on Light Life's page; since 2026-12-11, the
  // user's ask, with TypeLab's phone on its page: "이런 느낌으로"), the phone as TypeLab's
  // stands on its black (app.css), black round it, up to full size.

  const inFrame = window.self !== window.top;
  const STAGE = inFrame && new URLSearchParams(location.search).has("stage");
  if (STAGE) {
    // its buttons by an iPhone's, as tools/tile-stage/stage.html draws them: the action button
    // and volume on the left, the side button on the right
    device.insertAdjacentHTML("beforeend", [["l", 138, 47], ["l", 207, 66], ["l", 293, 66], ["r", 219, 102]]
      .map(([side, top, h]) => `<i class="phone-btn ${side}" style="top:${top}px;height:${h}px" aria-hidden="true"></i>`).join(""));
  }
  function fit() {
    const root = document.documentElement;
    const fill = !inFrame && window.innerWidth <= 520;
    root.classList.toggle("is-fill", fill);
    root.classList.toggle("is-alone", !inFrame);
    root.classList.toggle("is-stage", STAGE);
    if (fill) {
      scale = 1;
      device.style.transform = "";
    } else if (STAGE) {
      const room = 2 * Math.max(14, window.innerHeight * 0.085);
      scale = Math.min((window.innerWidth - room) / W, (window.innerHeight - room) / H, 1);
      device.style.transform = `translate(-50%, -50%) scale(${scale})`;
    } else {
      const room = inFrame ? 0 : 48;
      scale = Math.min((window.innerWidth - room) / W, (window.innerHeight - room) / H, inFrame ? Infinity : 1);
      device.style.transform = `translate(-50%, -50%) scale(${scale})`;
    }
  }
  window.addEventListener("resize", fit);

  // The lamp beside ---------------------------------------------------------------------------
  // On Light Life's page the lamp stands in a frame beside this one (lamp.html; the user's ask
  // of 2026-12-11: the product and the app changing together, so they read as one product).
  // After every change the app says what it shows: the time, the two lights and the color, the
  // sun's times where you live, and whether the light follows at once (a drag, a played day).
  // The lamp's page asks again if it loads after the app.
  let told = "";
  function tell(t, l) {
    if (!inFrame) return;
    // frame: the head's frame as painted (the sky outside, in light and dark, and the sun's
    // glow), which the lamp beside takes for its own background (the user's ask of 2026-12-11).
    const k = frameSky, r = (c) => c.map(Math.round);
    const msg = {
      type: "light-life", t: Math.round(t * 10) / 10, sun: l.sun, c: l.c, rgb: glow.map(Math.round),
      sky: state.sun, instant: screen.classList.contains("is-instant"),
      frame: k && { top: r(k.top), low: r(k.low), sunX: +k.sunX.toFixed(1), sunY: +k.sunY.toFixed(1), sunA: +k.sunA.toFixed(3), sunC: r(k.sunC) },
    };
    const key = JSON.stringify(msg);
    if (key === told) return;
    told = key;
    try {
      for (let i = 0; i < parent.frames.length; i++) {
        if (parent.frames[i] !== window) parent.frames[i].postMessage(msg, location.origin);
      }
    } catch { /* no page round it */ }
  }
  addEventListener("message", (e) => {
    if (e.origin === location.origin && e.data?.type === "light-life-hello") { told = ""; render(); }
  });

  // Shown at work -----------------------------------------------------------------------------
  // On Light Life's page (the frame's address ends in ?demo) the app uses itself, the lamp
  // beside changing with it, until it's touched (the user's ask of 2026-12-11: the app with the
  // day going by in it and being used, the lamp in step with it). A touch mark, as a phone shows
  // touches, plays the day from first light and stops it at midday; picks another light for the
  // day in its sheet; turns the sunlight down and then all the way up; slides the color up; and
  // plays on into the night. A moment later what it changed goes back and it begins again.
  // Touched (or a key pressed in it), it stops at once, what it changed put back, the time it
  // showed kept, and the app is yours; left alone a while with nothing of yours changed, it
  // begins again. Out of sight it stops. Not with reduced motion: there the app waits to be used.
  const DEMO = inFrame && new URLSearchParams(location.search).has("demo") &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const STOP = Symbol("stop");
  const touch = document.createElement("span");
  touch.className = "touch";
  touch.setAttribute("aria-hidden", "true");
  const at = { x: W / 2, y: H };   // the touch mark, in the phone's own px
  const place = () => { touch.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)`; };

  // A wait, and a run of frames; either ends the act (STOP) once the demo has stopped.
  const later = (ms, run) => new Promise((ok, no) => setTimeout(() => (run === demo.run ? ok() : no(STOP)), ms));
  // (Its clock is performance.now(): a frame's own time can be from before the run began.)
  const over = (ms, run, each) => new Promise((ok, no) => {
    const t0 = performance.now();
    const step = () => {
      if (run !== demo.run) { no(STOP); return; }
      const x = ms > 0 ? clamp((performance.now() - t0) / ms, 0, 1) : 1;
      each(x);
      if (x < 1) requestAnimationFrame(step); else ok();
    };
    requestAnimationFrame(step);
  });
  const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  // Where things are, in the phone's own px (it's scaled in its frame): a thing's middle; the
  // head's scale at v, round it; the base's at v, along it.
  function local(x, y) {
    const r = device.getBoundingClientRect();
    return { x: (x - r.left) / scale, y: (y - r.top) / scale };
  }
  const middleOf = (el) => { const r = el.getBoundingClientRect(); return local(r.left + r.width / 2, r.top + r.height / 2); };
  function onDial(v) {
    const r = sunLevel.getBoundingClientRect(), a = (-135 + 270 * v) * Math.PI / 180, k = r.width * 0.375;
    return local(r.left + r.width / 2 + k * Math.sin(a), r.top + r.height / 2 - k * Math.cos(a));
  }
  function onSlide(v) {
    const r = colorLevel.getBoundingClientRect();
    return local(r.left + r.height / 2 + v * (r.width - r.height), r.top + r.height / 2);
  }

  const lift = (on) => touch.classList.toggle("is-on", !on);
  const glide = (to, ms, run) => {
    const from = { ...at };
    return over(ms, run, (x) => {
      const k = inOut(x);
      at.x = from.x + (to.x - from.x) * k;
      at.y = from.y + (to.y - from.y) * k;
      place();
    });
  };
  async function tap(run, then) {
    touch.classList.add("is-down");
    await later(150, run);
    then();
    touch.classList.remove("is-down");
    await later(200, run);
  }
  // A light held and turned (or slid) through values, the touch mark on its scale.
  async function drag(id, key, path, onScale, run) {
    let v = sceneOf(id)[key];
    touch.classList.add("is-down");
    screen.classList.add("is-instant");
    for (const [to, ms] of path) {
      const from = v;
      await over(ms, run, (x) => {
        v = from + (to - from) * inOut(x);
        setLight(id, key, v);
        Object.assign(at, onScale(v));
        place();
      });
      await later(120, run);
    }
    screen.classList.remove("is-instant");
    touch.classList.remove("is-down");
  }
  // Play, from the time showing on to `to`, at Play's own pace (a day in 12 seconds).
  function playTo(to, run) {
    const p = plan(), from = viewTime(), d = mod(to - from), ms = d / spanOf(p) * PLAY_MS;
    state.playing = true;
    screen.classList.add("is-instant");
    setPlayButton();
    return { ms, done: over(ms, run, (x) => { state.preview = mod(from + d * x); render(); }) };
  }
  function pause() {
    state.playing = false;
    screen.classList.remove("is-instant");
    setPlayButton();
    render();
  }

  async function act(run) {
    const p = plan();
    // First light; the touch mark comes up to Play.
    state.preview = mod(p.origin + 10);
    render();
    Object.assign(at, { x: W * 0.64, y: H * 0.98 });
    place();
    await later(1000, run);
    lift(false);
    await glide(middleOf($("play")), 750, run);
    await tap(run, () => {});
    // The morning goes by; stopped at midday.
    const morning = playTo(mod(startOf("day", p) + 150), run);
    await later(250, run);
    lift(true);
    await later(Math.max(0, morning.ms - 950), run);
    lift(false);
    await morning.done;
    await tap(run, pause);
    await later(250, run);
    // Another light for the day, from its sheet.
    await glide(middleOf($("scene")), 700, run);
    await tap(run, () => {
      sheetPart = partAt(viewTime());
      renderScenes();
      openSheet("scene-sheet", null);
    });
    await later(650, run);
    const pick = sceneIndex(part(sheetPart)) === 1 ? 0 : 1;
    await glide(middleOf($("scenes").children[pick]), 650, run);
    await tap(run, () => { pickScene(pick); closeSheet(); });
    await later(700, run);
    // The sunlight turned down, then all the way up; the color slid up.
    const id = partAt(viewTime());
    await glide(onDial(sceneOf(id).sun), 700, run);
    await drag(id, "sun", [[0.25, 1100], [1, 1400]], onDial, run);
    await later(300, run);
    await glide(onSlide(sceneOf(id).c), 650, run);
    await drag(id, "c", [[0.95, 1300]], onSlide, run);
    await later(300, run);
    // On into the night.
    await glide(middleOf($("play")), 750, run);
    await tap(run, () => {});
    const evening = playTo(mod(p.origin + spanOf(p) - 1), run);
    await later(250, run);
    lift(true);
    await evening.done;
    pause();
    await later(2200, run);
  }

  const restore = () => PARTS.forEach((x, n) => { x.pick = demo.saved[n].pick; x.tune = demo.saved[n].tune; });
  function startDemo() {
    if (!DEMO || demo.on) return;
    demo.on = true;
    const run = ++demo.run;
    demo.saved = PARTS.map((x) => ({ pick: x.pick, tune: x.tune }));
    if (!touch.isConnected) device.append(touch);
    (async () => {
      try {
        for (;;) { await act(run); restore(); }
      } catch (e) {
        if (e !== STOP) throw e;
      }
    })();
  }
  // keep: the time it showed (a touch takes over from there); otherwise back to now.
  function stopDemo(keep) {
    if (!demo.on) return;
    demo.run++;
    if (state.sheet) closeSheet();
    restore();
    pending = null;
    state.playing = false;
    screen.classList.remove("is-instant");
    setPlayButton();
    touch.classList.remove("is-on", "is-down");
    demo.on = false;
    if (!keep) state.preview = null;
    render();
  }
  let handAt = 0, inView = false;
  for (const type of ["pointerdown", "keydown"]) {
    document.addEventListener(type, (e) => {
      if (!e.isTrusted) return;
      handAt = performance.now();
      stopDemo(true);
    }, true);
  }
  function watchDemo() {
    new IntersectionObserver((entries) => {
      inView = entries.some((e) => e.isIntersecting);
      if (inView && !handAt) setTimeout(() => { if (inView) startDemo(); }, 400);
      else if (!inView) stopDemo(false);
    }, { threshold: 0.3 }).observe(screen);
    // Begin again once it's been left alone, if nothing of yours is changed or under way.
    setInterval(() => {
      if (demo.on || !inView || document.hidden || !handAt) return;
      if (undos.length || pending || held || state.sheet || state.playing) return;
      if (performance.now() - handAt > 12000) startDemo();
    }, 1000);
  }

  // Follow the clock while nothing else is showing; plan again when the city's day turns
  // over; fetch the forecast again every half hour.
  setInterval(() => {
    if (cityDate() !== plannedFor) replan();
    if (Date.now() - weatherTried > 30 * 60 * 1000) loadWeather();
    if (!state.playing) render();
  }, 15000);

  // Rings for the keyboard only: a press hides them, a key (not a shortcut) brings them back.
  document.addEventListener("pointerdown", () => document.documentElement.classList.add("is-pointer"), true);
  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    document.documentElement.classList.remove("is-pointer");
  }, true);

  recall();
  fit();
  replan();
  loadWeather();

  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove("is-loading")));

  // The first time the screen is in view (the frame may load before it's scrolled to), the
  // lamp comes on and the rulers light up to where they are.
  // The playhead, too, sweeps once from the day's start to now, to show it can be moved.
  function wake() {
    screen.classList.add("is-waking");
    screen.classList.remove("is-intro");
    setTimeout(() => screen.classList.remove("is-waking"), 1500);
    const to = along(viewTime()), t0 = performance.now();
    const step = (now) => {
      if (state.playing || state.preview !== null) { sweep = null; render(); return; }   // taken over
      const x = Math.min(1, (now - t0) / 1400);
      sweep = to * (1 - (1 - x) ** 3);
      if (x >= 1) sweep = null;
      render();
      if (sweep !== null) requestAnimationFrame(step);
    };
    sweep = 0;
    render();
    requestAnimationFrame(step);
  }
  // On Light Life's page it shows itself at work instead (above).
  if (DEMO) watchDemo();
  else if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    screen.classList.add("is-intro");
    sweep = 0;   // the playhead waits at the day's start
    render();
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
