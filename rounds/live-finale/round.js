(() => {
  'use strict';
  window.QUIZ_ROUNDS = window.QUIZ_ROUNDS || {};
  const challenges = [
    { id: 'sticky-notes', title: 'Sticky notes', subject: 'ONE FACE. SIXTY SECONDS.', mode: 'count', seconds: 60, defaultBid: 20, unit: 'notes', people: '1 champion',
      rules: ['Stick as many notes to your face as you can in 60 seconds. Both hands allowed.', 'When the timer ends, hands away. Wait five seconds.', 'Count only the notes still attached to your face.'],
      props: 'Pre-separated sticky notes · mirror · a clear face', poster: 'rounds/live-finale/assets/sticky-notes-covered.jpg', photoAlt: 'Taylor Maurer with her face completely covered in yellow sticky notes' },
    { id: 'marshmallows', title: 'Marshmallow catch', subject: 'TWO PEOPLE. ONE PAIR OF CHOPSTICKS.', mode: 'count', seconds: 60, defaultBid: 10, unit: 'catches', people: '2 champions',
      rules: ['Stand two metres apart. One person throws; the other catches with chopsticks.', 'Throw one marshmallow at a time. Catch it in the air, then drop it in a bowl.', 'You have 60 seconds. No hands, body traps or catches off the floor.'],
      props: 'Marshmallows · chopsticks · two bowls · a 2 m gap', poster: 'rounds/live-finale/assets/marshmallows-catch.jpg', photoAlt: 'A marshmallow in flight between the thrower and catcher holding chopsticks' },
    { id: 'paper-plane', title: 'Paper plane', subject: 'FOLD IT. LAUNCH IT. MAKE IT FLY.', mode: 'time', seconds: 0, defaultBid: 15, unit: 'seconds', people: '1 champion',
      rules: ['Start with one flat A4 sheet, hands on the table and away from the paper.', 'Use the folding pattern shown. Start on “go”; stop the clock at release.', 'The plane must cross the two-metre line before touching the floor. One throw.'],
      props: 'Identical A4 sheets · table · two floor marks, 2 m apart', poster: 'rounds/live-finale/assets/paper-plane-fold.jpg', photoAlt: 'David Rush finishing the folds of a paper plane at the table', diagram: 'rounds/estimation/assets/paper-plane-folds.svg' }
  ];
  window.QUIZ_ROUNDS['ultimate-finale'] = {
    id: 'ultimate-finale', name: 'The ultimate round · Live auction', title: 'Your turn.', category: 'Bid. Nominate. Deliver.',
    theme: 'live-finale', presentation: 'live-finale', image: 'rounds/live-finale/assets/podium.svg',
    intro: true, placeholder: false, questionDuration: 0,
    questions: challenges.map((finale, i) => ({
      id: `ultimate-${finale.id}`,
      text: finale.title, answer: 'The host records the live result.',
      answerDetail: 'Four points at stake by default: win the auction, then meet your bid to gain the stake; miss it and lose the stake. Other teams score zero.',
      finale, media: { kind: 'none', src: '' }
    }))
  };
  function migrateQuiz(saved, bundled) {
    let changed = false;
    // Called only for revisions before this round existed; also handles exports without an order snapshot.
    for (const extra of bundled.questions.filter(q => q.finale)) {
      if (!saved.questions.some(q => q.id === extra.id)) { saved.questions.push(structuredClone(extra)); changed = true; }
    }
    return changed;
  }
  function migrateStills(saved, bundled) {
    let changed = false;
    for (const next of bundled.questions.filter(q => q.finale)) {
      const question = saved.questions.find(q => q.id === next.id);
      if (question?.finale?.poster !== `media/estimation/${next.finale.id}-poster.jpg`) continue;
      question.finale.poster = next.finale.poster;
      if (!question.finale.photoAlt) question.finale.photoAlt = next.finale.photoAlt;
      changed = true;
    }
    return changed;
  }
  window.QuizFinale = { challenges, migrateQuiz, migrateStills };
})();
