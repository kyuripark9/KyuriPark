// The app's own parts, drawn as assets/prototypes/light-life/app.js draws them, for the redrawn screens here:
// the lamp (its head's ring of 101 ticks round the glass, lit to the sunlight; its base's 41 ticks along the
// color; a needle at each light) and the day as bars of its two lights, stacked as the lamp stands.
const COLOR = {
  rose: "#ff6079", amber: "#ff9d1f", orange: "#ff6a1f", red: "#f2392c", sand: "#f6b878",
  yellow: "#ffcf26", mint: "#2fdca0", sky: "#3f7cff", blossom: "#ff5fb4",
};
// A color as the base shows it: a light one deepened, so white reads on it (app.css --lit).
const lit = (c) => `oklch(from ${COLOR[c]} min(l, 0.72) c h)`;

function lamp(el, { d, sv, cv, color, head = "", base = "", sky }) {
  el.classList.add("lamp");
  el.style.setProperty("--d", `${d}px`);
  const ring = Array.from({ length: 101 }, (_, i) => {
    const a = (-135 + i * 2.7) * Math.PI / 180, s = Math.sin(a), c = -Math.cos(a);
    const on = i <= Math.round(sv * 100);
    return `<line x1="${50 + s * 33.6}" y1="${50 + c * 33.6}" x2="${50 + s * 41.4}" y2="${50 + c * 41.4}" stroke="${on ? "#0e0e0f" : "rgb(14 14 15 / .1)"}"/>`;
  }).join("");
  const na = (-135 + 270 * sv) * Math.PI / 180;
  const needle = `<line x1="${50 + Math.sin(na) * 31.5}" y1="${50 - Math.cos(na) * 31.5}" x2="${50 + Math.sin(na) * 43.5}" y2="${50 - Math.cos(na) * 43.5}" stroke="#0e0e0f" stroke-width="0.95" stroke-linecap="round"/>`;
  const row = Array.from({ length: 41 }, (_, i) =>
    `<line x1="${17 + i * 1.65}" y1="17.8" x2="${17 + i * 1.65}" y2="24.8" stroke="${i <= Math.round(cv * 40) ? "#fff" : "rgb(14 14 15 / .1)"}"/>`).join("");
  const bx = 17 + cv * 66;
  el.innerHTML = `
    <div class="dial" style="--sv:${sv}; background:${sky}">
      <div class="dial-glass glow"></div>
      <svg viewBox="0 0 100 100" aria-hidden="true"><g stroke-width="0.5">${ring}</g>${needle}</svg>
      <div class="dial-read">${head}</div>
    </div>
    <div class="base glow" style="--cv:${cv}; --lit:${lit(color)}">
      <svg viewBox="0 0 100 34" aria-hidden="true"><g stroke-width="0.5">${row}</g>
        <line x1="${bx}" y1="15.7" x2="${bx}" y2="26.9" stroke="#fff" stroke-width="0.95" stroke-linecap="round"/></svg>
      <div class="base-read">${base}</div>
    </div>`;
}

// A day: its parts, each from its time (minutes after midnight) at its scene's two lights, as app.js plays a
// day since 2026-12-14: each scene a mark at the middle of its stretch (the first light at the day's start, from
// the scene before it; the last, off, at lights out), the lights on one smooth monotone curve through the marks,
// never held; each time in its own scene's color.
function smoothAt(xs, ys, x) {
  const n = xs.length;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[n - 1]) return ys[n - 1];
  const h = [], dl = [];
  for (let i = 0; i < n - 1; i++) { h[i] = Math.max(1e-6, xs[i + 1] - xs[i]); dl[i] = (ys[i + 1] - ys[i]) / h[i]; }
  const m = [0];
  for (let i = 1; i < n - 1; i++) {
    const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1];
    m[i] = dl[i - 1] * dl[i] <= 0 ? 0 : (w1 + w2) / (w1 / dl[i - 1] + w2 / dl[i]);
  }
  m[n - 1] = 0;
  let i = 0;
  while (i < n - 2 && x >= xs[i + 1]) i++;
  const u = (x - xs[i]) / h[i], u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h[i] * m[i]
    + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h[i] * m[i + 1];
}
function day(parts) {
  const last = parts[parts.length - 1];
  const marks = [[parts[0].at, parts[0].from || parts[0]]];
  for (let k = 0; k < parts.length - 1; k++) marks.push([(parts[k].at + parts[k + 1].at) / 2, parts[k]]);
  marks.push([last.at, last]);
  const xs = marks.map((m) => m[0]);
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  return (t) => {
    let i = 0;
    parts.forEach((p, k) => { if (t >= p.at) i = k; });
    const own = parts[Math.min(i, parts.length - 2)];
    return {
      sun: clamp01(smoothAt(xs, marks.map((m) => m[1].sun), t)),
      c: clamp01(smoothAt(xs, marks.map((m) => m[1].c), t)),
      color: own.color,
    };
  };
}

