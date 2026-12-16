// Shared by the host preview and main deck. Choices are local to this browser.
(() => {
  'use strict';
  // Start with the host's confirmed selections, rather than older picker drafts.
  const key = 'midnight-quiz-originle-clues-v2';
  function valid(guestId, numbers) {
    const guest = window.ORIGINLE_GUESTS?.[guestId];
    return !!guest && Array.isArray(numbers) && numbers.length === 5
      && new Set(numbers).size === 5
      && numbers.every(number => Number.isInteger(number)
        && number > 1
        && guest.clues.some(clue => clue.number === number));
  }
  function stored() {
    try { return JSON.parse(localStorage.getItem(key)) || {}; }
    catch { return {}; }
  }
  function read(guestId, fallback) {
    const choice = stored()[guestId];
    return fallback.length === 5 && valid(guestId, choice) ? [...choice] : [...fallback];
  }
  function write(guestId, numbers) {
    if (!valid(guestId, numbers)) throw new Error('Choose exactly five different clues.');
    const selections = stored();
    localStorage.setItem(key, JSON.stringify({ ...selections, [guestId]: [...numbers] }));
  }
  function resolve(question) {
    const guest = window.ORIGINLE_GUESTS?.[question.originleGuest];
    if (question.originleRole === 'reveal' && guest?.reveal) return { ...question,
      originleCaptions: guest.reveal.captions || '', originlePoster: guest.reveal.poster || '',
      media: { kind: 'video', src: guest.reveal.src } };
    // Saved quiz questions can predate the confirmed lists in round.js.
    const source = Object.values(window.QUIZ_ROUNDS || {}).find(round =>
      round.originleGuest === question.originleGuest && round.questions.some(q => q.id === question.id));
    const defaults = source?.selectedClues || question.originleDefaults;
    if (!guest || !defaults) return question;
    const numbers = read(guest.id, defaults);
    const clue = guest.clues.find(clue => clue.number === numbers[question.originleStep - 1]);
    if (!clue) return question;
    return { ...question, originleClue: clue.number, originleTitle: clue.title,
      originleCaptions: clue.captions || '', originlePoster: clue.poster || '',
      media: { kind: 'video', src: clue.src } };
  }
  // Upgrade the previous five-slide guests once, keeping the six-block order
  // and all questions from other modules intact. The app backs up the old save.
  function migrateQuiz(quiz, bundled) {
    let changed = false;
    bundled.rounds.filter(round => round.presentation === 'originle').forEach(source => {
      const round = quiz.rounds?.find(round => round.id === source.id);
      if (!round) return;
      const old = quiz.questions.filter(q => q.round === round.name && q.originleGuest && !q.originleRole);
      if (!old.length) return;
      const sourceQuestions = bundled.questions.filter(q => q.round === source.name);
      const replacements = sourceQuestions.map(q => {
        const next = structuredClone(q);
        next.round = round.name;
        const sameClue = old.find(previous => previous.originleGuest === q.originleGuest && previous.originleClue === q.originleClue);
        if (q.originleRole === 'clue' && sameClue) {
          next.text = sameClue.text;
          next.duration = sameClue.duration;
        }
        return next;
      });
      const oldSet = new Set(old);
      quiz.questions = quiz.questions.flatMap(q => q === old[0] ? replacements : oldSet.has(q) ? [] : [q]);
      for (const field of ['guest', 'clueCount', 'originleGuest', 'selectedClues', 'image', 'presentation', 'theme', 'title', 'category', 'pointsPerGuess']) {
        round[field] = structuredClone(source[field]);
      }
      changed = true;
    });
    return changed;
  }
  window.OriginleSelection = { valid, read, write, resolve, migrateQuiz };
})();
