# Quiz rounds

Each set or standalone segment has a module with its content and presentation settings. Eight `BLOCKS` in `../quiz-data.js` pair a set of five with a standalone question. An Originle guest is one standalone segment with a welcome video on the intro, five scored clue slides and an unscored reveal video. The optional Pakistan guest has the same flow after the finish slide, outside the eight blocks.

```text
rounds/
  bluff-the-room/          Five bluff questions, reveal media and game-show theme
  metal-roses/round.js       Archived Rose round and migration reference
  metal-coasters/round.js    Coaster round: intro settings and five questions
  krillion/round.js          Two Krillion sets: five question IDs each
  krillion/presentation.js   Krillion intro and interactive question slides
  krillion/                  Theme, artwork, practice page, checker, and dataset
  satellite/                 From above: five supplied images, theme, zoom viewer
  where-when/                Where & when?: five historical photos and answer reveals
  shared/photo-viewer.js     Zoomable image viewer for photo rounds
  shared/photo-viewer.css    Full-screen image viewer layout
  originle/                  Three guests, downloaded videos, five-clue selector, atlas theme
  shared/metal-vs.js         Comparison-round intro artwork and choice labels
  shared/metal-vs.css        Comparison-round themes and layouts
  estimation/               Three local video predictions with automatic guessing pauses
  confidence/               Two confidence wagers: Eiffel Tower and Tony’s Chocolonely
  food-ratings/             Rate the Plate: five food comparisons, rating reveals and picker
  mystery-objects/          What on earth is it?: five uses, cabinet theme, photo zoom and reveal video
  live-finale/              Separate ultimate round: three live auctions and clocks
  standalones/              Legacy placeholder renderer and migration reference
  shared/structure.js        Deck construction and grouped navigation
  shared/order.js           Apply source order and framework metadata to saves
```

## Rearrange

Move entries in `BLOCKS` in `../quiz-data.js` to reorder complete pairs, or change a block’s `set` or `standalone` ID to choose a different registered module. The eight default pairs contain three Originle guests, three video prediction questions and two confidence questions. The confidence questions are Eiffel Tower steps and Tony’s Chocolonely cocoa beans. Set 6 is Rate the Plate, supplied by `food-ratings/round.js`; set 8 is What on earth is it?, supplied by `mystery-objects/round.js`. The separate ultimate round follows all eight pairs, with no preceding set of five. Move question objects within a module’s `questions` array to change that set’s internal order. IDs must be unique in the framework, and each set must contain five questions.

```js
const BLOCKS = [
  { set: 'from-above', standalone: 'originle-1' },
  { set: 'bluff-the-room', standalone: 'standalone-2' },
  { set: 'metal-coasters', standalone: 'standalone-6' },
  { set: 'krillion-1', standalone: 'originle-2' },
  { set: 'where-when', standalone: 'standalone-4' },
  { set: 'set-7', standalone: 'standalone-7' },
  { set: 'krillion-2', standalone: 'originle-3' },
  { set: 'set-8', standalone: 'standalone-8' }
];
```

Reload after editing. Source order changes also apply to existing browser saves. Edits to question text, answers, photos and timers are retained; custom questions keep their slots, and previously deleted questions stay deleted. A backup of the save before the first order update is kept under `midnight-quiz-before-order-v3` in browser storage.

## Add a round

1. Copy a round folder, give the round and its questions unique IDs, and replace the content. The round registers itself in `window.QUIZ_ROUNDS` under its ID.
2. Add a deferred script for its `round.js` to `../index.html`, before `quiz-data.js`.
3. Put the module ID in the appropriate `BLOCKS` set or standalone slot in `../quiz-data.js`. Set `intro: false` for a standalone that should go straight to its question.

`quiz-data.js` assembles the metadata and questions; it supplies the round name, default timer, default media settings, `slot` and `blockNumber`. `shared/structure.js` builds the physical deck and groups the host picker and editor dropdown. Framework metadata syncs to older saves without replacing question content. Unassigned custom questions stay in place and get their own picker group. A new source question or round is added to existing saves once, using stable question IDs to distinguish additions from deletions. Keep IDs unchanged when simply editing or rearranging existing questions.

The metal rounds share the `metal-vs` presentation. Krillion uses its own `krillion` presentation, with custom question markup and a mount/cleanup hook for the answer checker. New round styles can register another entry in `window.QUIZ_PRESENTATIONS` and load their own stylesheet. The main app handles navigation, timers, editing and answer reveals independently of the round artwork. For adding more Krillion sets, see [`krillion/README.md`](krillion/README.md).

Media paths in round metadata are relative to the root `index.html`. The existing photos remain in `../media/rounds/` so exported quizzes and saved photo paths continue to work. Krillion's optional `media.json` paths are relative to `krillion/` and work in both its slides and practice page. All scripts use ordinary deferred loading. Krillion answer checking needs the local web server described in its README; other slides still work when opened directly.

Run the round and saved-order checks with:

```sh
node --test tests/quiz-rounds.test.cjs
```

The reserve is added after `BLOCKS` in `quiz-data.js` with `slot: 'tiebreaker'`. The deck places all such segments after the normal finish. They have their own picker group and stay outside the scheduled set/standalone counts. Navigation proceeds from the finish to the reserve and returns to the finish after its last slide.
