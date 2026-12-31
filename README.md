# NYE Quiz

A TV quiz for a host and teams answering on paper. Eight rounds of five questions alternate with video challenges and other standalone questions, followed by a live finale. There’s a halfway break and an optional tiebreaker.

## Run

1. Install Python 3 if needed, then open a terminal in this project folder.
2. Start the local server:

   ```sh
   python3 -m http.server 8000 --bind 127.0.0.1
   ```

   Use `python` instead of `python3` if that’s your system’s command.

3. Open **http://localhost:8000/** in a browser. Keep the terminal running; press **Ctrl+C** there to stop the server.
4. Connect your TV, select it as the sound output, and enter full screen. The opening **Sound check** slide plays three short beeps: press **Play test sound** or **P**, adjust the volume, then continue to the title slide and team setup. You can revisit Sound check through **All slides**.

The quiz and its media work offline. Keep the whole project folder together when moving computers. Use the local server so Krillion answer checking works too.

## Controls

| Key | Action |
| --- | --- |
| ← / → | Previous / next slide |
| Space | Reveal / hide answer; start or continue video predictions and finale challenges |
| P | Play / pause media or the current challenge |
| T | Start / pause timer or the current finale challenge |
| F | Toggle full screen |
| M | Mute / unmute quiz effects and timer music |
| ? | Show controls |

- **All slides:** jump to a round, question, break or leaderboard.
- **Scores:** use **±1** or **±½**, or click a score to enter a total. **Undo** reverses mistakes; **Teams & scores** edits names. All scoring is manual.
- **Timers:** choose **30s** or **1 min** live. Pause, resume or reset with the on-screen controls.
- **Videos:** use the visible playback and seek controls. Video volume is independent of the quiz mute button; Originle subtitles start enabled.
- **Images:** choose **Enlarge image/object** to zoom. Use **+ / −**, the mouse wheel and dragging; **0** fits the image and **Esc** closes it.
- **Bluff questions:** enter the teams’ bluffs and true answer in the lettered fields. They stay visible after revealing.
- **Break:** choose **Resume quiz** whenever you’re ready.
- **Edit quiz:** change questions, answers, timers or clock music. **Export quiz / Import quiz** transfers quiz edits between browsers or computers; media files travel separately with the project folder.

Team names, scores and quiz edits save in the current browser. Use the same browser and address when returning to the quiz.
