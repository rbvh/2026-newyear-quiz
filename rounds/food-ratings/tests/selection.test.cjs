const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const { createSelection, winner } = require('../selection.js');

const root = path.resolve(__dirname, '..');
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'catalog.js'), 'utf8'), context);
const pool = JSON.parse(JSON.stringify(context.window.FOOD_RATINGS_POOL));
function fixture() {
  const values = new Map();
  const storage = { getItem: key => values.get(key) || null, setItem: (key, value) => values.set(key, value) };
  return { values, storage, state: createSelection(pool, storage) };
}

test('all 53 pairs have locally cached photos and stable distinct IDs', () => {
  assert.equal(pool.pairs.length, 53);
  assert.equal(new Set(pool.pairs.map(pair => pair.id)).size, 53);
  const photos = new Set();
  for (const [index, pair] of pool.pairs.entries()) {
    assert.equal(pair.number, index + 1);
    assert.equal(pair.items.length, 2);
    for (const item of pair.items) {
      assert.ok(item.rating >= 0 && item.rating <= 100);
      assert.ok(fs.statSync(path.join(root, item.local_image)).size > 0);
      photos.add(item.local_image);
    }
  }
  assert.equal(photos.size, 98);
});

test('remixes preserve source photos and scores, exclude live percentages, and keep original pair numbers', () => {
  const original = JSON.parse(fs.readFileSync(path.join(root, 'pool-2026-12-13.json'), 'utf8'));
  for (const [index, raw] of original.pairs.entries()) {
    assert.equal(pool.pairs[index].id, raw.id);
    assert.deepEqual(pool.pairs[index].items.map(({ local_image, ...rest }) => rest), raw.items);
  }
  const remixes = pool.pairs.filter(pair => pair.remixed);
  assert.deepEqual(remixes.map(pair => pair.category), ['Desserts', 'Bottom of the menu', 'Plant-based mains']);
  for (const pair of remixes) {
    assert.equal(pair.rating_metric, 'scrandle-score');
    pair.origins.forEach((ref, index) => {
      const source = pool.pairs.find(candidate => candidate.id === ref.pair_id);
      const item = source.items[ref.side === 'A' ? 0 : 1];
      assert.equal(item.rating_source, 'scrandle');
      assert.deepEqual(pair.items[index], item);
      assert.equal(ref.source, source.source);
    });
  }
  const expected = [12, 9, 51, 52, 53].map(number => pool.pairs[number - 1].id);
  assert.deepEqual(pool.recommended_pair_ids, expected);
  const pack = fixture().state.exportSelection(expected);
  assert.deepEqual(pack.pairs.map(pair => pair.number), [12, 9, 51, 52, 53]);
  assert.deepEqual(pack.pairs.slice(2).map(pair => pair.origins), remixes.map(pair => pair.origins));
});

test('only five distinct known pairs can be confirmed; drafts and saved order survive independently', () => {
  const { storage, state } = fixture();
  const ids = pool.pairs.slice(0, 5).map(pair => pair.id).reverse();
  state.writeDraft(ids.slice(0, 3));
  assert.deepEqual(state.readDraft(), ids.slice(0, 3));
  assert.equal(state.readSaved(), null);
  for (const invalid of [ids.slice(0, 4), [...ids, pool.pairs[6].id], [...ids.slice(0, 4), ids[0]], [...ids.slice(0, 4), 'missing']]) {
    assert.throws(() => state.save(invalid), /five/);
  }
  state.save(ids);
  state.writeDraft([]);
  const reloaded = createSelection(pool, storage);
  assert.deepEqual(reloaded.readDraft(), []);
  assert.deepEqual(reloaded.readSaved(), ids);
});

test('export freezes five chosen pairs in order with ratings, photos, answers and provenance', () => {
  const { state } = fixture();
  const ids = [12, 4, 38, 0, 49].map(index => pool.pairs[index].id);
  const pack = state.exportSelection(ids);
  assert.deepEqual(pack.pairs.map(pair => pair.id), ids);
  assert.deepEqual(pack.pairs.map(pair => pair.position), [1, 2, 3, 4, 5]);
  assert.equal(pack.ratingsCapturedAt, pool.collected_at_utc);
  for (const pair of pack.pairs) {
    const original = pool.pairs.find(item => item.id === pair.id);
    assert.deepEqual(pair.items, original.items);
    assert.equal(pair.source, original.source);
    assert.equal(pair.answer, winner(original));
  }
  pack.pairs[0].items[0].rating = -1;
  assert.ok(pool.pairs[12].items[0].rating >= 0);
  assert.equal(winner({ items: [{ rating: 50 }, { rating: 50 }] }), 'tie');
});

test('invalid storage recovers and unavailable storage still allows a portable export', () => {
  const { values, state } = fixture();
  values.set('midnight-quiz-food-pairs-draft-v1', '{broken JSON');
  values.set('midnight-quiz-food-pairs-saved-v1', JSON.stringify({ version: 1, ids: ['missing'] }));
  assert.equal(state.readDraft(), null);
  assert.equal(state.readSaved(), null);
  const unavailable = createSelection(pool, { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } });
  assert.equal(unavailable.readDraft(), null);
  const ids = pool.pairs.slice(0, 5).map(pair => pair.id);
  assert.throws(() => unavailable.save(ids), /blocked/);
  assert.equal(unavailable.exportSelection(ids).pairs.length, 5);
});
