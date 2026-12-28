2025 Wrap Up! Jeopardy
======================

Rules, scoring and layout match the 2026 game.

HOW TO PLAY
1. Double-click "Start Game.command". It opens the game in Chrome. Leave the small black
   window open while you play, and close it when you're done.
   If your Mac refuses to open it: System Settings > Privacy & Security > Open Anyway.
   Or use the online copy: https://sameer-kariappa.github.io/jeopardy-2025-wrapup/
2. Enter the password, once per device.
3. Type the two team names. Press "Play trial round" to practise, or "Start game".
4. Press F (or the Fullscreen button) for the TV.

Two answer videos (Who Dis? $200 and Viral $1000) play from YouTube, so be online for those.
They don't play if you open index.html directly. Everything else works offline.

HOST CONTROLS
- host.html is your answer sheet, with the scoring rules. It's only on your computer, not online.
  Print it, or keep it off the TV.
- Click a tile to show its question. Wrong tile? "Back to board" at the top right leaves it unplayed.
- "Back to question" on an answer shows the question again to reread. Scores and the timer don't change.
- "Switch team" above the board changes who is up.
- The 75-second timer starts when the question appears. A beep plays at 10 seconds left.
- Correct = full points. Wrong or Pass = the other team can steal for half (new 75 seconds).
- AI or Real can't be passed: the team must answer, and there's no steal.
- "Use x2" above the board is Double Jeopardy, 3 times per team. Press it, then pick the question.
  Correct = double points. Wrong or no answer = lose half the normal value, then the other team can
  steal for half the normal value and loses nothing if wrong. Press it again to cancel.
- Hints (Records $1000, Viral $600, Viral $800): showing one takes $200 off that question's value.
- Songs play by themselves and keep playing with the answer. "Pause song" stops them.
- The +50 / -50 buttons add custom points. Undo reverses the last scoring step.
- "Points log" lists where each team's points came from.
- The game saves itself after every step. If the browser closes, open it again and click "Resume it".

KEYBOARD
Space = pause/resume timer   C = correct   W = wrong   P = pass   R = reveal answer
Q = back to the question, from the answer
Enter / Esc = back to the board after the answer   F = fullscreen   L = points log
(After clicking a video, click the blue background once so the keys work again.)

ON A PHONE
- Use the online copy.
- Turn the phone sideways to see the game like on a computer. It works upright too.
- Full screen button: on Android it hides the browser. If an iPhone can't do that, the button explains how to
  add the game to the Home Screen, where it opens without the browser bars.
- Each device keeps its own scores, so run a game from one device.

CHANGING QUESTIONS
Everything is in questions.js. Open it in a text editor, change the text between the quotes and save. Then run
  python3 encrypt.py
in this folder (it asks for the password) and refresh the browser. Changes go online only after a push to GitHub.
Never upload questions.js or host.html.
