const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const root = path.resolve(__dirname, '..');
const copy = (value) => JSON.parse(JSON.stringify(value));
// Retain the historical rose-round fixture for saved-order regression cases.

function loadQuiz(configTransform = (source) => source) {
  const browser = { structuredClone, URL, location: { href: 'file://' + path.join(root, 'index.html') } };
  browser.window = browser;
  const context = vm.createContext(browser);
  for (const file of ['rounds/metal-roses/round.js', 'rounds/bluff-the-room/round.js', 'rounds/bluff-the-room/presentation.js', 'rounds/metal-coasters/round.js', 'rounds/shared/metal-vs.js', 'rounds/shared/order.js', 'rounds/shared/structure.js', 'rounds/krillion/catalog.js', 'rounds/krillion/tiers.js', 'rounds/krillion/round.js', 'rounds/krillion/presentation.js', 'rounds/satellite/round.js', 'rounds/satellite/presentation.js', 'rounds/originle/guests.js', 'rounds/originle/selection.js', 'rounds/originle/round.js', 'rounds/originle/presentation.js', 'rounds/shared/photo-viewer.js', 'rounds/where-when/round.js', 'rounds/where-when/presentation.js', 'rounds/standalones/round.js', 'rounds/standalones/presentation.js', 'rounds/estimation/round.js', 'rounds/estimation/playback.js', 'rounds/estimation/presentation.js', 'rounds/confidence/round.js', 'rounds/confidence/rules.js', 'rounds/confidence/presentation.js', 'rounds/live-finale/round.js', 'rounds/live-finale/controller.js', 'rounds/live-finale/presentation.js', 'quiz-data.js']) {
    let source = fs.readFileSync(path.join(root, file), 'utf8');
    if (file === 'quiz-data.js') {
      for (const foodFile of ['catalog.js', 'round.js', 'presentation.js']) vm.runInContext(fs.readFileSync(path.join(root, 'rounds/food-ratings', foodFile), 'utf8'), context, { filename: foodFile });
      for (const mysteryFile of ['catalog.js', 'round.js', 'presentation.js']) vm.runInContext(fs.readFileSync(path.join(root, 'rounds/mystery-objects', mysteryFile), 'utf8'), context, { filename: mysteryFile });
      source = configTransform(source);
    }
    vm.runInContext(source, context, { filename: file });
  }
  return { quiz: copy(context.window.MIDNIGHT_QUIZ), sync: context.window.syncQuizRoundOrder, presentations: context.window.QUIZ_PRESENTATIONS, structure: context.window.QuizStructure, confidence: context.window.QuizConfidence, food: context.window.QuizFoodRatings, mystery: context.window.QuizMysteryObjects, bluff: context.window.QuizBluff, coasters: context.window.QuizMetalCoasters, whereWhen: context.window.QuizWhereWhen, krillion: context.window.QuizKrillion, legacyRoses: copy(context.window.QUIZ_ROUNDS['metal-roses']) };
}

test('selected Krillion upgrade replaces removed sources and keeps other content, notes and timers', () => {
  const { quiz, krillion, sync } = loadQuiz();
  const saved = copy(quiz);
  const others = copy(saved.questions.filter(q => !q.krillionId));
  saved.title = 'My party quiz';
  let index = 0;
  saved.questions.forEach(q => {
    if (!q.krillionId) return;
    q.id = `krillion-${q.round.endsWith('1') ? 1 : 2}-legacy-${index++}`;
    q.krillionId = 'geography/1/1';
    q.text = 'Previous question';
    q.duration = 30;
    q.notes = 'Host notes';
  });
  saved.bundledOrder = saved.questions.map(q => q.id);
  krillion.replaceSelectedQuestions(saved, quiz);
  sync(saved, quiz);
  const selected = saved.questions.filter(q => q.krillionId);
  assert.deepEqual(selected.map(q => q.krillionId), quiz.questions.filter(q => q.krillionId).map(q => q.krillionId));
  assert.equal(selected.length, 10);
  assert.ok(selected.every(q => q.duration === 30 && q.notes === 'Host notes'));
  assert.deepEqual(saved.questions.filter(q => !q.krillionId), others);
  assert.equal(saved.title, 'My party quiz');
  selected[0].text = 'My custom wording for this selected question';
  krillion.replaceSelectedQuestions(saved, quiz);
  assert.equal(saved.questions.find(q => q.id === selected[0].id).text, selected[0].text);
  const before = JSON.stringify(saved);
  assert.equal(sync(saved, quiz), false);
  assert.equal(JSON.stringify(saved), before);
});

test('coaster artwork upgrade preserves custom content and deleted questions', () => {
  const { quiz, coasters } = loadQuiz();
  const original = copy(quiz.questions.find(q => q.id === 'coasters-dragon-khan'));
  const q = { ...original, answerImage: 'media/rounds/dragon-khan.jpg', answerCredit: 'PortAventura World', answerSource: 'https://www.portaventuraworld.com/en/rides/dragon-khan', answerAlt: 'My description', text: 'Host-edited question', duration: 12, notes: 'Keep my notes' };
  const saved = { questions: [q] };
  assert.equal(coasters.migrateArtwork(saved, quiz), true);
  assert.equal(q.answerImage, original.answerImage);
  assert.equal(q.answerCredit, original.answerCredit);
  assert.equal(q.answerSource, original.answerSource);
  assert.equal(q.answerAlt, 'My description');
  assert.equal(q.text, 'Host-edited question');
  assert.equal(q.duration, 12);
  assert.equal(q.notes, 'Keep my notes');
  assert.equal(coasters.migrateArtwork(saved, quiz), false);
  q.answerImage = 'media/my-personal-coaster.jpg';
  const custom = copy(saved);
  assert.equal(coasters.migrateArtwork(saved, quiz), false);
  assert.deepEqual(saved, custom);
  const deleted = { questions: [] };
  assert.equal(coasters.migrateArtwork(deleted, quiz), false);
  assert.deepEqual(deleted.questions, []);
});

test('Bluff reveals keep all evidence sealed and use the approved local media', () => {
  const { quiz, presentations } = loadQuiz();
  const round = quiz.rounds.find(r => r.id === 'bluff-the-room');
  const questions = quiz.questions.filter(q => q.round === round.name);
  assert.equal(quiz.rounds.some(r => r.id === 'metal-roses'), false);
  assert.deepEqual(questions.map(q => q.answer), ['Baby', 'Keep a beard', 'Oranges', 'Beard', 'Llama']);
  assert.deepEqual(questions.filter(q => q.bluff.answerVideo).map(q => q.id), ['bluff-baby', 'bluff-oranges']);
  assert.match(questions.at(-1).answerImage, /llama\/video-thumbnail.jpg$/);
  for (const [index, q] of questions.entries()) {
    const markup = presentations['bluff-the-room'].question(q, round, { ordinal: index + 1, total: 5 });
    assert.match(markup, /id="answer"[^>]*hidden/);
    assert.match(markup, /id="answer-photo"[^>]*hidden/);
    assert.ok(!markup.split('id="answer"')[0].includes(q.answerImage));
    assert.ok(!markup.includes('autoplay'));
    assert.match(markup, /class="bluff-blank"/);
    if (q.bluff.answerVideo) assert.match(markup, /controls playsinline preload="none"/);
  }
  const intro = presentations['bluff-the-room'].intro(round, { number: 1 });
  assert.match(intro, /No maximum/);
  assert.equal(presentations['bluff-the-room'].question({ ...questions[0], bluff: undefined }, round, { ordinal: 1, total: 5 }), null);
});

