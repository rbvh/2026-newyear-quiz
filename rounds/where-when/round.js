// Photo order is deliberately mixed; the modern event closes the round.
window.QUIZ_ROUNDS = window.QUIZ_ROUNDS || {};
window.QUIZ_ROUNDS['where-when'] = {
  id: 'where-when',
  name: 'Where & when?',
  title: 'Where & when?',
  category: 'A country and a year',
  theme: 'where-when',
  presentation: 'where-when',
  image: 'rounds/where-when/assets/archive.svg',
  questionDuration: 0,
  questions: [
    {
      id: 'where-when-titanic',
      text: 'What country and year? (±2 years)',
      answer: 'United Kingdom · 1912',
      answerDetail: 'Titanic departing Southampton on 10 April 1912, at the beginning of her maiden voyage. Accept UK or England.',
      answerCredit: 'Unknown photographer, via sd16/timeguessr and Wikimedia Commons.',
      answerSource: 'https://commons.wikimedia.org/wiki/File:1912_Titanic_Departure.jpg',
      media: { kind: 'image', src: 'media/where-when/01.jpg' }
    },
    {
      id: 'where-when-australia',
      text: 'What country and year? (±8 years)',
      answer: 'Australia · 1954',
      answerDetail: 'Royal decorations above an Australian shopping street. The crown and giant boomerangs point towards Australia; the cars and tram help place the era.',
      answerCredit: 'Image supplied by the quiz host; country and year labelled by sd16/timeguessr.',
      answerSource: 'https://huggingface.co/datasets/sd16/timeguessr/blob/1e3c6caeb5e7539b91ae6ec82f677e39da4586dc/Australia_1954_2059.jpg',
      media: { kind: 'image', src: 'media/where-when/02-no-hotel.jpg' }
    },
    {
      id: 'where-when-pearl-harbor',
      text: 'What country and year? (±1 year)',
      answer: 'USA · 1941',
      answerDetail: 'The attack on Pearl Harbor, Hawaii, on 7 December 1941. USS Shaw explodes behind damaged aircraft at the Ford Island seaplane base.',
      answerCredit: 'US Navy / US National Archives, photograph 80-G-19948.',
      answerSource: 'https://www.history.navy.mil/our-collections/photography/wars-and-events/world-war-ii/pearl-harbor-raid/attacks-in-the-navy-yard-area/uss-shaw-during-the-pearl-harbor-attack/80-G-19948.html',
      media: { kind: 'image', src: 'media/where-when/03.jpg' }
    },
    {
      id: 'where-when-mobilisation',
      text: 'What country and year? (±2 years)',
      answer: 'France · 1914',
      answerDetail: 'French mobilisation at the Gare de l’Est in Paris in August 1914, at the beginning of the First World War. The men are setting off with their bags.',
      answerCredit: 'Agence Rol / Bibliothèque nationale de France, via Wikimedia Commons and sd16/timeguessr.',
      answerSource: 'https://commons.wikimedia.org/wiki/File:Mobilisation_08-1914.jpg',
      media: { kind: 'image', src: 'media/where-when/04.jpg' }
    },
    {
      id: 'where-when-monument',
      text: 'What country and year? (±2 years)',
      answer: 'Russia / USSR · 1991',
      answerDetail: 'The Dzerzhinsky statue being removed in Moscow after the failed August 1991 coup. The Soviet Union still existed: accept Russia or USSR.',
      answerCredit: 'Photo via sd16/timeguessr. Event context: Radio Free Europe / Radio Liberty.',
      answerSource: 'https://www.rferl.org/a/russia-communist-party-dzerzhinsky-statue-lubyanka/27147167.html',
      media: { kind: 'image', src: 'media/where-when/05.jpg' }
    }
  ]
};

// Add the chosen tolerance to saved question text without changing its wording,
// answer, photograph, notes or timer. Stable IDs keep it attached to each photo.
window.QuizWhereWhen = {
  updateAustraliaImage(saved, bundled) {
    const question = saved.questions.find(q => q.id === 'where-when-australia');
    const replacement = bundled.questions.find(q => q.id === 'where-when-australia');
    if (!replacement || question?.media?.kind !== 'image' || question.media.src !== 'media/where-when/02.jpg') return false;
    question.media.src = replacement.media.src;
    return true;
  },
  addYearMargins(saved, bundled) {
    let changed = false;
    for (const next of bundled.questions.filter(q => q.id?.startsWith('where-when-'))) {
      const question = saved.questions.find(q => q.id === next.id);
      const suffix = next.text.match(/\(±\d+ years?\)$/)?.[0];
      if (!question || !suffix) continue;
      const text = `${question.text.replace(/\s*\(±\d+ years?\)$/, '')} ${suffix}`;
      if (text !== question.text) { question.text = text; changed = true; }
    }
    return changed;
  }
};
