// Password page. The questions and answers are stored encrypted in questions.enc.js.
// The right password unlocks them in the browser, then the game starts.
(function () {
  "use strict";
  const MARK = "/*JEOPARDY-OK*/", STORE = "wrapup2025-key", L = window.LOCKED;
  const form = document.getElementById("lock-form"), input = document.getElementById("lock-pw"), err = document.getElementById("lock-err");
  const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  // Capitals don't matter, and a space, _ or - all count as the same, to make typing on a phone easier.
  async function keyFrom(pw) {
    const text = new TextEncoder().encode(pw.trim().toLowerCase().replace(/[\s_-]+/g, "-"));
    const base = await crypto.subtle.importKey("raw", text, "PBKDF2", false, ["deriveBits"]);
    return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: bytes(L.salt), iterations: L.iter }, base, 256));
  }

  async function open(raw) {
    const key = await crypto.subtle.importKey("raw", raw, "AES-CBC", false, ["decrypt"]);
    const data = bytes(L.data); // the first 16 bytes are a random starting value
    const code = new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-CBC", iv: data.slice(0, 16) }, key, data.slice(16)));
    if (!code.startsWith(MARK)) throw new Error("wrong password");
    return code;
  }

  function start(code) {
    const run = (s) => { const e = document.createElement("script"); Object.assign(e, s); document.body.appendChild(e); };
    run({ textContent: code });
    document.body.classList.remove("locked");
    document.getElementById("lock").remove();
    run({ src: "game.js?v=" + L.version });
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    err.textContent = "Unlocking…";
    try {
      const raw = await keyFrom(input.value), code = await open(raw);
      try { localStorage.setItem(STORE, btoa(String.fromCharCode(...raw))); } catch (x) {}
      start(code);
    } catch (x) { err.textContent = "Wrong password. Try again."; input.select(); }
  });

  // This device already unlocked the game before.
  let saved = null;
  try { saved = localStorage.getItem(STORE); } catch (e) {}
  if (saved) open(bytes(saved)).then(start).catch(() => { try { localStorage.removeItem(STORE); } catch (e) {} });
})();