test('Bluff migration preserves host edits and deleted slots with or without an order snapshot', () => {
  const { quiz, bluff, legacyRoses, sync } = loadQuiz();
  for (const withSnapshot of [true, false]) {
    const saved = copy(quiz);
    saved.title = 'My host edition';
    saved.contentRevision = 26;
    const currentRound = saved.rounds.find(r => r.id === 'bluff-the-room');
    const nextIds = ['bluff-baby', 'bluff-beard-tax', 'bluff-steininger', 'bluff-oranges', 'bluff-llama'];
    saved.questions = legacyRoses.questions.map(q => ({ ...copy(q), round: legacyRoses.name, duration: 35, media: { kind: 'none', src: '' } })).concat(saved.questions.filter(q => q.round !== currentRound.name));
    const { questions, questionDuration, ...legacyRound } = legacyRoses;
    Object.assign(currentRound, legacyRound);
    if (withSnapshot) saved.bundledOrder = saved.questions.map(q => q.id);
    saved.questions[0].answerDetail = 'My host notes';
    saved.questions[2].text = 'My replacement question';
    const removed = saved.questions.splice(3, 1)[0];
    assert.equal(bluff.migrateQuiz(saved, quiz), true);
    sync(saved, quiz);
    assert.equal(saved.title, 'My host edition');
    const baby = saved.questions.find(q => q.id === 'bluff-baby');
    const edited = saved.questions.find(q => q.id === 'bluff-steininger');
    assert.equal(baby.answer, 'Baby');
    assert.equal(baby.answerDetail, 'My host notes');
    assert.equal(baby.duration, 35);
    assert.equal(edited.text, 'My replacement question');
    assert.equal(edited.bluff, undefined);
    assert.equal(saved.questions.some(q => q.id === nextIds[3] || q.id === removed.id), false);
    assert.equal(saved.questions.length, quiz.questions.length - 1);
    assert.equal(saved.rounds.find(r => r.id === 'bluff-the-room').name, 'Bluff the Room');
    const after = JSON.stringify(saved);
    assert.equal(bluff.migrateQuiz(saved, quiz), false);
    assert.equal(sync(saved, quiz), false);
    assert.equal(JSON.stringify(saved), after);
  }
});

test('Mystery Objects fills set 8 with the approved five and scores only their use', () => {
  const { quiz, presentations } = loadQuiz();
  const round = quiz.rounds.find(r => r.presentation === 'mystery-objects');
  assert.equal(round.id, 'set-8');
  assert.equal(round.blockNumber, 8);
  assert.equal(round.placeholder, false);
  const questions = quiz.questions.filter(q => q.round === round.name);
  assert.deepEqual(questions.map(q => q.mysteryObject.id), ['hennepin-perm-machine-1928', '188859', 'wellcome-dental-key-L0058898', 'smg-ear-trumpet-co77857', 'futuremuseum-clockwork-fly-catcher']);
  assert.deepEqual(questions.map(q => q.mysteryObject.name), ['Permanent wave machine', 'Portable diptych sundial', 'Dental key', 'Ear trumpet hearing aid', 'Clockwork fly catcher']);
  for (const [index, q] of questions.entries()) {
    assert.equal(q.duration, 0);
    assert.equal(q.mysteryObject.points, index === 4 ? 3 : 1);
    assert.equal(q.text, 'What was this object used for?');
    assert.ok(fs.existsSync(path.join(root, q.media.src)));
    const markup = presentations['mystery-objects'].question(q, round, { ordinal: index + 1, total: 5 });
    assert.match(markup, /id="answer"[^>]*hidden/);
    assert.match(markup, /data-photo-enlarge/);
    assert.match(markup, /alt="Object \d\d: identify what this museum object was used for"/);
    assert.ok(markup.includes(q.answer));
    assert.ok(!/century|0\.5 points|timer-number/.test(markup));
    // Neither alt text nor the zoom viewer reveal the historical object name.
    assert.ok(!markup.split('id="answer"')[0].includes(q.mysteryObject.name));
  }
  const edited = presentations['mystery-objects'].question({ ...questions[0], answer: 'My edited use' }, round, { ordinal: 1, total: 5 });
  assert.match(edited, /My edited use/);
  assert.ok(!edited.includes(questions[0].answer));
  const intro = presentations['mystery-objects'].intro(round, { number: 8 });
  assert.match(intro, /7 POINTS/);
  assert.match(intro, /The hard one: 3 points/);
  assert.ok(!/century|0\.5/.test(intro));
});

test('fly-catcher answer includes a sealed offline Oxford clip and a visible three-point challenge', () => {
  const { quiz, presentations } = loadQuiz();
  const q = quiz.questions.find(q => q.id === 'set-8-question-1');
  const clip = q.mysteryObject.answerVideo;
  assert.ok(fs.existsSync(path.join(root, clip.src)));
  assert.ok(fs.existsSync(path.join(root, clip.poster)));
  assert.match(clip.source, /yOzi8nnCRCM/);
  const markup = presentations['mystery-objects'].question(q, {}, { ordinal: 5, total: 5 });
  assert.match(markup, /id="answer-photo"[^>]*hidden/);
  assert.match(markup, /<video[^>]*controls playsinline preload="none"/);
  assert.match(markup, /HARD ONE<\/span><strong>3<\/strong><span>POINTS/);
  assert.match(markup, /3 POINTS FOR THE USE/);
  assert.ok(markup.includes('University of Oxford'));
  assert.ok(!markup.includes('autoplay'));
  assert.equal(quiz.questions.filter(q => q.mysteryObject).reduce((sum, q) => sum + q.mysteryObject.points, 0), 7);
});

