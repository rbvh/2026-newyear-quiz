(function (root) {
  'use strict';
  const DRAFT_KEY = 'midnight-quiz-food-pairs-draft-v1';
  const SAVED_KEY = 'midnight-quiz-food-pairs-saved-v1';

  function winner(pair) {
    const [a, b] = pair.items;
    return a.rating === b.rating ? 'tie' : a.rating > b.rating ? 'A' : 'B';
  }

  function createSelection(pool, storage) {
    const byId = new Map(pool.pairs.map(pair => [pair.id, pair]));
    function valid(ids, complete = false) {
      return Array.isArray(ids) && ids.length <= 5 && (!complete || ids.length === 5)
        && new Set(ids).size === ids.length && ids.every(id => byId.has(id));
    }
    function read(key) {
      try {
        const record = JSON.parse(storage.getItem(key));
        return record?.version === 1 && valid(record.ids, key === SAVED_KEY) ? [...record.ids] : null;
      } catch { return null; }
    }
    function write(key, ids, complete) {
      if (!valid(ids, complete)) throw new Error(complete ? 'Choose exactly five different pairs.' : 'Choose up to five different pairs.');
      storage.setItem(key, JSON.stringify({ version: 1, ids: [...ids] }));
    }
    function exportSelection(ids) {
      if (!valid(ids, true)) throw new Error('Choose exactly five different pairs.');
      return {
        version: 1, type: 'food-ratings', title: 'Rate the Plate', pointsPerPair: 1,
        sourceGame: pool.source_game, ratingsCapturedAt: pool.collected_at_utc,
        pairs: ids.map((id, index) => {
          const pair = byId.get(id);
          return JSON.parse(JSON.stringify({ position: index + 1, ...pair, answer: winner(pair) }));
        })
      };
    }
    return {
      valid,
      readDraft: () => read(DRAFT_KEY),
      readSaved: () => read(SAVED_KEY),
      writeDraft: ids => write(DRAFT_KEY, ids, false),
      save(ids) { write(DRAFT_KEY, ids, true); write(SAVED_KEY, ids, true); },
      exportSelection
    };
  }
  const api = { createSelection, winner };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FoodPairSelection = api;
})(globalThis);
