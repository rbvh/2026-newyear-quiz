(() => {
  'use strict';
  // The host-approved set. Picker drafts never change the live quiz.
  const selected = [12, 9, 51, 52, 53];
  const pool = window.FOOD_RATINGS_POOL;
  const questions = selected.map((number, index) => {
    const pair = pool.pairs.find(candidate => candidate.number === number);
    if (!pair || pair.rating_metric !== 'scrandle-score') throw new Error(`Food pair ${number} needs comparable Scrandle scores.`);
    const [a, b] = pair.items;
    if (a.rating === b.rating) throw new Error(`Food pair ${number} needs a winner.`);
    const winner = a.rating > b.rating ? 'A' : 'B';
    return {
      id: `set-7-question-${index + 1}`,
      text: 'Which plate has the higher rating?',
      answer: `${winner} · ${pair.items[winner === 'A' ? 0 : 1].title}`,
      answerDetail: `A: ${a.club}. B: ${b.club}.`,
      answerCredit: 'Food photographs and frozen player ratings: Scrandle.',
      answerSource: pair.source,
      media: { kind: 'none', src: '' },
      foodRatings: {
        pairId: pair.id, pairNumber: number, ratingsCapturedAt: pool.collected_at_utc,
        origins: pair.origins || [{ pair_id: pair.id, side: 'A', source: pair.source }, { pair_id: pair.id, side: 'B', source: pair.source }],
        items: pair.items.map(item => ({ title: item.title, subtitle: item.subtitle,
          venue: item.club, country: item.country,
          rating: item.rating, image: `rounds/food-ratings/${item.local_image}`,
          source: item.url || pair.source, imageSource: item.images_new[0] }))
      }
    };
  });
  window.QUIZ_ROUNDS = window.QUIZ_ROUNDS || {};
  // Keep the existing seventh-slot IDs so saves and the eight-block order survive.
  window.QUIZ_ROUNDS['set-7'] = {
    id: 'set-7', name: 'Rate the Plate', title: 'Rate the Plate', category: 'Which plate did the crowd rate higher?',
    theme: 'food-ratings', presentation: 'food-ratings', image: 'rounds/food-ratings/assets/plates.svg',
    placeholder: false, questionDuration: 0, questions
  };

  function migrateQuiz(saved, bundled) {
    const round = bundled.rounds.find(item => item.presentation === 'food-ratings');
    if (!round) return false;
    const oldName = 'Set 7 · To be decided';
    const previousRound = saved.rounds?.find(item => item.id === round.id);
    if (previousRound && previousRound.name !== oldName) return false;
    let changed = false;
    for (const q of saved.questions) {
      const replacement = bundled.questions.find(item => item.id === q.id && item.round === round.name);
      if (!replacement || q.round !== oldName) continue;
      const ordinal = Number(q.id.split('-').at(-1));
      const untouched = q.text === `Set 7 · Question ${ordinal}\nTo be decided` && q.answer === 'Not set yet.'
        && q.media?.kind === 'none' && !q.media.src && !q.answerImage && !q.answerSource;
      if (untouched) {
        const duration = q.duration;
        const notes = q.answerDetail;
        Object.assign(q, structuredClone(replacement), { duration });
        if (notes && notes !== 'A space for a question in this set of five.') q.answerDetail = notes;
      } else {
        // Host-written replacements keep their content and use a plain answer layout.
        q.round = round.name;
      }
      changed = true;
    }
    if (changed && previousRound) Object.assign(previousRound, structuredClone(round));
    return changed;
  }
  window.QuizFoodRatings = { selected, migrateQuiz };
})();
