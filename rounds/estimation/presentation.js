(() => {
  'use strict';
  const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function mediaURL(value) {
    try { const url = new URL(value, location.href); return ['http:', 'https:', 'file:'].includes(url.protocol) ? escape(url.href) : ''; }
    catch { return ''; }
  }
  let controller;
  window.QUIZ_PRESENTATIONS = window.QUIZ_PRESENTATIONS || {};
  window.QUIZ_PRESENTATIONS.estimation = {
    id: 'estimation', matches: round => round.theme === 'estimation',
    background: () => '<div class="round-backdrop estimation-backdrop" aria-hidden="true"><div class="estimation-orbit"></div><span>Ⅱ</span></div>',
    question(q, round) {
      const clip = q.estimation;
      const timed = clip.measure === 'time';
      return `<section class="question-slide estimation-question estimation-${escape(clip.format)} ${timed ? 'estimation-timed' : ''}" data-phase="ready">
        <div class="question-meta"><p class="eyebrow round-label"><span class="tiny-dot"></span>PREDICT THE FINISH</p><span class="estimation-edition">STANDALONE ${String(round.blockNumber || '').padStart(2, '0')}</span></div>
        <div class="estimation-layout"><figure class="estimation-film"><div class="estimation-screen"><video class="estimation-video" src="${mediaURL(q.media.src)}" poster="${mediaURL(clip.poster)}" controls playsinline preload="metadata" disablepictureinpicture aria-label="${escape(clip.subject)} record attempt"></video></div><figcaption><span class="estimation-live-dot"></span><span class="estimation-film-status">THE OPENING</span><span>${timed ? 'AGAINST THE CLOCK' : `${clip.seconds} SECOND ATTEMPT`}</span></figcaption></figure>
        <div class="estimation-copy"><p class="estimation-subject">${escape(clip.subject)}</p><h1>${escape(q.text)}</h1>
          ${clip.requirement ? `<p class="estimation-requirement">${escape(clip.requirement)}</p>` : ''}${clip.diagram ? `<button type="button" class="estimation-diagram" data-photo-enlarge>View folding diagram ↗</button>` : ''}
          <div class="estimation-instruction" role="status" aria-live="polite"><span class="estimation-step">01 / WATCH</span><p class="estimation-message">Watch the opening.<br>Then predict the final total.</p></div>
          <div id="answer" class="estimation-answer" hidden><p class="eyebrow">${timed ? 'THE TIME' : 'THE FINAL TOTAL'}</p><div class="answer-text">${escape(q.answer)}</div><p class="answer-detail">${escape(q.answerDetail || '')}</p></div>
          <p class="estimation-scoring">One number per team. <strong>Closest guess wins.</strong></p>
          <div class="estimation-controls"><button class="answer-button estimation-play" type="button">▶ Play opening</button><button class="estimation-replay" type="button" disabled>↺ Restart opening</button></div>
          <p class="estimation-error" role="alert" hidden></p>
        </div></div><div class="estimation-footer"><span class="estimation-shortcut">P / SPACE · PLAY OPENING</span><span class="estimation-credit" hidden>${escape(q.answerCredit || '')}</span></div>
      ${clip.diagram ? window.QuizPhotoViewer.markup(mediaURL(clip.diagram), 'Paper-plane folding pattern') : ''}</section>`;
    },
    action(action) {
      if (!controller || !['reveal', 'play'].includes(action)) return false;
      controller.primary();
      return true;
    },
    mount(q, round, { pauseTimer }) {
      const root = document.querySelector('.estimation-question');
      const video = root.querySelector('video');
      const play = root.querySelector('.estimation-play');
      const replay = root.querySelector('.estimation-replay');
      const answer = root.querySelector('#answer');
      const instruction = root.querySelector('.estimation-instruction');
      const timed = q.estimation.measure === 'time';
      const labels = {
        ready: ['01 / WATCH', timed ? 'Watch the opening. Then predict the time in seconds.' : 'Watch the opening. Then predict the final total.', 'THE OPENING', '▶ Play opening', 'PLAY OPENING'],
        opening: ['01 / WATCH', 'Watch closely. The video will freeze for your guess.', 'WATCH CLOSELY', '▶ Continue opening', 'PLAY / PAUSE'],
        guess: ['02 / PREDICT', timed ? 'Freeze frame. Write down the total time in seconds.' : 'Freeze frame. Predict the final total.', 'FREEZE FRAME', '▶ Play the finish', 'PLAY THE FINISH'],
        finish: ['03 / THE REVEAL', 'Guesses locked. Let’s see how it ends.', 'THE FINISH', '▶ Continue the finish', 'PLAY / PAUSE'],
        complete: ['03 / THE RESULT', '', 'ATTEMPT COMPLETE', '↻ Replay attempt', 'REPLAY ATTEMPT']
      };
      const local = window.QuizEstimation.createController(video, { ...q.estimation, onChange({ phase, paused, error }) {
        const [step, message, film, button, shortcut] = labels[phase];
        root.dataset.phase = phase;
        root.querySelector('.estimation-step').textContent = step;
        root.querySelector('.estimation-message').textContent = message;
        root.querySelector('.estimation-film-status').textContent = film;
        root.querySelector('.estimation-shortcut').textContent = `P / SPACE · ${shortcut}`;
        instruction.hidden = phase === 'complete';
        answer.hidden = phase !== 'complete';
        root.querySelector('.estimation-scoring').hidden = phase === 'complete';
        root.querySelector('.estimation-credit').hidden = phase !== 'complete';
        play.textContent = paused ? button : 'Ⅱ Pause video';
        replay.disabled = phase === 'ready';
        const note = root.querySelector('.estimation-error');
        note.hidden = !error;
        note.textContent = error;
      } });
      controller = local;
      const primary = () => { pauseTimer(); local.primary(); };
      play.addEventListener('click', primary);
      replay.addEventListener('click', local.replay);
      video.addEventListener('play', pauseTimer);
      const hide = () => { if (document.hidden) local.pause(); };
      document.addEventListener('visibilitychange', hide);
      const closeViewer = q.estimation.diagram ? window.QuizPhotoViewer.mount(root, { pauseTimer: () => { pauseTimer(); local.pause(); } }) : () => {};
      return () => {
        closeViewer();
        if (controller === local) controller = null;
        document.removeEventListener('visibilitychange', hide);
        play.removeEventListener('click', primary);
        replay.removeEventListener('click', local.replay);
        video.removeEventListener('play', pauseTimer);
        local.destroy();
        video.removeAttribute('src');
        video.load();
      };
    }
  };
})();
