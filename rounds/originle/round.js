// Each guest is a welcome slide, selected scored clues, then a reveal video.
(() => {
  'use strict';
  window.makeOriginleRound = (id, name, guestId, clueNumbers, { duration = 60 } = {}) => {
    const guest = window.ORIGINLE_GUESTS?.[guestId];
    if (!/^[a-z][a-z0-9-]{0,63}$/.test(id) || typeof name !== 'string' || !name.trim()) throw new Error('An Originle round needs a unique ID and name.');
    if (!guest?.intro || !guest?.reveal) throw new Error(`Unknown or incomplete Originle guest: ${guestId}. Download this guest first.`);
    if (!Array.isArray(clueNumbers) || !clueNumbers.length || clueNumbers.length > guest.clues.length - 1 || new Set(clueNumbers).size !== clueNumbers.length || clueNumbers.some(number => !Number.isInteger(number) || number <= 1 || !guest.clues.some(clue => clue.number === number))) throw new Error('Choose distinct Originle clue numbers after the welcome.');
    if (!Number.isInteger(duration) || duration < 0 || duration > 3600) throw new Error('The timer must be 0–3600 seconds.');
    const total = clueNumbers.length;
    const common = {
      answer: guest.country,
      answerDetail: `Score 0.5 points for each of your ${total} answers that names ${guest.country}. Maximum ${total * 0.5} points.`,
      answerCredit: `Originle · ${guest.name} · Guest ${guest.edition}`,
      answerSource: guest.source,
      originleGuest: guestId, originleName: guest.name, originleTotal: total
    };
    const questions = clueNumbers.map((number, index) => {
      const clue = guest.clues.find(clue => clue.number === number);
      return {
        ...common, id: `${id}-clue-${index + 1}`, text: 'Write down a country.',
        originleRole: 'clue', originleStep: index + 1,
        originleDefaults: [...clueNumbers], originleClue: number, originleTitle: clue.title,
        originleCaptions: clue.captions || '', originlePoster: clue.poster || '',
        media: { kind: 'video', src: clue.src }
      };
    });
    questions.push({
      ...common, id: `${id}-reveal`, text: `Where is ${guest.name} from?`,
      originleRole: 'reveal', originleStep: total + 1, originleTitle: 'The reveal',
      originleCaptions: guest.reveal.captions || '', originlePoster: guest.reveal.poster || '',
      duration: 0, media: { kind: 'video', src: guest.reveal.src }
    });
    return {
      id, name, title: 'Originle', category: 'Guess the country',
      theme: 'originle', presentation: 'originle', image: 'rounds/originle/assets/passport.svg',
      guest: guest.name, clueCount: total, pointsPerGuess: 0.5,
      originleGuest: guestId, selectedClues: [...clueNumbers], questionDuration: duration, questions
    };
  };

  window.QUIZ_ROUNDS = window.QUIZ_ROUNDS || {};
  window.QUIZ_ROUNDS['originle-1'] = window.makeOriginleRound(
    'originle-1', 'Originle · Guest 1', 'leena', [2, 3, 5, 6, 8]
  );
  window.QUIZ_ROUNDS['originle-2'] = window.makeOriginleRound(
    'originle-2', 'Originle · Guest 2', 'aya', [2, 5, 6, 7, 8]
  );
  window.QUIZ_ROUNDS['originle-3'] = window.makeOriginleRound(
    'originle-3', 'Originle · Guest 3', 'jordan', [5, 3, 6, 7, 8]
  );
  window.QUIZ_ROUNDS['originle-tiebreaker'] = window.makeOriginleRound(
    'originle-tiebreaker', 'Originle · Tiebreaker', 'sofia', [2, 4, 6, 7, 8]
  );
})();
