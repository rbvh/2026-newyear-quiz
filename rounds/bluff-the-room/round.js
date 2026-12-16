// The five approved stories. All answer media stays sealed until the reveal.
(() => {
  'use strict';
  const asset = name => `rounds/bluff-the-room/assets/${name}`;
  const questions = [
    {
      id: 'bluff-baby',
      text: 'In 2013, a Pakistani TV show caused controversy by handing over a _____ to a couple live on air.',
      answer: 'Baby',
      answerDetail: 'The show handed over abandoned infants to couples selected by an adoption charity. The handovers happened live on television.',
      answerImage: asset('pakistan-baby/cnn-handover-still.jpg'),
      answerAlt: 'A baby being handed to a prospective adoptive parent on Pakistani television',
      answerCredit: 'Geo TV footage, via CNN',
      answerSource: 'https://www.voanews.com/a/reu-babies-given-away-live-on-air-in-pakistani-talk-show/1716308.html',
      bluff: { answerVideo: { src: asset('pakistan-baby/answer-clip.mp4'), caption: 'THE LIVE HANDOVER · 29 SECONDS', source: 'https://www.youtube.com/watch?v=jKE5Nv9CQwI' } }
    },
    {
      id: 'bluff-beard-tax',
      text: 'Under Peter the Great, noblemen could pay 100 rubles a year for permission to _____.',
      answer: 'Keep a beard',
      answerDetail: 'Peter the Great taxed beards to encourage a more Western appearance. Men who paid could carry a token as proof.',
      answerImage: asset('beard-tax/peter-cutting-beard.jpg'),
      answerAlt: 'A historic illustration of Peter the Great cutting a nobleman’s long beard',
      answerCredit: 'Historic illustration / Getty Images, via JSTOR Daily',
      answerSource: 'https://daily.jstor.org/peter-the-greats-beard-tax/',
      bluff: {}
    },
    {
      id: 'bluff-oranges',
      text: 'At the annual carnival in Ivrea, Italy, teams re-enact a medieval uprising by throwing _____ at each other.',
      answer: 'Oranges',
      answerDetail: 'The battle symbolises a medieval revolt against a tyrant. Teams on foot represent the townspeople; armoured opponents on horse-drawn carts represent the ruler’s soldiers.',
      answerImage: asset('oranges/still.jpg'),
      answerAlt: 'Teams throwing oranges at each other during the carnival in Ivrea',
      answerCredit: 'ABC News · 20 February 2023',
      answerSource: 'https://www.storicocarnevaleivrea.it/en/chi-siamo/il-carnevale/battaglia-delle-arance/',
      bluff: { answerVideo: { src: asset('oranges/battle-of-oranges.mp4'), caption: 'THE BATTLE OF THE ORANGES · 23 SECONDS', source: 'https://www.abc.net.au/news/2023-02-20/masked-revellers-pelt-oranges-from-horse-drawn/101996798' } }
    },
    {
      id: 'bluff-steininger',
      text: 'According to local legend, Hans Steininger died in 1567 after tripping over _____ while fleeing a fire.',
      answer: 'Beard',
      answerDetail: 'Yes, beard again. Steininger was from Braunau in present-day Austria. The museum there still holds his roughly two-metre beard.',
      answerImage: asset('steininger/portrait.jpg'),
      answerAlt: 'A full-length portrait of Hans Steininger with his beard reaching down past his feet',
      answerCredit: 'Wellcome Collection · public domain',
      answerSource: 'https://www.braunau.at/Stadtgeschichte_1504_-_1799_1',
      bluff: { imageSource: 'https://wellcomecollection.org/works/rt63ebmp' }
    },
    {
      id: 'bluff-llama',
      text: 'While recording a duet with Freddie Mercury, Michael Jackson kept bringing a _____ into the studio.',
      answer: 'Llama',
      answerDetail: 'Queen’s manager Jim Beach recalled Mercury complaining about Jackson’s pet llama during their collaboration. Pictured: Jackson with Louie.',
      answerImage: asset('llama/video-thumbnail.jpg'),
      answerAlt: 'Michael Jackson standing beside his white llama Louie',
      answerCredit: 'Archival interview thumbnail · Jackson with Louie',
      answerSource: 'https://rollingstoneindia.com/freddie-mercury-10-things-you-didnt-know-queen-singer-did/',
      bluff: { imageSource: 'https://www.youtube.com/watch?v=7FZHfYbcLRU' }
    }
  ];
  const round = {
    id: 'bluff-the-room', name: 'Bluff the Room', title: 'Bluff the Room',
    category: 'Stranger than fiction', theme: 'bluff-the-room', presentation: 'bluff-the-room',
    image: asset('curtain-call.svg'), questionDuration: 60,
    questions
  };
  window.QUIZ_ROUNDS = window.QUIZ_ROUNDS || {};
  window.QUIZ_ROUNDS[round.id] = round;

  // Replace only the old bundled Roses content. Keep host edits, notes, timer
  // choices, custom interludes and deletions when upgrading an existing browser.
  function migrateQuiz(saved, bundled) {
    const legacy = window.QUIZ_ROUNDS['metal-roses'];
    const replacement = bundled.rounds.find(item => item.id === round.id);
    if (!legacy || !replacement) return false;
    const legacyReplacementIds = ['bluff-baby', 'bluff-beard-tax', 'bluff-steininger', 'bluff-oranges', 'bluff-llama'];
    const replacements = new Map(legacy.questions.map((q, index) => [q.id, bundled.questions.find(item => item.id === legacyReplacementIds[index])]));
    let changed = false;
    if (saved.bundledOrder?.some(id => replacements.has(id))) {
      saved.bundledOrder = saved.bundledOrder.map(id => replacements.get(id)?.id || id);
      changed = true;
    }
    const oldRound = saved.rounds?.find(item => item.id === legacy.id);
    const oldName = oldRound?.name || legacy.name;
    for (const q of saved.questions) {
      const next = replacements.get(q.id);
      if (!next) continue;
      const original = legacy.questions.find(item => item.id === q.id);
      const untouched = q.round === oldName && q.text === original.text && q.answer === original.answer
        && q.answerImage === original.answerImage && (!q.answerSource || q.answerSource === original.answerSource)
        && q.media?.kind === 'none' && !q.media.src;
      if (untouched) {
        const { duration, answerDetail } = q;
        Object.assign(q, structuredClone(next), { duration });
        if (answerDetail && answerDetail !== original.answerDetail) q.answerDetail = answerDetail;
      } else {
        q.id = next.id;
        if (q.round === oldName) q.round = replacement.name;
      }
      changed = true;
    }
    if (oldRound) {
      Object.assign(oldRound, structuredClone(replacement));
      changed = true;
    }
    return changed;
  }
  function updateSteiningerPrompt(saved, bundled) {
    const question = saved.questions.find(q => q.id === 'bluff-steininger');
    const original = 'According to local legend, Hans Steininger died in 1567 after tripping over his _____ while fleeing a fire.';
    if (!question || question.text !== original) return false;
    question.text = bundled.questions.find(q => q.id === question.id).text;
    return true;
  }
  function updateIvreaContext(saved, bundled) {
    const question = saved.questions.find(q => q.id === 'bluff-oranges');
    const original = 'At the annual carnival in Ivrea, Italy, rival teams battle by throwing _____ at each other.';
    if (!question || question.text !== original) return false;
    const next = bundled.questions.find(q => q.id === question.id);
    question.text = next.text;
    if (question.answerDetail === 'The Battle of the Oranges pits teams on foot against armoured opponents riding in horse-drawn carts.') question.answerDetail = next.answerDetail;
    if (question.answerSource === 'https://www.abc.net.au/news/2023-02-20/masked-revellers-pelt-oranges-from-horse-drawn/101996798') question.answerSource = next.answerSource;
    return true;
  }
  function updateMercuryPrompt(saved, bundled) {
    const question = saved.questions.find(q => q.id === 'bluff-llama');
    const original = 'According to Queen manager Jim Beach, Freddie Mercury complained that Michael Jackson kept bringing a _____ into the recording studio.';
    if (!question || question.text !== original) return false;
    const next = bundled.questions.find(q => q.id === question.id);
    question.text = next.text;
    if (question.answerDetail === 'Beach recalled Mercury calling him to complain about the unusual studio guest. Pictured: Jackson with his pet llama, Louie.') question.answerDetail = next.answerDetail;
    return true;
  }
  function updateBeardTaxPrompt(saved, bundled) {
    const question = saved.questions.find(q => q.id === 'bluff-beard-tax');
    const original = 'Under Peter the Great, noblemen could pay 100 rubles a year for permission to keep a _____.';
    if (!question || question.text !== original) return false;
    const next = bundled.questions.find(q => q.id === question.id);
    question.text = next.text;
    if (question.answer === 'Beard') question.answer = next.answer;
    return true;
  }
  window.QuizBluff = { migrateQuiz, updateSteiningerPrompt, updateIvreaContext, updateMercuryPrompt, updateBeardTaxPrompt };
})();
