// Keep the automatic guessing pause and reveal in sync with host video controls.
(() => {
  'use strict';
  function createController(video, { freezeAt, endAt, onChange = () => {}, requestFrame = requestAnimationFrame, cancelFrame = cancelAnimationFrame }) {
    if (!(freezeAt > 0 && endAt > freezeAt)) throw new Error('Invalid estimation clip boundaries.');
    let phase = 'ready', frame = null, active = true, error = '';
    let pending = 0, scriptedSeek = null;
    const state = () => ({ phase, paused: video.paused, error });
    const emit = () => { if (active) onChange(state()); };
    const cancel = () => { if (frame !== null) cancelFrame(frame); frame = null; };
    function seekTo(time) {
      if (Math.abs(video.currentTime - time) < 0.001) return;
      scriptedSeek = time;
      video.currentTime = time;
    }
    function complete() {
      if (!active) return;
      phase = 'complete';
      cancel();
      video.pause();
      emit();
    }
    function check() {
      cancel();
      if (!active || video.seeking) return;
      if (phase === 'opening' && video.currentTime >= freezeAt) {
        phase = 'guess';
        video.pause();
        seekTo(freezeAt);
        emit();
      } else if (phase === 'finish' && video.currentTime >= endAt) {
        complete();
      } else if (!video.paused) frame = requestFrame(check);
    }
    async function primary() {
      if (!active) return;
      if (!video.paused) { pending++; video.pause(); return; }
      if (phase === 'ready') phase = 'opening';
      else if (phase === 'guess') phase = 'finish';
      else if (phase === 'complete') { phase = 'finish'; seekTo(0); }
      error = '';
      const request = ++pending;
      emit();
      try {
        await video.play();
        if (!active || request !== pending) { video.pause(); return; }
        check();
      } catch {
        if (active && request === pending) { error = 'Could not play the clip. Try again, or check the video file in Edit quiz.'; emit(); }
      }
    }
    function replay() {
      if (!active) return;
      pending++;
      phase = 'ready';
      error = '';
      cancel();
      video.pause();
      seekTo(0);
      emit();
    }
    function pause() { pending++; video.pause(); cancel(); emit(); }
    function played() {
      if (phase === 'ready') phase = 'opening';
      else if (phase === 'guess') phase = 'finish';
      else if (phase === 'complete') { phase = 'finish'; seekTo(0); }
      emit(); check();
    }
    function sought() {
      if (!active) return;
      cancel();
      const automatic = scriptedSeek !== null && Math.abs(video.currentTime - scriptedSeek) < 0.05;
      if (!automatic) {
        scriptedSeek = null;
        error = '';
        if (video.currentTime >= endAt) { complete(); return; }
        if (video.currentTime > freezeAt + 0.01) phase = 'finish';
        else if (Math.abs(video.currentTime - freezeAt) <= 0.01) { phase = 'guess'; video.pause(); }
        else if (phase !== 'ready' || video.currentTime > 0) phase = 'opening';
      }
      if (!video.seeking) scriptedSeek = null;
      emit();
      if (!video.seeking) check();
    }
    function paused() { cancel(); emit(); }
    function failed() { error = 'Could not load the clip. Check its video file in Edit quiz.'; emit(); }
    video.addEventListener('play', played);
    video.addEventListener('pause', paused);
    video.addEventListener('timeupdate', check);
    video.addEventListener('seeking', sought);
    video.addEventListener('seeked', sought);
    video.addEventListener('ended', complete);
    video.addEventListener('error', failed);
    emit();
    return { primary, replay, pause, state, destroy() {
      active = false;
      pending++;
      cancel();
      for (const [event, listener] of [['play', played], ['pause', paused], ['timeupdate', check], ['seeking', sought], ['seeked', sought], ['ended', complete], ['error', failed]]) video.removeEventListener(event, listener);
      video.pause();
    } };
  }
  // Upgrade only untouched placeholders; retain custom questions and deletions.
  function migrateQuiz(saved, bundled) {
    let changed = false;
    for (const replacement of bundled.questions.filter(q => q.estimation)) {
      const question = saved.questions.find(q => q.id === replacement.id);
      if (!question) continue;
      const previousFreeze = { 'standalone-2-question': 12, 'standalone-4-question': 9 }[question.id];
      if (question.estimation?.freezeAt === previousFreeze && question.media?.src === replacement.media.src && question.estimation.freezeAt !== replacement.estimation.freezeAt) {
        question.estimation.freezeAt = replacement.estimation.freezeAt;
        changed = true;
      }
      const block = replacement.id.match(/^standalone-(\d+)-question$/)?.[1];
      const oldName = `Standalone question ${block}`;
      const untouched = question.round === oldName && question.text === `${oldName}\nTo be decided` && question.answer === 'Not set yet.' && question.answerDetail === 'A space for a question with its own twist.' && question.duration === 0 && question.media?.kind === 'none' && !question.media.src && !question.answerImage && !question.answerSource;
      if (!untouched) continue;
      Object.assign(question, structuredClone(replacement));
      const round = saved.rounds?.find(item => item.id === `standalone-${block}`);
      const target = bundled.rounds.find(item => item.id === `standalone-${block}`);
      if (round && round.name === oldName) Object.assign(round, structuredClone(target));
      changed = true;
    }
    return changed;
  }
  // Replace the two approved attempts while retaining host notes and other edits.
  function replaceRecordAttempts(saved, bundled) {
    const originals = [
      { block: 2, name: 'Predict the finish · Frisbees', text: 'How many cans can he hit in one minute?', answer: '28 cans',
        answerDetail: 'Robert McLeod hit 28 cans with a flying disc in one minute. Closest guess wins.',
        answerCredit: 'Robert McLeod / Frisbee Rob · 2012 attempt', answerSource: 'https://www.youtube.com/watch?v=WT2vljOI4cc',
        file: 'frisbee', subject: 'FRISBEES × CANS', freezes: [7, 12], endAt: 63, seconds: 60, format: 'landscape' },
      { block: 4, name: 'Predict the finish · Balloons', text: 'How many balloons can he burst in 30 seconds?', answer: '52 balloons',
        answerDetail: 'Charles Weiler burst 52 balloons by sitting on them, with two assistants placing them on the chair. Closest guess wins.',
        answerCredit: 'Guinness World Records Kids · Charles Weiler · 9 May 2025', answerSource: 'https://www.youtube.com/watch?v=NCYSKamvfIc',
        file: 'balloons', subject: 'BALLOONS × A CHAIR', freezes: [4, 9], endAt: 32.5, seconds: 30, format: 'portrait' }
    ];
    let changed = false;
    for (const old of originals) {
      const id = `standalone-${old.block}`;
      const question = saved.questions.find(q => q.id === `${id}-question`);
      const target = bundled.questions.find(q => q.id === `${id}-question`);
      const clip = question?.estimation;
      if (!question || !target || question.text !== old.text || question.answer !== old.answer ||
          question.media?.kind !== 'video' || question.media.src !== `media/estimation/${old.file}.mp4` ||
          question.answerImage || !old.freezes.includes(clip?.freezeAt) || clip.endAt !== old.endAt ||
          clip.subject !== old.subject || clip.seconds !== old.seconds || clip.format !== old.format ||
          clip.poster !== `media/estimation/${old.file}-poster.jpg`) continue;
      for (const key of ['text', 'answer', 'answerDetail', 'answerCredit', 'answerSource']) {
        if (question[key] === old[key]) question[key] = target[key];
      }
      question.media = { ...question.media, ...structuredClone(target.media) };
      question.estimation = { ...clip, ...structuredClone(target.estimation) };
      const round = saved.rounds?.find(r => r.id === id);
      const replacementRound = bundled.rounds?.find(r => r.id === id);
      if (question.round === old.name) {
        question.round = target.round;
        if (round?.name === old.name && replacementRound) round.name = replacementRound.name;
      }
      changed = true;
    }
    return changed;
  }
  function replaceFinalePlaceholder(saved, bundled) {
    const q = saved.questions.find(q => q.id === 'standalone-8-question');
    const target = bundled.questions.find(q => q.id === 'standalone-8-question');
    if (!q || !target || q.round !== 'The finale' || q.text !== 'The finale\nSomething special — to be decided' ||
        q.answer !== 'Not set yet.' || q.media?.kind !== 'none' || q.media.src || q.answerImage || q.answerSource) return false;
    const detail = q.answerDetail;
    Object.assign(q, structuredClone(target), { duration: q.duration });
    if (detail && detail !== 'A space for a question with its own twist.') q.answerDetail = detail;
    const round = saved.rounds?.find(r => r.id === 'standalone-8');
    if (round?.name === 'The finale') Object.assign(round, structuredClone(bundled.rounds.find(r => r.id === 'standalone-8')));
    return true;
  }
  window.QuizEstimation = { createController, migrateQuiz, replaceRecordAttempts, replaceFinalePlaceholder };
})();
