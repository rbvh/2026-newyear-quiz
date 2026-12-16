// Add or move these set IDs in BLOCKS in ../../quiz-data.js.
// Pick question IDs from the practice page's q URL parameter.
(() => {
  'use strict';
  const byId = new Map(window.KRILLION_QUESTIONS.map(question => [question.id, question]));

  window.makeKrillionRound = (id, name, questionIds) => {
    if (!/^[a-z][a-z0-9-]{0,63}$/.test(id) || typeof name !== 'string' || !name.trim() || !Array.isArray(questionIds) || questionIds.length !== 5 || new Set(questionIds).size !== 5) throw new Error('A Krillion round needs a unique ID, a name, and five distinct question IDs.');
    return {
      id, name, category: 'Krillion', title: 'Krillion', theme: 'krillion', presentation: 'krillion',
      image: 'rounds/krillion/assets/ocean.png',
      questionDuration: 60,
      questions: questionIds.map(questionId => {
        const question = byId.get(questionId);
        if (!question) throw new Error(`Unknown Krillion question: ${questionId}`);
        return {
          id: `${id}-${questionId.replace(/\//g, '-')}`,
          krillionId: questionId,
          text: question.prompt,
          answer: 'Use the Krillion answer checker to find the rarity and points.'
        };
      })
    };
  };

  window.QUIZ_ROUNDS = window.QUIZ_ROUNDS || {};
  window.QUIZ_ROUNDS['krillion-1'] = window.makeKrillionRound('krillion-1', 'Krillion · Dive 1', [
    'daily/2026-07-17/3', // Cheese
    'daily/2026-07-18/7', // Greek gods
    'daily/2026-09-29/6', // Animals longer than 3 metres
    'daily/2026-11-06/1', // Red-inside fruit and vegetables
    'daily/2026-12-06/7' // Nintendo games
  ]);
  window.QUIZ_ROUNDS['krillion-2'] = window.makeKrillionRound('krillion-2', 'Krillion · Dive 2', [
    'daily/2026-08-15/3', // Italian dishes
    'daily/2026-09-30/7', // Non-Latin writing systems
    'daily/2026-11-24/5', // Webbed feet
    'daily/2026-07-21/7', // Mythical creatures
    'daily/2026-12-06/6' // Empires and dynasties
  ]);

  function replaceSelectedQuestions(saved, bundled) {
    for (const id of ['krillion-1', 'krillion-2']) {
      const round = bundled.rounds.find(r => r.id === id);
      if (!round) continue;
      const oldRound = saved.rounds?.find(r => r.id === id);
      const previous = saved.questions.filter(q => q.krillionId && (q.id?.startsWith(id + '-') || q.round === oldRound?.name || q.round === round.name));
      const replacements = bundled.questions.filter(q => q.round === round.name).map((next, index) => {
        const existing = previous.find(q => q.id === next.id);
        if (existing) return existing;
        const replacement = { ...structuredClone(next), round: oldRound?.name || round.name };
        if (previous[index]) {
          replacement.duration = previous[index].duration;
          if (previous[index].notes !== undefined) replacement.notes = previous[index].notes;
        }
        return replacement;
      });
      let index = 0;
      const old = new Set(previous);
      saved.questions = saved.questions.flatMap(q => old.has(q) ? index < replacements.length ? [replacements[index++]] : [] : [q]);
      saved.questions.push(...replacements.slice(index));
    }
    // Any other removed-source question would have no local answer list.
    saved.questions = saved.questions.filter(q => !q.krillionId || byId.has(q.krillionId));
  }
  window.QuizKrillion = { replaceSelectedQuestions };
})();
