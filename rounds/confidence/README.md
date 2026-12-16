# How sure are you?

Two standalone slots share a measurement-grid theme, question layout, confidence rules and scoring reveal. The Eiffel Tower photograph is used for `standalone-6-question`; the classic red Tony’s Chocolonely milk chocolate bar is used for `standalone-7-question`. Both timers default to off.

Teams write a whole-number estimate and one confidence level on paper:

| Confidence | Margin from the true answer | Stake |
| --- | --- | --- |
| Cautious | Within 50% | 1 point |
| Confident | Within 25% | 2 points |
| Bold | Within 10% | 4 points |

A hit wins the stake; a miss loses it. Percentage margins are relative to the **true answer**. Bounds are inclusive and rounded inward for whole-number guesses. For example, the bold range for 674 is 607–741. Scores are recorded by the host; there is no team input on the TV.

Space or **Reveal answer** shows the answer, explanation, accepted guesses for all three confidence levels and a source link. Revealing again hides it. **Enlarge image** opens a full-screen photo with the same destination marker; Escape closes it. No height is given before the answer. The photo itself stays unmodified; the marker is a separate SVG overlay.

`round.js` contains both questions. `rules.js` defines the shared margins, stakes, integer bounds, score helper and content migrations. `presentation.js` and `theme.css` supply the reusable layout. A photo is optional. `confidence.photoAlt` supplies an accessible photo description, a visible caption, and the enlarged viewer label. The answer should begin with a positive number (e.g. `124 beans`) so the reveal can generate the accepted ranges. The ordinary answer editor remains authoritative.

The Eiffel Tower marker applies only to `confidence.target: 'eiffel-second-floor'` with the selected photo path. The photo and marker scale together without cropping; changing the photo in the editor suppresses that marker.

The official Eiffel Tower site gives **674 steps** from the esplanade to the second floor: 327 to the first floor and 347 more to the second. The second floor is about 115 metres above ground; this height appears only with the answer. The summit is not the destination. Sources:

- [Official floor heights](https://www.toureiffel.paris/fr/le-monument/chiffres-cle)
- [Official stair count](https://www.toureiffel.paris/en/faq/spot/how-can-you-walk-eiffel-tower-foot)
- [Official floor-by-floor count](https://www.toureiffel.paris/en/news/visit/take-stairs-and-discover-eiffel-tower-new-way)
- [Photo published by Travel Answers](https://travelanswersgroup.com/suggested-itineraries/culinary-travel)
- [Local image/source metadata](../../media/confidence-candidates/sources.json)

Revision 17 upgrades only the untouched sixth standalone placeholder. Custom questions and deleted questions remain intact. It also introduces the last two blocks once, including their five-question placeholders. The previous browser save is backed up as `midnight-quiz-before-confidence-v17`.

## Tony’s Chocolonely

Tony’s official product page states that its **180 g milk chocolate bar, 32% cocoa**, uses **124 cocoa beans**. The question shows the red wrapper, bar weight and cocoa percentage. The bean count stays hidden until the host reveals it. The image is a local copy of Tony’s official front-pack photo, so the question works offline.

| Confidence | Accepted whole-number guesses | Hit / miss |
| --- | --- | --- |
| Cautious | 62–186 | +1 / −1 |
| Confident | 93–155 | +2 / −2 |
| Bold | 112–136 | +4 / −4 |

- [Official product and bean-count source](https://tonyschocolonely.com/products/milk-chocolate-32-180g/)
- [Local product-image metadata](../../media/confidence/sources.json)

Revision 19 fills only the untouched second confidence placeholder, preserving custom questions and deletions. The prior browser save is backed up as `midnight-quiz-before-tonys-v19`. Older JSON imports receive the same upgrade.

Run the deck, score-boundary and migration checks with `node --test tests/quiz-rounds.test.cjs` from the project root.

Revision 20 changes both confidence questions to 1–2–4 points and adds the second-floor height to the Eiffel answer. Unchanged explanations in browser saves and older JSON imports receive the height update; custom host explanations are retained.