// The day's bars in el: n of them from t0 to t1, across (axis "x": each bar standing, the sunlight under and the
// color over it) or down (axis "y": each lying, the sunlight from the left and the color after it); per: the
// length of a full light; dim(t): true where the bar is quieter (the part not showing, the hours to come).
function bars(el, { light, t0, t1, n, axis = "x", per, gap = 2, thick = 3, pitch, sunInk = 0.16, dim = () => false }) {
  el.classList.add("bars");
  let html = "";
  for (let i = 0; i < n; i++) {
    const t = t0 + (t1 - t0) * i / (n - 1), l = light(t), q = dim(t);
    const s = l.sun > 0.01 ? 2 + per * l.sun : 0;
    const c = l.c > 0.01 ? 2 + per * l.c : 0;
    const sunCss = `rgb(14 14 15 / ${q ? 0.08 : sunInk})`;
    const colCss = `${lit(l.color)}; opacity:${q ? 0.38 : 1}`;
    const at = i * pitch;
    const stub = !s && !c ? 2 : s;
    if (axis === "x") {
      html += `<i style="left:${at}px; bottom:0; width:${thick}px; height:${stub}px; background:${sunCss}"></i>`;
      if (c) html += `<i style="left:${at}px; bottom:${s ? s + gap : 0}px; width:${thick}px; height:${c}px; background:${colCss}"></i>`;
    } else {
      html += `<i style="top:${at}px; left:0; height:${thick}px; width:${stub}px; background:${sunCss}"></i>`;
      if (c) html += `<i style="top:${at}px; left:${s ? s + gap : 0}px; height:${thick}px; width:${c}px; background:${colCss}"></i>`;
    }
  }
  el.innerHTML = html;
}

const ICONS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="i-sun" viewBox="0 0 16 16"><circle cx="8" cy="8" r="3" fill="currentColor"/><path d="M8 1.2v1.6M8 13.2v1.6M1.2 8h1.6M13.2 8h1.6M3.2 3.2l1.1 1.1M11.7 11.7l1.1 1.1M3.2 12.8l1.1-1.1M11.7 4.3l1.1-1.1" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></symbol>
  <symbol id="i-moon" viewBox="0 0 16 16"><path d="M13.6 10.2A6 6 0 0 1 5.8 2.4a6 6 0 1 0 7.8 7.8Z" fill="currentColor"/></symbol>
  <symbol id="i-play" viewBox="0 0 16 16"><path d="M4.5 2.6v10.8L13.4 8 4.5 2.6Z" fill="currentColor"/></symbol>
  <symbol id="i-back" viewBox="0 0 16 16"><path d="m10 3.5-4.5 4.5 4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="i-next" viewBox="0 0 16 16"><path d="m6 3.5 4.5 4.5L6 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="i-down" viewBox="0 0 16 16"><path d="m3.5 6 4.5 4.5L12.5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
</svg>`;
document.body.insertAdjacentHTML("afterbegin", ICONS);

// A work day at home, as the 2024 routine set it (7:00, 15:00, 18:00, 21:30, 23:00), each in the 2026 app's
// scene for that part of the day (app.js PARTS).
const WORKDAY = [
  { at: 7 * 60, fade: 60, sun: 0.75, c: 0.4, color: "sky", name: "Harbor morning", part: "Morning",
    from: { sun: 0.25, c: 0.5, color: "rose" } },
  { at: 15 * 60, fade: 120, sun: 0.82, c: 0.35, color: "mint", name: "Leaf light", part: "Daytime" },
  { at: 18 * 60, fade: 120, sun: 0.45, c: 0.7, color: "amber", name: "Honey hour", part: "Golden hour" },
  { at: 21.5 * 60, fade: 60, sun: 0.06, c: 0.45, color: "rose", name: "Pink dusk", part: "Wind down" },
  { at: 23 * 60, fade: 30, sun: 0, c: 0, color: "red", name: "Deep sleep", part: "Night" },
];
const fmt = (m) => { const h = Math.floor(m / 60), mm = String(Math.round(m % 60)).padStart(2, "0");
  return `${((h + 11) % 12) + 1}:${mm}`; };
const ampm = (m) => (Math.floor(m / 60) % 24 < 12 ? "AM" : "PM");
