// Password lock. The questions are stored encrypted in questions.enc.js;
// this decrypts them in the browser, then starts the game.
(function () {
  "use strict";
  var MARK = "/*JEOPARDY-OK*/";
  var form = document.getElementById("lock-form");
  var input = document.getElementById("lock-pw");
  var err = document.getElementById("lock-err");

  function b64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }

  async function decrypt(pw) {
    var P = window.LOCKED;
    var base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
    var bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: b64(P.salt), iterations: P.iter }, base, 384));
    var key = await crypto.subtle.importKey("raw", bits.slice(0, 32), "AES-CBC", false, ["decrypt"]);
    var plain = await crypto.subtle.decrypt({ name: "AES-CBC", iv: bits.slice(32, 48) }, key, b64(P.data));
    var text = new TextDecoder().decode(plain);
    if (text.indexOf(MARK) !== 0) throw new Error("bad password");
    return text.slice(MARK.length);
  }

  function start(code) {
    var s = document.createElement("script");
    s.textContent = code;
    document.body.appendChild(s);
    document.body.classList.remove("locked");
    document.getElementById("lock").remove();
    var g = document.createElement("script");
    g.src = "game.js";
    document.body.appendChild(g);
  }

  async function attempt(pw, quiet) {
    try {
      var code = await decrypt(pw);
      try { sessionStorage.setItem("jeopardy-pw", pw); } catch (e) {}
      start(code);
    } catch (e) {
      if (!quiet) { err.textContent = "Wrong password. Try again."; input.select(); }
    }
  }

  form.addEventListener("submit", function (e) { e.preventDefault(); err.textContent = ""; attempt(input.value, false); });

  var remembered = null;
  try { remembered = sessionStorage.getItem("jeopardy-pw"); } catch (e) {}
  if (remembered) attempt(remembered, true);
  input.focus();
})();
