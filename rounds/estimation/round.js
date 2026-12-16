(() => {
  'use strict';
  window.QUIZ_ROUNDS = window.QUIZ_ROUNDS || {};
  const attempts = [
    {
      block: 2, name: 'Predict the finish · Sticky notes', subject: 'STICKY NOTES × A FACE',
      text: 'How many sticky notes can she stick to her face in one minute?', answer: '60 sticky notes',
      answerDetail: 'Taylor Maurer stuck 60 sticky notes to her face in one minute. Closest guess wins.',
      answerCredit: 'Guinness World Records · Taylor Maurer · Sioux City, USA',
      answerSource: 'https://www.youtube.com/watch?v=iXp2fIxIAx4',
      src: 'media/estimation/sticky-notes.mp4', poster: 'media/estimation/sticky-notes-poster.jpg',
      freezeAt: 7, endAt: 77, seconds: 60, format: 'landscape'
    },
    {
      block: 4, name: 'Predict the finish · Marshmallows', subject: 'MARSHMALLOWS × CHOPSTICKS',
      text: 'How many marshmallows can they catch with chopsticks in one minute?', answer: '43 marshmallows',
      answerDetail: 'Nobuyuki Suzuki and Masayasu Yagi caught 43 marshmallows with chopsticks in one minute. Closest guess wins.',
      answerCredit: 'Guinness World Records · Nobuyuki Suzuki & Masayasu Yagi · Tokyo, Japan',
      answerSource: 'https://www.youtube.com/watch?v=Ynv3r2BRuG4',
      src: 'media/estimation/marshmallows.mp4', poster: 'media/estimation/marshmallows-poster.jpg',
      freezeAt: 7, endAt: 74, seconds: 60, format: 'landscape'
    },
    {
      block: 8, name: 'Predict the finish · Paper planes', subject: 'PAPER × FLIGHT',
      text: 'How many seconds to fold and launch?', answer: '6.15 seconds',
      answerDetail: 'David Rush folded and launched the plane in 6.15 seconds in this November 2023 attempt. The plane had to fly at least two metres. Closest guess wins.',
      answerCredit: 'Guinness World Records · David Rush · 16 November 2023',
      answerSource: 'https://www.youtube.com/watch?v=hfLUkv4Gvq8',
      src: 'media/estimation/paper-plane.mp4', poster: 'media/estimation/paper-plane-poster.jpg',
      freezeAt: 1, endAt: 9, seconds: 0, format: 'portrait', measure: 'time',
      requirement: 'Minimum flight: 2 metres', diagram: 'rounds/estimation/assets/paper-plane-folds.svg'
    }
  ];
  for (const { block, name, text, answer, answerDetail, answerCredit, answerSource, src, ...estimation } of attempts) {
    const id = `standalone-${block}`;
    window.QUIZ_ROUNDS[id] = {
      id, name, title: 'Predict the finish', category: 'Closest guess wins',
      theme: 'estimation', presentation: 'estimation',
      image: 'rounds/estimation/assets/record.svg', intro: false, placeholder: false, questionDuration: 0,
      questions: [{ id: `${id}-question`, text, answer, answerDetail, answerCredit, answerSource,
        estimation, media: { kind: 'video', src } }]
    };
  }
})();
