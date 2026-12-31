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
  // The first 16 bytes are a random starting value.
  const unlock = (key, data) => crypto.subtle.decrypt({ name: "AES-CBC", iv: data.slice(0, 16) }, key, data.slice(16));

  async function open(raw) {
    const key = await crypto.subtle.importKey("raw", raw, "AES-CBC", false, ["decrypt"]);
    const code = new TextDecoder().decode(await unlock(key, bytes(L.data)));
    if (!code.startsWith(MARK)) throw new Error("wrong password");
    return code;
  }

  function start(code) {
    const run = (s) => { const e = document.createElement("script"); Object.assign(e, s); document.body.appendChild(e); };
    run({ textContent: code });
    document.body.classList.remove("locked");
    document.getElementById("lock").remove();
    const g = document.createElement("script");
    g.src = "game.js?v=" + L.version;
    // After a refresh in the middle of a game, go straight back to it.
    g.onload = () => { try { if (sessionStorage.getItem(RESUME)) { sessionStorage.removeItem(RESUME); document.getElementById("btn-resume").click(); } } catch (e) {} };
    document.body.appendChild(g);
  }

  // ---------- new versions ----------
  // The web host lets browsers keep the page for 10 minutes, and an open tab never looks again.
  // So ask for the newest version directly, and load it under an address that no cache has seen.
  const PAGE = location.pathname, asked = new URLSearchParams(location.search).get("v"), RESUME = "wrapup2025-resume";
  const at = (id) => { const e = document.getElementById(id); return !!e && !e.classList.contains("hidden"); };
  if (asked) history.replaceState(null, "", PAGE);
  const untouched = () => [...document.querySelectorAll("#screen-setup input")].every((e) => e !== document.activeElement && e.value === e.defaultValue);
  async function newest() {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 3000); // a slow or lost connection must not hold up the game
    try {
      const x = await fetch(PAGE + "?t=" + Date.now(), { cache: "no-store", signal: stop.signal });
      const m = x.ok && (await x.text()).match(/questions\.enc\.js\?v=([0-9a-f]+)/);
      return m && m[1] !== L.version && m[1] !== asked ? m[1] : null; // "asked" is already tried: never loop
    } catch (e) { return null; } finally { clearTimeout(t); }
  }
  const update = (v) => location.replace(PAGE + "?v=" + v);
  // During a game nothing reloads by itself: a button on the board and the final scores offers it.
  let checking = false, at0 = Date.now();
  async function check() {
    if (checking || document.hidden || Date.now() - at0 < 15000) return;
    checking = true; at0 = Date.now();
    const v = await newest();
    checking = false;
    if (!v) return;
    if (document.body.classList.contains("locked") ? !input.value : at("screen-setup") && untouched()) return update(v);
    let b = document.getElementById("new-version");
    if (!b) {
      b = document.createElement("button");
      b.id = "new-version"; b.className = "btn gold"; b.textContent = "↻ Update";
      document.body.appendChild(b);
    }
    b.onclick = () => { try { sessionStorage.setItem(RESUME, "1"); } catch (e) {} update(v); };
  }
  document.addEventListener("visibilitychange", check);
  window.addEventListener("focus", check);
  setInterval(check, 60000);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    err.textContent = "Unlocking…";
    try {
      const raw = await keyFrom(input.value), game = await open(raw);
      try { localStorage.setItem(STORE, btoa(String.fromCharCode(...raw))); } catch (x) {}
      start(game);
    } catch (x) { err.textContent = "Wrong password. Try again."; input.select(); }
  });

  // This device already unlocked the game before.
  let saved = null;
  try { saved = localStorage.getItem(STORE); } catch (e) {}
  newest().then((v) => {
    if (v && !input.value) return update(v);
    if (saved) open(bytes(saved)).then(start).catch(() => { try { localStorage.removeItem(STORE); } catch (e) {} });
  });
})();
