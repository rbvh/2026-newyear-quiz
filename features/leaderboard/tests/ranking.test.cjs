const { test } = require('node:test');
const assert = require('node:assert/strict');
const { rankTeams } = require('../leaderboard.js');

test('ranking keeps fractions and negative totals, and shares tied places fairly', () => {
  const teams = [{ id: 'a', name: 'A', score: -3 }, { id: 'b', name: 'B', score: 12.5 }, { id: 'c', name: 'C', score: 12.5 }, { id: 'd', name: 'D', score: 0 }];
  const original = structuredClone(teams);
  assert.deepEqual(rankTeams(teams).map(t => [t.id, t.rank, t.score]), [['b', 1, 12.5], ['c', 1, 12.5], ['d', 3, 0], ['a', 4, -3]]);
  assert.deepEqual(teams, original);
});

test('an empty board has no winner; equal totals preserve team order', () => {
  assert.deepEqual(rankTeams([]), []);
  assert.deepEqual(rankTeams([{ id: 'a', score: -1 }, { id: 'b', score: -1 }]).map(t => [t.id, t.rank]), [['a', 1], ['b', 1]]);
});
