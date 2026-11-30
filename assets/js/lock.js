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
(() => {
  const section = document.querySelector(".lock[data-lock]");
  const subtle = window.crypto && window.crypto.subtle;
  if (!section || !subtle) return;
  const base = section.dataset.lock;
  const form = section.querySelector(".lock-form");
  const input = form.querySelector("input");
  const button = form.querySelector("button");
  const status = form.querySelector(".lock-status");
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

  // A sealed file: its counter block (16 bytes), the HMAC of that and the rest (32), the rest.
  const unseal = async (keys, name) => {
    const file = new Uint8Array(await (await get(name)).arrayBuffer());
    const iv = file.slice(0, 16), tag = file.slice(16, 48), body = file.subarray(48);
    const signed = new Uint8Array(16 + body.length);
    signed.set(iv);
    signed.set(body, 16);
    if (!(await subtle.verify("HMAC", keys.mac, tag, signed))) throw new WrongPassword();
    return new Uint8Array(await subtle.decrypt({ name: "AES-CTR", counter: iv, length: 64 },
      keys.enc, body));
  };

  // Images, in page order, three at a time; each fades in once it's open.
  const openImages = async (keys, types, images) => {
    for (let i = 0; i < images.length; i += 3) {
      await Promise.all(images.slice(i, i + 3).map(async (img) => {
        const n = img.dataset.lock;
        if (!n) return;  // already opening
        img.removeAttribute("data-lock");
        img.removeAttribute("loading");  // already here: a lazy one off screen would never decode
        try {
          const bytes = await unseal(keys, `${n}.bin`);
          img.src = URL.createObjectURL(new Blob([bytes], { type: types[n] }));
          await img.decode().catch(() => {});
        } catch (e) { /* left empty, its box keeping its place */ }
        img.classList.remove("is-opening");
      }));
    }
  };

  // The page's hero and sections in the lock's place, then their images. Throws WrongPassword
  // before anything changes if the keys don't open the page.
  const open = async (keys) => {
    const page = JSON.parse(new TextDecoder().decode(await unseal(keys, "page.bin")));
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
    openImages(keys, types, images.filter((img) => !waiting.includes(img)));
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
    try {
      await open(await keysFrom(await bitsFrom(password)));
    } catch (error) {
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
