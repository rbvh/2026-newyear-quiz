# Krillion

Two sets of five, using only the ten questions selected for this quiz. Each set opens with the ocean illustration and a Krillion title slide. The two animal prompts, Greek gods/mythical creatures and cheese/Italian dishes are in separate sets.

| Question | Dive 1 | Dive 2 |
| --- | --- | --- |
| 1 | Type of cheese | Italian dish |
| 2 | Greek god or goddess | Language with a non-Latin writing system |
| 3 | Animal longer than 10 feet / 3 metres, including its tail | Animal with webbed feet |
| 4 | Fruit or vegetable that is red inside | Mythical creature |
| 5 | Video game published by Nintendo | Empire or ruling dynasty |

Each question has an original SVG illustration in `assets/questions/`: cheese, a Greek temple, a measuring tape, watermelon, a controller, pizza, writing materials, a webbed foot, a dragon and a crown. These are generic clues or obvious examples. They contain no answer lists, rankings or uncommon answers. Pictures work in the main quiz and practice page, including when the HTML is opened directly.

## Play

From the quiz root:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open <http://localhost:8000/> for the main quiz, or <http://localhost:8000/rounds/krillion/> for practice and the question picker. The picker contains these ten prompts and includes both answer-list sources by default. Answer checking loads local files on demand and needs this local server; it works offline. Directly opened HTML still displays the questions and pictures and explains how to start the server.

Type an answer and press Enter to see its rarity and points. Each question can be tried repeatedly. Scoring is manual in the quiz's team panel.

Both modes use **Surface 0 · Shallows 0.5 · Open water 1 · Deep sea 1.5 · Ocean floor 2 · The abyss 5**. The source tiers retain their original labels and scores in the dataset; `tiers.js` maps them to the party-quiz scale.

Accepted answers sink through a six-depth chart before revealing their points. **Dive reveal** switches the animation on or off and remembers the choice. Reduced-motion preferences show the final panel immediately. Ambiguous spellings ask you to choose before assigning points. **Try another answer** clears the result. **Reveal abyss answers** shows the 5-point list in an overlay; it stays hidden until requested.

Question timers offer **30s** and **1 min** buttons. Click either to start, or choose one again to restart with that duration. Pause, Resume, Reset and T remain available. Your selected recording plays during the final 30 seconds; choose it in the main editor. Practice mode has no timer.

## Selected data

`answers/data/` now contains only these ten prompts: **13,104 answers across nine dates**. The individual answer files, flat copies, compressed JSONL/CSV exports, prompt index, date metadata and manifest all contain the same selection. Unused prompts and game folders have been removed. Source attribution, licensing, notices and maintenance scripts remain in `answers/`.

Eight lists are publisher-reveal data. The **Nintendo games** and **empires/dynasties** lists are from 6 December 2026 and contain player submissions with estimated points. The existing labels remain on those prompts and results. See [the dataset notice](answers/DATA-NOTICE.md).

Case, accents, spaces and most punctuation are ignored; `&` and `and` are equivalent. `+` and `#` remain significant. A unique closest spelling is accepted with a correction note. Tied matches ask you to choose. Short guesses need exact normalized matches; longer guesses permit a small bounded spelling correction. No new translations or synonyms are invented.

Revision 32 replaces the old two sets in saved quizzes and imports, keeps host timers and notes, and leaves other rounds and team scores intact. Existing selected-question edits remain attached to their stable IDs. The prior quiz is backed up as `midnight-quiz-before-krillion-selection-v32`. Subsequent reloads preserve intentional deletions.

## Files and maintenance

| File | Purpose |
| --- | --- |
| `round.js` | Five-question sets, factory and saved-selection upgrade |
| `presentation.js`, `theme.css` | Intro, slides and ocean theme |
| `checker.js`, `checker.css` | Input, spelling choices, pictures and sinking result |
| `dive-sound.js`, `assets/audio/` | Original underwater tension effect, synced to the descent |
| `tiers.js`, `matcher.js`, `worker.js` | Points, matching and background answer loading |
| `index.html`, `practice.js`, `practice.css` | Standalone question picker and practice |
| `catalog.js` | Generated metadata for the ten retained prompts |
| `media.json`, `media.js` | Picture configuration and generated browser copy |
| `assets/questions/` | Ten original vector illustrations |
| `answers/` | Selected source data, notices and dataset scripts |

Set order is defined in `round.js`; the root `quiz-data.js` places each set into a block. Source IDs must exist in the retained catalog. To add other questions later, supply their data before selecting them.

After changing local question metadata or `media.json`, rebuild the browser files and check data integrity:

```sh
node rounds/krillion/scripts/build-catalog.mjs
node rounds/krillion/answers/scripts/verify.mjs
node --test rounds/krillion/tests/*.test.cjs tests/*.test.cjs
```

The checker uses a worker so larger answer lists do not block typing or navigation. Leaving a slide terminates its checker; revisiting starts with a clear input and result.

The dive reveal plays an original seven-second underwater effect made with Sound:
low pressure, bubbles and distant sonar. It follows the animation for two to
seven seconds, grows darker with depth and fades at the completed result. The
quiz's **M** / sound button mutes it immediately. Skipping the animation,
leaving the slide or switching tabs stops the effect. Instant results and
unmatched guesses stay silent. The WAV and MP3 are local, so no network service
is needed during the quiz.
