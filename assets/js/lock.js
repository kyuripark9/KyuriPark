// A locked project's page (build.py's lock_section and lock_project, since 2026-11-28): the
// password opens its sealed hero and sections here, in the browser, with Web Crypto: two keys
// from the password (PBKDF2-SHA256, with lock.json's salt and count), each file's HMAC checked
// (a wrong password fails there), then the file decrypted (AES-256-CTR). The hero and sections
// take the lock's place, and each image comes in as it opens. It asks every time the page is
// entered (since 2026-11-29, the user's ask; from 2026-11-28 the keys were kept for the tab in
// sessionStorage, so coming back didn't ask): nothing is kept, and a page the browser brings
// back open (Back or Forward, from its page cache) is loaded again, locked. No Web Crypto
// (an old browser, or a page not on https), and the field stays hidden: the sentence and its
// "Ask me for the password" link are all there is, as they are until the page is sealed (no
// lock.json yet).
//
// While it opens, a waiting screen (since 2026-12-12, the user's ask: the dot magpie, the
// all-white one, for "로딩화면이나 대기화면"): if opening takes more than SCREEN_AFTER, the
// window goes black and the magpie flies in place in its middle (flight.js), small, and under it
// a row of dots lit as far as the opening has come, and nothing else ("Opening…" and then the
// percent under them taken away that evening, the user's asks) (since
// later that day, the user's ask: the magpie smaller, and something that says it's loading, "지금은
// 화면이 로딩중인건지 알 수 없어서 유저 입장에서 이상한 화면이 떳다 생각할 거같아"); once the
// page and its first images are open, all the dots lit, it lifts at the end of a wingbeat (a
// whole one shown first), the work under it. A wrong password takes it away at once, to say so.
(() => {
  const section = document.querySelector(".lock[data-lock]");
  const subtle = window.crypto && window.crypto.subtle;
  if (!section || !subtle) return;
  const base = section.dataset.lock;
  const form = section.querySelector(".lock-form");
  const input = form.querySelector("input");
  const button = form.querySelector("button");
  const status = form.querySelector(".lock-status");
  const SCREEN_AFTER = 250;      // ms: a quicker opening shows no screen
  const SCREEN_LONGEST = 4000;   // ms the screen waits on the first images, at most
  const flightSrc = section.dataset.flight;
  // the bird's dots fetched ahead; the progress row lies on the bird's own grid (across: its
  // canvas's width in dots), BAR of its width, in its middle
  const BAR = 0.66;
  let across = 35;
  if (flightSrc && window.siteFlight) {
    window.siteFlight.load(flightSrc)
      .then((d) => { across = d.cols + 2 * window.siteFlight.MARGIN; })
      .catch(() => {});
  }
  // the keys an earlier visit kept for its tab (until 2026-11-29), let go
  try { sessionStorage.removeItem(`lock:${base}`); } catch (e) { /* storage blocked */ }
  const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  class WrongPassword extends Error {}

  const get = async (name) => {
    const response = await fetch(base + name, { cache: "no-cache" });
    if (!response.ok) throw new Error(`${name}: ${response.status}`);
    return response;
  };

  let settings;  // lock.json
  const bitsFrom = async (password) => {
    settings = settings || await (await get("lock.json")).json();
    const material = await subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2",
      false, ["deriveBits"]);
    return new Uint8Array(await subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256",
      salt: fromBase64(settings.salt), iterations: settings.iterations }, material, 512));
  };
  const keysFrom = async (bits) => ({
    enc: await subtle.importKey("raw", bits.slice(0, 32), "AES-CTR", false, ["decrypt"]),
    mac: await subtle.importKey("raw", bits.slice(32), { name: "HMAC", hash: "SHA-256" }, false,
      ["verify"]),
  });

  // A response's bytes, telling onBytes how much of it has come (0 to 1) as it comes, when the
  // server says how long it is.
  const bytesOf = async (response, onBytes) => {
    const total = Number(response.headers.get("Content-Length")) || 0;
    if (!onBytes || !total || !response.body) {
      const all = new Uint8Array(await response.arrayBuffer());
      if (onBytes) onBytes(1);
      return all;
    }
    const reader = response.body.getReader();
    const chunks = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      got += value.length;
      onBytes(Math.min(1, got / total));
    }
    const all = new Uint8Array(got);
    let at = 0;
    for (const c of chunks) { all.set(c, at); at += c.length; }
    onBytes(1);
    return all;
  };

  // A sealed file: its counter block (16 bytes), the HMAC of that and the rest (32), the rest.
  const unseal = async (keys, name, onBytes) => {
    const file = await bytesOf(await get(name), onBytes);
    const iv = file.slice(0, 16), tag = file.slice(16, 48), body = file.subarray(48);
    const signed = new Uint8Array(16 + body.length);
    signed.set(iv);
    signed.set(body, 16);
    if (!(await subtle.verify("HMAC", keys.mac, tag, signed))) throw new WrongPassword();
    return new Uint8Array(await subtle.decrypt({ name: "AES-CTR", counter: iv, length: 64 },
      keys.enc, body));
  };

  // How far the opening has come, 0 to 1, for the waiting screen's dots: the password worked
  // out (15%: it can't say how far along it is, so it creeps toward its share as time goes,
  // as a phone's would), the page's file (25%, by its bytes), then the first images (60%, by
  // their bytes), the ones the screen waits for.
  const tracker = () => {
    const begun = performance.now();
    let key = false, page = 0, images = null;
    return {
      key() { key = true; },
      page(f) { page = f; },
      images(n) { images = new Array(n).fill(0); },
      image(i, f) { if (images) images[i] = f; },
      value() {
        const k = key ? 1 : Math.min(0.9, 1 - Math.exp(-(performance.now() - begun) / 700));
        const im = images ? (images.length ? images.reduce((x, y) => x + y, 0) / images.length : 1) : 0;
        return 0.15 * k + 0.25 * page + 0.6 * im;
      },
    };
  };

  // Images, in page order, three at a time; each fades in once it's open. first(), if given,
  // once the first three are; progress, if given, told how much of each of those has come.
  const openImages = async (keys, types, images, first, progress) => {
    if (!images.length && first) first();
    for (let i = 0; i < images.length; i += 3) {
      await Promise.all(images.slice(i, i + 3).map(async (img, j) => {
        const n = img.dataset.lock;
        if (!n) return;  // already opening
        img.removeAttribute("data-lock");
        img.removeAttribute("loading");  // already here: a lazy one off screen would never decode
        const onBytes = i === 0 && progress ? (f) => progress.image(j, f) : null;
        try {
          const bytes = await unseal(keys, `${n}.bin`, onBytes);
          img.src = URL.createObjectURL(new Blob([bytes], { type: types[n] }));
          await img.decode().catch(() => {});
        } catch (e) { /* left empty, its box keeping its place */ }
        if (onBytes) onBytes(1);
        img.classList.remove("is-opening");
      }));
      if (i === 0 && first) first();
    }
  };

  // The page's hero and sections in the lock's place, then their images. Throws WrongPassword
  // before anything changes if the keys don't open the page. Gives back { shown }, a promise
  // kept once the first images are open (in an object: an async function given a promise to
  // return would wait on it).
  const open = async (keys, progress) => {
    const page = JSON.parse(new TextDecoder().decode(
      await unseal(keys, "page.bin", (f) => progress.page(f))));
    const hero = document.querySelector(".project-hero");
    if (hero && page.hero) hero.innerHTML = page.hero;
    const blocks = document.createElement("template");
    blocks.innerHTML = page.blocks;
    section.replaceWith(blocks.content);
    document.documentElement.classList.add("is-unlocked");
    document.dispatchEvent(new Event("lock:opened"));  // main.js sets up a deck's strips
    // A deck's pages, in a chapter's strip past its cover (build.py's chapters_block), each wait
    // until they come within a window's width of the strip's slides showing (or the lightbox
    // steps to them, moving the strip), so a reader downloads only what they look at, and the
    // next few, so they're there when they do.
    const types = page.images || {};
    const images = [...document.querySelectorAll("img[data-lock]")];
    images.forEach((img) => img.classList.add("is-opening"));
    const waiting = images.filter((img) => img.closest(".chapter-slide:not(:first-child)"));
    document.querySelectorAll(".chapter-track").forEach((track) => {
      const near = new IntersectionObserver((entries) => {
        const come = entries.filter((e) => e.isIntersecting).map((e) => e.target);
        come.forEach((img) => near.unobserve(img));
        if (come.length) openImages(keys, types, come);
      }, { root: track, rootMargin: "0px 100%" });
      waiting.filter((img) => track.contains(img)).forEach((img) => near.observe(img));
    });
    const now = images.filter((img) => !waiting.includes(img));
    progress.images(Math.min(3, now.length));
    const shown = new Promise((first) => {
      openImages(keys, types, now, first, progress);
    });
    return { shown };
  };

  // The waiting screen: up only after SCREEN_AFTER, so a quick opening never flashes it. The
  // magpie small, and under it what says it's loading: a row of dots, on the bird's grid, lit
  // from the left as far as the opening has come; nothing else (the user's asks: "Opening…"
  // taken away, then the percent; the row two thirds of the bird's width).
  const waitScreen = (progress) => {
    let screen = null, flight = null, raf = 0, lit = -1, last = 0;
    let bar, dots;
    const show = (v) => {
      v = Math.max(last, Math.min(1, v));  // never back
      last = v;
      const n = Math.floor(v * dots.length + 1e-6);
      if (n !== lit) {
        dots.forEach((d, i) => d.classList.toggle("is-lit", i < n));
        lit = n;
      }
      const p = String(Math.round(v * 100));
      if (bar.getAttribute("aria-valuenow") !== p) bar.setAttribute("aria-valuenow", p);
    };
    const tick = () => {
      show(progress.value());
      raf = requestAnimationFrame(tick);
    };
    const timer = flightSrc && window.siteFlight ? setTimeout(() => {
      // the row's dots: on the grid, so as many fewer as leaves the same number each side
      let n = Math.round(across * BAR);
      if ((across - n) % 2) n -= 1;
      screen = document.createElement("div");
      screen.className = "flight-screen";
      screen.innerHTML = `<div class="flight-screen-box" style="--across: ${across}; --bar: ${n}">`
        + `<canvas class="flight" data-flight="${flightSrc}" aria-hidden="true"></canvas>`
        + '<div class="flight-progress" role="progressbar" '
        + 'aria-label="Opening" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">'
        + "<span></span>".repeat(n) + "</div></div>";
      document.body.append(screen);
      bar = screen.querySelector(".flight-progress");
      dots = [...bar.children];
      flight = window.siteFlight(screen.querySelector("canvas"));
      tick();
      requestAnimationFrame(() => requestAnimationFrame(() => screen.classList.add("is-in")));
    }, SCREEN_AFTER) : 0;
    const lift = () => {
      const gone = screen;
      if (!gone) return;
      screen = null;
      cancelAnimationFrame(raf);
      gone.classList.remove("is-in");
      gone.addEventListener("transitionend", () => { flight.stop(); gone.remove(); }, { once: true });
      setTimeout(() => { flight.stop(); gone.remove(); }, 600);  // (no transition: reduced motion)
    };
    return {
      // opened: once the first images are open (or it's waited long enough), all the dots lit,
      // between beats
      async done(shown) {
        clearTimeout(timer);
        if (!screen) return;
        await Promise.race([shown, new Promise((r) => setTimeout(r, SCREEN_LONGEST))]);
        cancelAnimationFrame(raf);
        show(1);
        await flight.beatEnd();
        lift();
      },
      // not opened: away at once
      fail() {
        clearTimeout(timer);
        lift();
      },
    };
  };

  // the field once there's a seal to open
  get("lock.json").then((response) => response.json()).then((loaded) => {
    settings = loaded;
    form.hidden = false;
  }).catch(() => { /* not sealed yet: the sentence and its link */ });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const password = input.value.trim().normalize("NFC");
    if (!password) return;
    button.disabled = true;
    input.readOnly = true;
    section.classList.remove("is-wrong");
    status.textContent = "Opening…";
    const progress = tracker();
    const wait = waitScreen(progress);
    try {
      const keys = await keysFrom(await bitsFrom(password));
      progress.key();
      const { shown } = await open(keys, progress);
      wait.done(shown);
    } catch (error) {
      wait.fail();
      status.textContent = error instanceof WrongPassword
        ? "That password didn't open it."
        : "It couldn't open just now. Try again in a moment.";
      section.classList.add("is-wrong");
      button.disabled = false;
      input.readOnly = false;
      input.select();
    }
  });

  // Leaving it open, the work is hidden first, so a page the browser keeps to bring back on Back
  // or Forward never shows it again; brought back, it's loaded again, locked.
  window.addEventListener("pagehide", () => {
    if (document.documentElement.classList.contains("is-unlocked")) {
      document.documentElement.classList.add("is-leaving");
    }
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted && document.documentElement.classList.contains("is-unlocked")) {
      location.reload();
    }
  });
})();
