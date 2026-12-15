/* 2025 Wrap Up! Jeopardy — runs from a local folder, no server needed. */
(function () {
  "use strict";
  const DATA = window.GAME_DATA;
  const SECS = DATA.timerSeconds || 75;
  const DJ_USES = DATA.doubleJeopardyPerTeam || 3;
  const HINT_PENALTY = DATA.hintPenalty != null ? DATA.hintPenalty : 200;
  const STORE = "wrapup2025-jeopardy-v1";
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  // ---------- state ----------
  let S = null;          // persisted game: {teams:[{name,score,dj}], turn, played:{key:{by,label}}}
  let history = [];      // undo snapshots of S
  let C = null;          // current clue session (not persisted)

  const fresh = (n1, n2) => ({
    teams: [{ name: n1, score: 0, dj: DJ_USES }, { name: n2, score: 0, dj: DJ_USES }],
    turn: 0,
    played: {}
  });
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ S, history })); } catch (e) {} };
  const load = () => { try { return JSON.parse(localStorage.getItem(STORE)); } catch (e) { return null; } };
  const snapshot = () => { history.push(JSON.stringify(S)); if (history.length > 100) history.shift(); };
  const totalClues = DATA.categories.reduce((n, c) => n + c.clues.length, 0);
  const money = (n) => (n < 0 ? "−$" : "$") + Math.abs(Math.round(n)).toLocaleString();

  // ---------- screens ----------
  function show(id) {
    $$(".screen").forEach((s) => s.classList.add("hidden"));
    $("#screen-" + id).classList.remove("hidden");
    const sb = id !== "setup";
    $("#scoreboard").classList.toggle("hidden", !sb);
    document.body.classList.toggle("no-sb", !sb);
  }

  // ---------- setup ----------
  $$(".js-secs").forEach((e) => (e.textContent = SECS));
  $$(".js-dj").forEach((e) => (e.textContent = DJ_USES));
  const saved = load();
  if (saved && saved.S && Object.keys(saved.S.played).length) $("#resume-note").classList.remove("hidden");

  function teamNames() {
    return [$("#team1").value.trim() || "Team 1", $("#team2").value.trim() || "Team 2"];
  }
  $("#btn-start").onclick = () => {
    if (saved && saved.S && Object.keys(saved.S.played).length && !S &&
        !confirm("Start a new game? The saved game will be replaced.")) return;
    if (!S) { S = fresh(...teamNames()); history = []; }
    else { S.teams[0].name = teamNames()[0]; S.teams[1].name = teamNames()[1]; }
    save(); renderBoard(); show("board");
  };
  $("#btn-resume").onclick = () => {
    S = saved.S; history = saved.history || [];
    renderBoard(); show(isOver() ? "end" : "board"); if (isOver()) renderEnd();
  };
  $("#btn-trial").onclick = () => {
    if (!S) { S = fresh(...teamNames()); history = []; save(); }
    renderScores();
    openClue(null, null, true);
  };

  // ---------- board ----------
  function renderBoard() {
    const b = $("#board");
    b.innerHTML = "";
    DATA.categories.forEach((c) => {
      const d = document.createElement("div");
      d.className = "cat"; d.textContent = c.name; b.appendChild(d);
    });
    const rows = Math.max(...DATA.categories.map((c) => c.clues.length));
    for (let r = 0; r < rows; r++) {
      DATA.categories.forEach((c, ci) => {
        const q = c.clues[r];
        const t = document.createElement("button");
        t.className = "tile";
        if (!q) { t.disabled = true; t.classList.add("played"); b.appendChild(t); return; }
        const key = ci + "-" + r;
        t.textContent = "$" + q.value;
        const p = S.played[key];
        if (p) { t.classList.add("played"); t.dataset.by = p.label || ""; t.disabled = true; }
        else t.onclick = () => openClue(ci, r, false);
        b.appendChild(t);
      });
    }
    $("#turn-banner").innerHTML = "Up now: <b>" + esc(S.teams[S.turn].name) + "</b> — pick a category";
    renderScores();
  }

  function renderScores() {
    $$(".scoreboard .team").forEach((el) => {
      const i = +el.dataset.team, t = S.teams[i];
      el.querySelector(".team-name").textContent = t.name;
      const sc = el.querySelector(".team-score");
      sc.textContent = money(t.score);
      sc.classList.toggle("neg", t.score < 0);
      el.querySelector(".team-dj").textContent = "Double Jeopardy left: " + t.dj;
      const active = C ? C.answering === i : S.turn === i;
      el.classList.toggle("active", active);
    });
    $("#btn-undo").disabled = history.length === 0;
  }
  function bump(i) {
    const el = $$(".scoreboard .team-score")[i];
    el.classList.remove("score-bump"); void el.offsetWidth; el.classList.add("score-bump");
  }

  // ---------- clue flow ----------
  function openClue(ci, r, trial) {
    const cat = trial ? { name: DATA.trial.category } : DATA.categories[ci];
    const q = trial ? DATA.trial : cat.clues[r];
    C = { ci, r, trial, cat, q, key: trial ? null : ci + "-" + r, picker: S.turn, answering: S.turn,
          dj: false, phase: "pre", noPass: !!cat.noPass, hintUsed: false };
    $("#clue-cat").textContent = cat.name;
    $("#clue-val").textContent = trial ? "Practice — no points" : "$" + q.value;
    $("#clue-dj").classList.add("hidden");
    $("#clue-body").classList.add("hidden");
    $("#answer-body").classList.add("hidden");
    $("#after").classList.add("hidden");
    $("#judge").classList.add("hidden");
    $("#timer").classList.add("hidden");
    $("#timesup").classList.add("hidden");
    show("clue");
    if (trial) { startAsk(); return; }
    renderPre();
  }

  function renderPre() {
    C.phase = "pre";
    const t = S.teams[C.picker];
    $("#preclue").classList.remove("hidden");
    $("#pre-team").textContent = t.name;
    $("#pre-left").textContent = t.dj > 0 ? t.name + " has " + t.dj + " Double Jeopardy use" + (t.dj === 1 ? "" : "s") + " left." : t.name + " has no Double Jeopardy uses left.";
    $("#btn-dj-yes").disabled = t.dj <= 0;
    C.answering = C.picker;
    setWho();
    renderScores();
  }
  $("#btn-switch-team").onclick = () => { C.picker = 1 - C.picker; S.turn = C.picker; save(); renderPre(); };
  $("#btn-cancel-clue").onclick = () => { C = null; renderBoard(); show("board"); };
  $("#btn-dj-yes").onclick = () => {
    snapshot();
    S.teams[C.picker].dj -= 1; C.dj = true; save();
    $("#clue-dj").classList.remove("hidden");
    updateValueLabel();
    startAsk();
  };
  $("#btn-dj-no").onclick = () => startAsk();

  function setWho() {
    const t = S.teams[C.answering].name;
    let s;
    if (C.trial) s = "Trial round";
    else if (C.phase === "steal") s = "<b>" + esc(t) + "</b> can steal for $" + curValue() / 2;
    else if (C.phase === "answer") s = "";
    else s = "<b>" + esc(t) + "</b> is answering";
    $("#clue-who").innerHTML = s;
  }

  function startAsk() {
    C.phase = "ask";
    $("#preclue").classList.add("hidden");
    const q = C.q;
    $("#clue-tag").textContent = q.tag || "";
    $("#clue-prompt").textContent = q.prompt || "";
    $("#clue-text").textContent = q.text || "";
    fillMedia($("#clue-media"), q.media || []);
    const hasHint = (q.hintMedia && q.hintMedia.length) || q.hintText;
    $("#clue-hint").classList.add("hidden");
    $("#btn-hint").classList.toggle("hidden", !hasHint);
    $("#btn-hint").textContent = C.trial ? "Show hint" : "Show hint (−$" + HINT_PENALTY + ")";
    $("#clue-body").classList.remove("hidden");
    $("#judge").classList.remove("hidden");
    updateJudge();
    setWho(); renderScores();
    startTimer();
    // auto-play a song clip
    const a = $("#clue-media audio"); if (a) a.play().catch(() => {});
  }

  function updateJudge() {
    const trial = C.trial;
    $("#btn-correct").classList.toggle("hidden", trial);
    $("#btn-wrong").classList.toggle("hidden", trial);
    // Pass is not allowed in Double Jeopardy, AI or Real, or during a steal (a steal pass = wrong).
    const canPass = !trial && !C.dj && !C.noPass && C.phase === "ask";
    $("#btn-pass").classList.toggle("hidden", !canPass);
    // AI or Real and Double Jeopardy must be judged Correct/Wrong: no skipping straight to the answer.
    $("#btn-reveal").classList.toggle("hidden", !trial && C.phase === "ask" && (C.dj || C.noPass));
    $("#btn-correct").textContent = C.phase === "steal" ? "Steal correct" : "Correct";
    $("#btn-wrong").textContent = C.phase === "steal" ? "Steal wrong / no answer" : "Wrong";
  }

  $("#btn-hint").onclick = () => {
    const q = C.q, h = $("#clue-hint");
    h.innerHTML = "";
    if (q.hintText) { const s = document.createElement("span"); s.textContent = "Hint: " + q.hintText; h.appendChild(s); }
    (q.hintMedia || []).forEach((m) => { const img = document.createElement("img"); img.src = m.src; img.alt = "Hint"; img.onclick = () => zoom(m.src); h.appendChild(img); });
    h.classList.remove("hidden");
    $("#btn-hint").classList.add("hidden");
    if (!C.trial) { C.hintUsed = true; updateValueLabel(); setWho(); }
  };

  $("#btn-correct").onclick = () => judge("correct");
  $("#btn-wrong").onclick = () => judge("wrong");
  $("#btn-pass").onclick = () => judge("pass");
  $("#btn-reveal").onclick = () => { if (C.phase === "ask" || C.phase === "steal") finish(C.phase === "steal" ? "No one stole it" : "No points awarded"); };

  // Using the hint takes HINT_PENALTY off the question's value (steals and Double Jeopardy use the reduced value).
  const curValue = () => Math.max(0, C.q.value - (C.hintUsed ? HINT_PENALTY : 0));
  function updateValueLabel() {
    if (C.trial) return;
    const v = curValue();
    let t = "$" + C.q.value;
    if (C.hintUsed) t = "<s>$" + C.q.value + "</s> $" + v + " (hint used)";
    if (C.dj) t += " → $" + v * 2;
    $("#clue-val").innerHTML = t;
  }

  function judge(kind) {
    if (!C || (C.phase !== "ask" && C.phase !== "steal")) return;
    const v = curValue(), tA = C.answering, team = S.teams[tA];
    if (C.phase === "ask") {
      if (kind === "correct") {
        snapshot();
        const pts = C.dj ? v * 2 : v;
        team.score += pts; bump(tA);
        return finish(team.name + " +" + money(pts), true);
      }
      if (C.dj) {
        snapshot();
        const pts = v / 2;
        team.score -= pts; bump(tA);
        return finish(team.name + " −" + money(pts) + " (Double Jeopardy)", true);
      }
      if (C.noPass) return finish(team.name + " got it wrong. No steal on " + C.cat.name + ".");
      // wrong or pass → steal
      C.phase = "steal";
      C.answering = 1 - tA;
      $("#timesup").classList.add("hidden");
      updateJudge(); setWho(); renderScores();
      startTimer();
      return;
    }
    // steal phase
    if (kind === "correct") {
      snapshot();
      const pts = v / 2;
      team.score += pts; bump(tA);
      return finish(team.name + " stole it! +" + money(pts), true);
    }
    finish("No one stole it");
  }

  function finish(resultText, snapped) {
    stopTimer();
    $$("#clue-media audio, #clue-media video").forEach((m) => m.pause());
    C.phase = "answer";
    if (!C.trial) {
      if (!snapped) snapshot(); // so marking the tile played can be undone too
      S.played[C.key] = { label: resultText };
      S.turn = 1 - C.picker;
      save();
    }
    $("#clue-body").classList.add("hidden");
    $("#judge").classList.add("hidden");
    $("#timer").classList.add("hidden");
    $("#timesup").classList.add("hidden");
    $("#answer-text").textContent = C.q.answer;
    fillMedia($("#answer-media"), C.q.answerMedia || []);
    const l = $("#answer-link"); l.innerHTML = "";
    if (C.q.link) { const a = document.createElement("a"); a.href = C.q.link; a.target = "_blank"; a.rel = "noopener"; a.textContent = "Source: " + C.q.link; l.appendChild(a); }
    $("#answer-result").textContent = C.trial ? "Practice round: no points" : resultText;
    $("#answer-body").classList.remove("hidden");
    $("#after").classList.remove("hidden");
    $("#btn-board").textContent = C.trial ? "Go to the board" : (isOver() ? "See final scores" : "Back to board");
    setWho(); renderScores();
    const ansAudio = $("#answer-media audio");
    if (ansAudio) ansAudio.play().catch(() => {}); else play("#sfx-reveal");
  }

  $("#btn-board").onclick = backToBoard;
  function stopAllMedia() { $$("#screen-clue audio, #screen-clue video").forEach((m) => m.pause()); }
  function backToBoard() {
    stopAllMedia();
    C = null;
    if (isOver()) { renderEnd(); show("end"); renderScores(); return; }
    renderBoard(); show("board");
  }

  const isOver = () => S && Object.keys(S.played).length >= totalClues;
  function renderEnd() {
    const [a, b] = S.teams;
    $("#end-scores").innerHTML = S.teams.map((t) => "<div>" + esc(t.name) + "<b>" + money(t.score) + "</b></div>").join("");
    $("#end-winner").textContent = a.score === b.score ? "It's a tie!" : (a.score > b.score ? a.name : b.name) + " wins!";
  }
  $("#btn-newgame").onclick = () => { if (confirm("Start a new game with the same teams?")) { S = fresh(S.teams[0].name, S.teams[1].name); history = []; save(); renderBoard(); show("board"); } };

  // ---------- media ----------
  function fillMedia(box, list) {
    box.innerHTML = "";
    box.className = "media-row" + (list.length === 1 ? " one" : list.length >= 3 ? " three" : "");
    list.forEach((m) => {
      const wrap = document.createElement("div");
      wrap.className = "media-item";
      if (m.type === "audio") {
        wrap.className = "audio-box";
        wrap.innerHTML = '<div class="speaker">🔊</div>';
        const a = document.createElement("audio");
        a.src = m.src; a.controls = true; a.preload = "auto";
        wrap.appendChild(a);
      } else if (m.type === "video") {
        const v = document.createElement("video");
        v.src = m.src; v.controls = true; v.playsInline = true; v.preload = "auto";
        if (m.poster) v.poster = m.poster;
        wrap.appendChild(v);
      } else {
        const img = document.createElement("img");
        img.src = m.src; img.alt = m.label || "";
        img.onclick = () => zoom(m.src);
        wrap.appendChild(img);
      }
      if (m.label) { const lb = document.createElement("span"); lb.className = "media-label"; lb.textContent = m.label; wrap.appendChild(lb); }
      box.appendChild(wrap);
    });
  }
  function zoom(src) { const lb = $("#lightbox"); lb.querySelector("img").src = src; lb.classList.remove("hidden"); }
  $("#lightbox").onclick = () => $("#lightbox").classList.add("hidden");

  function play(sel) { const a = $(sel); if (!a) return; try { a.currentTime = 0; a.play().catch(() => {}); } catch (e) {} }

  // ---------- timer ----------
  let T = { end: 0, left: SECS, running: false, id: null, warned: false };
  function startTimer() {
    stopTimer();
    T = { end: Date.now() + SECS * 1000, left: SECS, running: true, id: null, warned: false };
    $("#timer").classList.remove("hidden", "warn", "paused");
    $("#btn-pause").textContent = "Pause";
    T.id = setInterval(tick, 200);
    tick();
  }
  function stopTimer() { if (T.id) clearInterval(T.id); T.id = null; T.running = false; }
  function tick() {
    if (T.running) T.left = Math.max(0, (T.end - Date.now()) / 1000);
    const s = Math.ceil(T.left);
    $("#timer-num").textContent = s;
    $(".timer-ring").style.setProperty("--p", T.left / SECS);
    $("#timer").classList.toggle("warn", s <= 10 && s > 0);
    if (T.running && s <= 10 && !T.warned) { T.warned = true; play("#sfx-beep"); }
    if (T.running && T.left <= 0) {
      stopTimer();
      play("#sfx-timesup");
      $$("#clue-media audio, #clue-media video").forEach((m) => m.pause());
      const ts = $("#timesup"); ts.classList.remove("hidden");
      setTimeout(() => ts.classList.add("hidden"), 2200);
    }
  }
  function togglePause() {
    if (!C || (C.phase !== "ask" && C.phase !== "steal") || T.left <= 0) return;
    if (T.running) { stopTimer(); T.running = false; $("#timer").classList.add("paused"); $("#btn-pause").textContent = "Resume"; }
    else { T.end = Date.now() + T.left * 1000; T.running = true; T.id = setInterval(tick, 200); $("#timer").classList.remove("paused"); $("#btn-pause").textContent = "Pause"; }
  }
  $("#btn-pause").onclick = togglePause;
  $("#btn-restart").onclick = () => { $("#timesup").classList.add("hidden"); startTimer(); };

  // ---------- scoreboard controls ----------
  $$(".adjust button").forEach((b) => b.onclick = (e) => {
    const i = +b.closest(".team").dataset.team;
    snapshot(); S.teams[i].score += +b.dataset.adj; bump(i); save(); renderScores();
  });
  $("#btn-undo").onclick = () => {
    if (!history.length) return;
    if (C && C.phase !== "answer" && C.phase !== "pre" &&
        !confirm("Undo the last scoring action? This closes the current question.")) return;
    S = JSON.parse(history.pop()); save();
    stopTimer(); stopAllMedia(); C = null;
    if (isOver()) { renderEnd(); show("end"); } else { renderBoard(); show("board"); }
    renderScores();
  };
  $("#btn-reset").onclick = () => {
    if (!confirm("Reset the whole game? Scores and played tiles will be cleared.")) return;
    stopTimer(); C = null;
    try { localStorage.removeItem(STORE); } catch (e) {}
    S = null; history = [];
    $("#resume-note").classList.add("hidden");
    show("setup");
  };
  $("#btn-full").onclick = toggleFull;
  function toggleFull() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
    else document.exitFullscreen && document.exitFullscreen();
  }

  // ---------- keyboard ----------
  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT") return;
    const k = e.key.toLowerCase();
    if (k === "escape") {
      if (!$("#lightbox").classList.contains("hidden")) { $("#lightbox").classList.add("hidden"); return; }
      if (C && C.phase === "answer") backToBoard();
      return;
    }
    if (k === "f") return toggleFull();
    if (!C) return;
    if (k === " ") { e.preventDefault(); togglePause(); }
    else if (k === "r" && !$("#btn-reveal").classList.contains("hidden") && !$("#judge").classList.contains("hidden")) $("#btn-reveal").click();
    else if (k === "c" && !$("#btn-correct").classList.contains("hidden") && !$("#judge").classList.contains("hidden")) $("#btn-correct").click();
    else if (k === "w" && !$("#btn-wrong").classList.contains("hidden") && !$("#judge").classList.contains("hidden")) $("#btn-wrong").click();
    else if (k === "p" && !$("#btn-pass").classList.contains("hidden") && !$("#judge").classList.contains("hidden")) $("#btn-pass").click();
    else if (k === "enter" && C.phase === "answer") backToBoard();
  });

  function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

  // prefill names from a saved game
  if (saved && saved.S) { $("#team1").value = saved.S.teams[0].name; $("#team2").value = saved.S.teams[1].name; }
})();