test('revision 23 swaps the original marrow scoop once, preserving notes, timers, edits and deletions', () => {
  const { quiz, mystery } = loadQuiz();
  const saved = copy(quiz);
  const original = JSON.parse(fs.readFileSync(path.join(root, 'rounds/mystery-objects/pool-2026-12-13.json'))).objects.find(item => item.id === '210295');
  const q = saved.questions.find(item => item.id === 'set-8-question-1');
  Object.assign(q, { answer: original.use, answerSource: original.museum_url,
    media: { kind: 'image', src: `rounds/mystery-objects/${original.local_image}` },
    mysteryObject: { id: original.id, name: original.name, points: 1, licenceURL: original.license_url },
    answerDetail: 'One point for the correct use. A description is enough.', duration: 35 });
  const before = copy(saved);
  assert.equal(mystery.replaceMarrowScoop(saved, quiz), true);
  assert.equal(q.mysteryObject.id, 'futuremuseum-clockwork-fly-catcher');
  assert.equal(q.mysteryObject.points, 3);
  assert.equal(q.duration, 35);
  assert.match(q.answerDetail, /^3 points/);
  assert.equal(saved.rounds.find(r => r.id === 'set-8').mysteryScoring.total, 7);
  assert.deepEqual(saved.questions.filter(item => item.id !== q.id), before.questions.filter(item => item.id !== q.id));
  assert.equal(mystery.replaceMarrowScoop(saved, quiz), false);
  const withNotes = copy(before); withNotes.questions.find(item => item.id === q.id).answerDetail = 'My host notes';
  assert.equal(mystery.replaceMarrowScoop(withNotes, quiz), true);
  assert.equal(withNotes.questions.find(item => item.id === q.id).answerDetail, 'My host notes');
  for (const edit of [item => { item.text = 'My replacement question'; }, item => { item.answer = 'My edited answer'; }, item => { item.media.src = 'my-photo.jpg'; }, item => { item.answerImage = 'my-answer.jpg'; }, item => { item.mysteryObject.points = 3; }]) {
    const custom = copy(before); edit(custom.questions.find(item => item.id === q.id));
    const snapshot = copy(custom);
    assert.equal(mystery.replaceMarrowScoop(custom, quiz), false);
    assert.deepEqual(custom, snapshot);
  }
  const deleted = copy(before); deleted.questions = deleted.questions.filter(item => item.id !== q.id);
  assert.equal(mystery.replaceMarrowScoop(deleted, quiz), false);
  assert.ok(!deleted.questions.some(item => item.id === q.id));
});

test('revision 22 replaces only the original Nocturnal and keeps the usage illustration sealed', () => {
  const { quiz, mystery, presentations } = loadQuiz();
  const saved = copy(quiz);
  const original = JSON.parse(fs.readFileSync(path.join(root, 'rounds/mystery-objects/pool-2026-12-13.json'))).objects.find(item => item.id === '188967');
  const q = saved.questions.find(item => item.id === 'set-8-question-2');
  Object.assign(q, { answer: original.use, answerImage: '', answerAlt: '', answerSource: original.museum_url,
    media: { kind: 'image', src: `rounds/mystery-objects/${original.local_image}` },
    mysteryObject: { id: original.id, name: original.name, points: 1, licenceURL: original.license_url },
    answerDetail: 'My preserved host note', duration: 35 });
  const before = copy(saved);
  assert.equal(mystery.replaceNocturnal(saved, quiz), true);
  assert.equal(q.mysteryObject.id, 'hennepin-perm-machine-1928');
  assert.equal(q.duration, 35);
  assert.equal(q.answerDetail, 'My preserved host note');
  assert.deepEqual(saved.questions.filter(item => item.id !== q.id), before.questions.filter(item => item.id !== q.id));
  assert.ok(fs.existsSync(path.join(root, q.answerImage)));
  const markup = presentations['mystery-objects'].question(q, {}, { ordinal: 2, total: 5 });
  assert.match(markup, /id="answer-photo"[^>]*hidden/);
  assert.ok(markup.includes('perm-machine-in-use.jpg'));
  assert.ok(markup.includes('credited there to Wikimedia Commons'));
  assert.equal(mystery.replaceNocturnal(saved, quiz), false);
  for (const edit of [item => { item.text = 'My replacement question'; }, item => { item.answer = 'My edited answer'; }, item => { item.media.src = 'my-photo.jpg'; }, item => { item.answerImage = 'my-answer.jpg'; }]) {
    const custom = copy(before); edit(custom.questions.find(item => item.id === q.id));
    const snapshot = copy(custom);
    assert.equal(mystery.replaceNocturnal(custom, quiz), false);
    assert.deepEqual(custom, snapshot);
  }
  const deleted = copy(before); deleted.questions = deleted.questions.filter(item => item.id !== q.id);
  assert.equal(mystery.replaceNocturnal(deleted, quiz), false);
  assert.ok(!deleted.questions.some(item => item.id === q.id));
});

test('revision 21 upgrades mystery placeholders while retaining edits, notes, timers and deletions', () => {
  const { quiz, mystery, sync, presentations } = loadQuiz();
  const saved = copy(quiz);
  saved.contentRevision = 20;
  const round = saved.rounds.find(r => r.id === 'set-8');
  const name = round.name;
  const oldName = 'Set 8 · To be decided';
  Object.assign(round, { name: oldName, title: 'Set 8', presentation: 'standalone', theme: 'standalone', placeholder: true });
  for (const [index, q] of saved.questions.filter(q => q.round === name).entries()) {
    const id = q.id;
    Object.keys(q).forEach(key => delete q[key]);
    Object.assign(q, { id, round: oldName, text: `Set 8 · Question ${Number(id.split('-').at(-1))}\nTo be decided`, answer: 'Not set yet.', answerDetail: 'A space for a question in this set of five.', duration: 0, media: { kind: 'none', src: '' } });
  }
  saved.bundledOrder = quiz.questions.map(q => q.id);
  saved.questions = saved.questions.filter(q => q.id !== 'set-8-question-2');
  saved.questions.find(q => q.id === 'set-8-question-1').answerDetail = 'My host notes';
  saved.questions.find(q => q.id === 'set-8-question-3').duration = 45;
  saved.questions.find(q => q.id === 'set-8-question-5').text = 'My custom question';
  assert.equal(mystery.migrateQuiz(saved, quiz), true);
  sync(saved, quiz);
  assert.equal(round.presentation, 'mystery-objects');
  assert.equal(saved.questions.find(q => q.id === 'set-8-question-1').answerDetail, 'My host notes');
  assert.equal(saved.questions.find(q => q.id === 'set-8-question-3').duration, 45);
  assert.ok(!saved.questions.some(q => q.id === 'set-8-question-2'));
  const custom = saved.questions.find(q => q.id === 'set-8-question-5');
  assert.equal(custom.text, 'My custom question');
  assert.equal(custom.mysteryObject, undefined);
  assert.equal(presentations['mystery-objects'].question(custom, round, { ordinal: 4, total: 4 }), null);
  const after = JSON.stringify(saved);
  assert.equal(mystery.migrateQuiz(saved, quiz), false);
  assert.equal(sync(saved, quiz), false);
  assert.equal(JSON.stringify(saved), after);
});

