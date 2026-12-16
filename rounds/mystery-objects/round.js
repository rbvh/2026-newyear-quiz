(() => {
  'use strict';
  const pool = window.MYSTERY_OBJECTS_POOL;
  const selected = pool.round_plan.locked_ids;
  if (selected.length !== 5 || new Set(selected).size !== 5) throw new Error('Mystery Objects needs five distinct approved objects.');
  const questions = selected.map((id, index) => {
    const item = pool.objects.find(object => object.id === id);
    if (!item || item.photo_note) throw new Error(`Mystery object ${id} needs an unambiguous photograph.`);
    const points = pool.round_plan.points.overrides?.[id] ?? pool.round_plan.points.purpose;
    return {
      id: pool.round_plan.question_ids?.[id] || `set-8-question-${index + 1}`,
      text: 'What was this object used for?',
      answer: item.use,
      answerDetail: `${points === 1 ? 'One point' : `${points} points`} for the correct use. A description is enough.${item.quiz_detail ? ` ${item.quiz_detail}` : ''}`,
      answerCredit: item.credit,
      answerSource: item.museum_url,
      ...(item.local_answer_image ? {
        answerImage: `rounds/mystery-objects/${item.local_answer_image}`,
        answerAlt: item.answer_image_alt
      } : {}),
      media: { kind: 'image', src: `rounds/mystery-objects/${item.local_image}` },
      mysteryObject: { id: item.id, name: item.name, points,
        imageSource: item.image_url, imageLicence: item.image_license, licenceURL: item.license_url,
        ...(item.answer_video ? { answerVideo: {
          src: `rounds/mystery-objects/${item.answer_video.local_src}`,
          poster: `rounds/mystery-objects/${item.answer_video.local_poster}`,
          source: item.answer_video.source, credit: item.answer_video.credit,
          description: item.answer_video.description
        } } : {}),
        ...(item.local_answer_image ? { answerImageCredit: item.answer_image_credit } : {}) }
    };
  });
  window.QUIZ_ROUNDS = window.QUIZ_ROUNDS || {};
  window.QUIZ_ROUNDS['set-8'] = {
    id: 'set-8', name: 'What on earth is it?', title: 'What on earth is it?',
    category: 'The curiosity cabinet', theme: 'mystery-objects', presentation: 'mystery-objects',
    image: 'rounds/mystery-objects/assets/cabinet.svg', placeholder: false, questionDuration: 0,
    mysteryScoring: { base: pool.round_plan.points.purpose, maximum: Math.max(...questions.map(q => q.mysteryObject.points)), total: questions.reduce((sum, q) => sum + q.mysteryObject.points, 0) },
    questions
  };

  function migrateQuiz(saved, bundled) {
    const round = bundled.rounds.find(item => item.presentation === 'mystery-objects');
    if (!round) return false;
    const oldName = 'Set 8 · To be decided';
    const previousRound = saved.rounds?.find(item => item.id === round.id);
    if (previousRound && previousRound.name !== oldName) return false;
    let changed = false;
    for (const q of saved.questions) {
      const replacement = bundled.questions.find(item => item.id === q.id && item.round === round.name);
      if (!replacement || q.round !== oldName) continue;
      const ordinal = Number(q.id.split('-').at(-1));
      const untouched = q.text === `Set 8 · Question ${ordinal}\nTo be decided` && q.answer === 'Not set yet.'
        && q.media?.kind === 'none' && !q.media.src && !q.answerImage && !q.answerSource;
      if (untouched) {
        const duration = q.duration;
        const notes = q.answerDetail;
        Object.assign(q, structuredClone(replacement), { duration });
        if (notes && notes !== 'A space for a question in this set of five.') q.answerDetail = notes;
      } else q.round = round.name;
      changed = true;
    }
    if (changed && previousRound) Object.assign(previousRound, structuredClone(round));
    return changed;
  }
  function replaceNocturnal(saved, bundled) {
    const previous = pool.objects.find(item => item.id === '188967');
    const replacement = bundled.questions.find(q => q.id === 'set-8-question-2' && q.mysteryObject?.id === 'hennepin-perm-machine-1928');
    const q = saved.questions?.find(item => item.id === replacement?.id);
    if (!q || !previous || q.mysteryObject?.id !== previous.id
      || q.text !== replacement.text || q.answer !== previous.use
      || q.media?.kind !== 'image' || q.media.src !== `rounds/mystery-objects/${previous.local_image}`
      || q.answerImage || (q.answerSource && q.answerSource !== previous.museum_url)) return false;
    const { duration, answerDetail, round } = q;
    Object.assign(q, structuredClone(replacement), { duration, answerDetail, round });
    return true;
  }
  function replaceMarrowScoop(saved, bundled) {
    const previous = pool.objects.find(item => item.id === '210295');
    const replacement = bundled.questions.find(q => q.id === 'set-8-question-1' && q.mysteryObject?.id === 'futuremuseum-clockwork-fly-catcher');
    const q = saved.questions?.find(item => item.id === replacement?.id);
    if (!q || !previous || q.mysteryObject?.id !== previous.id
      || q.text !== replacement.text || q.answer !== previous.use
      || q.media?.kind !== 'image' || q.media.src !== `rounds/mystery-objects/${previous.local_image}`
      || q.answerImage || q.mysteryObject.answerVideo || q.mysteryObject.points !== 1
      || (q.answerSource && q.answerSource !== previous.museum_url)) return false;
    const { duration, answerDetail, round } = q;
    Object.assign(q, structuredClone(replacement), { duration, round });
    if (answerDetail && answerDetail !== 'One point for the correct use. A description is enough.') q.answerDetail = answerDetail;
    const savedRound = saved.rounds?.find(item => item.id === 'set-8');
    if (savedRound) savedRound.mysteryScoring = structuredClone(bundled.rounds.find(item => item.id === 'set-8').mysteryScoring);
    return true;
  }
  window.QuizMysteryObjects = { selected, migrateQuiz, replaceNocturnal, replaceMarrowScoop };
})();
