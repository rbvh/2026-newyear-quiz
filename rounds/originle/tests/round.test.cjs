const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const root = path.resolve(__dirname, '../../..');
function fixture() {
  const storage = new Map();
  const context = vm.createContext({ structuredClone, localStorage: { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) }, URL, location: { href: 'file://' + path.join(root, 'index.html') } });
  context.window = context;
  for (const file of ['guests.js', 'selection.js', 'round.js', 'presentation.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, 'rounds/originle', file), 'utf8'), context);
  }
  return context;
}
const copy = value => JSON.parse(JSON.stringify(value));

test('the three main guests and Pakistan tiebreaker have local welcome, clue and reveal videos with sound', () => {
  const context = fixture();
  assert.deepEqual(copy(context.ORIGINLE_GUESTS), JSON.parse(fs.readFileSync(path.join(root, 'rounds/originle/guests.json'))));
  const rounds = Object.values(context.QUIZ_ROUNDS);
  assert.deepEqual(rounds.map(round => round.originleGuest), ['leena', 'aya', 'jordan', 'sofia']);
  assert.equal(context.ORIGINLE_GUESTS.aya.country, 'Lebanon');
  assert.equal(context.ORIGINLE_GUESTS.aya.edition, '001');
  assert.equal(context.ORIGINLE_GUESTS.jordan.country, 'Jamaica');
  assert.equal(context.ORIGINLE_GUESTS.jordan.edition, '007');
  assert.equal(context.ORIGINLE_GUESTS.sofia.country, 'Pakistan');
  for (const round of rounds) {
    const guest = context.ORIGINLE_GUESTS[round.originleGuest];
    assert.equal(guest.clues.length, 8);
    assert.equal(guest.intro.src, guest.clues[0].src);
    assert.ok(!guest.clues.some(clue => clue.src === guest.reveal.src));
    for (const clip of [guest.intro, ...guest.clues, guest.reveal]) {
      assert.equal(clip.hasAudio, true);
      assert.ok(clip.duration > 0);
      assert.equal(fs.statSync(path.join(root, clip.src)).size, clip.bytes);
      assert.ok(fs.existsSync(path.join(root, clip.poster)));
      if (clip.captions) assert.match(fs.readFileSync(path.join(root, clip.captions), 'utf8'), /^WEBVTT/);
    }
  }
});

test('the welcome is on the intro; five scored hints precede a separate unscored reveal', () => {
  const context = fixture();
  const presentation = context.QUIZ_PRESENTATIONS.originle;
  for (const round of Object.values(context.QUIZ_ROUNDS)) {
    const guest = context.ORIGINLE_GUESTS[round.originleGuest];
    assert.equal(round.questions.length, 6);
    assert.equal(round.questionDuration, 60);
    const intro = presentation.intro(round, { number: 1 });
    assert.match(intro, /2\.5 points maximum/);
    assert.ok(intro.includes(guest.intro.src) && !intro.includes(guest.country));
    assert.equal(typeof presentation.mountIntro, 'function');
    const clues = round.questions.filter(q => q.originleRole === 'clue');
    assert.equal(clues.length, 5);
    clues.forEach((q, index) => {
      const markup = presentation.question(q, round);
      assert.equal(q.originleStep, index + 1);
      assert.ok(q.originleClue > 1);
      assert.match(markup, /controls playsinline preload="metadata"/);
      assert.ok(!markup.includes('autoplay') && !markup.includes(' muted'));
      assert.match(markup, /0\.5 points per correct line/);
      assert.ok(!markup.includes('id="answer"') && !markup.includes('id="reveal"'));
      assert.ok(!markup.includes(q.answer), 'all five clue slides must withhold the country');
      assert.ok(!markup.includes(guest.intro.src) && !markup.includes(guest.reveal.src));
    });
    const reveal = round.questions.at(-1);
    assert.equal(reveal.originleRole, 'reveal');
    assert.equal(reveal.duration, 0);
    assert.equal(reveal.media.src, guest.reveal.src);
    const markup = presentation.question(reveal, round);
    assert.match(markup, /Play reveal/);
    assert.match(markup, /id="answer"[^>]*hidden/);
    assert.ok(markup.includes(reveal.answer));
  }
});

test('the factory supports all seven later clues and rejects the welcome as a scored hint', () => {
  const context = fixture();
  const round = context.makeOriginleRound('extra', 'Seven clues', 'leena', [2, 3, 4, 5, 6, 7, 8], { duration: 0 });
  assert.equal(round.questions.length, 8); // seven clues plus reveal
  assert.equal(round.questionDuration, 0);
  assert.match(round.questions.at(-1).answerDetail, /Maximum 3\.5 points/);
  assert.match(context.QUIZ_PRESENTATIONS.originle.intro(round, { number: 1 }), /seven clues/);
  for (const clues of [[], [1, 2, 3, 4, 5], [2, 2], [2, 9], [2.5], ['2']]) {
    assert.throws(() => context.makeOriginleRound('extra', 'Extra', 'leena', clues), /clue/);
  }
  assert.throws(() => context.makeOriginleRound('extra', 'Extra', 'missing', [2]), /Unknown/);
  assert.throws(() => context.makeOriginleRound('extra', 'Extra', 'leena', [2], { duration: -1 }), /timer/);
});