test('Rate the Plate occupies set 6 with the five approved pairs and frozen local photos', () => {
  const { quiz, presentations } = loadQuiz();
  const round = quiz.rounds.find(r => r.presentation === 'food-ratings');
  assert.equal(round.id, 'set-7');
  assert.equal(round.blockNumber, 6);
  assert.equal(round.placeholder, false);
  const questions = quiz.questions.filter(q => q.round === round.name);
  assert.deepEqual(questions.map(q => q.foodRatings.pairNumber), [12, 9, 51, 52, 53]);
  assert.deepEqual(questions.map(q => q.answer[0]), ['B', 'A', 'A', 'A', 'B']);
  assert.deepEqual(questions[3].foodRatings.items.map(item => item.rating), [22.33, 18.58]);
  questions.forEach((q, index) => {
    assert.equal(q.duration, 0);
    const markup = presentations['food-ratings'].question(q, round, { ordinal: index + 1, total: 5 });
    assert.match(markup, /id="answer"[^>]*hidden/);
    assert.equal((markup.match(/class="food-plate /g) || []).length, 2);
    assert.equal((markup.match(/class="food-rating"/g) || []).length, 2);
    assert.equal((markup.match(/class="food-location"/g) || []).length, 2);
    assert.match(markup, /✓ HIGHER RATED/);
    assert.match(markup, /✕ LOWER RATED/);
    for (const item of q.foodRatings.items) {
      assert.ok(fs.existsSync(path.join(root, item.image)));
      assert.ok(markup.includes(item.rating.toFixed(2)));
    }
  });
  const older = copy(questions[0]);
  older.foodRatings.items.forEach(item => { delete item.venue; delete item.country; });
  const olderMarkup = presentations['food-ratings'].question(older, round, { ordinal: 1, total: 5 });
  assert.match(olderMarkup, /Helsinki Olympic Stadium · Finland/);
  assert.match(olderMarkup, /Hull City A.F.C. · England/);
  assert.match(presentations['food-ratings'].intro(round, { number: 7 }), /Write down <b>A<\/b> or <b>B<\/b>/);
});

test('revision 18 replaces untouched food placeholders while keeping notes, timers, edits and deletions', () => {
  const { quiz, food, sync, presentations } = loadQuiz();
  const saved = copy(quiz);
  saved.contentRevision = 17;
  const oldName = 'Set 7 · To be decided';
  const round = saved.rounds.find(r => r.id === 'set-7');
  Object.assign(round, { name: oldName, title: 'Set 7', theme: 'standalone', presentation: 'standalone', placeholder: true });
  for (const [index, q] of saved.questions.filter(q => q.round === 'Rate the Plate').entries()) {
    const id = q.id;
    Object.keys(q).forEach(key => delete q[key]);
    Object.assign(q, { id, round: oldName, text: `Set 7 · Question ${index + 1}\nTo be decided`, answer: 'Not set yet.', answerDetail: 'A space for a question in this set of five.', duration: 0, media: { kind: 'none', src: '' } });
  }
  saved.bundledOrder = quiz.questions.map(q => q.id);
  saved.questions = saved.questions.filter(q => q.id !== 'set-7-question-2');
  saved.questions.find(q => q.id === 'set-7-question-1').answerDetail = 'My host notes';
  saved.questions.find(q => q.id === 'set-7-question-3').duration = 45;
  saved.questions.find(q => q.id === 'set-7-question-5').text = 'My custom food question';
  assert.equal(food.migrateQuiz(saved, quiz), true);
  sync(saved, quiz);
  assert.equal(round.name, 'Rate the Plate');
  assert.equal(saved.questions.find(q => q.id === 'set-7-question-1').answerDetail, 'My host notes');
  assert.equal(saved.questions.find(q => q.id === 'set-7-question-3').duration, 45);
  assert.equal(saved.questions.find(q => q.id === 'set-7-question-3').foodRatings.pairNumber, 51);
  assert.ok(!saved.questions.some(q => q.id === 'set-7-question-2'));
  const custom = saved.questions.find(q => q.id === 'set-7-question-5');
  assert.equal(custom.text, 'My custom food question');
  assert.equal(custom.foodRatings, undefined);
  assert.equal(presentations['food-ratings'].question(custom, round, { ordinal: 4, total: 4 }), null); // Use the app's normal question/media renderer.
  const after = JSON.stringify(saved);
  assert.equal(food.migrateQuiz(saved, quiz), false);
  assert.equal(sync(saved, quiz), false);
  assert.equal(JSON.stringify(saved), after);
});

test('Bluff the Room replaces Roses while the roller-coaster order stays fixed', () => {
  const { quiz } = loadQuiz();
  assert.deepEqual(quiz.questions.filter(q => q.round === 'Bluff the Room').map((question) => question.answer), ['Baby', 'Keep a beard', 'Oranges', 'Beard', 'Llama']);
  assert.deepEqual(quiz.questions.filter((question) => question.round === 'Metal band vs roller coasters').map((question) => question.text), ['Dragon Khan', 'Raging Speedhorn', 'Gloryhammer', 'Iron Gwazi', 'Iron Rattler']);
  assert.deepEqual(quiz.questions.filter((question) => question.round.startsWith('Metal band vs')).map((question) => question.answer), ['Roller coaster', 'Metal band', 'Metal band', 'Roller coaster', 'Roller coaster']);
});

test('eight blocks pair each set of five with one standalone slot', () => {
  const { quiz, structure, presentations } = loadQuiz();
  assert.equal(quiz.rounds.filter(round => round.slot === 'set').length, 8);
  assert.deepEqual(quiz.rounds.filter(round => round.slot === 'set').map(round => round.id), ['from-above', 'bluff-the-room', 'metal-coasters', 'krillion-1', 'where-when', 'set-7', 'krillion-2', 'set-8']);
  const standalones = quiz.rounds.filter(round => round.slot === 'standalone');
  assert.equal(standalones.length, 8);
  assert.deepEqual(standalones.map(round => round.id), ['originle-1', 'standalone-2', 'standalone-6', 'originle-2', 'standalone-4', 'standalone-7', 'originle-3', 'standalone-8']);
  const deck = structure.buildDeck(quiz);
  assert.equal(deck.length, 90);
  assert.deepEqual(copy(deck.slice(0, 3).map(slide => slide.kind)), ['sound-check', 'cover', 'teams']);
  const blocks = structure.pickerBlocks(quiz, deck).filter(block => block.number);
  assert.equal(blocks.length, 8);
  blocks.forEach((block, index) => {
    assert.equal(block.number, index + 1);
    assert.equal(block.groups.length, 2);
    const [set, standalone] = block.groups;
    assert.equal(set.round.slot, 'set');
    assert.equal(set.slides.length, 6); // intro + five questions
    assert.equal(standalone.round.slot, 'standalone');
    if (standalone.round.originleGuest) {
      assert.equal(standalone.slides.length, 7); // welcome + five clues + reveal
      assert.match(presentations.originle.intro(standalone.round, { number: block.number }), /STANDALONE/);
    } else {
      assert.equal(standalone.slides.length, 1);
      assert.equal(standalone.slides[0].kind, 'question');
    }
    for (const group of block.groups) for (const item of group.slides) assert.equal(deck[item.index].kind, item.kind);
  });
  assert.equal(structure.sections(quiz).length, 18);
  const clue = quiz.questions.find(question => question.originleGuest);
  assert.match(structure.questionLabel(clue, 1), /^Clue 1 · /);
});

test('saved quizzes gain framework metadata without replacing content edits', () => {
  const { quiz, sync } = loadQuiz();
  const saved = copy(quiz);
  saved.bundledOrder = quiz.questions.map(question => question.id);
  saved.questions[0].answerDetail = 'My host notes';
  for (const round of saved.rounds) for (const field of ['slot', 'blockNumber', 'intro', 'placeholder']) delete round[field];
  assert.equal(sync(saved, quiz), true);
  assert.equal(saved.questions[0].answerDetail, 'My host notes');
  assert.equal(saved.rounds[1].slot, 'standalone');
  assert.equal(saved.rounds.find(round => round.id === 'standalone-2').intro, false);
  assert.equal(sync(saved, quiz), false);
});

test('confidence scoring uses inclusive whole-number bounds and loses the chosen stake on a miss', () => {
  const { confidence } = loadQuiz();
  assert.deepEqual(copy(confidence.acceptedRange(674, 10)), { low: 607, high: 741 });
  assert.deepEqual(copy(confidence.acceptedRange(674, 25)), { low: 506, high: 842 });
  assert.deepEqual(copy(confidence.acceptedRange(674, 50)), { low: 337, high: 1011 });
  for (const [guess, points] of [[606, -4], [607, 4], [741, 4], [742, -4]]) assert.equal(confidence.score(guess, 674, 'Bold'), points);
  assert.equal(confidence.score(500, 674, 'Cautious'), 1);
  assert.equal(confidence.score(500, 674, 'Confident'), -2);
  assert.equal(confidence.score(220, 200, 'Bold'), 4);
  assert.equal(confidence.score(221, 200, 'Bold'), -4);
  assert.equal(confidence.score(NaN, 674, 'Bold'), null);
  assert.equal(confidence.acceptedRange(0, 10), null);
});

test('confidence question keeps the answer hidden and derives scoring ranges from the editable answer', () => {
  const { quiz, presentations } = loadQuiz();
  const round = quiz.rounds.find(r => r.id === 'standalone-6');
  const question = quiz.questions.find(q => q.id === 'standalone-6-question');
  const html = presentations.confidence.question(question, round);
  assert.match(html, /id="answer"[^>]*hidden/);
  assert.match(html, /2ND FLOOR/);
  assert.match(html, /607–741/);
  assert.ok(!/115 m|116 m|330 m|timer-number/.test(html.split('<div id="answer"')[0]));
  assert.match(question.answerDetail, /115 metres/);
  const edited = presentations.confidence.question({ ...question, answer: '200 steps' }, round);
  assert.match(edited, /180–220/);
  assert.ok(!edited.includes('607–741'));
});

test('Tony’s confidence question uses the specific 180 g bar and correct whole-number scoring ranges', () => {
  const { quiz, presentations, confidence } = loadQuiz();
  const round = quiz.rounds.find(r => r.id === 'standalone-7');
  const q = quiz.questions.find(q => q.id === 'standalone-7-question');
  assert.equal(round.placeholder, false);
  assert.equal(q.answer, '124 beans');
  assert.equal(q.duration, 0);
  assert.equal(q.media.kind, 'image');
  assert.ok(fs.existsSync(path.join(root, q.media.src)));
  const html = presentations.confidence.question(q, round);
  assert.match(html, /id="answer"[^>]*hidden/);
  assert.match(html, /180 g/);
  assert.match(html, /32% cocoa/);
  assert.match(html, /62–186/);
  assert.match(html, /93–155/);
  assert.match(html, /112–136/);
  for (const [guess, points] of [[111, -4], [112, 4], [136, 4], [137, -4]]) assert.equal(confidence.score(guess, 124, 'Bold'), points);
});

test('revision 19 upgrades only the untouched second confidence placeholder, once', () => {
  const { quiz, confidence, sync } = loadQuiz();
  const saved = copy(quiz);
  saved.contentRevision = 18;
  const oldName = 'How sure are you? · Question 2';
  const previous = saved.questions.find(q => q.id === 'standalone-7-question');
  Object.keys(previous).forEach(key => delete previous[key]);
  Object.assign(previous, { id: 'standalone-7-question', round: oldName, text: 'The second confidence question\nTo be decided', answer: 'Not set yet.', answerDetail: 'A second question using the same confidence rules.', duration: 0, confidence: { unit: '' }, media: { kind: 'none', src: '' } });
  Object.assign(saved.rounds.find(r => r.id === 'standalone-7'), { name: oldName, placeholder: true });
  saved.questions[0].answerDetail = 'My host notes';
  saved.bundledOrder = quiz.questions.map(q => q.id);
  const custom = copy(saved);
  custom.questions.find(q => q.id === previous.id).text = 'My custom confidence question';
  const deleted = copy(saved);
  deleted.questions = deleted.questions.filter(q => q.id !== previous.id);
  assert.equal(confidence.migrateTonyQuestion(saved, quiz), true);
  sync(saved, quiz);
  assert.equal(saved.questions.find(q => q.id === previous.id).answer, '124 beans');
  assert.equal(saved.rounds.find(r => r.id === 'standalone-7').name, 'How sure are you? · Tony’s Chocolonely');
  assert.equal(saved.questions[0].answerDetail, 'My host notes');
  assert.equal(confidence.migrateTonyQuestion(saved, quiz), false);
  assert.equal(confidence.migrateTonyQuestion(custom, quiz), false);
  assert.equal(custom.questions.find(q => q.id === previous.id).text, 'My custom confidence question');
  assert.equal(confidence.migrateTonyQuestion(deleted, quiz), false);
  sync(deleted, quiz);
  assert.ok(!deleted.questions.some(q => q.id === previous.id));
});

test('revision 17 upgrades the untouched sixth slot and adds the last blocks while retaining edits and deletions', () => {
  const { quiz, confidence, sync, structure } = loadQuiz();
  const saved = copy(quiz);
  saved.questions = saved.questions.filter(q => !/^(?:set-[78]-|standalone-[78]-|bluff-steininger)/.test(q.id));
  saved.rounds = saved.rounds.filter(r => !['set-7', 'set-8', 'standalone-7', 'standalone-8'].includes(r.id));
  const previous = saved.questions.find(q => q.id === 'standalone-6-question');
  const original = { id: previous.id, round: 'Standalone question 6', text: 'Standalone question 6\nTo be decided', answer: 'Not set yet.', answerDetail: 'A space for a question with its own twist.', duration: 0, media: { kind: 'none', src: '' } };
  Object.keys(previous).forEach(key => delete previous[key]);
  Object.assign(previous, original);
  Object.assign(saved.rounds.find(r => r.id === 'standalone-6'), { name: original.round, theme: 'standalone', presentation: 'standalone', placeholder: true });
  saved.questions[0].answerDetail = 'My host notes';
  saved.bundledOrder = quiz.questions.filter(q => !/^(?:set-[78]-|standalone-[78]-)/.test(q.id)).map(q => q.id);
  const custom = copy(saved);
  custom.questions.find(q => q.id === original.id).text = 'My custom question';
  confidence.migrateQuiz(saved, quiz);
  sync(saved, quiz);
  assert.equal(saved.questions.find(q => q.id === original.id).answer, '674 steps');
  assert.equal(saved.rounds.find(r => r.id === 'standalone-6').presentation, 'confidence');
  assert.equal(saved.questions[0].answerDetail, 'My host notes');
  assert.ok(!saved.questions.some(q => q.id === 'bluff-steininger'));
  assert.equal(structure.pickerBlocks(saved, structure.buildDeck(saved)).filter(b => b.number).length, 8);
  const after = JSON.stringify(saved);
  confidence.migrateQuiz(saved, quiz);
  sync(saved, quiz);
  assert.equal(JSON.stringify(saved), after);
  confidence.migrateQuiz(custom, quiz);
  assert.equal(custom.questions.find(q => q.id === original.id).text, 'My custom question');
  custom.questions = custom.questions.filter(q => q.id !== original.id);
  confidence.migrateQuiz(custom, quiz);
  sync(custom, quiz);
  assert.ok(!custom.questions.some(q => q.id === original.id));
});

test('round modules supply unique questions, local assets, and a registered presentation', () => {
  const { quiz, presentations } = loadQuiz();
  assert.equal(quiz.rounds.length, 18);
  assert.equal(new Set(quiz.questions.map((question) => question.id)).size, 72);
  for (const round of quiz.rounds) {
    assert.ok(presentations[round.presentation]);
    assert.ok(fs.existsSync(path.join(root, round.image)));
    assert.equal(quiz.questions.filter((question) => question.round === round.name).length, round.slot === 'finale' ? 3 : round.slot === 'standalone' && !round.originleGuest ? 1 : round.originleGuest ? 6 : 5);
  }
  for (const question of quiz.questions) {
    if (question.finale) {
      assert.equal(question.duration, 0);
      assert.ok(fs.existsSync(path.join(root, question.finale.poster)));
      if (question.finale.diagram) assert.ok(fs.existsSync(path.join(root, question.finale.diagram)));
      continue;
    }
    if (question.bluff) {
      assert.equal(question.duration, 60);
      assert.deepEqual(question.media, { kind: 'none', src: '' });
      assert.ok(fs.existsSync(path.join(root, question.answerImage)));
      if (question.bluff.answerVideo) assert.ok(fs.existsSync(path.join(root, question.bluff.answerVideo.src)));
      continue;
    }
    if (question.estimation) {
      assert.equal(question.duration, 0);
      assert.equal(question.media.kind, 'video');
      assert.ok(fs.existsSync(path.join(root, question.media.src)));
      assert.ok(fs.existsSync(path.join(root, question.estimation.poster)));
      continue;
    }
    if (question.confidence || question.id.startsWith('set-')) {
      assert.equal(question.duration, 0);
      if (question.media.kind === 'image') assert.ok(fs.existsSync(path.join(root, question.media.src)));
      continue;
    }
    if (question.id.startsWith('standalone-')) {
      assert.equal(question.duration, 0);
      assert.deepEqual(question.media, { kind: 'none', src: '' });
      continue;
    }
    if (question.originleGuest) {
      assert.equal(question.duration, question.originleRole === 'reveal' ? 0 : 60);
      assert.equal(question.media.kind, 'video');
      assert.ok(fs.existsSync(path.join(root, question.media.src)));
      continue;
    }
    if (question.round === 'From above') {
      assert.equal(question.duration, 0);
      assert.equal(question.media.kind, 'image');
      assert.ok(fs.existsSync(path.join(root, question.media.src)));
      continue;
    }
    if (question.krillionId) assert.equal(question.duration, 60);
    else if (question.media.kind === 'image') {
      assert.ok(fs.existsSync(path.join(root, question.media.src)));
      assert.equal(question.duration, 0);
    } else {
      assert.ok(fs.existsSync(path.join(root, question.answerImage)));
      assert.equal(question.duration, 60);
    }
    if (question.media.kind !== 'image') assert.deepEqual(question.media, { kind: 'none', src: '' });
  }
});

test('Krillion sets use the ten selected questions, separated topics and title-only intros', () => {
  const { quiz, presentations } = loadQuiz();
  const questions = quiz.questions.filter((question) => question.krillionId);
  assert.equal(questions.length, 10);
  assert.equal(new Set(questions.map((question) => question.krillionId)).size, 10);
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'rounds/krillion/catalog.js'), 'utf8'), context);
  for (const question of questions) {
    const source = context.window.KRILLION_QUESTIONS.find((item) => item.id === question.krillionId);
    assert.ok(source);
    assert.equal(source.source, source.game >= '2026-12-01' ? 'popularity' : 'official');
    assert.equal(source.prompt, question.text);
    assert.ok(fs.existsSync(path.join(root, 'rounds/krillion', source.path)));
  }
  const setFor = id => questions.find(q => q.krillionId === id).round;
  assert.notEqual(setFor('daily/2026-09-29/6'), setFor('daily/2026-11-24/5'));
  assert.notEqual(setFor('daily/2026-07-18/7'), setFor('daily/2026-07-21/7'));
  assert.notEqual(setFor('daily/2026-07-17/3'), setFor('daily/2026-08-15/3'));
  const intro = presentations.krillion.intro();
  assert.match(intro, /<h1>Krillion<\/h1>/);
  assert.equal(intro.replace(/<[^>]+>/g, ''), 'Krillion');
  assert.equal(typeof presentations.krillion.mount, 'function');
});

