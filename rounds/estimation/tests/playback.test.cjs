const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const context = { window: {}, structuredClone };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../playback.js'), 'utf8'), context);
const { createController, migrateQuiz, replaceRecordAttempts } = context.window.QuizEstimation;

class Video extends EventTarget {
  paused = true;
  currentTime = 0;
  seeking = false;
  async play() { this.paused = false; this.dispatchEvent(new Event('play')); }
  pause() { if (!this.paused) { this.paused = true; this.dispatchEvent(new Event('pause')); } }
  tick(time) { this.currentTime = time; this.dispatchEvent(new Event('timeupdate')); }
  seek(time) {
    this.currentTime = time; this.seeking = true; this.dispatchEvent(new Event('seeking'));
    this.dispatchEvent(new Event('timeupdate')); this.seeking = false; this.dispatchEvent(new Event('seeked'));
  }
}
function fixture() {
  const video = new Video(), changes = [], frames = new Map();
  let next = 0;
  const controller = createController(video, { freezeAt: 12, endAt: 63, onChange: state => changes.push(state), requestFrame: fn => { frames.set(++next, fn); return next; }, cancelFrame: id => frames.delete(id) });
  return { video, controller, changes, frames };
}

test('opening freezes exactly at the boundary, then the finish runs past it and reveals at the end', async () => {
  const { video, controller } = fixture();
  assert.equal(controller.state().phase, 'ready');
  await controller.primary();
  video.tick(11.9);
  assert.equal(video.paused, false);
  video.tick(12.2);
  assert.equal(video.currentTime, 12);
  assert.equal(video.paused, true);
  assert.equal(controller.state().phase, 'guess');
  await controller.primary();
  video.tick(12.3);
  assert.equal(controller.state().phase, 'finish');
  assert.equal(video.paused, false);
  video.tick(63);
  assert.equal(controller.state().phase, 'complete');
  assert.equal(video.paused, true);
  controller.destroy();
});

test('restarting hides the result and re-arms the freeze; a full replay does not freeze again', async () => {
  const { video, controller, changes } = fixture();
  await controller.primary(); video.tick(12); await controller.primary(); video.tick(63);
  await controller.primary();
  assert.equal(video.currentTime, 0);
  video.tick(12.1);
  assert.equal(video.paused, false);
  assert.equal(controller.state().phase, 'finish');
  controller.replay();
  assert.equal(changes.at(-1).phase, 'ready');
  assert.equal(video.currentTime, 0);
  await controller.primary(); video.tick(12.1);
  assert.equal(controller.state().phase, 'guess');
  controller.destroy();
});

test('manual pause, failed playback and leaving a slide cancel playback work', async () => {
  const { video, controller, frames } = fixture();
  await controller.primary();
  assert.ok(frames.size);
  controller.pause();
  assert.equal(frames.size, 0);
  assert.equal(controller.state().phase, 'opening');
  video.play = () => Promise.reject(new Error('unavailable'));
  await controller.primary();
  assert.match(controller.state().error, /Could not play/);
  controller.destroy();
  video.tick(70);
  assert.equal(controller.state().phase, 'opening');
  assert.equal(frames.size, 0);
});

test('native play controls retain the opening freeze and resume through the finish', async () => {
  const { video, controller } = fixture();
  await video.play();
  assert.equal(controller.state().phase, 'opening');
  video.tick(12.1);
  assert.equal(controller.state().phase, 'guess');
  await video.play();
  assert.equal(controller.state().phase, 'finish');
  video.tick(63);
  assert.equal(controller.state().phase, 'complete');
  controller.destroy();
});

test('manual scrubbing can skip the freeze, reveal the result, and rewind without autoplay', async () => {
  const { video, controller } = fixture();
  await controller.primary();
  video.seek(40);
  assert.equal(video.currentTime, 40);
  assert.equal(video.paused, false);
  assert.equal(controller.state().phase, 'finish');
  video.seek(63);
  assert.equal(controller.state().phase, 'complete');
  assert.equal(video.paused, true);
  video.seek(30);
  assert.equal(controller.state().phase, 'finish');
  assert.equal(video.paused, true);
  video.seek(2);
  assert.equal(controller.state().phase, 'opening');
  await video.play(); video.tick(12.1);
  assert.equal(controller.state().phase, 'guess');
  controller.destroy();
});

test('controller seeks keep automatic freeze and full replay distinct from host scrubbing', async () => {
  const { video, controller } = fixture();
  await controller.primary(); video.tick(12.2); video.seek(12);
  assert.equal(controller.state().phase, 'guess');
  await controller.primary(); video.tick(63);
  await controller.primary(); video.seek(0); video.tick(12.1);
  assert.equal(controller.state().phase, 'finish');
  assert.equal(video.paused, false);
  controller.replay(); video.seek(0);
  assert.equal(controller.state().phase, 'ready');
  controller.destroy();
});

test('a late play promise cannot restart a clip after navigation', async () => {
  const { video, controller } = fixture();
  let resolve;
  video.play = () => new Promise(done => { resolve = () => { video.paused = false; done(); }; });
  const pending = controller.primary();
  controller.destroy();
  resolve();
  await pending;
  assert.equal(video.paused, true);
});

