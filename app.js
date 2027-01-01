(() => {
  'use strict';

  const STORAGE_KEY = 'midnight-quiz-v1';
  const DEFAULT_QUIZ = window.MIDNIGHT_QUIZ;
  const MEDIA_KINDS = ['none', 'bells', 'audio', 'video', 'image', 'youtube'];
  const $ = (id) => document.getElementById(id);
  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let quiz = structuredClone(DEFAULT_QUIZ);
  let slide = 0;
  let revealed = false;
  let muted = false;
  let countdown = null;
  let timerMusic;
  const clockRecordings = window.clockRecordingStore();
  let audioContext;
  let demoTimeout = null;
  let demoOscillators = [];
  let editIndex = 0;
  let toastTimeout;
  let storageAvailable = true;
  let deck = [];
  let presentationCleanup = null;
  let teamSetup = null;
  let teamReturnSlide = null;
  const scoreboard = window.QuizScoreboard.mount({ header: document.querySelector('.topbar'), announce: message => toast(message), onManage() {
    if (deck[slide]?.kind === 'teams') return;
    teamReturnSlide = slide;
    goTo(buildDeck().findIndex(item => item.kind === 'teams'));
  } });

  function buildDeck() {
    return window.QuizStructure.buildDeck(quiz);
  }

  function currentQuestion() {
    const current = deck[slide];
    return current?.kind === 'question' ? quiz.questions[current.questionIndex] : null;
  }

  function presentationFor(round) {
    if (!round) return null;
    const presentations = window.QUIZ_PRESENTATIONS || {};
    return presentations[round.presentation] || Object.values(presentations).find((presentation) => presentation.matches?.(round));
  }

  function validateQuiz(value) {
    if (!value || typeof value !== 'object' || value.version !== 1 || typeof value.title !== 'string' || !value.title.trim() || value.title.length > 90 || typeof value.subtitle !== 'string' || value.subtitle.length > 180 || !Array.isArray(value.questions) || !value.questions.length || value.questions.length > 250) throw new Error('Choose a quiz exported from this app (1–250 questions).');
    value.questions.forEach((q, i) => {
      if (!q || typeof q.round !== 'string' || !q.round.trim() || q.round.length > 80 || typeof q.text !== 'string' || !q.text.trim() || q.text.length > 500 || typeof q.answer !== 'string' || !q.answer.trim() || q.answer.length > 500 || !Number.isInteger(q.duration) || q.duration < 0 || q.duration > 3600 || !q.media || !MEDIA_KINDS.includes(q.media.kind) || typeof q.media.src !== 'string' || q.media.src.length > 2000) throw new Error(`Question ${i + 1} has missing or invalid fields.`);
      if (!['none', 'bells'].includes(q.media.kind) && !safeMediaSource(q.media.src, q.media.kind)) throw new Error(`Question ${i + 1} needs a valid media file path or URL.`);
      for (const [field, limit] of Object.entries({ answerDetail: 500, answerImage: 2000, answerAlt: 500, answerCredit: 300, answerSource: 2000 })) {
        if (q[field] !== undefined && (typeof q[field] !== 'string' || q[field].length > limit)) throw new Error(`Question ${i + 1} has an invalid ${field} field.`);
      }
      if (q.answerImage && !safeMediaSource(q.answerImage, 'image')) throw new Error(`Question ${i + 1} needs a valid reveal photo path.`);
      if (q.answerSource && !/^https?:\/\//i.test(q.answerSource)) throw new Error(`Question ${i + 1} needs an HTTP or HTTPS source URL.`);
      if (q.krillionId !== undefined) {
        const retained = window.KRILLION_QUESTIONS?.some(question => question.id === q.krillionId);
        const oldSet = (typeof q.id === 'string' && /^krillion-[12]-/.test(q.id)) || (Array.isArray(value.rounds) && value.rounds.some(r => ['krillion-1', 'krillion-2'].includes(r.id) && r.name === q.round));
        const upgrading = (value.contentRevision || 0) < 32 && oldSet && typeof q.krillionId === 'string' && /^(daily\/\d{4}-\d{2}-\d{2}|(?:geography|movies|sports|unlimited)\/\d+)\/[1-7]$/.test(q.krillionId);
        if (typeof q.krillionId !== 'string' || (!retained && !upgrading)) throw new Error(`Question ${i + 1} has an unknown Krillion question ID.`);
      }
      if (q.estimation !== undefined) {
        const clip = q.estimation;
        if (!clip || q.media.kind !== 'video' || !['portrait', 'landscape'].includes(clip.format) || typeof clip.subject !== 'string' || clip.subject.length > 100 || typeof clip.poster !== 'string' || !safeMediaSource(clip.poster, 'image') || ![clip.freezeAt, clip.endAt, clip.seconds].every(Number.isFinite) || !(clip.freezeAt > 0 && clip.endAt > clip.freezeAt && clip.endAt <= 3600 && (clip.seconds > 0 || (clip.seconds === 0 && clip.measure === 'time')) && clip.seconds <= 3600)) throw new Error(`Question ${i + 1} has invalid record-attempt settings.`);
        if (clip.measure !== undefined && clip.measure !== 'time') throw new Error(`Question ${i + 1} has an invalid record measure.`);
        if (clip.requirement !== undefined && (typeof clip.requirement !== 'string' || clip.requirement.length > 200)) throw new Error(`Question ${i + 1} has an invalid flight requirement.`);
        if (clip.diagram !== undefined && (typeof clip.diagram !== 'string' || !safeMediaSource(clip.diagram, 'image'))) throw new Error(`Question ${i + 1} has an invalid folding diagram.`);
      }
      if (q.finale !== undefined) {
        const c = q.finale;
        if (!c || !['sticky-notes', 'marshmallows', 'paper-plane'].includes(c.id) || !['count', 'time'].includes(c.mode) || !['title', 'subject', 'unit', 'people', 'props', 'poster'].every(key => typeof c[key] === 'string' && c[key].length <= 500) || !Array.isArray(c.rules) || c.rules.length < 1 || c.rules.length > 8 || c.rules.some(rule => typeof rule !== 'string' || rule.length > 500) || !Number.isInteger(c.seconds) || c.seconds < 0 || c.seconds > 3600 || (c.mode === 'count' && !c.seconds) || !Number.isFinite(c.defaultBid) || c.defaultBid <= 0 || c.defaultBid > (c.mode === 'time' ? 120 : 500) || !safeMediaSource(c.poster, 'image') || (c.diagram !== undefined && (typeof c.diagram !== 'string' || !safeMediaSource(c.diagram, 'image')))) throw new Error(`Question ${i + 1} has invalid live-challenge settings.`);
      }
      if (q.confidence !== undefined && (!q.confidence || typeof q.confidence.unit !== 'string' || q.confidence.unit.length > 40 || (q.confidence.target !== undefined && q.confidence.target !== 'eiffel-second-floor'))) throw new Error(`Question ${i + 1} has invalid confidence settings.`);
      if (q.confidence?.photoAlt !== undefined && (typeof q.confidence.photoAlt !== 'string' || q.confidence.photoAlt.length > 300)) throw new Error(`Question ${i + 1} has an invalid confidence photo description.`);
      if (q.foodRatings !== undefined) {
        const items = q.foodRatings?.items;
        if (!Array.isArray(items) || items.length !== 2 || items.some(item => !item || typeof item.title !== 'string' || item.title.length > 160 || typeof item.subtitle !== 'string' || item.subtitle.length > 300 || !Number.isFinite(item.rating) || item.rating < 0 || item.rating > 100 || typeof item.image !== 'string' || item.image.length > 2000 || !safeMediaSource(item.image, 'image')) || items[0].rating === items[1].rating) throw new Error(`Question ${i + 1} has invalid food comparison settings.`);
      }
      if (q.bluff !== undefined) {
        const item = q.bluff;
        if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error(`Question ${i + 1} has invalid bluff settings.`);
        if (item.imageSource !== undefined && (typeof item.imageSource !== 'string' || item.imageSource.length > 2000 || !/^https?:\/\//i.test(item.imageSource))) throw new Error(`Question ${i + 1} has an invalid bluff image source.`);
        const clip = item.answerVideo;
        if (clip !== undefined && (!clip || typeof clip.src !== 'string' || clip.src.length > 2000 || !safeMediaSource(clip.src, 'video') || typeof clip.caption !== 'string' || clip.caption.length > 120 || typeof clip.source !== 'string' || clip.source.length > 2000 || !/^https?:\/\//i.test(clip.source))) throw new Error(`Question ${i + 1} has invalid bluff reveal video settings.`);
      }
      if (q.mysteryObject !== undefined) {
        const item = q.mysteryObject;
        if (!item || q.media.kind !== 'image' || typeof item.id !== 'string' || item.id.length > 100 || typeof item.name !== 'string' || item.name.length > 160 || ![1, 3].includes(item.points) || typeof item.licenceURL !== 'string' || item.licenceURL.length > 2000) throw new Error(`Question ${i + 1} has invalid mystery object settings.`);
        const clip = item.answerVideo;
        if (clip !== undefined && (!clip || typeof clip.src !== 'string' || clip.src.length > 2000 || !safeMediaSource(clip.src, 'video') || typeof clip.poster !== 'string' || clip.poster.length > 2000 || !safeMediaSource(clip.poster, 'image') || typeof clip.source !== 'string' || clip.source.length > 2000 || !/^https?:\/\//i.test(clip.source) || typeof clip.credit !== 'string' || clip.credit.length > 500 || typeof clip.description !== 'string' || clip.description.length > 500)) throw new Error(`Question ${i + 1} has invalid mystery object video settings.`);
      }
    });
    if (value.rounds !== undefined) {
      if (!Array.isArray(value.rounds) || value.rounds.length > 100) throw new Error('Invalid round settings.');
      value.rounds.forEach((round) => {
        if (!round || !['id', 'name', 'category', 'title', 'image'].every((field) => typeof round[field] === 'string' && round[field].length <= 2000) || typeof round.theme !== 'string' || !/^[a-z][a-z0-9-]{0,63}$/.test(round.theme) || !safeMediaSource(round.image, 'image')) throw new Error('Invalid round settings.');
        if (round.presentation !== undefined && (typeof round.presentation !== 'string' || !/^[a-z][a-z0-9-]{0,63}$/.test(round.presentation))) throw new Error('Invalid round presentation.');
        if (round.slot !== undefined && !['set', 'standalone', 'finale', 'tiebreaker'].includes(round.slot)) throw new Error('Invalid round slot.');
        if (round.blockNumber !== undefined && (!Number.isInteger(round.blockNumber) || round.blockNumber < 1 || round.blockNumber > 100)) throw new Error('Invalid block number.');
        for (const field of ['intro', 'placeholder']) if (round[field] !== undefined && typeof round[field] !== 'boolean') throw new Error(`Invalid round ${field} setting.`);
      });
    }
    return value;
  }

  function safeMediaSource(src, kind) {
    if (!src || !src.trim()) return null;
    if (kind === 'youtube') {
      try {
        const url = new URL(src);
        if (url.protocol !== 'https:' || !['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtube-nocookie.com'].includes(url.hostname)) return null;
        const id = url.hostname === 'youtu.be' ? url.pathname.slice(1) : url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|shorts)\/([^/?]+)/)?.[1];
        return /^[a-zA-Z0-9_-]{11}$/.test(id || '') ? `https://www.youtube-nocookie.com/embed/${id}?rel=0` : null;
      } catch { return null; }
    }
    try {
      const url = new URL(src, location.href);
      return ['https:', 'http:', 'file:'].includes(url.protocol) ? url.href : null;
    } catch { return null; }
  }

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      quiz = validateQuiz(JSON.parse(saved));
      const previousRevision = quiz.contentRevision || 0;
      if (previousRevision < 2) {
        localStorage.setItem('midnight-quiz-before-rounds-v1', saved);
        const starterQuestions = [
          { round: 'The warm-up', text: 'Which planet is known as the Red Planet?', answer: 'Mars', duration: 30, media: { kind: 'none', src: '' } },
          { round: 'Sound check', text: 'How many chimes can you hear?', answer: 'Five chimes.', duration: 30, media: { kind: 'bells', src: '' } }
        ];
        const starter = quiz.questions.length === 2 && quiz.questions.every((question, index) => JSON.stringify(question) === JSON.stringify(starterQuestions[index]));
        if (starter) quiz.questions = structuredClone(DEFAULT_QUIZ.questions);
        else DEFAULT_QUIZ.questions.forEach((question) => {
          if (!quiz.questions.some((existing) => existing.id === question.id || (existing.text === question.text && existing.round === question.round))) quiz.questions.push(structuredClone(question));
        });
        quiz.rounds = [...(quiz.rounds || []), ...structuredClone(DEFAULT_QUIZ.rounds).filter((round) => !quiz.rounds?.some((existing) => existing.name === round.name))];
      }
      // Add the newly bundled Krillion rounds once, including saves made before
      // bundledOrder existed. Preserve saved question edits and later deletions.
      if (previousRevision < 4) {
        if (!localStorage.getItem('midnight-quiz-before-krillion-v4')) localStorage.setItem('midnight-quiz-before-krillion-v4', saved);
        DEFAULT_QUIZ.questions.filter((question) => question.krillionId).forEach((question) => {
          if (!quiz.questions.some((existing) => existing.id === question.id)) quiz.questions.push(structuredClone(question));
        });
      }
      if (previousRevision < 5) {
        if (!localStorage.getItem('midnight-quiz-before-timer-v5')) localStorage.setItem('midnight-quiz-before-timer-v5', saved);
        const bundledById = new Map(DEFAULT_QUIZ.questions.map(question => [question.id, question]));
        quiz.questions.forEach(question => {
          const bundled = bundledById.get(question.id);
          const previousDefault = question.krillionId ? 0 : 20;
          if (bundled && question.duration === previousDefault) question.duration = bundled.duration;
        });
      }
      if (previousRevision < 7) {
        const previousSatellitePrompts = {
          'satellite-01': 'Which festival is shown here?',
          'satellite-02': 'Which event caused this queue of ships?',
          'satellite-04': 'What is happening here, and in which country?',
          'satellite-05': 'What global event explains all these parked aircraft?'
        };
        quiz.questions.forEach(question => {
          if (previousSatellitePrompts[question.id] === question.text) question.text = 'What event is this?';
        });
      }
      if (previousRevision < 8) {
        const hajj = DEFAULT_QUIZ.questions.find(question => question.id === 'satellite-03');
        quiz.questions.forEach(question => {
          if (!hajj || question.id !== hajj.id || question.answer !== 'Mecca (Makkah)' || question.media.src !== 'media/satellite/03.jpg') return;
          if (question.text === 'Which holy city is shown here?') question.text = hajj.text;
          for (const field of ['answer', 'answerDetail', 'answerCredit', 'answerSource', 'media']) question[field] = structuredClone(hajj[field]);
        });
      }
      if (previousRevision < 9) {
        const beirut = DEFAULT_QUIZ.questions.find(question => question.id === 'satellite-04');
        quiz.questions.forEach(question => {
          if (!beirut || question.id !== beirut.id || question.answer !== 'Forest fires in France' || question.media.src !== 'media/satellite/04.png') return;
          for (const field of ['answer', 'answerDetail', 'answerCredit', 'answerSource', 'media']) question[field] = structuredClone(beirut[field]);
        });
      }
      // Include this newly introduced round even in older exports without an
      // order snapshot. The revision guard preserves later edits and deletions.
      if (previousRevision < 11) {
        const photoRound = DEFAULT_QUIZ.rounds.find(round => round.id === 'where-when');
        DEFAULT_QUIZ.questions.filter(question => question.round === photoRound?.name).forEach(question => {
          if (!quiz.questions.some(existing => existing.id === question.id)) quiz.questions.push(structuredClone(question));
        });
      }
      if (previousRevision < 12) {
        if (!localStorage.getItem('midnight-quiz-before-blocks-v12')) localStorage.setItem('midnight-quiz-before-blocks-v12', saved);
        const placeholders = new Set(DEFAULT_QUIZ.rounds.filter(round => round.slot === 'standalone' && !round.originleGuest).map(round => round.name));
        DEFAULT_QUIZ.questions.filter(question => placeholders.has(question.round)).forEach(question => {
          if (!quiz.questions.some(existing => existing.id === question.id)) quiz.questions.push(structuredClone(question));
        });
      }
      if (previousRevision < 13) {
        if (!localStorage.getItem('midnight-quiz-before-originle-v13')) localStorage.setItem('midnight-quiz-before-originle-v13', saved);
        window.OriginleSelection?.migrateQuiz(quiz, DEFAULT_QUIZ);
      }
      if (previousRevision < 14) {
        const optionalNames = new Set(DEFAULT_QUIZ.rounds.filter(round => round.slot === 'tiebreaker').map(round => round.name));
        DEFAULT_QUIZ.questions.filter(q => optionalNames.has(q.round)).forEach(q => {
          if (!quiz.questions.some(existing => existing.id === q.id)) quiz.questions.push(structuredClone(q));
        });
      }
      if (previousRevision < 15) {
        if (!localStorage.getItem('midnight-quiz-before-estimation-v15')) localStorage.setItem('midnight-quiz-before-estimation-v15', saved);
      }
      if (previousRevision < 16) window.QuizEstimation?.migrateQuiz(quiz, DEFAULT_QUIZ);
      if (previousRevision < 17) {
        if (!localStorage.getItem('midnight-quiz-before-confidence-v17')) localStorage.setItem('midnight-quiz-before-confidence-v17', saved);
        window.QuizConfidence?.migrateQuiz(quiz, DEFAULT_QUIZ);
      }
      if (previousRevision < 18) {
        if (!localStorage.getItem('midnight-quiz-before-food-v18')) localStorage.setItem('midnight-quiz-before-food-v18', saved);
        window.QuizFoodRatings?.migrateQuiz(quiz, DEFAULT_QUIZ);
      }
      if (previousRevision < 19) {
        if (!localStorage.getItem('midnight-quiz-before-tonys-v19')) localStorage.setItem('midnight-quiz-before-tonys-v19', saved);
        window.QuizConfidence?.migrateTonyQuestion(quiz, DEFAULT_QUIZ);
      }
      if (previousRevision < 20) window.QuizConfidence?.migrateEiffelHeight(quiz, DEFAULT_QUIZ);
      if (previousRevision < 21) {
        if (!localStorage.getItem('midnight-quiz-before-mystery-v21')) localStorage.setItem('midnight-quiz-before-mystery-v21', saved);
        window.QuizMysteryObjects?.migrateQuiz(quiz, DEFAULT_QUIZ);
      }
      if (previousRevision < 22) {
        if (!localStorage.getItem('midnight-quiz-before-perm-v22')) localStorage.setItem('midnight-quiz-before-perm-v22', saved);
        window.QuizMysteryObjects?.replaceNocturnal(quiz, DEFAULT_QUIZ);
      }
      if (previousRevision < 23) {
        if (!localStorage.getItem('midnight-quiz-before-flycatcher-v23')) localStorage.setItem('midnight-quiz-before-flycatcher-v23', saved);
        window.QuizMysteryObjects?.replaceMarrowScoop(quiz, DEFAULT_QUIZ);
      }
      if (previousRevision < 25) {
        if (!localStorage.getItem('midnight-quiz-before-live-records-v25')) localStorage.setItem('midnight-quiz-before-live-records-v25', saved);
        window.QuizEstimation?.replaceRecordAttempts(quiz, DEFAULT_QUIZ);
      }
      if (previousRevision < 26) {
        if (!localStorage.getItem('midnight-quiz-before-ultimate-v26')) localStorage.setItem('midnight-quiz-before-ultimate-v26', saved);
        window.QuizEstimation?.replaceFinalePlaceholder(quiz, DEFAULT_QUIZ);
        window.QuizFinale?.migrateQuiz(quiz, DEFAULT_QUIZ);
      }
      if (previousRevision < 27) {
        if (!localStorage.getItem('midnight-quiz-before-bluff-v27')) localStorage.setItem('midnight-quiz-before-bluff-v27', saved);
        window.QuizBluff?.migrateQuiz(quiz, DEFAULT_QUIZ);
      }
      if (previousRevision < 28) {
        if (!localStorage.getItem('midnight-quiz-before-coaster-photos-v28')) localStorage.setItem('midnight-quiz-before-coaster-photos-v28', saved);
        window.QuizMetalCoasters?.migrateArtwork(quiz, DEFAULT_QUIZ);
      }
      if (previousRevision < 29) window.QuizBluff?.updateSteiningerPrompt(quiz, DEFAULT_QUIZ);
      if (previousRevision < 30) window.QuizBluff?.updateIvreaContext(quiz, DEFAULT_QUIZ);
      if (previousRevision < 31) window.QuizBluff?.updateMercuryPrompt(quiz, DEFAULT_QUIZ);
      if (previousRevision < 32) {
        if (!localStorage.getItem('midnight-quiz-before-krillion-selection-v32')) localStorage.setItem('midnight-quiz-before-krillion-selection-v32', saved);
        window.QuizKrillion?.replaceSelectedQuestions(quiz, DEFAULT_QUIZ);
      }
      if (previousRevision < 33) window.QuizBluff?.updateBeardTaxPrompt(quiz, DEFAULT_QUIZ);
      if (previousRevision < 34) window.QuizWhereWhen?.addYearMargins(quiz, DEFAULT_QUIZ);
      if (previousRevision < 35) window.QuizFinale?.migrateStills(quiz, DEFAULT_QUIZ);
      if (previousRevision < 36) window.QuizWhereWhen?.updateAustraliaImage(quiz, DEFAULT_QUIZ);
      if (previousRevision < 37 && quiz.title === 'The Midnight Quiz') quiz.title = DEFAULT_QUIZ.title;
      const orderChanged = window.syncQuizRoundOrder(quiz, DEFAULT_QUIZ);
      quiz.contentRevision = DEFAULT_QUIZ.contentRevision;
      if (orderChanged || previousRevision < DEFAULT_QUIZ.contentRevision) {
        if (!localStorage.getItem('midnight-quiz-before-order-v3')) localStorage.setItem('midnight-quiz-before-order-v3', saved);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(quiz));
      }
    }
  } catch { /* Use the bundled quiz when storage is unavailable or invalid. */ }

  function persist() {
    quiz.bundledOrder = DEFAULT_QUIZ.questions.map((question) => question.id);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(quiz)); storageAvailable = true; }
    catch { storageAvailable = false; }
    document.querySelector('.editor-tools > span').textContent = storageAvailable ? 'Saved in this browser' : 'Browser storage unavailable — export to keep changes';
    return storageAvailable;
  }

  function toast(message) {
    $('toast').textContent = message;
    $('toast').classList.add('visible');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => $('toast').classList.remove('visible'), 4000);
  }

  function getAudioContext() {
    if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
    return audioContext;
  }

  function tone(context, frequency, start, duration, volume = 0.18) {
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = 'sine';
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(context.destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    return osc;
  }

  async function effect(kind) {
    if (muted) return;
    try {
      const context = getAudioContext();
      await context.resume();
      const now = context.currentTime;
      if (kind === 'answer') [523.25, 659.25, 783.99].forEach((f, i) => tone(context, f, now + i * 0.08, 0.45, 0.09));
      else if (kind === 'record-start') tone(context, 880, now, .18, .12);
      else if (kind === 'record-end') tone(context, 220, now, .7, .14);
      else [440, 440, 330].forEach((f, i) => tone(context, f, now + i * 0.22, 0.2, 0.1));
    } catch { toast('Sound is unavailable in this browser.'); }
  }

  function stopDemo() {
    clearTimeout(demoTimeout);
    demoTimeout = null;
    demoOscillators.forEach((osc) => { try { osc.stop(); } catch { /* Already stopped. */ } });
    demoOscillators = [];
    $('play-demo')?.setAttribute('aria-pressed', 'false');
    if ($('play-demo')) $('play-demo').textContent = '▶ Play sound';
    document.querySelector('.waveform')?.classList.remove('playing');
  }

  async function playDemo() {
    if (demoTimeout) { stopDemo(); return; }
    try {
      const context = getAudioContext();
      await context.resume();
      if (!document.querySelector('.waveform')) return;
      const now = context.currentTime + 0.05;
      for (let i = 0; i < 5; i++) {
        demoOscillators.push(tone(context, 659.25, now + i * 0.7, 0.65, 0.2));
        demoOscillators.push(tone(context, 1318.5, now + i * 0.7, 0.28, 0.04));
      }
      $('play-demo').setAttribute('aria-pressed', 'true');
      $('play-demo').textContent = '■ Stop sound';
      document.querySelector('.waveform').classList.add('playing');
      demoTimeout = setTimeout(stopDemo, 3700);
    } catch { toast('Sound is unavailable in this browser.'); }
  }

  function stopTimerEffects() { timerMusic?.detach(); }

  async function unlockTimerAudio() {
    if (muted) return;
    try {
      await getAudioContext().resume();
      await timerMusic.load();
    } catch { toast('Clock music is unavailable. The visual timer will still work.'); }
  }

  function pauseTimer() { countdown?.pause(); }
  function toggleTimer() { countdown?.toggle(); }

  function stopMedia() {
    window.KrillionDiveSound?.stop();
    stopDemo();
    document.querySelectorAll('audio,video').forEach((media) => media.pause());
    const iframe = document.querySelector('iframe');
    if (iframe) { iframe.src = 'about:blank'; iframe.remove(); }
  }

  function coverArt() {
    return `<svg viewBox="0 0 540 540" role="img" aria-label="A playful orange disco ball with midnight stars">
      <defs><clipPath id="ball"><circle cx="278" cy="282" r="165"/></clipPath></defs>
      <path d="M278 0V117" stroke="#b4b1a6" stroke-width="1"/>
      <ellipse cx="285" cy="499" rx="147" ry="14" fill="#e6e1d5"/>
      <circle cx="278" cy="282" r="165" fill="#e85a32"/>
      <g clip-path="url(#ball)" fill="none" stroke="#f6f2e9" stroke-width="1.3" opacity=".55">
        <ellipse cx="278" cy="282" rx="116" ry="165"/><ellipse cx="278" cy="282" rx="45" ry="165"/>
        <path d="M113 282H443M121 233Q278 193 435 233M121 331Q278 371 435 331M146 182Q278 118 410 182M146 382Q278 446 410 382M278 117V447"/>
      </g>
      <path d="M166 199l26-8 12 23-26 8zM310 128l31 10-7 32-32-7zM345 277l40 4-2 45-39-5zM207 341l31 7 3 39-30-10zM270 231l38 1v47h-38z" fill="#f7c373" opacity=".85"/>
      <path d="M115 73l7 23 23 7-23 7-7 23-7-23-23-7 23-7zM455 349l9 29 29 9-29 9-9 29-9-29-29-9 29-9z" fill="#354c95"/>
      <path d="M449 99l5 15 15 5-15 5-5 15-5-15-15-5 15-5zM65 327l4 14 14 4-14 4-4 14-4-14-14-4 14-4z" fill="#e85a32"/>
      <circle cx="453" cy="213" r="5" fill="#354c95"/><circle cx="139" cy="449" r="4" fill="#e85a32"/>
      <path d="M66 197q20-25 34-7M386 467l10 13M465 281l13-4" stroke="#b3aa96" stroke-width="2" fill="none"/>
    </svg>`;
  }

  function mediaMarkup(q) {
    if (q.media.kind === 'none') return '';
    if (q.media.kind === 'bells') {
      const bars = [14, 24, 35, 22, 41, 30, 18, 38, 26, 42, 24, 14, 29, 38, 20, 32, 16].map((h, i) => `<i style="--height:${h}px;--delay:${i * 0.04}s"></i>`).join('');
      return `<div class="media-card"><div class="sound-emblem" aria-hidden="true">♪</div><div class="waveform" aria-hidden="true">${bars}</div><button id="play-demo" class="play-demo" aria-pressed="false">▶ Play sound</button><span class="media-caption">A little test for your TV speakers</span></div>`;
    }
    const src = safeMediaSource(q.media.src, q.media.kind);
    if (!src) return '<div class="media-card"><p>Add a media file in the quiz editor.</p></div>';
    const safeSrc = escapeHTML(src);
    let markup;
    if (q.media.kind === 'youtube') markup = `<iframe src="${safeSrc}" title="Question video" allow="fullscreen; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
    else if (q.media.kind === 'image') markup = `<img src="${safeSrc}" alt="Picture for this question">`;
    else markup = `<${q.media.kind} src="${safeSrc}" controls preload="metadata" ${q.media.kind === 'video' ? 'playsinline' : ''}></${q.media.kind}>`;
    return `<div class="media-card actual-media">${markup}</div>`;
  }

  function renderRoundIntro(current) {
    const round = current.round;
    const number = round.blockNumber || (quiz.rounds || []).findIndex((item) => item.id === round.id) + 1;
    const presentation = presentationFor(round);
    if (presentation?.intro) return presentation.intro(round, { number, imageSrc: safeMediaSource(round.image, 'image') });
    return `<section class="end-slide"><p class="eyebrow">ROUND ${String(number).padStart(2, '0')}</p><h1>${escapeHTML(round.name)}</h1></section>`;
  }

  function renderQuestion(current) {
    const q = quiz.questions[current.questionIndex];
    const round = current.round;
    const presentation = presentationFor(round);
    const groupSize = quiz.questions.slice(current.questionIndex - current.ordinal + 1).findIndex((question) => question.round !== q.round);
    const total = groupSize < 0 ? quiz.questions.length - (current.questionIndex - current.ordinal + 1) : groupSize;
    const customQuestion = presentation?.question?.(q, round, { ordinal: current.ordinal, total, teams: scoreboard.store.snapshot().teams });
    if (customQuestion) return customQuestion;
    const imageSrc = q.answerImage && safeMediaSource(q.answerImage, 'image');
    const source = q.answerSource ? `<a class="photo-credit" href="${escapeHTML(q.answerSource)}" target="_blank" rel="noopener noreferrer" tabindex="-1">${escapeHTML(q.answerCredit || 'Source')} ↗</a>` : `<span class="photo-credit">${escapeHTML(q.answerCredit || '')}</span>`;
    const figure = imageSrc ? `<figure id="answer-photo" class="answer-photo" hidden><img src="${escapeHTML(imageSrc)}" alt="${escapeHTML(q.answerAlt || q.text)}" decoding="async"><figcaption>${escapeHTML(q.text)}${source}</figcaption></figure>` : '';
    return `<section class="question-slide ${presentation?.questionClass || ''} ${imageSrc ? 'has-reveal-image' : ''}"><div class="question-meta"><p class="eyebrow round-label"><span class="tiny-dot"></span>${escapeHTML(q.round)}</p><span class="question-number">${String(current.ordinal).padStart(2, '0')} / ${String(total).padStart(2, '0')}</span></div><div class="question-layout ${q.media.kind !== 'none' ? 'with-media' : ''}"><div class="question-copy">${presentation?.options ? presentation.options(round) : `<span class="question-type">${({ none: 'Pens at the ready', bells: 'Listen carefully', audio: 'Listen carefully', video: 'Watch closely', image: 'Take a closer look', youtube: 'Watch closely' })[q.media.kind]}</span>`}<h1>${escapeHTML(q.text)}</h1><div id="answer" class="answer-box" hidden><p class="eyebrow">IT’S A…</p><div class="answer-text">${escapeHTML(q.answer)}</div>${q.answerDetail ? `<p class="answer-detail">${escapeHTML(q.answerDetail)}</p>` : ''}</div></div>${mediaMarkup(q)}${figure}</div><div class="question-actions"><span></span><button class="answer-button" id="reveal" aria-expanded="false" aria-controls="answer">Reveal answer <span>↗</span></button></div></section>`;
  }

  function render() {
    teamSetup?.destroy();
    teamSetup = null;
    countdown?.destroy();
    countdown = null;
    presentationCleanup?.();
    presentationCleanup = null;
    pauseTimer();
    stopMedia();
    revealed = false;
    deck = buildDeck();
    slide = Math.max(0, Math.min(slide, deck.length - 1));
    const current = deck[slide];
    document.body.dataset.theme = current.round?.theme || 'default';
    document.body.dataset.slide = current.kind;
    const presentation = presentationFor(current.round);
    document.body.dataset.presentation = presentation?.id || '';
    const oldBackdrop = document.querySelector('.round-backdrop');
    if (oldBackdrop) oldBackdrop.remove();
    if (presentation?.background) document.body.insertAdjacentHTML('afterbegin', presentation.background(current.round));
    $('previous').disabled = slide === 0;
    $('position').textContent = `${String(slide + 1).padStart(2, '0')} / ${String(deck.length).padStart(2, '0')}`;
    $('slide-count').textContent = deck.length;
    const next = deck[slide + 1];
    $('next').innerHTML = current.kind === 'end' ? next ? 'Tiebreaker <span>→</span>' : 'Back to start <span>↗</span>' : !next ? 'Back to leaderboard <span>↙</span>' : current.kind === 'cover' ? 'Let’s play <span>↗</span>' : current.kind === 'intro' ? `${current.round?.slot === 'finale' ? 'Start auction' : current.round?.slot === 'standalone' ? 'Start question' : 'Start set'} <span>→</span>` : next?.round?.slot === 'standalone' && next.round.id !== current.round?.id ? 'Standalone question <span>↗</span>' : next?.kind === 'intro' ? next.round?.slot === 'finale' ? 'The ultimate round <span>↗</span>' : 'Next set <span>↗</span>' : next?.kind === 'end' ? 'Leaderboard <span>↗</span>' : 'Next question <span>→</span>';
    if (current.kind === 'sound-check') $('next').innerHTML = 'Continue to quiz <span>→</span>';
    else if (current.kind === 'break') $('next').innerHTML = 'Resume quiz <span>→</span>';
    else if (next?.kind === 'break') $('next').innerHTML = 'Take a break <span>→</span>';
    document.title = quiz.title;
    if (current.kind === 'sound-check') {
      $('stage').innerHTML = window.QuizSoundCheck.markup();
      presentationCleanup = window.QuizSoundCheck.mount($('stage'), { onContinue: () => goTo(slide + 1) });
    } else if (current.kind === 'cover') {
      const titleWords = quiz.title.split(/\s+/);
      const lastWord = titleWords.pop();
      $('stage').innerHTML = `<section class="cover"><div class="cover-copy"><h1>${escapeHTML(titleWords.join(' '))}<br><em>${escapeHTML(lastWord)}</em><span style="color:var(--orange)">.</span></h1><div class="cover-cta"><button class="next-button" id="start">Let’s play <span>↗</span></button></div></div><div class="cover-art">${coverArt()}</div></section>`;
      $('start').addEventListener('click', () => goTo(slide + 1));
    } else if (current.kind === 'teams') {
      $('stage').innerHTML = scoreboard.setupMarkup(teamReturnSlide !== null);
      teamSetup = scoreboard.mountSetup($('stage'), () => {
        const destination = teamReturnSlide ?? slide + 1;
        if (goTo(destination)) teamReturnSlide = null;
      });
      $('next').innerHTML = `${teamReturnSlide !== null ? 'Save & return' : 'Save & start'} <span>↗</span>`;
    } else if (current.kind === 'intro') {
      $('stage').innerHTML = renderRoundIntro(current);
      presentationCleanup = presentation?.mountIntro?.(current.round, { pauseTimer }) || null;
    } else if (current.kind === 'break') {
      $('stage').innerHTML = `<section class="midpoint-break"><div class="midpoint-pause" aria-hidden="true"><i></i><i></i></div><h1>Halfway<span>.</span></h1><p>Take a break.</p><div class="midpoint-progress" aria-label="4 of 8 rounds complete">${Array.from({ length: 8 }, (_, i) => `<span${i < 4 ? ' class="complete"' : ''}></span>`).join('')}</div></section>`;
    } else if (current.kind === 'end') {
      presentationCleanup = window.QuizLeaderboard.mount($('stage'), {
        store: scoreboard.store,
        onManage: () => document.querySelector('.scoreboard-manage').click()
      });
    } else {
      const q = currentQuestion();
      $('stage').innerHTML = renderQuestion(current);
      $('reveal')?.addEventListener('click', toggleAnswer);
      presentationCleanup = presentation?.mount?.(q, current.round, { pauseTimer, playCue: effect, teamStore: scoreboard.store }) || null;
      countdown = window.QuizCountdown.mount($('stage'), { duration: q.duration, unlockAudio: unlockTimerAudio, onTick: snapshot => timerMusic.sync(snapshot, muted), stopAudio: stopTimerEffects });
      $('play-demo')?.addEventListener('click', playDemo);
      document.querySelectorAll('audio,video,img').forEach((media) => media.addEventListener('error', () => {
        if (media.closest('.answer-photo')) {
          media.alt = 'This reveal photo could not be loaded. Check its path in Edit quiz.';
          media.closest('.answer-photo').classList.add('photo-unavailable');
          return;
        }
        const status = document.createElement('p');
        status.className = 'media-status';
        status.textContent = 'Could not load this file. Check its path in Edit quiz.';
        if (!media.parentElement.querySelector('.media-status')) media.parentElement.append(status);
      }));
    }
  }

  function goTo(index) {
    if (teamSetup && !teamSetup.save({ requireTeam: index > buildDeck().findIndex(item => item.kind === 'teams') })) return false;
    if (teamSetup) teamReturnSlide = null;
    slide = Math.max(0, Math.min(buildDeck().length - 1, index));
    render();
    return true;
  }

  function toggleAnswer() {
    if (presentationFor(deck[slide]?.round)?.action?.('reveal', currentQuestion())) return;
    if (!$('answer')) return;
    revealed = !revealed;
    $('answer').hidden = !revealed;
    if ($('answer-photo')) {
      $('answer-photo').hidden = !revealed;
      $('answer-photo').querySelector('a')?.setAttribute('tabindex', revealed ? '0' : '-1');
    }
    document.querySelector('.question-slide').classList.toggle('is-revealed', revealed);
    presentationFor(deck[slide]?.round)?.onReveal?.(currentQuestion(), revealed);
    $('reveal').innerHTML = revealed ? 'Hide answer <span>↙</span>' : 'Reveal answer <span>↗</span>';
    $('reveal').setAttribute('aria-expanded', String(revealed));
    if (revealed) { pauseTimer(); effect('answer'); }
  }

  function openDialog(id) {
    pauseTimer();
    presentationFor(deck[slide]?.round)?.action?.('pause', currentQuestion());
    stopMedia();
    $(id).showModal();
  }

  function openSlides() {
    deck = buildDeck();
    const slideButton = item => {
      const question = quiz.questions[item.questionIndex];
      if (item.kind === 'break') return `<button class="slide-item ${item.index === slide ? 'active' : ''}" data-slide="${item.index}" ${item.index === slide ? 'aria-current="true"' : ''}><span>Ⅱ</span><strong>Halfway break</strong></button>`;
      const title = item.kind === 'sound-check' ? 'Sound check' : item.kind === 'cover' ? 'Title slide' : item.kind === 'teams' ? 'Team setup' : item.kind === 'end' ? 'Leaderboard' : item.kind === 'intro' ? `Intro · ${item.round.name}` : window.QuizStructure.questionLabel(question, item.ordinal);
      const marker = item.kind === 'sound-check' ? '◉' : item.kind === 'cover' ? '✳' : item.kind === 'teams' ? '◎' : item.kind === 'end' ? '↗' : item.kind === 'intro' ? '▶' : String(item.ordinal).padStart(2, '0');
      return `<button class="slide-item ${item.kind === 'intro' ? 'intro-slide-item' : ''} ${item.index === slide ? 'active' : ''}" data-slide="${item.index}" ${item.index === slide ? 'aria-current="true"' : ''}><span>${marker}</span><strong>${escapeHTML(title)}</strong></button>`;
    };
    const blocks = window.QuizStructure.pickerBlocks(quiz, deck);
    const bookends = `<div class="slide-bookends">${deck.map((item, index) => ({ ...item, index })).filter(item => ['sound-check', 'cover', 'teams', 'end'].includes(item.kind)).map(slideButton).join('')}</div>`;
    $('slide-list').innerHTML = bookends + blocks.map(block => {
      const set = block.groups.find(group => group.round?.slot === 'set');
      const standalone = block.groups.find(group => group.round?.slot === 'standalone');
      const active = block.groups.some(group => group.slides.some(item => item.index === slide));
      const title = set?.name || block.groups[0].name;
      const pending = standalone?.round.placeholder && standalone.slides.some(item => item.kind === 'question' && quiz.questions[item.questionIndex].text === DEFAULT_QUIZ.questions.find(question => question.id === quiz.questions[item.questionIndex].id)?.text);
      const optional = block.groups.some(group => group.round?.slot === 'tiebreaker');
      const ultimate = block.groups.some(group => group.round?.slot === 'finale');
      const description = block.key === 'midpoint-break' ? 'After round 4 · resume with round 5' : ultimate ? 'Three live challenges · bidding, timers and results' : optional ? 'Optional tiebreaker · after the finish' : standalone ? `Then: ${standalone.name}${pending ? ' · To be decided' : ''}` : block.number ? 'Set of five' : 'Custom questions';
      return `<details class="slide-block ${active ? 'contains-active' : ''}" ${active ? 'open' : ''}><summary><span class="slide-block-number">${block.number ? String(block.number).padStart(2, '0') : block.key === 'midpoint-break' ? 'Ⅱ' : ultimate ? 'FIN' : optional ? 'TB' : '+'}</span><span class="slide-block-title"><strong>${escapeHTML(title)}</strong><small>${escapeHTML(description)}</small></span><span class="slide-block-toggle" aria-hidden="true">⌄</span></summary><div class="slide-block-content">${block.groups.map(group => `<section class="slide-slot"><h3>${group.slides[0]?.kind === 'break' ? 'BREAK' : group.round?.slot === 'finale' ? 'ULTIMATE ROUND' : group.round?.slot === 'tiebreaker' ? 'TIEBREAKER' : group.round?.slot === 'standalone' ? 'STANDALONE' : group.round?.slot === 'set' ? 'SET OF FIVE' : 'QUESTIONS'}<span>${escapeHTML(group.name)}</span></h3>${group.slides.map(slideButton).join('')}</section>`).join('')}</div></details>`;
    }).join('');
    openDialog('slides-dialog');
    requestAnimationFrame(() => $('slide-list').querySelector('.active')?.scrollIntoView({ block: 'nearest' }));
  }

  function loadEditorQuestion(index) {
    editIndex = index;
    const q = quiz.questions[index];
    $('question-select').innerHTML = window.QuizStructure.sections(quiz).map(group => {
      const prefix = group.round?.blockNumber ? `Block ${group.round.blockNumber} · ${group.round.slot === 'set' ? 'Set of five' : 'Standalone'} · ` : '';
      return `<optgroup label="${escapeHTML(prefix + group.name)}">${group.questions.map(({ question, questionIndex, ordinal }) => `<option value="${questionIndex}">${ordinal}. ${escapeHTML(window.QuizStructure.questionLabel(question, ordinal).slice(0, 90))}</option>`).join('')}</optgroup>`;
    }).join('');
    $('question-select').value = String(index);
    $('question-round').value = q.round;
    $('question-duration').value = q.duration;
    $('question-text').value = q.text;
    $('question-answer').value = q.answer;
    $('answer-detail').value = q.answerDetail || '';
    $('answer-image').value = q.answerImage || '';
    $('answer-alt').value = q.answerAlt || '';
    $('answer-credit').value = q.answerCredit || '';
    $('answer-source').value = q.answerSource || '';
    $('media-kind').value = q.media.kind;
    $('media-source').value = q.media.src;
    $('delete-question').disabled = quiz.questions.length === 1;
    updateMediaField();
  }

  function updateMediaField() {
    const show = !['none', 'bells'].includes($('media-kind').value);
    $('media-source-label').hidden = !show;
    $('media-help').hidden = !show;
    $('media-source').required = show;
  }

  function openEditor() {
    $('quiz-title').value = quiz.title;
    $('quiz-subtitle').value = quiz.subtitle;
    loadEditorQuestion(Math.max(0, Math.min(deck[slide]?.questionIndex || 0, quiz.questions.length - 1)));
    openDialog('editor-dialog');
  }

  function saveEditorQuestion() {
    const kind = $('media-kind').value;
    const nextQuiz = structuredClone(quiz);
    nextQuiz.title = $('quiz-title').value.trim();
    nextQuiz.subtitle = $('quiz-subtitle').value.trim();
    nextQuiz.questions[editIndex] = { ...nextQuiz.questions[editIndex], round: $('question-round').value.trim(), text: $('question-text').value.trim(), answer: $('question-answer').value.trim(), answerDetail: $('answer-detail').value.trim(), answerImage: $('answer-image').value.trim(), answerAlt: $('answer-alt').value.trim(), answerCredit: $('answer-credit').value.trim(), answerSource: $('answer-source').value.trim(), duration: Number($('question-duration').value), media: { kind, src: ['none', 'bells'].includes(kind) ? '' : $('media-source').value.trim() } };
    try { validateQuiz(nextQuiz); } catch (error) { toast(error.message); return false; }
    quiz = nextQuiz;
    persist();
    return true;
  }

  $('editor-form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (!saveEditorQuestion()) return;
    $('editor-dialog').close();
    render();
    toast(storageAvailable ? 'Quiz saved in this browser.' : 'Changes applied. Export a backup: browser storage is unavailable.');
  });
  $('question-select').addEventListener('change', (event) => {
    const nextIndex = Number(event.target.value);
    if (!$('editor-form').reportValidity() || !saveEditorQuestion()) {
      event.target.value = String(editIndex);
      return;
    }
    loadEditorQuestion(nextIndex);
  });
  $('media-kind').addEventListener('change', updateMediaField);
  $('add-question').addEventListener('click', () => {
    if (quiz.questions.length >= 250) { toast('This quiz already has 250 questions.'); return; }
    if (!$('editor-form').reportValidity() || !saveEditorQuestion()) return;
    quiz.questions.push({ round: quiz.questions[editIndex].round, text: 'Your next question goes here.', answer: 'Add the answer here.', duration: 60, media: { kind: 'none', src: '' } });
    persist();
    loadEditorQuestion(quiz.questions.length - 1);
    $('question-text').focus();
    $('question-text').select();
  });
  $('delete-question').addEventListener('click', () => {
    if (quiz.questions.length === 1 || !confirm('Delete this question? Export a backup first if you want to keep it.')) return;
    quiz.questions.splice(editIndex, 1);
    persist();
    slide = Math.min(slide, buildDeck().length - 1);
    loadEditorQuestion(Math.min(editIndex, quiz.questions.length - 1));
    render();
  });
  $('export').addEventListener('click', () => {
    if (!$('editor-form').reportValidity() || !saveEditorQuestion()) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(quiz, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'midnight-quiz.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Quiz exported. Keep your media files with it.');
  });
  $('import').addEventListener('click', () => $('import-file').click());
  $('import-file').addEventListener('change', async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      if (file.size > 2_000_000) throw new Error('This file is too large. Choose a quiz JSON file under 2 MB.');
      const nextQuiz = validateQuiz(JSON.parse(await file.text()));
      if ((nextQuiz.contentRevision || 0) < 13) window.OriginleSelection?.migrateQuiz(nextQuiz, DEFAULT_QUIZ);
      if ((nextQuiz.contentRevision || 0) < 16) window.QuizEstimation?.migrateQuiz(nextQuiz, DEFAULT_QUIZ);
      if ((nextQuiz.contentRevision || 0) < 17) {
        window.QuizConfidence?.migrateQuiz(nextQuiz, DEFAULT_QUIZ);
      }
      if ((nextQuiz.contentRevision || 0) < 18) {
        window.QuizFoodRatings?.migrateQuiz(nextQuiz, DEFAULT_QUIZ);
      }
      if ((nextQuiz.contentRevision || 0) < 19) {
        window.QuizConfidence?.migrateTonyQuestion(nextQuiz, DEFAULT_QUIZ);
        window.syncQuizRoundOrder(nextQuiz, DEFAULT_QUIZ);
      }
      if ((nextQuiz.contentRevision || 0) < 20) window.QuizConfidence?.migrateEiffelHeight(nextQuiz, DEFAULT_QUIZ);
      if ((nextQuiz.contentRevision || 0) < 21) {
        window.QuizMysteryObjects?.migrateQuiz(nextQuiz, DEFAULT_QUIZ);
        window.syncQuizRoundOrder(nextQuiz, DEFAULT_QUIZ);
      }
      if ((nextQuiz.contentRevision || 0) < 22) window.QuizMysteryObjects?.replaceNocturnal(nextQuiz, DEFAULT_QUIZ);
      if ((nextQuiz.contentRevision || 0) < 23) window.QuizMysteryObjects?.replaceMarrowScoop(nextQuiz, DEFAULT_QUIZ);
      if ((nextQuiz.contentRevision || 0) < 25) window.QuizEstimation?.replaceRecordAttempts(nextQuiz, DEFAULT_QUIZ);
      if ((nextQuiz.contentRevision || 0) < 26) {
        window.QuizEstimation?.replaceFinalePlaceholder(nextQuiz, DEFAULT_QUIZ);
        window.QuizFinale?.migrateQuiz(nextQuiz, DEFAULT_QUIZ);
      }
      if ((nextQuiz.contentRevision || 0) < 27) window.QuizBluff?.migrateQuiz(nextQuiz, DEFAULT_QUIZ);
      if ((nextQuiz.contentRevision || 0) < 28) window.QuizMetalCoasters?.migrateArtwork(nextQuiz, DEFAULT_QUIZ);
      if ((nextQuiz.contentRevision || 0) < 29) window.QuizBluff?.updateSteiningerPrompt(nextQuiz, DEFAULT_QUIZ);
      if ((nextQuiz.contentRevision || 0) < 30) window.QuizBluff?.updateIvreaContext(nextQuiz, DEFAULT_QUIZ);
      if ((nextQuiz.contentRevision || 0) < 31) window.QuizBluff?.updateMercuryPrompt(nextQuiz, DEFAULT_QUIZ);
      if ((nextQuiz.contentRevision || 0) < 32) window.QuizKrillion?.replaceSelectedQuestions(nextQuiz, DEFAULT_QUIZ);
      if ((nextQuiz.contentRevision || 0) < 33) window.QuizBluff?.updateBeardTaxPrompt(nextQuiz, DEFAULT_QUIZ);
      if ((nextQuiz.contentRevision || 0) < 34) window.QuizWhereWhen?.addYearMargins(nextQuiz, DEFAULT_QUIZ);
      if ((nextQuiz.contentRevision || 0) < 35) window.QuizFinale?.migrateStills(nextQuiz, DEFAULT_QUIZ);
      if ((nextQuiz.contentRevision || 0) < 36) window.QuizWhereWhen?.updateAustraliaImage(nextQuiz, DEFAULT_QUIZ);
      if ((nextQuiz.contentRevision || 0) < 37 && nextQuiz.title === 'The Midnight Quiz') nextQuiz.title = DEFAULT_QUIZ.title;
      window.syncQuizRoundOrder(nextQuiz, DEFAULT_QUIZ);
      if (!confirm('Replace the current quiz with this file? Export a backup first if you want to keep the current quiz.')) return;
      quiz = nextQuiz;
      quiz.contentRevision = DEFAULT_QUIZ.contentRevision;
      persist();
      slide = 0;
      $('editor-dialog').close();
      render();
      toast('Quiz imported.');
    } catch (error) { toast(error instanceof SyntaxError ? 'This file is not valid JSON.' : error.message); }
    finally { event.target.value = ''; }
  });
  $('slide-list').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-slide]');
    if (!button) return;
    $('slides-dialog').close();
    goTo(Number(button.dataset.slide));
  });
  $('expand-slides').addEventListener('click', () => $('slide-list').querySelectorAll('details').forEach(group => { group.open = true; }));
  $('collapse-slides').addEventListener('click', () => $('slide-list').querySelectorAll('details').forEach(group => { group.open = false; }));
  document.querySelectorAll('[data-close]').forEach((button) => button.addEventListener('click', () => button.closest('dialog').close()));
  $('previous').addEventListener('click', () => goTo(slide - 1));
  $('next').addEventListener('click', () => goTo(deck[slide]?.kind === 'teams' && teamReturnSlide !== null ? teamReturnSlide : window.QuizStructure.nextIndex(deck, slide)));
  $('open-slides').addEventListener('click', openSlides);
  $('open-editor').addEventListener('click', openEditor);
  $('open-help').addEventListener('click', () => openDialog('help-dialog'));

  function updateSoundIcon() {
    window.KrillionDiveSound?.setMuted(muted);
    $('sound').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4z"/>${muted ? '<path d="M16 9l5 6m0-6l-5 6"/>' : '<path d="M15 8a6 6 0 010 8m3-11a10 10 0 010 14"/>'}</svg>`;
    $('sound').setAttribute('aria-label', muted ? 'Unmute sound effects' : 'Mute sound effects');
    $('sound').setAttribute('aria-pressed', String(muted));
    $('sound').title = muted ? 'Sound effects muted (M). Question media keeps its own volume.' : 'Mute sound effects (M). Question media keeps its own volume.';
  }
  $('sound').addEventListener('click', () => { muted = !muted; timerMusic?.setMuted(muted); if (!muted) unlockTimerAudio(); updateSoundIcon(); toast(muted ? 'Sound effects muted. Question media has its own volume.' : 'Sound effects on.'); });
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else toast('Use your browser’s full-screen command.');
    } catch { toast('Use your browser’s full-screen command.'); }
  }
  $('fullscreen').addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', () => $('fullscreen').setAttribute('aria-label', document.fullscreenElement ? 'Exit full screen' : 'Enter full screen'));
  document.addEventListener('keydown', (event) => {
    if (document.querySelector('dialog[open]') || event.target.closest('input, textarea, select, audio, video, [contenteditable], .krillion-widget') || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    if ([' ', 'Enter'].includes(event.key) && event.target.closest('button, a, summary')) return;
    const key = event.key.toLowerCase();
    if (['arrowright', 'arrowleft', ' ', 't', 'p', 'f', 'm', '?'].includes(key)) event.preventDefault();
    if (key === 'arrowright') goTo(deck[slide]?.kind === 'teams' && teamReturnSlide !== null ? teamReturnSlide : window.QuizStructure.nextIndex(deck, slide));
    else if (key === 'arrowleft') goTo(slide - 1);
    else if (key === ' ') toggleAnswer();
    else if (key === 't') { if (!presentationFor(deck[slide]?.round)?.action?.('timer', currentQuestion())) toggleTimer(); }
    else if (key === 'f') toggleFullscreen();
    else if (key === 'm') $('sound').click();
    else if (key === '?') openDialog('help-dialog');
    else if (key === 'p') {
      if (presentationFor(deck[slide]?.round)?.action?.('play', currentQuestion())) return;
      if ($('play-demo')) playDemo();
      else {
        const media = document.querySelector('audio,video');
        if (media) media.paused ? media.play().catch(() => toast('Could not play this file. Check the media path.')) : media.pause();
        else if (document.querySelector('iframe')) toast('Use the video’s play button for YouTube.');
      }
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pauseTimer(); stopDemo(); presentationFor(deck[slide]?.round)?.action?.('pause', currentQuestion()); } });
  document.querySelectorAll('dialog').forEach((dialog) => dialog.addEventListener('close', () => {
    if (dialog.id === 'editor-dialog') render();
    // Rebuild any video iframe stopped while a dialog was open.
    const q = currentQuestion();
    if (q?.media.kind === 'youtube' && !document.querySelector('iframe')) {
      const card = document.querySelector('.media-card');
      if (card) card.outerHTML = mediaMarkup(q);
    }
  }));
  timerMusic = new window.CountdownSoundtrack({
    getContext: getAudioContext,
    src: new URL('media/countdown-clock.mp3', location.href).href,
    readStored: () => clockRecordings.get(),
    onError: message => { $('clock-music-status').textContent = message; toast(message); }
  });
  clockRecordings.get().then(file => {
    if (file) $('clock-music-status').textContent = `${file.name} · saved in this browser · plays during the final 30 seconds`;
  }).catch(() => { /* Choosing a recording still works without browser storage. */ });
  $('clock-music-file').addEventListener('change', async event => {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > 20000000) { toast('Choose an audio file smaller than 20 MB.'); event.target.value = ''; return; }
    $('clock-music-status').textContent = 'Loading clock music…';
    try {
      await getAudioContext().resume();
      await timerMusic.setFile(file);
      let saved = true;
      try { await clockRecordings.set(file); } catch { saved = false; }
      $('clock-music-status').textContent = `${file.name} · ${saved ? 'saved in this browser' : 'ready for this session; reselect after reloading'} · plays during the final 30 seconds`;
      toast('Clock music ready. It will start at 30 seconds remaining.');
    } catch (error) {
      $('clock-music-status').textContent = error.message || 'This audio file could not be decoded.';
      toast('Could not load this recording. Try an MP3 or WAV at least 30 seconds long.');
    } finally { event.target.value = ''; }
  });
  updateSoundIcon();
  render();
})();
