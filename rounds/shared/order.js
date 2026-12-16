// Apply changes to the source running order without replacing browser edits.
(() => {
  'use strict';

  window.syncQuizRoundOrder = (saved, bundled) => {
    const desiredOrder = bundled.questions.map((question) => question.id);
    const structureFields = ['slot', 'blockNumber', 'intro', 'placeholder'];
    const structureChanged = bundled.rounds.some(round => {
      const existing = saved.rounds?.find(item => item.id === round.id);
      return existing
        ? structureFields.some(field => existing[field] !== round[field])
        : saved.questions.some(question => question.round === round.name);
    });
    if (JSON.stringify(saved.bundledOrder) === JSON.stringify(desiredOrder) && !structureChanged) return false;

    // Older saves have no snapshot. Their missing questions may be intentional
    // deletions, so do not restore them when first adopting source ordering.
    const previousOrder = new Set(saved.bundledOrder || desiredOrder);
    const present = new Set(saved.questions.map((question) => question.id));
    bundled.questions.forEach((question) => {
      if (!previousOrder.has(question.id) && !present.has(question.id)) {
        saved.questions.push(structuredClone(question));
        present.add(question.id);
      }
    });

    // Reuse the saved objects, retaining edits and the positions of custom
    // questions interspersed between the bundled questions.
    const desiredIds = new Set(desiredOrder);
    const byId = new Map(saved.questions.map((question) => [question.id, question]));
    const ordered = desiredOrder.filter((id) => byId.has(id)).map((id) => byId.get(id));
    let questionIndex = 0;
    saved.questions = saved.questions.map((question) => desiredIds.has(question.id) ? ordered[questionIndex++] : question);

    saved.rounds = saved.rounds || [];
    bundled.rounds.forEach((round) => {
      const existing = saved.rounds.find((item) => item.id === round.id);
      if (existing) {
        existing.presentation = existing.presentation || round.presentation;
        // The source controls the block framework; saved question content,
        // media, timers and other round settings remain the host's edits.
        structureFields.forEach(field => {
          if (round[field] !== undefined) existing[field] = round[field];
          else delete existing[field];
        });
      }
      else if (saved.questions.some((question) => question.round === round.name)) saved.rounds.push(structuredClone(round));
    });
    const roundIds = new Set(bundled.rounds.map((round) => round.id));
    const roundsById = new Map(saved.rounds.map((round) => [round.id, round]));
    const orderedRounds = bundled.rounds.filter((round) => roundsById.has(round.id)).map((round) => roundsById.get(round.id));
    let roundIndex = 0;
    saved.rounds = saved.rounds.map((round) => roundIds.has(round.id) ? orderedRounds[roundIndex++] : round);
    saved.bundledOrder = desiredOrder;
    return true;
  };
})();