test('satellite round uses the five selected images, generic question labels, and no timer', () => {
  const { quiz, presentations } = loadQuiz();
  const round = quiz.rounds.find((round) => round.id === 'from-above');
  const questions = quiz.questions.filter((question) => question.round === round.name);
  assert.equal(questions.length, 5);
  assert.deepEqual(questions.map((question) => question.answer), ['Burning Man', 'The Suez Canal blockage', 'The Hajj pilgrimage', 'The Beirut port explosion', 'The Covid-19 pandemic']);
  assert.deepEqual(questions.map((question) => question.media.src), ['media/satellite/01.jpg', 'media/satellite/02.png', 'media/satellite/03-hajj.jpg', 'media/satellite/04-beirut.jpg', 'media/satellite/05.png']);
  for (const [index, question] of questions.entries()) {
    assert.equal(question.duration, 0);
    assert.equal(question.text, 'What event is this?');
    const markup = presentations.satellite.question(question, round, { ordinal: index + 1, total: 5 });
    assert.match(markup, /id="answer"[^>]*hidden/);
    assert.match(markup, /id="satellite-enlarge"/);
    assert.match(markup, /alt="Image \d\d: view of Earth from above"/);
    assert.ok(!markup.includes('countdown') && !markup.includes('timer-number'));
  }
  assert.match(questions[1].imageModification, /AI-assisted/);
  assert.match(questions[4].imageModification, /AI-assisted/);
  assert.ok(!questions[3].answerDetail.includes('2026'));
});

