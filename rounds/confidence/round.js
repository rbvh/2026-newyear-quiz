(() => {
  'use strict';
  window.QUIZ_ROUNDS = window.QUIZ_ROUNDS || {};
  window.QUIZ_ROUNDS['standalone-6'] = {
    id: 'standalone-6', name: 'How sure are you? · Eiffel Tower', title: 'How sure are you?',
    category: 'Estimate. Choose your confidence.', theme: 'confidence', presentation: 'confidence',
    image: 'rounds/confidence/assets/range.svg', intro: false, placeholder: false, questionDuration: 0,
    questions: [{
      id: 'standalone-6-question',
      text: 'How many steps from the ground to the second floor?',
      answer: '674 steps',
      answerDetail: 'The second floor is about 115 metres above the ground. The climb is 674 steps: 327 to the first floor, then another 347. That works out to roughly 17 cm of height per step.',
      answerCredit: 'Step count: official Eiffel Tower website. Photo published by Travel Answers.',
      answerSource: 'https://www.toureiffel.paris/en/faq/spot/how-can-you-walk-eiffel-tower-foot',
      confidence: { unit: 'steps', target: 'eiffel-second-floor' },
      media: { kind: 'image', src: 'media/confidence-candidates/eiffel-tower.jpg' }
    }]
  };
  window.QUIZ_ROUNDS['standalone-7'] = {
    id: 'standalone-7', name: 'How sure are you? · Tony’s Chocolonely', title: 'How sure are you?',
    category: 'Estimate. Choose your confidence.', theme: 'confidence', presentation: 'confidence',
    image: 'rounds/confidence/assets/range.svg', intro: false, placeholder: false, questionDuration: 0,
    questions: [{
      id: 'standalone-7-question',
      text: 'How many cocoa beans go into this 180g Tony’s milk chocolate bar?',
      answer: '124 beans',
      answerDetail: 'Tony’s says its classic 180 g milk chocolate bar (32% cocoa, red wrapper) uses 124 cocoa beans. This is the count published for this specific product.',
      answerCredit: 'Tony’s Chocolonely · official product page and product photo.',
      answerSource: 'https://tonyschocolonely.com/products/milk-chocolate-32-180g/',
      confidence: { unit: 'beans', photoAlt: 'Tony’s Chocolonely · milk chocolate · 180 g · 32% cocoa' },
      media: { kind: 'image', src: 'media/confidence/tonys-milk-180g.png' }
    }]
  };
})();
