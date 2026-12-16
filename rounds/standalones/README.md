# Standalone slots

The eight blocks pair a set of five with one standalone segment. Originle occupies slots 1, 3 and 5; video predictions fill slots 2, 4 and 8; confidence wagers fill slots 6 and 7. Paper planes replaced the old finale placeholder in slot 8. The [ultimate round](../live-finale/README.md) is a separate live auction after all eight pairs.

This directory retains the generic standalone renderer and original slot-8 placeholder as a legacy fallback. The estimation module loads afterwards and supplies the active slot-8 question. The old placeholder text is also used to recognize untouched saves for the revision-26 upgrade. New standalone content belongs in its own round module.

The `BLOCKS` array in `../../quiz-data.js` controls pairings. Stable IDs preserve editor changes and subsequent deletions. Originle’s five clips remain one logical standalone segment even though they have separate slides and answer lines. See [Predict the finish](../estimation/README.md) and [How sure are you?](../confidence/README.md).
