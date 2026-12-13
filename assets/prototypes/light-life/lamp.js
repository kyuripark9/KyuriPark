/* The lamp beside the app (lamp.html; the user's ask of 2026-12-11: the product on the left,
   the app on the right, both changing together as the app is set and used, so the two read as
   one product; since later that day the lamp alone on black, as big as the frame lets it be).
   The app, in the frame beside this one on Light Life's page, says after every change what it
   shows (app.js, "The lamp beside"): the time, the sunlight's and the color's strengths, the
   color, the sun's times where you live, and the head's frame as it paints it. This page
   lights the lamp the same way (lamp.css), and takes that frame's colors for its own
   background (the user's ask of 2026-12-11, with the frame round the app's head: "왼쪽 이미지
   배경색을 이 블랙 테두리의 색상과 동기화해줘"): the sky outside told in light and dark, black at
   night to a graphite by day, warm at golden hour, and the sun's pale glow from the same side
   of the head as in the app. */
(() => {
  "use strict";

  const scene = document.getElementById("scene");
  const css = (c) => `rgb(${c.map(Math.round).join(" ")})`;
  const OFF = 0.004;

  // What the app says: { t, sun, c, rgb, sky, instant }.
  function show(d) {
    const st = scene.style;
    const hv = d.sun > OFF ? 0.1 + 0.9 * Math.pow(d.sun, 0.8) : 0;
    const bv = d.c > OFF ? 0.35 + 0.65 * Math.pow(d.c, 0.6) : 0;
    scene.classList.toggle("is-instant", !!d.instant);
    if (Array.isArray(d.rgb)) st.setProperty("--g", css(d.rgb));
    const f = d.frame;
    if (f && Array.isArray(f.top) && Array.isArray(f.low)) {
      st.setProperty("--sky-top", css(f.top));
      st.setProperty("--sky-low", css(f.low));
      // The sun's place round the head, as a share of the head's size from its middle.
      st.setProperty("--sun-dx", ((f.sunX - 50) / 100).toFixed(3));
      st.setProperty("--sun-dy", ((f.sunY - 50) / 100).toFixed(3));
      st.setProperty("--sun-a", (+f.sunA || 0).toFixed(3));
      if (Array.isArray(f.sunC)) st.setProperty("--sun-c", css(f.sunC));
    }
    st.setProperty("--hv", hv.toFixed(3));
    st.setProperty("--bv", bv.toFixed(3));
    st.setProperty("--core", (d.c > OFF ? 0.55 * d.c * d.c : 0).toFixed(3));
    scene.classList.remove("is-waiting");
  }

  addEventListener("message", (e) => {
    if (e.origin !== location.origin || e.data?.type !== "light-life") return;
    clearTimeout(alone);
    show(e.data);
  });

  // Ask the app beside to say what it shows (it may have loaded first), and wait for it, dark,
  // however long (it says nothing till its day begins). Opened on its own, a plain noon.
  scene.classList.add("is-waiting");
  const noon = () => show({ t: 720, sun: 0.9, c: 0.45, rgb: [63, 124, 255], sky: { rise: 420, set: 1020 } });
  let alone = 0;
  if (parent === window) alone = setTimeout(noon, 0);
  try {
    for (let i = 0; i < parent.frames.length; i++) {
      if (parent.frames[i] !== window) parent.frames[i].postMessage({ type: "light-life-hello" }, location.origin);
    }
  } catch { /* no page round it */ }
})();
