const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { normalize, parseAnswers, createMatcher, distance } = require('../matcher.js');
const { tiers, label } = require('../tiers.js');
const root = path.resolve(__dirname, '..');
function readCatalog() {
  const context = { window: {} };
  require('node:vm').runInNewContext(fs.readFileSync(path.join(root, 'catalog.js'), 'utf8'), context);
  return context.window.KRILLION_QUESTIONS;
}
const cheeses = parseAnswers(fs.readFileSync(path.join(root, 'answers/data/daily/2026-07-17/03-type-of-cheese/answers.txt'), 'utf8'));
const matcher = createMatcher(cheeses);

test('real answer file parses into original names, tiers, and points', () => {
  assert.equal(cheeses.length, 61);
  assert.deepEqual(cheeses[0], { answer: "Vacherin Mont d'Or", tier: 'One in a Krillion', score: 5 });
  assert.throws(() => parseAnswers('Nigeria — Plankton (100)'), /format/);
  assert.throws(() => parseAnswers('broken line'), /format/);
  assert.equal(parseAnswers('J\u2029Shoes — One in a Krillion (100)')[0].answer, 'J\u2029Shoes');
});

test('case, accents, punctuation, and ampersands normalize without changing scores', () => {
  for (const guess of ['Époisses', 'epoisses', '  ÉPOISSES!!! ']) {
    const result = matcher.check(guess);
    assert.equal(result.status, 'match');
    assert.equal(result.entry.score, 2);
    assert.equal(result.corrected, false);
  }
  assert.equal(normalize('bread & cheese'), normalize('bread and cheese'));
  assert.equal(normalize('Ossau-Iraty'), normalize('ossau iraty'));
  assert.notEqual(normalize('C++'), normalize('C#'));
});

test('all six source tiers award the custom quiz points, including zero and halves', () => {
  const tiers = [
    ['Plankton', 10, 0], ['Too Clever', 15, 0.5], ['Schooler', 30, 1],
    ['Rare', 60, 1.5], ['Deep Cut', 85, 2], ['One in a Krillion', 100, 5]
  ];
  const entries = parseAnswers(tiers.map(([tier, sourceScore]) => `Answer ${tier} — ${tier} (${sourceScore})`).join('\n'));
  const check = createMatcher(entries).check;
  for (const [tier, , points] of tiers) {
    const result = check(`Answer ${tier}`);
    assert.equal(result.status, 'match');
    assert.equal(result.entry.tier, tier);
    assert.equal(result.entry.score, points);
  }
});

test('ocean names map every source tier to the existing point allocations', () => {
  assert.deepEqual(tiers.map(tier => [tier.name, tier.points]), [
    ['Surface', 0], ['Shallows', 0.5], ['Open water', 1],
    ['Deep sea', 1.5], ['Ocean floor', 2], ['The abyss', 5]
  ]);
  assert.equal(new Set(tiers.map(tier => tier.key)).size, 6);
  for (const tier of tiers) {
    assert.equal(label(tier.key), tier.name);
    const [answer] = parseAnswers(`Example — ${tier.key} (${tier.sourceScore})`);
    assert.equal(answer.tier, tier.key);
    assert.equal(answer.score, tier.points);
  }
});

test('minor misspellings and adjacent swaps resolve to the original answer', () => {
  for (const guess of ['Appenzeler', 'Appenzellre', 'Appenzellerr']) {
    const result = matcher.check(guess);
    assert.equal(result.status, 'match', guess);
    assert.equal(result.entry.answer, 'Appenzeller', guess);
    assert.equal(result.corrected, true);
    assert.equal(result.entry.score, cheeses.find(a => a.answer === 'Appenzeller').score);
  }
});

test('exact answers win over similar names, and short guesses are never corrected', () => {
  assert.equal(matcher.check('Brie').entry.answer, 'Brie');
  assert.equal(matcher.check('Edam').entry.answer, 'Edam');
  assert.equal(matcher.check('Edom').status, 'miss');
  assert.equal(matcher.check('Atlantis').status, 'miss');
  assert.equal(matcher.check('???').status, 'empty');
  assert.equal(matcher.check('Double Gloucester').entry.answer, 'Double Gloucester');
  assert.equal(matcher.check('Gloucester').status, 'miss');
});

test('equally close candidates require a choice; normalized collisions preserve both scores', () => {
  const check = createMatcher([
    { answer: 'Baker', tier: 'Rare', score: 60 },
    { answer: 'Baler', tier: 'Plankton', score: 10 }
  ]).check;
  assert.deepEqual(check('Bacer').candidates.map(a => a.answer).sort(), ['Baker', 'Baler']);
  assert.equal(check('Bacer').status, 'ambiguous');
  const collision = createMatcher([
    { answer: 'Café', score: 60 }, { answer: 'Cafe', score: 10 }
  ]).check('cafe');
  assert.equal(collision.status, 'ambiguous');
  assert.deepEqual(collision.candidates.map(a => a.score), [60, 10]);
});

test('spelling correction cannot change numeric answers or meaningful symbols', () => {
  const check = createMatcher([
    { answer: 'Apollo 11', score: 60 },
    { answer: 'Visual C++', score: 30 }
  ]).check;
  assert.equal(check('Apollo 12').status, 'miss');
  assert.equal(check('Visual C#').status, 'miss');
  assert.equal(check('Apllo 11').entry.answer, 'Apollo 11');
  assert.equal(check('VisualC++').entry.answer, 'Visual C++');
});

test('bounded distance agrees with a full matrix for insertions, deletions, and swaps', () => {
  function reference(a, b) {
    const d = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1));
    for (let i = 0; i <= a.length; i++) d[i][0] = i;
    for (let j = 0; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  const words = ['', 'a', 'ab', 'ba', 'abc', 'bac', 'abcd', 'acbd', 'abca', 'bcab', 'cabba', 'bacab', 'abcdef', 'abdcef'];
  for (const a of words) for (const b of words) for (const limit of [0, 1, 2]) {
    assert.equal(Math.min(distance(a, b, limit), limit + 1), Math.min(reference(a, b), limit + 1), `${a}/${b}/${limit}`);
  }
});

test('catalog includes only the ten selected prompts, intact answers and distinct source metadata', () => {
  const catalog = readCatalog();
  assert.equal(catalog.length, 10);
  assert.equal(new Set(catalog.map(q => q.id)).size, catalog.length);
  for (const q of catalog) {
    assert.ok(fs.existsSync(path.join(root, q.path)), q.path);
    assert.equal(parseAnswers(fs.readFileSync(path.join(root, q.path), 'utf8')).length, q.count);
  }
  assert.equal(fs.readdirSync(path.join(root, 'answers/data'), { recursive: true }).filter(file => file.endsWith('/answers.txt')).length, 10);
  assert.equal(catalog.find(q => q.id === 'daily/2026-11-24/5').source, 'official');
  assert.equal(catalog.find(q => q.id === 'daily/2026-12-06/6').source, 'popularity');
});