test('Where & when uses the five chosen photographs with hidden country/year reveals', () => {
  const { quiz, presentations } = loadQuiz();
  const round = quiz.rounds.find(round => round.id === 'where-when');
  const questions = quiz.questions.filter(question => question.round === round.name);
  assert.deepEqual(questions.map(q => q.answer), ['United Kingdom · 1912', 'Australia · 1954', 'USA · 1941', 'France · 1914', 'Russia / USSR · 1991']);
  const intro = presentations['where-when'].intro(round, { number: 9, imageSrc: round.image });
  assert.match(intro, /Where<br><em>&amp; when\?<\/em>/);
  assert.ok(!/1912|1954|1941|1914|1991|Titanic|Moscow/.test(intro));
  questions.forEach((q, index) => {
    const margin = [2, 8, 1, 2, 2][index];
    assert.equal(q.text, `What country and year? (±${margin} ${margin === 1 ? 'year' : 'years'})`);
    assert.equal(q.duration, 0);
    assert.equal(q.media.src, index === 1 ? 'media/where-when/02-no-hotel.jpg' : `media/where-when/${String(index + 1).padStart(2, '0')}.jpg`);
    const markup = presentations['where-when'].question(q, round, { ordinal: index + 1, total: 5 });
    assert.match(markup, /id="answer"[^>]*hidden/);
    assert.match(markup, /<span>COUNTRY<\/span>/);
    assert.match(markup, /<span>YEAR<\/span>/);
    assert.match(markup, /data-photo-enlarge/);
    assert.match(markup, /class="photo-viewer"/);
    assert.match(markup, /alt="Photograph \d\d: identify the country and year"/);
    assert.ok(!markup.includes('countdown') && !markup.includes('timer-number'));
  });
  assert.match(questions.at(-1).answerDetail, /accept Russia or USSR/);
  // An answer edited through the normal editor must remain authoritative.
  const edited = presentations['where-when'].question({ ...questions[0], answer: 'My edited answer' }, round, { ordinal: 1, total: 5 });
  assert.match(edited, /My edited answer/);
  assert.ok(!edited.includes('United Kingdom'));
});

