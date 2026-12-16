(() => {
  'use strict';
  // Percentages are measured against the true answer, not the team's estimate.
  const bands = [
    { name: 'Cautious', margin: 50, points: 1 },
    { name: 'Confident', margin: 25, points: 2 },
    { name: 'Bold', margin: 10, points: 4 }
  ];
  function acceptedRange(answer, margin) {
    if (!Number.isFinite(answer) || answer <= 0 || !Number.isFinite(margin) || margin < 0 || margin >= 100) return null;
    // Bounds are inclusive. Only whole-number guesses are used on these slides.
    return { low: Math.ceil(answer * (100 - margin) / 100), high: Math.floor(answer * (100 + margin) / 100) };
  }
  function score(estimate, answer, bandName) {
    const band = bands.find(b => b.name === bandName);
    const range = band && acceptedRange(answer, band.margin);
    if (!range || !Number.isInteger(estimate) || estimate < 0) return null;
    return estimate >= range.low && estimate <= range.high ? band.points : -band.points;
  }
  function migrateQuiz(saved, bundled) {
    let changed = false;
    const replacement = bundled.questions.find(q => q.id === 'standalone-6-question');
    const previous = saved.questions.find(q => q.id === replacement?.id);
    const oldName = 'Standalone question 6';
    const untouched = previous && previous.round === oldName && previous.text === `${oldName}\nTo be decided` && previous.answer === 'Not set yet.' && previous.answerDetail === 'A space for a question with its own twist.' && previous.duration === 0 && previous.media?.kind === 'none' && !previous.media.src && !previous.answerImage && !previous.answerSource;
    if (untouched) {
      Object.assign(previous, structuredClone(replacement));
      const round = saved.rounds?.find(r => r.id === 'standalone-6');
      if (round?.name === oldName) Object.assign(round, structuredClone(bundled.rounds.find(r => r.id === round.id)));
      changed = true;
    }
    // These slots did not exist before revision 17. Add them once, even to old
    // exports without bundledOrder; future saves retain intentional deletions.
    for (const question of bundled.questions.filter(q => /^(?:set-[78]-question-\d+|standalone-[78]-question)$/.test(q.id))) {
      if (saved.questions.some(q => q.id === question.id)) continue;
      saved.questions.push(structuredClone(question));
      changed = true;
    }
    return changed;
  }
  // Revision 19 fills the second confidence slot without replacing host edits
  // or bringing back a question the host has deleted.
  function migrateTonyQuestion(saved, bundled) {
    const replacement = bundled.questions.find(q => q.id === 'standalone-7-question');
    const previous = saved.questions.find(q => q.id === replacement?.id);
    const oldName = 'How sure are you? · Question 2';
    const untouched = previous && previous.round === oldName && previous.text === 'The second confidence question\nTo be decided' && previous.answer === 'Not set yet.' && previous.answerDetail === 'A second question using the same confidence rules.' && previous.duration === 0 && previous.media?.kind === 'none' && !previous.media.src && previous.confidence?.unit === '' && !previous.answerImage && !previous.answerSource && !previous.answerCredit && !previous.answerAlt;
    if (!untouched) return false;
    Object.assign(previous, structuredClone(replacement));
    const round = saved.rounds?.find(r => r.id === 'standalone-7');
    if (round?.name === oldName) Object.assign(round, structuredClone(bundled.rounds.find(r => r.id === round.id)));
    return true;
  }
  function migrateEiffelHeight(saved, bundled) {
    const previous = saved.questions.find(q => q.id === 'standalone-6-question');
    const replacement = bundled.questions.find(q => q.id === previous?.id);
    const oldDetail = 'The public staircase reaches the second floor in 674 steps: 327 to the first floor, then another 347. Compare the nearby buildings, estimate the platform’s height, then divide by the height of a step.';
    if (!replacement || previous?.answerDetail !== oldDetail || previous.confidence?.target !== 'eiffel-second-floor') return false;
    previous.answerDetail = replacement.answerDetail;
    return true;
  }
  window.QuizConfidence = { bands, acceptedRange, score, migrateQuiz, migrateTonyQuestion, migrateEiffelHeight };
})();
