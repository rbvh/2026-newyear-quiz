# Originle

Three standalone pen-and-paper country segments and an optional Pakistan tiebreaker in the passport-and-atlas theme:

| Slot | Guest | Country | Official day | Clues in playback order |
| --- | --- | --- | --- | --- |
| `originle-1` | [Leena](https://originle.io/leena/) | Sri Lanka | 15 | 2, 3, 5, 6, 8 |
| `originle-2` | [Aya](https://originle.io/aya/) | Lebanon | 1 | 2, 5, 6, 7, 8 |
| `originle-3` | [Jordan](https://originle.io/jordan/) | Jamaica | 7 | 5, 3, 6, 7, 8 |
| `originle-tiebreaker` (optional, after the finish) | [Sofia](https://originle.io/sofia/) | Pakistan | 11 | 2, 4, 6, 7, 8 |

Each segment is **welcome video on the intro → five scored video clues → reveal video**. The welcome and reveal do not count as guesses and have no timer. After each of the five clues, teams write a country on a new line. They keep earlier guesses and may repeat the same country. Each correct line scores **0.5 points**: **2.5 per guest**, **7.5 for the three scheduled guests**. The reserve guest is worth up to **2.5 points** if used.

All videos, stills and English subtitle tracks are local. Available subtitles are on by default for welcome, clue and reveal clips, including the tiebreaker. You can turn them off using the player’s subtitle controls. Playback needs no internet connection.

## Choose your five clues

Open [`candidates.html`](candidates.html) at <http://localhost:8000/rounds/originle/candidates.html>, using the same address and browser as the quiz.

Each guest has **seven selectable clues**, numbered 2–8 in the original source order. The welcome (original clip 1) is fixed on the intro slide and cannot be selected as a scored clue. The separate reveal is also fixed. Open **Welcome and reveal videos · always included** to preview those two clips.

The confirmed selections above are the defaults. Jamaica starts with Language (source clue 5), followed by 3, 6, 7, 8. To change a set, check any five clips, arrange the **Playback order** using ↑ / ↓, and click **Use these five**. Newly checked clips are appended; changing a checkbox does not sort the existing order. Reload the main quiz tab to apply saved changes. Answer lines remain 1–5 regardless of source clip numbers. Use **Play with sound** below a video to start it with audio. The separate **Mute / Enable sound** button stays visible even when the browser hides its volume controls. These buttons also follow changes made in the native player controls. The preview pauses any other video when you start one.

Selections are saved separately in this browser. The confirmed lists take effect even if an older saved quiz or picker selection contains earlier defaults. Later changes saved in the picker use its current preference version. Invalid selections fall back to the defaults. Source defaults are in [`round.js`](round.js); changing saved choices keeps stable slide IDs, question wording and timers. Browser choices are separate from the main quiz JSON export, so update the lists in `round.js` when sharing portable defaults with another browser or computer.

The host preview shows the countries. Use it to prepare the quiz before presenting. Subtitles start off and are available through the video's controls.

## Present

1. On the intro, use **Play welcome** (or the native controls / **P**) to meet the guest. **First clue** starts the five answer lines.
2. Watch each clue with sound, then use **Start timer** or **T**. The timer is manual and defaults to 60 seconds; adjust individual clue timers in the main editor. Replaying a video pauses the timer and its soundtrack.
3. After clue five, **Reveal guest** opens the separate reveal-video page. Play the reveal. When it finishes, the country and scoring appear. **Show country** also allows a manual reveal.

Navigation stops and unloads the previous video. Welcome and reveal pages never add a sixth guess. The global sound-effects mute leaves question video volume under the native player's controls.

Each complete seven-slide segment occupies one standalone slot, after sets 1, 4 and 7. Change the `standalone` fields in `BLOCKS` in [`../../quiz-data.js`](../../quiz-data.js) to move it. **All slides** groups the welcome, clues and reveal together, and labels the reveal separately.

**Optional tiebreaker:** Pakistan sits after the regular finish slide, outside the eight blocks. At the finish, click **Tiebreaker** to play Sofia’s welcome, five selected clues and reveal. **Back to finish** returns from the final reveal to the normal finish. The selector includes Sofia alongside the three main guests, and **All slides** gives the reserve its own optional group. Existing saves gain it once; later edits and deletions remain intact.

Older saved quizzes and imported exports upgrade from the previous guest layout. Other modules are preserved; matching Sri Lanka clues keep edited wording and timer values. Before upgrading a browser save, the app keeps its original JSON under `midnight-quiz-before-originle-v13`. The revision guard preserves later edits and deletions.

## Download another guest

```sh
python3 rounds/originle/download.py querubin
```

The importer needs Python 3.9+ and curl. It downloads the eight source clips (welcome plus seven clues), the separate reveal, optional captions and public guest metadata. It reuses existing videos; `--refresh` replaces them. If available, ffprobe records duration, dimensions and audio availability, and ffmpeg extracts preview stills. Original videos are unchanged. `guests.json` records source URLs, sizes and SHA-256 digests; `guests.js` supplies the same metadata to the browser. Downloaded JavaScript is parsed as JSON, never executed.

Register a new segment in `round.js`, then assign its ID to a `BLOCKS` standalone slot:

```js
window.QUIZ_ROUNDS['originle-4'] = window.makeOriginleRound(
  'originle-4', 'Originle · Guest 4', 'querubin', [2, 3, 4, 6, 8],
  { duration: 60 }
);
```

Clue 1 is reserved for the welcome. To use all seven later clues, pass `[2, 3, 4, 5, 6, 7, 8]`. The number of answer lines and maximum points adapt; the five-clue host preference is ignored for sets of another length. A timer duration of `0` disables clue timers. Keep segment IDs and names unique.

## Files and verification

- `round.js`: guest assignments, default clue lists, stable scored slides and unscored reveals.
- `presentation.js`, `theme.css`: welcome, clue and reveal playback with the atlas theme.
- `candidates.html`, `candidates.js`, `candidates.css`, `selection.js`: fixed welcome/reveal previews, five-clue choices and saved-quiz migration.
- `guests.js`, `guests.json`, `media/`: source metadata, downloaded clips, preview stills and subtitles.
- `download.py`: repeatable public-archive downloader.

```sh
node --test rounds/originle/tests/*.test.cjs tests/quiz-rounds.test.cjs
```

Source clips and captions come from the guests' public Originle pages linked above; original media URLs are retained in `guests.json`. The theme, presentation and half-point paper scoring are local additions. The game and recordings belong to their creators.

The media bundle contains only Leena, Aya, Jordan and Sofia. All eight original clue clips, welcome/reveal videos, stills and subtitle tracks for these guests remain available to the selector; unused guest downloads were moved outside the project during cleanup.
