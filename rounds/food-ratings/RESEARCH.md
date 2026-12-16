# Food ratings: proposed quiz round

Researched 13 December 2026. This directory contains research, a frozen source-data snapshot, the host picker and the live **Rate the Plate** module, registered as set 7.

The [host picker](candidates.html) now presents 50 original comparisons and three remixed comparisons, with local photos, hidden ratings, a reorderable five-pair shortlist and a downloadable selection. See [README.md](README.md) for use and maintenance.

## What the percentages mean, and when remixing works

The creator's [August 2025 explanation](https://danboland.net/2025/08/16/structure-and-interpretation-of-scrandle.html) describes the **original** system: separate Scran / No Scran polls for each food, comparing the percentage who voted Scran. The two foods in a game round did not need to have competed in a poll. Independent approval percentages could therefore be paired freely within that system.

Modern data needs a different description. In [February 2026](https://danboland.net/2026/02/18/whats-next-for-scrandle.html), the creator discussed dynamic ratings derived from Scrandle-player comparisons, described a canonical rating per item, and proposed further changes to the calculation. The current public client sends winner/loser choices to its voting endpoint. We inspected that code without submitting any votes. We have not established the precise current scoring formula; these scores should not be explained as the percentage of people who independently approved or ate each dish.

For this quiz, compare the frozen **Scrandle score out of 100**, using the supplied `rating`, consistently with the game's own answer checks. Entries marked `scrandle` in our snapshot can be recombined using those existing item scores. Duplicate items in different source pairs have identical scores in this snapshot (Pizza donut 47.66 in pairs 01/46; Nachos 18.58 in pairs 18/20), consistent with item-level ratings. A remix does not represent a new poll directly between its two foods, and no new ratings are calculated.

The ten 11 December archive pairs have raw source label `live`; their two percentages total 100 in each pair. The exact semantics of that archive mode are unconfirmed, so we retain those original pairs and exclude their items from remixes. The builder enforces the `scrandle` source requirement rather than inferring comparability from the mere presence of a percentage.

Favourites **12** and **09** remain unchanged. [curated-pairs.json](curated-pairs.json) defines three additional options, with source pair/side references and no additional downloads:

| New pair | Category | A (source) | B (source) |
| --- | --- | --- | --- |
| 51 | Desserts | Doughnuts (31 A) | Fruit topped shaved ice (14 A) |
| 52 | Bottom of the menu | Mixed meat (02 B) | Nachos with spicy cheese (18 A) |
| 53 | Plant-based mains | Plant Based Shawarma (20 A) | Impossible Korean BBQ Beef Bowl (50 B) |

All six source photos were inspected. The plant-based descriptions follow the source item names; “Impossible” refers to the meat substitute, not an ordinary beef bowl. The original 50 pair IDs, numbers and item records are preserved. The picker initially filters to these five suggested comparisons without changing the saved selection.

Pair 52 pits the tub of mixed meat from Cambodia v Philippines (22.33) against the Miami nachos (18.58), a 3.75-point gap. Both photos show complete portions with an unpolished presentation, giving a closer visual contest. Its internal ID stays unchanged so saved shortlists still refer to pair 52. Pairs 51 and 53 retain their original contents.

## Larger pool: no need to wait for another daily

Further checks confirmed two additional public paths:

- [Free Random mode data](https://scrandle.com/practice): each of two requests returned ten pairs, and the second request contained twenty food IDs not in the first. The site's public menu calls this mode **Random**; the endpoint still uses `practice`.
- [12 December archive](https://scrandle.com/history/2026-12-12) and [11 December archive](https://scrandle.com/history/2026-12-11): each returned ten historical pairs without login.

Together with the initial daily sample, these are saved in [pool-2026-12-13.json](pool-2026-12-13.json): **50 distinct comparisons, 100 item appearances, 98 distinct food IDs and 98 distinct image URLs**. Each pair keeps its source endpoint, batch, puzzle date where applicable, photos, ratings, venue context and available original-post links.

Forty pairs have `rating_source: "scrandle"` on both items. The other ten, from the 11 December archive, use the raw label `live`; that label is retained rather than silently rewritten. The forty consistently labelled pairs already provide a substantial shortlist. An archive date identifies the puzzle; it should not be treated as proof that the returned rating was frozen on that date. Our snapshot preserves the values actually returned during collection.

No bulk historical crawl is necessary for choosing a five-question round: the free Random endpoint already supplies additional sets immediately. All fifty saved pairs were checked for two items, numeric ratings between 0 and 100, and nonempty photo URLs. All 98 distinct photographs are now cached unmodified in `media/` for the picker.

## Recommendation

Use the format of [Scrandle](https://scrandle.com/): two real plates of food, photographed at sporting venues, and the question **“Which plate did the crowd rate higher?”** A working title for our quiz is **Rate the Plate**. The humour comes from anticipating other people's preferences, including some surprising verdicts.

Make a set of five independent A/B comparisons, one point each. Show two large photos and plain-English food names. Allow around 30 seconds to discuss and write A or B. On the host's reveal, keep both photos visible, animate the two ratings, highlight the winner, and add venue/country context. A takeaway-menu or stadium snack-bar theme would distinguish it from the other rounds. A single shared countdown and the existing answer-reveal controls are enough; no typed answers or spellchecker are needed.

We should choose a spread of pairings: an accessible opener, some close-looking choices, and one or two especially surprising crowd verdicts. For selection, the visual argument matters as well as the numerical gap. A host preview can show the pairs with initially hidden ratings, like the existing candidate pages.

## Public data verified

The official game's public [daily response](https://scrandle.com/daily) returned JSON without an account on the research date. It contained **10 scored pairs / 20 rated items**, plus a separate unscored bonus. The scored pairs are preserved in [the daily batch in the frozen pool](pool-2026-12-13.json).

Every scored item in that response has:

- An ID and food title; some also have a subtitle.
- A club/venue label, country code and submission year.
- A numeric `rating`, displayed by the official client as a percentage.
- `rating_source`, distinguishing Scrandle-player ratings from other sources.
- One or more directly served image URLs.
- A price value and, where available, a link to the original post.

All 20 of this day's scored items had `rating_source: "scrandle"`. The public app's changelog distinguishes older static FootyScran ratings from dynamic Scrandle-player ratings. It says all daily-rotation items use dynamic ratings as of 19 May 2026. We should describe this snapshot as **Scrandle-player ratings**, not universally as original Twitter-poll approval percentages or reviews by people who ate the meal.

The cottage-pie and pizza-donut photographs were inspected visually during initial research; these are actual matchday photos, not generic stock illustrations. The picker now uses local copies of all 98 original photos.

The app's rating display and winner comparisons use `rating`. The response also includes `elo`, which can order a pair differently. Use `rating` for this quiz, consistently with the displayed percentages; do not substitute `elo`.

## Real sample comparisons

These are source pairs, with scores frozen in the saved research snapshot. They are examples, not the final five-question selection.

| A | A rating | B | B rating | Higher |
| --- | ---: | --- | ---: | --- |
| Cottage pie — Shrewsbury Town | 43.39% | Pizza donut — Werder Bremen | 47.66% | B |
| Vegan loaded fries — Folkestone Invicta | 39.05% | Fish burger — Borussia Mönchengladbach | 49.44% | B |
| Frozen strawberries with ice cream — Veertien Mie Ladies | 55.88% | Corn dog — Albuquerque Balloon Fiesta | 36.67% | A |
| Habanero chicken burger — Vancouver Whitecaps | 74.17% | Dirty nachos — Taunton Town | 52.73% | A |
| Chicken strips with fries — Vancouver Canucks | 57.26% | Chicken tenders — World Cup 2026 | 82.63% | B |

Source for all rows: the official `/daily` response for game date 2026-12-13. Photo URLs, full venue labels, years and original-post links are retained in the JSON file.

## Selection and preparation decisions

1. **Freeze the data and photos.** Retrieve a small set together, record the retrieval time and source-game date, and serve the chosen photos locally. Rehearsal and quiz night should use the same answers even if the live game changes.
2. **Use one rating population.** Start with items marked `scrandle`, and label the question/reveal accordingly. Avoid mixing a Scrandle-player rating with an older Twitter or Mensa rating in the same comparison.
3. **Avoid numerical ties and tiny gaps for most questions.** The current public response does not give vote counts, so it cannot establish statistical confidence. An 8–10 score-point minimum gap would be a practical selection heuristic, not a significance test. The cottage-pie example is a deliberately closer possibility that would need a visual judgement call.
4. **Treat prices carefully.** The app's base price display is GBP and its other currencies are client conversions. Several source rows have a price of zero; without checking the original post, that should not be presented as confirmed free food. We can omit price or select items with verified price context. Keep any displayed prices historical, with their year.
5. **Keep provenance.** Twelve of the 20 scored items have original-post links; eight do not. Prefer traceable items when choosing the final set, and retain the game's source, image URL and original-post link where present. Country codes are game-specific (`ENG`, `SCO`, etc.), so supply readable labels rather than assuming ISO country codes.
6. **Access and licensing are separate.** The public response and checked photos are accessible without login, but no open reuse licence was verified. The snapshot is evidence of technical feasibility for this local quiz, not a claim that the collection or photos are openly licensed. No authentication, voting, account actions or supporter-only endpoints were used.

## Other sources considered

| Source | Available material | Fit for this idea |
| --- | --- | --- |
| [Scrandle](https://scrandle.com/) / [public daily JSON](https://scrandle.com/daily) | Actual food photos, displayed ratings, venues, countries, historical price fields and some original-post links | Closest match; the technical data path is verified. Public access, reuse licence unconfirmed. |
| [TasteAtlas awards](https://www.tasteatlas.com/best/search) | Public dish-level ratings and geographic context | Good for a different question: which named traditional dish is rated higher? The score describes the dish generally, rather than a particular photographed plate. Photo sourcing/credits still need attention. |
| [Food.com Recipes and Interactions](https://berd-platform.de/records/dmajj-zp851) | Public recipe/review dataset with recipe IDs and user ratings | Useful for recipe analysis, but the inspected listing is not a ready-made matched photo/plate/score collection. More data preparation and photo work for a less direct fit. |

The scraped recipe alternatives do not solve the specific visual task as neatly as Scrandle's public pairs. We should not use popularity/page-view measures under a “better rated” label: they answer a different question.

## Implemented round

The module lives in `rounds/food-ratings/`. `round.js` registers the approved pairs 12, 09, 51, 52 and 53 in the existing set-7 slot, using the frozen catalogue and local photographs. `presentation.js` and `theme.css` supply a takeaway-menu intro and side-by-side comparison slides. The normal answer button / Space reveals both source-displayed percentages with explicit higher/lower labels, green/red borders and rating badges. A/B choices score one point each; the optional timer defaults to off.

The eight-block running order keeps its structure, with the former set-7 placeholder now Rate the Plate. Saved quizzes and older imports upgrade through revision 18 while preserving host edits and deletions. The host picker remains available for exploring other combinations; it does not silently change the live set.
