// Each block is a set of five followed by one standalone question.
// An Originle guest counts as one standalone, played as a welcome, five clues and a reveal.
(() => {
  'use strict';

  const BLOCKS = [
    { set: 'from-above', standalone: 'originle-1' },
    { set: 'bluff-the-room', standalone: 'standalone-2' },
    { set: 'metal-coasters', standalone: 'standalone-6' }, // Eiffel Tower
    { set: 'krillion-1', standalone: 'originle-2' },
    { set: 'where-when', standalone: 'standalone-4' }, // Marshmallows
    { set: 'set-7', standalone: 'standalone-7' }, // Rate the Plate + Tony's chocolate
    { set: 'krillion-2', standalone: 'originle-3' },
    { set: 'set-8', standalone: 'standalone-8' } // Curiosities + Paper planes
  ];

  const slots = BLOCKS.flatMap((block, index) => [
    { id: block.set, slot: 'set', blockNumber: index + 1 },
    { id: block.standalone, slot: 'standalone', blockNumber: index + 1 }
  ]);
  // The live auction stands on its own after all eight set/standalone pairs.
  slots.push({ id: 'ultimate-finale', slot: 'finale' });
  // Optional segments follow the normal finish slide, outside the eight blocks.
  slots.push({ id: 'originle-tiebreaker', slot: 'tiebreaker' });
  if (new Set(slots.map(slot => slot.id)).size !== slots.length) throw new Error('Each set and standalone must have a unique ID in BLOCKS.');
  const rounds = slots.map(({ id, ...structure }) => {
    const round = window.QUIZ_ROUNDS?.[id];
    if (!round) throw new Error(`Round "${id}" has not been loaded. Add its script to index.html.`);
    if (structure.slot === 'set' && round.questions.length !== 5) throw new Error(`Set "${id}" must contain five questions.`);
    return { ...round, ...structure };
  });

  window.MIDNIGHT_QUIZ = {
    version: 1,
    contentRevision: 37,
    title: 'NYE Quiz',
    subtitle: 'One last game before the year is out.',
    rounds: rounds.map(({ questions, questionDuration, ...round }) => round),
    questions: rounds.flatMap((round) => round.questions.map((question) => ({
      duration: round.questionDuration ?? 60,
      media: { kind: 'none', src: '' },
      ...question,
      round: round.name
    })))
  };
})();
