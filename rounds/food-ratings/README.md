# Rate the Plate

## Live quiz round

**Rate the Plate is set 6 in the main quiz**, with a themed intro followed by approved pairs **12, 09, 51, 52 and 53** in that order. Use **All slides → Set 6 → Rate the Plate** to jump there. Each question shows the two original photographs and their food names. **Reveal answer** or **Space** displays both percentages, with a green winner and red loser, plus explicit higher/lower labels. The photographs keep their size. Hiding the answer clears the scores and highlights; returning to a question starts with its answer hidden. Five A/B answers, one point each. Timers are off by default and can be enabled in Edit quiz.

The percentages are labelled **Scrandle rating**, retaining the source game's display; they are player scores rather than simple approval percentages. The same scores are shown as values out of 100 in the picker.

Each photograph's caption shows the source venue/event and country, including before the answer is revealed. Older browser saves recover these locations from the matching frozen source photo without changing saved questions or scores.

`round.js` freezes the approved pair numbers in its `selected` array. The live quiz never reads picker drafts or browser selections. Change that array to choose another set of five comparable pairs. All photo paths are local; no new API calls or downloads are needed to play.

Revision 18 upgrades untouched set-7 placeholders in existing quiz saves and imports. It retains custom notes and timers, preserves edited questions using the normal question/media layout, and keeps deleted questions deleted. A pre-upgrade browser backup is stored as `midnight-quiz-before-food-v18`.

## Host picker

Open [`candidates.html`](candidates.html), or <http://localhost:8000/rounds/food-ratings/candidates.html> while serving the quiz folder. The page also works when opened directly as a file, with local scripts and photos.

Browse **53 pairs**, choose **five**, and arrange your shortlist with ↑ / ↓. Original numbers 01–50 are unchanged. The page starts with **Suggested five**: favourites **12 and 09**, plus three new remixes:

- **51 · Desserts:** doughnuts vs fruit-topped shaved ice.
- **52 · Bottom of the menu:** mixed meat vs nachos with spicy cheese (22.33 vs 18.58).
- **53 · Plant-based mains:** plant-based shawarma vs Impossible Korean BBQ bowl.

Turn off **Suggested five** to browse the full pool. Search by food, category, venue or country, or turn on **Chosen pairs only** to review your shortlist. These filters don't change your choices or overwrite a saved selection. Unselect or remove an existing choice before adding a sixth pair.

Ratings start hidden. Open **Reveal ratings** for one pair, or use **Show all ratings**. Clicking either photo enlarges both plates together without revealing their scores; Close or Escape returns to the cards.

**Save these five** confirms the ordered shortlist in this browser. Partial choices also recover on reload. **Download selection** exports a five-pair question pack with the two food records, original ratings, correct A/B answers, snapshot time and source links. Downloading is available even if browser storage cannot save. The confirmed live set above is maintained separately in `round.js`.

The saved shortlist is local to the browser and page address. Use the same address each time, or download the JSON to keep a portable copy. Changing a draft does not overwrite the last confirmed selection until you save again.

## Data and photos

The picker uses the frozen [13 December 2026 pool](pool-2026-12-13.json), containing 50 original comparisons and 98 distinct food photographs, plus three remixes defined in [curated-pairs.json](curated-pairs.json). All 98 photos are cached in `media/` without editing. Each reveal links back to the source photos, original posts where available, and the source game's public response. Remixes retain the source pair and side for each item.

The reveals label canonical ratings as **Scrandle score / 100**, not approval percentages. Modern scores derive from player choices; the original game's independent Scran / No Scran approval polls are a different system. Remixing compares existing scores, without implying a new head-to-head poll. The ten original archive pairs labelled `live` retain their percentages and are excluded from remixes. See [RESEARCH.md](RESEARCH.md) for the evidence and limits.

`catalog.js` is generated from the frozen pool and `curated-pairs.json` for ordinary script loading, allowing the picker to work without fetching JSON or requiring a local server. The builder rejects remixes containing a non-`scrandle` rating. To rebuild it:

```sh
python3 rounds/food-ratings/build_catalog.py
```

To restore missing photo files, using the existing source URLs and ratings:

```sh
python3 rounds/food-ratings/download_images.py
```

The downloader uses curl with three concurrent requests and reuses existing files. It does not update the ratings. If a local photo is missing, the page tries its original public URL and shows a message if that is unavailable too.

## Files and verification

- `candidates.html`, `candidates.css`, `candidates.js`: photo comparison, rating reveals, shortlist, search, enlarged viewer and export.
- `selection.js`: reusable selection validation, separate draft/confirmed storage and question-pack export.
- `round.js`, `presentation.js`, `theme.css`, `assets/plates.svg`: live five-question set, saved-placeholder upgrade, green/red reveals and takeaway-menu theme.
- `catalog.js`, `build_catalog.py`, `curated-pairs.json`: frozen browser catalogue, remix definitions and its generator.
- `media/`, `download_images.py`: unchanged food photographs and their downloader.

```sh
node --test rounds/food-ratings/tests/*.test.cjs
node --test tests/quiz-rounds.test.cjs
```

Browser checks cover local photos, hidden/revealed scores, the five-pair cap, reordering, reload recovery, actual JSON download, search/filtering, photo enlargement, direct-file loading and layouts down to 320 pixels.