test('host choices keep five answer lines and cannot replace welcome or reveal videos', () => {
  const context = fixture();
  const question = { ...context.QUIZ_ROUNDS['originle-1'].questions[2], text: 'My edited prompt', duration: 35 };
  context.OriginleSelection.write('leena', [2, 3, 5, 6, 8]);
  const changed = context.OriginleSelection.resolve(question);
  assert.equal(changed.originleClue, 5);
  assert.equal(changed.id, question.id);
  assert.equal(changed.text, 'My edited prompt');
  assert.equal(changed.duration, 35);
  assert.equal(changed.originleStep, 3);
  assert.equal(changed.originleTotal, 5);
  assert.equal(changed.media.src, context.ORIGINLE_GUESTS.leena.clues[4].src);
  const reveal = context.QUIZ_ROUNDS['originle-1'].questions.at(-1);
  assert.equal(context.OriginleSelection.resolve(reveal).media.src, context.ORIGINLE_GUESTS.leena.reveal.src);
  for (const invalid of [[1, 2, 3, 4, 5], [2], [2, 3, 4, 5, 9], [2, 3, 4, 5, 5]]) {
    assert.throws(() => context.OriginleSelection.write('leena', invalid), /five/);
  }
  for (const saved of ['{broken json', JSON.stringify({ leena: [1, 2, 3, 4, 6] })]) {
    context.localStorage.setItem('midnight-quiz-originle-clues-v2', saved);
    assert.equal(context.OriginleSelection.resolve(question).originleClue, question.originleClue);
  }
});

test('the old three guests upgrade once without leaving stale clips or replacing unrelated edits', () => {
  const context = fixture();
  const rounds = copy(Object.values(context.QUIZ_ROUNDS).filter(round => round.id !== 'originle-tiebreaker'));
  const bundled = { rounds: rounds.map(({ questions, ...round }) => round),
    questions: rounds.flatMap(round => round.questions.map(q => ({ duration: round.questionDuration, ...q, round: round.name }))) };
  const saved = copy(bundled);
  const legacyGuests = ['leena', 'mattias', 'ngoni'];
  saved.questions = rounds.flatMap((round, index) => [1, 2, 3, 4, 6].map((number, step) => ({
    ...copy(round.questions[step]), id: `${round.id}-${legacyGuests[index]}-clue-${number}`,
    originleGuest: legacyGuests[index], originleClue: number, originleRole: undefined,
    duration: 42, text: 'My wording', round: round.name
  })));
  const unrelated = { id: 'my-custom-question', round: 'Other round', text: 'Keep my edits', duration: 27 };
  saved.questions.splice(5, 0, unrelated);
  assert.equal(context.OriginleSelection.migrateQuiz(saved, bundled), true);
  assert.equal(saved.questions.length, 19);
  assert.equal(saved.questions.find(q => q.id === unrelated.id), unrelated);
  assert.equal(saved.questions.filter(q => q.originleRole === 'clue').length, 15);
  assert.equal(saved.questions.filter(q => q.originleRole === 'reveal').length, 3);
  assert.ok(!saved.questions.some(q => ['mattias', 'ngoni'].includes(q.originleGuest)));
  assert.equal(saved.rounds[1].originleGuest, 'aya');
  const preserved = saved.questions.find(q => q.id === 'originle-1-clue-2');
  assert.equal(preserved.duration, 42);
  assert.equal(preserved.text, 'My wording');
  assert.equal(context.OriginleSelection.migrateQuiz(saved, bundled), false);
});

test('confirmed selections play in the exact requested order, including Jamaica language first', () => {
  const context = fixture();
  const planned = {
    leena: [2, 3, 5, 6, 8], aya: [2, 5, 6, 7, 8],
    jordan: [5, 3, 6, 7, 8], sofia: [2, 4, 6, 7, 8]
  };
  // Earlier browser drafts must not replace the host's confirmed selections.
  context.localStorage.setItem('midnight-quiz-originle-clues-v1', JSON.stringify({
    leena: [2, 3, 4, 5, 6], aya: [2, 3, 4, 5, 6], jordan: [2, 3, 4, 5, 6], sofia: [2, 3, 4, 5, 6]
  }));
  for (const round of Object.values(context.QUIZ_ROUNDS)) {
    const expected = planned[round.originleGuest];
    assert.deepEqual(copy(round.selectedClues), expected);
    const clues = round.questions.filter(q => q.originleRole === 'clue');
    assert.deepEqual(copy(clues.map(q => q.originleClue)), expected);
    clues.forEach((question, index) => {
      const stale = { ...question, duration: 37, text: 'My prompt', originleDefaults: [2, 3, 4, 5, 6], originleClue: index + 2 };
      const resolved = context.OriginleSelection.resolve(stale);
      assert.equal(resolved.originleClue, expected[index]);
      assert.equal(resolved.originleStep, index + 1);
      assert.equal(resolved.id, stale.id);
      assert.equal(resolved.text, 'My prompt');
      assert.equal(resolved.duration, 37);
      assert.equal(resolved.media.src, context.ORIGINLE_GUESTS[round.originleGuest].clues.find(c => c.number === expected[index]).src);
    });
  }
  assert.equal(context.OriginleSelection.resolve(context.QUIZ_ROUNDS['originle-3'].questions[0]).originleTitle, 'Language');
  context.OriginleSelection.write('jordan', [3, 5, 6, 7, 8]);
  assert.equal(context.OriginleSelection.resolve(context.QUIZ_ROUNDS['originle-3'].questions[0]).originleClue, 3);
  assert.deepEqual(copy(context.OriginleSelection.read('jordan', planned.jordan)), [3, 5, 6, 7, 8]);
});
