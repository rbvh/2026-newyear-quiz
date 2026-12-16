const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createStore, KEY } = require('../model.js');
function fixture() {
  const data = new Map(); let id = 0;
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  return { storage, data, store: createStore({ storage, makeId: () => `team-${++id}` }) };
}
test('renaming and rearranging teams preserve scores by stable ID; new teams start at zero', () => {
  const { store } = fixture(); store.setTeams([{ name: 'Alpha' }, { name: 'Beta' }]);
  store.setScore('team-1', 12.5); store.adjust('team-2', -4);
  store.setTeams([{ id: 'team-2', name: 'Renamed' }, { id: 'team-1', name: 'Alpha' }, { name: 'Gamma' }]);
  assert.deepEqual(store.snapshot().teams, [{ id: 'team-2', name: 'Renamed', score: -4 }, { id: 'team-1', name: 'Alpha', score: 12.5 }, { id: 'team-3', name: 'Gamma', score: 0 }]);
});
test('scores and undo history persist across reloads, including negative and fractional totals', () => {
  const { store, storage } = fixture(); store.setTeams([{ name: 'A' }]); store.setScore('team-1', -3.25); store.adjust('team-1', 1);
  const reloaded = createStore({ storage }); assert.equal(reloaded.snapshot().teams[0].score, -2.25);
  assert.equal(reloaded.undo(), true); assert.equal(reloaded.snapshot().teams[0].score, -3.25);
  assert.equal(createStore({ storage }).snapshot().teams[0].score, -3.25);
});
test('removing a team and resetting scores are reversible', () => {
  const { store } = fixture(); store.setTeams([{ name: 'A' }, { name: 'B' }]); store.setScore('team-1', 19); store.setScore('team-2', 7);
  store.resetScores(); assert.deepEqual(store.snapshot().teams.map(t => t.score), [0, 0]); store.undo();
  assert.deepEqual(store.snapshot().teams.map(t => t.score), [19, 7]); store.setTeams([{ id: 'team-1', name: 'A' }]); store.undo();
  assert.deepEqual(store.snapshot().teams.map(t => t.score), [19, 7]);
});
test('invalid scores and duplicate IDs cannot change state', () => {
  const { store } = fixture(); store.setTeams([{ name: 'A' }]); const before = store.snapshot();
  for (const value of [NaN, Infinity, -Infinity, 100000, '12']) assert.throws(() => store.setScore('team-1', value));
  assert.throws(() => store.setScore('missing', 5)); assert.throws(() => store.setTeams([{ id: 'team-1', name: 'A' }, { id: 'team-1', name: 'B' }]));
  assert.deepEqual(store.snapshot(), before);
});
test('storage failures retain in-memory scores and report that saving failed', () => {
  const store = createStore({ storage: { getItem: () => null, setItem() { throw new Error('full'); } }, makeId: () => 'a' });
  store.setTeams([{ name: 'A' }]); store.adjust('a', 1); assert.equal(store.snapshot().teams[0].score, 1); assert.equal(store.snapshot().saved, false);
});
test('updates from another tab validate the full record and preserve state on invalid input', () => {
  const a = fixture(), b = fixture(); a.store.setTeams([{ name: 'Shared' }]); a.store.setScore('team-1', 42);
  b.store.receive(a.data.get(KEY)); assert.equal(b.store.snapshot().teams[0].score, 42);
  b.store.receive('{invalid'); assert.equal(b.store.snapshot().teams[0].score, 42);
  b.store.receive(JSON.stringify({ version: 1, teams: [{ id: 'x', name: 'Bad', score: Infinity }], history: [] }));
  assert.equal(b.store.snapshot().teams[0].score, 42);
});