function oldPlaceholder(block) {
  return { id: `standalone-${block}-question`, round: `Standalone question ${block}`, text: `Standalone question ${block}\nTo be decided`, answer: 'Not set yet.', answerDetail: 'A space for a question with its own twist.', duration: 0, media: { kind: 'none', src: '' } };
}
test('saved placeholders upgrade once without replacing edited or deleted questions', () => {
  const replacements = [2, 4].map(block => ({ ...oldPlaceholder(block), round: `Record ${block}`, text: 'Predict the total', answer: '28', estimation: { freezeAt: 12 }, media: { kind: 'video', src: 'clip.mp4' } }));
  const bundled = { questions: replacements, rounds: [2, 4].map(block => ({ id: `standalone-${block}`, name: `Record ${block}`, presentation: 'estimation' })) };
  const saved = { questions: [oldPlaceholder(2), oldPlaceholder(4)], rounds: [2, 4].map(block => ({ id: `standalone-${block}`, name: `Standalone question ${block}`, presentation: 'standalone' })) };
  saved.questions[1].answer = 'Host’s custom answer';
  assert.equal(migrateQuiz(saved, bundled), true);
  assert.equal(saved.questions[0].text, 'Predict the total');
  assert.equal(saved.rounds[0].presentation, 'estimation');
  assert.equal(saved.questions[1].answer, 'Host’s custom answer');
  assert.equal(saved.rounds[1].presentation, 'standalone');
  assert.equal(migrateQuiz(saved, bundled), false);
  saved.questions = [];
  assert.equal(migrateQuiz(saved, bundled), false);
  assert.equal(saved.questions.length, 0);
});

function recordFixture() {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../round.js'), 'utf8'), context);
  const rounds = structuredClone(Object.values(context.window.QUIZ_ROUNDS));
  const bundled = { rounds, questions: rounds.flatMap(r => r.questions.map(q => ({ ...q, round: r.name }))) };
  const original = { id: 'standalone-2-question', round: 'Predict the finish · Frisbees',
    text: 'How many cans can he hit in one minute?', answer: '28 cans',
    answerDetail: 'Robert McLeod hit 28 cans with a flying disc in one minute. Closest guess wins.',
    answerCredit: 'Robert McLeod / Frisbee Rob · 2012 attempt', answerSource: 'https://www.youtube.com/watch?v=WT2vljOI4cc',
    duration: 0, notes: 'Ask teams to lock their answers.',
    media: { kind: 'video', src: 'media/estimation/frisbee.mp4' },
    estimation: { subject: 'FRISBEES × CANS', poster: 'media/estimation/frisbee-poster.jpg', freezeAt: 7, endAt: 63, seconds: 60, format: 'landscape' } };
  return { bundled, original, saved: { rounds: [{ id: 'standalone-2', name: original.round }], questions: [original] } };
}

test('approved records replace the original attempts once and retain host edits', () => {
  const { bundled, original, saved } = recordFixture();
  original.duration = 90;
  original.answerDetail = 'My scoring rule';
  assert.equal(replaceRecordAttempts(saved, bundled), true);
  assert.equal(original.answer, '60 sticky notes');
  assert.equal(original.media.src, 'media/estimation/sticky-notes.mp4');
  assert.equal(original.estimation.endAt, 77);
  assert.equal(original.duration, 90);
  assert.equal(original.notes, 'Ask teams to lock their answers.');
  assert.equal(original.answerDetail, 'My scoring rule');
  assert.equal(saved.rounds[0].name, original.round);
  assert.equal(replaceRecordAttempts(saved, bundled), false);
});

test('replacement preserves custom questions, clips, timings and intentional deletions', () => {
  for (const edit of [q => q.text = 'Custom question', q => q.answer = 'Custom answer',
    q => q.media.src = 'my-clip.mp4', q => q.estimation.freezeAt = 5, q => q.estimation.endAt = 50,
    q => q.estimation.poster = 'my-poster.jpg', q => q.answerImage = 'my-answer.jpg']) {
    const { bundled, original, saved } = recordFixture(); edit(original);
    const before = structuredClone(saved);
    assert.equal(replaceRecordAttempts(saved, bundled), false);
    assert.deepEqual(saved, before);
  }
  const { bundled, saved } = recordFixture(); saved.questions = [];
  assert.equal(replaceRecordAttempts(saved, bundled), false);
  assert.deepEqual(saved.questions, []);
});

test('the balloon slot becomes the filmed 43-catch marshmallow attempt', () => {
  const { bundled } = recordFixture();
  const original = { id: 'standalone-4-question', round: 'Predict the finish · Balloons',
    text: 'How many balloons can he burst in 30 seconds?', answer: '52 balloons',
    media: { kind: 'video', src: 'media/estimation/balloons.mp4' },
    estimation: { subject: 'BALLOONS × A CHAIR', poster: 'media/estimation/balloons-poster.jpg', freezeAt: 4, endAt: 32.5, seconds: 30, format: 'portrait' } };
  const saved = { rounds: [{ id: 'standalone-4', name: original.round }], questions: [original] };
  assert.equal(replaceRecordAttempts(saved, bundled), true);
  assert.equal(original.answer, '43 marshmallows');
  assert.equal(original.estimation.freezeAt, 7);
  assert.equal(original.estimation.seconds, 60);
  assert.equal(original.media.src, 'media/estimation/marshmallows.mp4');
});