test('Krillion factory can add another set and rejects invalid definitions', () => {
  const context = { window: {} };
  for (const file of ['catalog.js', 'round.js']) vm.runInNewContext(fs.readFileSync(path.join(root, 'rounds/krillion', file), 'utf8'), context);
  const ids = context.window.KRILLION_QUESTIONS.slice(0, 5).map(q => q.id);
  const extra = context.window.makeKrillionRound('krillion-3', 'Krillion · Dive 3', ids);
  assert.equal(extra.questions.length, 5);
  assert.ok(extra.questions.every((question) => question.id.startsWith('krillion-3-')));
  assert.throws(() => context.window.makeKrillionRound('krillion-3', 'Third', ids.slice(1)), /five/);
  assert.throws(() => context.window.makeKrillionRound('krillion-3', 'Third', Array(5).fill(ids[0])), /distinct/);
  assert.throws(() => context.window.makeKrillionRound('krillion-3', 'Third', [...ids.slice(1), 'missing/1/1']), /Unknown/);
});

const swappedBlocks = [
  { set: 'metal-coasters', standalone: 'originle-2' },
  { set: 'krillion-2', standalone: 'standalone-4' },
  { set: 'bluff-the-room', standalone: 'originle-1' },
  { set: 'krillion-1', standalone: 'standalone-2' },
  { set: 'where-when', standalone: 'standalone-6' },
  { set: 'from-above', standalone: 'originle-3' },
  { set: 'set-7', standalone: 'standalone-7' },
  { set: 'set-8', standalone: 'standalone-8' }
];
const reorderBlocks = source => source.replace(/const BLOCKS = \[[\s\S]*?\];/, 'const BLOCKS = ' + JSON.stringify(swappedBlocks) + ';');

test('the central block list controls metadata, pairing and question order', () => {
  const { quiz } = loadQuiz(reorderBlocks);
  assert.deepEqual(quiz.rounds.map(round => round.id), [...swappedBlocks.flatMap(block => [block.set, block.standalone]), 'ultimate-finale', 'originle-tiebreaker']);
  assert.equal(quiz.questions[0].text, 'Dragon Khan');
  assert.equal(quiz.questions[17].answer, 'Baby');
  assert.deepEqual(quiz.rounds.map(round => round.blockNumber), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, undefined, undefined]);
});

test('older saves adopt the new order while keeping edits and custom question positions', () => {
  const { quiz, sync } = loadQuiz();
  const saved = copy(quiz);
  const byId = new Map(saved.questions.map((question) => [question.id, question]));
  saved.questions = ['bluff-baby', 'bluff-steininger', 'bluff-beard-tax', 'bluff-oranges', 'bluff-llama', 'coasters-raging-speedhorn', 'coasters-dragon-khan', 'coasters-iron-gwazi', 'coasters-gloryhammer', 'coasters-iron-rattler'].map((id) => byId.get(id)).concat(saved.questions.filter((question) => !['Bluff the Room', 'Metal band vs roller coasters'].includes(question.round)));
  saved.questions[1].answerDetail = 'My edited explanation';
  saved.questions.splice(3, 0, { text: 'My interlude', round: 'Something else' });
  saved.title = 'My own title';
  assert.equal(sync(saved, quiz), true);
  assert.equal(saved.questions[3].text, 'My interlude');
  assert.equal(saved.title, 'My own title');
  assert.equal(saved.questions.find((question) => question.id === 'bluff-steininger').answerDetail, 'My edited explanation');
  assert.deepEqual(saved.questions.filter((question) => question.id).map((question) => question.id), quiz.questions.map((question) => question.id));
});

test('deleted questions stay deleted and reloads do not change the quiz again', () => {
  const { quiz, sync } = loadQuiz();
  const saved = copy(quiz);
  saved.questions = saved.questions.filter((question) => question.id !== 'bluff-steininger');
  sync(saved, quiz);
  assert.equal(saved.questions.length, quiz.questions.length - 1);
  const before = JSON.stringify(saved);
  assert.equal(sync(saved, quiz), false);
  assert.equal(JSON.stringify(saved), before);
});

