const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../../..');
const context = { window: {}, structuredClone };
for (const file of ['live-finale/round.js', 'live-finale/controller.js', 'estimation/round.js', 'estimation/playback.js']) {
  vm.runInNewContext(fs.readFileSync(path.join(root, 'rounds', file), 'utf8'), context);
}
const api = context.window.QuizFinale;
function timerFixture(mode = 'count', initial) {
  let time = 0, id = 0;
  const frames = new Map(), cues = [];
  const challenge = api.challenges.find(c => c.mode === mode);
  const timer = api.createTimer({ challenge, initial, now: () => time, requestFrame: fn => { frames.set(++id, fn); return id; }, cancelFrame: id => frames.delete(id), onCue: cue => cues.push(cue) });
  return { timer, frames, cues, advance(ms) { time += ms; frames.values().next().value?.(); } };
}
test('host-led countdown starts without forms and finishes at one minute', () => {
  const { timer, advance, frames, cues } = timerFixture();
  assert.equal(timer.snapshot().phase, 'ready');
  timer.primary(); advance(59000);
  assert.equal(timer.snapshot().remainingMs, 1000);
  advance(1001);
  assert.equal(timer.snapshot().phase, 'finished');
  assert.equal(timer.snapshot().remainingMs, 0);
  assert.equal(frames.size, 0);
  assert.deepEqual(cues, ['record-start', 'record-end']);
  timer.reset(); assert.equal(timer.snapshot().remainingMs, 60000);
});
test('host-led countdown pauses, resumes and restores without counting time away', () => {
  const { timer, advance, frames } = timerFixture();
  timer.primary(); advance(12345); timer.primary();
  assert.equal(timer.snapshot().phase, 'paused');
  assert.equal(frames.size, 0);
  advance(60000); assert.equal(timer.snapshot().elapsedMs, 12345);
  const restored = timerFixture('count', timer.snapshot());
  restored.timer.primary(); restored.advance(47655);
  assert.equal(restored.timer.snapshot().phase, 'finished');
});
test('host-led plane stopwatch captures release time without a bid limit', () => {
  const { timer, advance, frames } = timerFixture('time');
  timer.primary(); advance(150123);
  assert.equal(timer.snapshot().phase, 'running');
  timer.primary();
  assert.equal(timer.snapshot().phase, 'finished');
  assert.equal(timer.snapshot().elapsedMs, 150123);
  assert.equal(frames.size, 0);
  timer.primary(); assert.equal(timer.snapshot().elapsedMs, 0);
  advance(1250); timer.pause();
  assert.equal(timer.snapshot().elapsedMs, 1250);
  assert.equal(timer.snapshot().phase, 'paused');
  timer.destroy(); assert.equal(frames.size, 0);
});
test('new finale stills replace only former bundled posters', () => {
  const round = context.window.QUIZ_ROUNDS['ultimate-finale'];
  const bundled = { questions: round.questions };
  const saved = structuredClone(bundled);
  saved.questions.forEach(q => { q.finale.poster = `media/estimation/${q.finale.id}-poster.jpg`; q.notes = 'Host notes'; });
  saved.questions[1].finale.poster = 'my-custom-picture.jpg';
  assert.equal(api.migrateStills(saved, bundled), true);
  assert.match(saved.questions[0].finale.poster, /sticky-notes-covered/);
  assert.match(saved.questions[2].finale.poster, /paper-plane-fold/);
  assert.equal(saved.questions[1].finale.poster, 'my-custom-picture.jpg');
  assert.equal(saved.questions[0].notes, 'Host notes');
  assert.equal(api.migrateStills(saved, bundled), false);
});
function fixture(mode = 'count', initial) {
  let time = 0, id = 0;
  const frames = new Map(), cues = [];
  const challenge = api.challenges.find(c => c.mode === mode);
  const controller = api.createController({ challenge, initial, now: () => time, requestFrame: fn => { frames.set(++id, fn); return id; }, cancelFrame: id => frames.delete(id), onCue: cue => cues.push(cue) });
  const advance = ms => { time += ms; const fn = frames.values().next().value; fn?.(); };
  return { controller, advance, frames, cues };
}
test('count auction locks its bid and only judges after a complete minute', () => {
  const { controller: c, advance, cues } = fixture();
  c.primary(); assert.equal(c.snapshot().phase, 'auction');
  c.lock({ team: 'Team A · Rob', bid: 20, stake: 4 }); c.primary();
  advance(59999); c.record(20); assert.equal(c.snapshot().phase, 'running');
  advance(2); assert.equal(c.snapshot().phase, 'judging');
  c.record(20); assert.equal(c.snapshot().points, 4);
  c.record(0); assert.equal(c.snapshot().points, 4); // no duplicate scoring
  assert.deepEqual(cues, ['record-start', 'record-end']);
});
test('a missed bid loses the host-selected stake', () => {
  const { controller: c, advance } = fixture(); c.lock({ team: 'B', bid: 20, stake: 6 }); c.primary(); advance(60001); c.record(19);
  assert.equal(c.snapshot().points, -6);
});
test('pausing and restoring a slide excludes time spent away', () => {
  const { controller: c, advance, frames } = fixture(); c.lock({ team: 'C', bid: 20, stake: 4 }); c.primary(); advance(12000); c.pause();
  assert.equal(frames.size, 0); advance(60000); assert.equal(c.snapshot().elapsedMs, 12000);
  const restored = fixture('count', c.snapshot()); restored.controller.primary(); restored.advance(48000);
  assert.equal(restored.controller.snapshot().phase, 'judging');
  assert.equal(restored.controller.snapshot().elapsedMs, 60000);
});
test('paper-plane release captures fractional time and flight distance decides the result', () => {
  for (const flew of [true, false]) {
    const { controller: c, advance } = fixture('time'); c.lock({ team: 'Pilot', bid: 15, stake: 4 }); c.primary(); advance(12345); c.primary();
    assert.equal(c.snapshot().phase, 'judging'); assert.equal(c.snapshot().elapsedMs, 12345);
    c.record(null, flew); assert.equal(c.snapshot().actual, 12.345); assert.equal(c.snapshot().points, flew ? 4 : -4);
  }
});
test('running out of time cannot score a paper-plane success even if flight is later confirmed', () => {
  const { controller: c, advance } = fixture('time'); c.lock({ team: 'Late', bid: 10, stake: 4 }); c.primary(); advance(10001); c.record(null, true);
  assert.equal(c.snapshot().timedOut, true); assert.equal(c.snapshot().points, -4);
});
test('invalid bids, stakes and counts are rejected; reset and disposal cancel the clock', () => {
  const { controller: c, advance, frames } = fixture();
  for (const values of [{ team: '', bid: 5, stake: 4 }, { team: 'A', bid: 2.5, stake: 4 }, { team: 'A', bid: 5, stake: 0 }]) assert.throws(() => c.lock(values));
  c.lock({ team: 'A', bid: 5, stake: 4 }); c.primary(); advance(60000); assert.throws(() => c.record(2.5));
  c.reset(); assert.equal(c.snapshot().phase, 'auction'); assert.equal(c.snapshot().points, null);
  c.lock({ team: 'A', bid: 5, stake: 4 }); c.primary(); c.destroy(); assert.equal(frames.size, 0);
});
test('paper prediction replaces only the untouched old finale; notes, timers and deletions survive', () => {
  const round = context.window.QUIZ_ROUNDS['standalone-8'];
  const bundled = { rounds: [round], questions: round.questions.map(q => ({ ...q, round: round.name, duration: 0 })) };
  const original = { id: 'standalone-8-question', round: 'The finale', text: 'The finale\nSomething special — to be decided', answer: 'Not set yet.', answerDetail: 'A space for a question with its own twist.', media: { kind: 'none', src: '' }, duration: 27, notes: 'Keep this note' };
  const saved = { rounds: [{ id: 'standalone-8', name: 'The finale' }], questions: [original] };
  assert.equal(context.window.QuizEstimation.replaceFinalePlaceholder(saved, bundled), true);
  assert.equal(original.estimation.freezeAt, 1); assert.equal(original.answer, '6.15 seconds'); assert.equal(original.duration, 27); assert.equal(original.notes, 'Keep this note');
  assert.equal(context.window.QuizEstimation.replaceFinalePlaceholder(saved, bundled), false);
  original.text = 'My custom prompt'; delete original.estimation;
  assert.equal(context.window.QuizEstimation.replaceFinalePlaceholder(saved, bundled), false);
  saved.questions = []; assert.equal(context.window.QuizEstimation.replaceFinalePlaceholder(saved, bundled), false);
});
test('new ultimate round can be introduced into an export without an order snapshot', () => {
  const round = context.window.QUIZ_ROUNDS['ultimate-finale'];
  const bundled = { questions: round.questions.map(q => ({ ...q, round: round.name, duration: 0 })) };
  const saved = { questions: [{ id: 'custom', text: 'My own question' }] };
  assert.equal(api.migrateQuiz(saved, bundled), true); assert.equal(saved.questions.length, 4);
  assert.equal(api.migrateQuiz(saved, bundled), false); assert.equal(saved.questions[0].text, 'My own question');
});
