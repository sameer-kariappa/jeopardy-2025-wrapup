2025 Wrap Up! Jeopardy
======================

HOW TO PLAY
1. Double-click index.html. It opens in your browser (Chrome works best). No internet needed.
2. Type the two team names. Press "Play trial round" to practise, or "Start game".
3. Press F (or the Fullscreen button) for the TV/projector.

HOST CONTROLS
- Click a tile. The team that's up can choose Double Jeopardy before the question shows.
- The 75-second timer starts when the question appears. A beep plays at 10 seconds left.
- Correct = full points. Wrong or Pass = the other team can steal for half (new 75 seconds).
- AI or Real can't be passed: the team must answer, and there's no steal.
- Hints (Records $1000, Viral $600, Viral $800): showing the hint takes $200 off that question's value.
- Music answers replay the song when the answer is revealed.
- Double Jeopardy: correct = 2x, wrong = minus half the value, no pass, no steal. 3 uses per team.
- Hover over the scoreboard to show +100 / -100 buttons for manual fixes. Undo reverses the last scoring step.
- The game saves itself after every step. If the browser closes, open index.html again and click "Resume it".
- Reset clears everything.

KEYBOARD
Space = pause/resume timer   C = correct   W = wrong   P = pass   R = reveal answer
Enter / Esc = back to the board after the answer   F = fullscreen

EDITING QUESTIONS
All questions, answers and media file names are in questions.js. Open it in any text editor,
change the text between the quotes, save, and refresh the browser.
PASSWORD LOCK: the page asks for a password. After editing questions.js, run
  python3 encrypt.py
in this folder (it asks for the password), then refresh. Only the encrypted copy goes online.
Timer length: change "timerSeconds" at the top of questions.js. Hint cost: change "hintPenalty".
