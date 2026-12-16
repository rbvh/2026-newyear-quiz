// Replace each placeholder here as a standalone idea is ready. IDs stay stable.
window.QUIZ_ROUNDS = window.QUIZ_ROUNDS || {};
for (const block of [8]) {
  const id = `standalone-${block}`;
  window.QUIZ_ROUNDS[id] = {
    id,
    name: 'The finale',
    title: 'The finale',
    category: 'One last twist',
    theme: 'standalone',
    presentation: 'standalone',
    image: 'rounds/standalones/assets/spark.svg',
    intro: false,
    placeholder: true,
    questionDuration: 0,
    questions: [{
      id: `${id}-question`,
      text: 'The finale\nSomething special — to be decided',
      answer: 'Not set yet.',
      answerDetail: 'A space for a question with its own twist.',
      media: { kind: 'none', src: '' }
    }]
  };
}

// Set 7 is supplied by food-ratings/round.js; set 8 by mystery-objects/round.js.