test('a later source round is added once without restoring deleted older questions', () => {
  const { quiz, sync } = loadQuiz();
  const saved = copy(quiz);
  sync(saved, quiz);
  saved.questions = saved.questions.filter((question) => question.id !== 'bluff-steininger');
  const updated = copy(quiz);
  updated.rounds.push({ id: 'new-round', name: 'New round', presentation: 'metal-vs' });
  updated.questions.push({ ...copy(quiz.questions[0]), id: 'new-question', round: 'New round', text: 'New question' });
  sync(saved, updated);
  assert.equal(saved.questions.length, quiz.questions.length);
  assert.equal(saved.questions.at(-1).id, 'new-question');
  assert.ok(saved.rounds.some((round) => round.id === 'new-round'));
  assert.ok(!saved.questions.some((question) => question.id === 'bluff-steininger'));
  assert.equal(sync(saved, updated), false);
});

test('changing the source block order also rearranges existing saved questions', () => {
  const { quiz, sync } = loadQuiz();
  const saved = copy(quiz);
  sync(saved, quiz);
  const { quiz: reversed } = loadQuiz(reorderBlocks);
  assert.equal(sync(saved, reversed), true);
  assert.equal(saved.questions[0].text, 'Dragon Khan');
  assert.equal(saved.questions[17].answer, 'Baby');
  assert.deepEqual(saved.rounds.map(round => round.id), [...swappedBlocks.flatMap(block => [block.set, block.standalone]), 'ultimate-finale', 'originle-tiebreaker']);
  assert.deepEqual(saved.rounds.map(round => round.blockNumber), reversed.rounds.map(round => round.blockNumber));
});

test('Pakistan is an optional seven-slide segment after the regular finish', () => {
  const { quiz, structure, presentations } = loadQuiz();
  const deck = structure.buildDeck(quiz);
  const finish = deck.findIndex(slide => slide.kind === 'end');
  const reserve = deck.slice(finish + 1);
  assert.equal(finish, 82);
  assert.equal(reserve.length, 7);
  assert.equal(reserve[0].kind, 'intro');
  assert.ok(reserve.every(slide => slide.round.id === 'originle-tiebreaker'));
  assert.ok(!deck.slice(0, finish).some(slide => slide.round?.slot === 'tiebreaker'));
  assert.equal(quiz.questions[reserve.at(-1).questionIndex].originleRole, 'reveal');
  assert.match(presentations.originle.intro(reserve[0].round, { number: 0 }), /OPTIONAL TIEBREAKER/);
  assert.equal(structure.nextIndex(deck, finish), finish + 1);
  assert.equal(structure.nextIndex(deck, deck.length - 1), finish);
  const withoutReserve = copy(quiz);
  withoutReserve.questions = withoutReserve.questions.filter(q => q.round !== reserve[0].round.name);
  const regular = structure.buildDeck(withoutReserve);
  assert.equal(regular.length, 83);
  assert.equal(structure.nextIndex(regular, regular.length - 1), 0);
  const optionalPicker = structure.pickerBlocks(quiz, deck).filter(block => !block.number);
  assert.equal(optionalPicker.length, 3);
  assert.equal(optionalPicker.shift().key, 'midpoint-break');
  assert.equal(optionalPicker.shift().groups[0].round.slot, 'finale');
  assert.equal(optionalPicker[0].groups[0].round.slot, 'tiebreaker');
  assert.equal(optionalPicker[0].groups[0].slides.length, 7);
});

test('existing order snapshots add the tiebreaker once and preserve later deletions', () => {
  const { quiz, sync, structure } = loadQuiz();
  const saved = copy(quiz);
  const name = quiz.rounds.find(round => round.slot === 'tiebreaker').name;
  saved.questions = saved.questions.filter(q => q.round !== name);
  saved.rounds = saved.rounds.filter(round => round.slot !== 'tiebreaker');
  saved.bundledOrder = saved.questions.map(q => q.id);
  saved.questions[0].answerDetail = 'My host notes';
  assert.equal(sync(saved, quiz), true);
  assert.equal(saved.questions.filter(q => q.round === name).length, 6);
  assert.equal(saved.questions[0].answerDetail, 'My host notes');
  assert.equal(structure.buildDeck(saved).slice(-7)[0].round.slot, 'tiebreaker');
  assert.equal(sync(saved, quiz), false);
  saved.questions = saved.questions.filter(q => q.id !== 'originle-tiebreaker-clue-1');
  assert.equal(sync(saved, quiz), false);
  assert.ok(!saved.questions.some(q => q.id === 'originle-tiebreaker-clue-1'));
});


test('Australian photo update replaces only the bundled path in saved quizzes', () => {
  const { quiz, whereWhen } = loadQuiz();
  const saved = copy(quiz);
  const q = saved.questions.find(q => q.id === 'where-when-australia');
  q.media.src = 'media/where-when/02.jpg';
  q.text = 'My prompt';
  q.answerDetail = 'My notes';
  q.duration = 30;
  const before = copy(saved);
  assert.equal(whereWhen.updateAustraliaImage(saved, quiz), true);
  before.questions.find(q => q.id === 'where-when-australia').media.src = 'media/where-when/02-no-hotel.jpg';
  assert.deepEqual(saved, before);
  assert.equal(whereWhen.updateAustraliaImage(saved, quiz), false);
  q.media.src = 'my-custom-photo.jpg';
  assert.equal(whereWhen.updateAustraliaImage(saved, quiz), false);
  assert.equal(q.media.src, 'my-custom-photo.jpg');
  saved.questions = saved.questions.filter(q => q.id !== 'where-when-australia');
  assert.equal(whereWhen.updateAustraliaImage(saved, quiz), false);
});


test('midpoint break follows the complete fourth block and resumes with the fifth', () => {
  const { quiz, structure, sync } = loadQuiz();
  const saved = copy(quiz);
  saved.bundledOrder = quiz.questions.map(q => q.id);
  assert.equal(sync(saved, quiz), false);
  const deck = structure.buildDeck(saved);
  const index = deck.findIndex(s => s.kind === 'break');
  assert.equal(deck.filter(s => s.kind === 'break').length, 1);
  assert.equal(deck[index - 1].round.id, 'originle-2');
  assert.equal(deck[index - 1].round.blockNumber, 4);
  assert.equal(saved.questions[deck[index - 1].questionIndex].originleRole, 'reveal');
  assert.equal(deck[index + 1].kind, 'intro');
  assert.equal(deck[index + 1].round.id, 'where-when');
  assert.equal(deck[index + 1].round.blockNumber, 5);
  const picker = structure.pickerBlocks(saved, deck);
  const breakGroup = picker.findIndex(b => b.key === 'midpoint-break');
  assert.equal(picker[breakGroup - 1].number, 4);
  assert.equal(picker[breakGroup + 1].number, 5);
  assert.equal(picker[breakGroup].groups[0].slides[0].index, index);
});
