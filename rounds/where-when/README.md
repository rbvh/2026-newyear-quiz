# Where & when?

Five selected historical photographs, each asking **What country and year?** The round is registered as `where-when` and assigned to the fifth `BLOCKS` set slot in `../../quiz-data.js`, followed by a standalone question. It has its own archive-photo theme, illustrated intro, full-frame pictures and country/year answer reveals. Timers are off by default.

| Order | Photograph | Country | Year | Active file |
| --- | --- | --- | --- | --- |
| 1 | Titanic departing Southampton | United Kingdom | 1912 | `media/where-when/01.jpg` |
| 2 | Royal street decorations | Australia | 1954 | `media/where-when/02-no-hotel.jpg` |
| 3 | Pearl Harbor attack | USA | 1941 | `media/where-when/03.jpg` |
| 4 | Mobilisation at Paris Gare de l’Est | France | 1914 | `media/where-when/04.jpg` |
| 5 | Dzerzhinsky statue removed in Moscow | Russia / USSR | 1991 | `media/where-when/05.jpg` |

The first four dates are mixed; the modern event closes the round. Country means where the photograph was taken, not the nationality of a person in it. Accept UK or England for Southampton, and Russia or USSR for Moscow: the Soviet Union still existed in August 1991. The question text shows an individual year tolerance: Titanic ±2 years, Australia ±8 years, Pearl Harbor ±1 year, mobilisation ±2 years and Moscow ±2 years. The boundaries are inclusive. Saved quizzes and imports receive these additions once at revision 34, preserving edited question wording, answers, photographs, notes, timers and deleted questions.

`round.js` contains the questions, answers, credits and context links. `presentation.js` supplies the intro and slides; `theme.css` supplies the charcoal, brass and warm-paper layout with film-strip edges. `assets/archive.svg` is original intro artwork. Space or **Reveal answer** shows both country and year beside the photograph; revisiting hides the answers again. **Enlarge image** opens `../shared/photo-viewer.js` and `.css`: + / − or wheel zoom, drag to pan, 0 to fit, Escape to close. Answer text remains editable in the normal quiz editor. Use `Country · Year` to retain the separate country/year layout; another format displays as a single answer.

The photographs use stable, neutral filenames in `media/where-when/`. The Australian quiz image (`02-no-hotel.jpg`) has the upper-left hotel lettering removed with the built-in image editor to avoid an easy location clue; its original was moved to the external cleanup recovery folder. The other four photos are unchanged. Dataset filenames, SHA-256 checksums and the Australian edit prompt are recorded in `../../media/where-when/selected-sources.json`. Source: [sd16/timeguessr](https://huggingface.co/datasets/sd16/timeguessr), revision `1e3c6caeb5e7539b91ae6ec82f677e39da4586dc`. Country/year labels were checked against `full-labels.json`; historical context sources appear with each answer. The Australian image is the file supplied by the host. Its year follows the dataset; the exact city and occasion are not asserted. The dataset is the retrieval source, not a claim of authorship or licence.

Existing browser saves gain the new round once at content revision 11, including older exports without an order snapshot. The saved-order helper places it in the source running order while preserving edits, custom questions and earlier deletions. Subsequent deletions in this round are respected. The round, intro and zoom viewer work offline, including when opening `index.html` directly.

## Research previews

`candidates.html` retains the last comparison page, with the fallen monument marked selected. `earlier-candidates.html` retains the initial general shortlist. The preview code and photos in `history/`, `modern/` and `candidates/` are reference material; the live quiz uses the five stable files listed above. The unused Barcelona photo is a pre-Games shoot with Tracey Miles, not Olympic competition; the preview notes this. Temporary review contact sheets remain outside the project.

Revision 36 switches saved quizzes and imports from the former Australian image path to `02-no-hotel.jpg`, so browser caches fetch the edited version. Custom image paths, notes, timers and deleted questions remain intact.
