(() => {
  'use strict';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safeURL = value => {
    if (!value) return '';
    try {const u = new URL(value, location.href); return ['file:', 'https:', 'http:'].includes(u.protocol) ? u.href : '';}
    catch {return '';}
  };
  const pad = n => String(n).padStart(2, '0');
  const answerKey = 'midnight-quiz-bluff-answers-v1';
  const drafts = new Map();
  let draftsLoaded = false;
  function answersFor(id) {
    if (!draftsLoaded) {
      draftsLoaded = true;
      try {
        const saved = JSON.parse(localStorage.getItem(answerKey));
        if (saved?.version === 1 && Array.isArray(saved.questions)) {
          for (const [key, answers] of saved.questions) {
            if (typeof key === 'string' && Array.isArray(answers) && answers.length <= 17 && answers.every(a => typeof a === 'string' && a.length <= 160)) drafts.set(key, answers);
          }
        }
      } catch { /* Drafts still work for this page session. */ }
    }
    return drafts.get(id) || [];
  }
  function saveAnswer(id, index, value) {
    const answers = [...answersFor(id)];
    while (answers.length <= index) answers.push('');
    answers[index] = value.slice(0, 160);
    drafts.set(id, answers);
    try { localStorage.setItem(answerKey, JSON.stringify({ version: 1, questions: [...drafts] })); }
    catch { /* Keep the in-memory draft if browser storage is unavailable. */ }
  }
  function answerSlots(q, count) {
    const answers = answersFor(q.id);
    return Array.from({ length: Math.min(17, Math.max(1, count + 1)) }, (_, index) => {
      const letter = String.fromCharCode(65 + index);
      return `<label class="bluff-option"><span>${letter}</span><input type="text" data-bluff-slot="${index}" value="${escape(answers[index] || '')}" maxlength="160" autocomplete="off" aria-label="Answer ${letter}"></label>`;
    }).join('');
  }
  window.QUIZ_PRESENTATIONS = window.QUIZ_PRESENTATIONS || {};
  window.QUIZ_PRESENTATIONS['bluff-the-room'] = {
    id: 'bluff-the-room', matches: round => round.theme === 'bluff-the-room',
    background: () => '<div class="round-backdrop bluff-backdrop" aria-hidden="true"><div class="bluff-curtain bluff-curtain-left"></div><div class="bluff-curtain bluff-curtain-right"></div><div class="bluff-halo"></div></div>',
    intro(round, { number, imageSrc }) {
      return `<section class="bluff-intro"><div class="bluff-intro-copy"><p class="eyebrow">SET ${pad(number)}</p><h1>Bluff<br>the <em>Room.</em></h1><ol class="bluff-rules"><li><b>Invent a believable answer.</b> Hand your bluff to the host.</li><li><b>Vote for the truth</b> among the answers on screen.</li></ol><div class="bluff-score"><span><b>½</b> Find the truth</span><i>+</i><span><b>½</b> Per team fooled</span></div><p class="bluff-score-note">No maximum · 5 questions</p></div><div class="bluff-intro-art"><img src="${escape(safeURL(imageSrc || round.image))}" alt="A theatrical game-show sign with overlapping cards labelled Fact and Fiction"></div></section>`;
    },
    question(q, round, { ordinal, total, teams = [] }) {
      if (!q.bluff || q.media.kind !== 'none') return null;
      const question = escape(q.text).replace(/_{3,}|&lt;BLANK&gt;/g, '<span class="bluff-blank" aria-label="blank">?</span>');
      const src = safeURL(q.answerImage), source = safeURL(q.answerSource);
      const clip = q.bluff.answerVideo;
      const clipSrc = safeURL(clip?.src);
      const mediaCredit = safeURL(clip?.source || q.bluff.imageSource || q.answerSource);
      const media = clipSrc
        ? `<video id="bluff-answer-video" src="${escape(clipSrc)}" poster="${escape(src)}" controls playsinline preload="none" aria-label="${escape(q.answerAlt)}"></video>`
        : `<img src="${escape(src)}" alt="${escape(q.answerAlt || 'Answer illustration')}" decoding="async">`;
      return `<section class="question-slide bluff-question">
        <div class="question-meta"><p class="eyebrow">BLUFF THE ROOM</p><span class="question-number">${pad(ordinal)} <i>/</i> ${pad(total)}</span></div>
        <div class="bluff-board">
          <div class="bluff-statement"><h1>${question}</h1>
          <div id="answer" class="bluff-answer" role="status" hidden><div class="bluff-answer-text">${escape(q.answer)}</div><p class="answer-detail">${escape(q.answerDetail)}</p>${source ? `<a class="bluff-source" href="${escape(source)}" target="_blank" rel="noopener noreferrer" tabindex="-1">Source ↗</a>` : ''}</div></div>
          <section class="bluff-options" aria-label="Answer options"><h2>Answers</h2><div class="bluff-option-list">${answerSlots(q, teams.length)}</div></section>
          <figure id="answer-photo" class="bluff-proof" hidden><div class="bluff-proof-media">${media}</div><figcaption><span>${escape(clip?.caption || 'THE PHOTOGRAPHIC EVIDENCE')}</span>${mediaCredit ? `<a href="${escape(mediaCredit)}" target="_blank" rel="noopener noreferrer" tabindex="-1">${escape(q.answerCredit)} ↗</a>` : `<span>${escape(q.answerCredit)}</span>`}${clipSrc ? '<span class="bluff-play-hint">PRESS P TO PLAY / PAUSE · SOUND ON</span>' : '<button type="button" class="bluff-enlarge" data-photo-enlarge aria-haspopup="dialog">⛶ Enlarge picture</button>'}</figcaption></figure>
        </div>
        <div class="question-actions"><span></span><button class="answer-button" id="reveal" aria-expanded="false" aria-controls="answer answer-photo">Reveal answer <span>↗</span></button></div>
        ${!clipSrc && src ? window.QuizPhotoViewer.markup(src, 'answer photograph') : ''}
      </section>`;
    },
    onReveal(q, revealed) {
      const root = document.getElementById('stage');
      root.querySelector('.bluff-source')?.setAttribute('tabindex', revealed ? '0' : '-1');
      const video = root.querySelector('#bluff-answer-video');
      if (!revealed && video) {video.pause(); if (video.readyState) video.currentTime = 0;}
    },
    action(action, q) {
      if (action !== 'play' || !q?.bluff) return false;
      const root = document.getElementById('stage');
      const video = root.querySelector('#bluff-answer-video');
      // Consume P even while sealed so the global player cannot leak the answer.
      if (video && root.querySelector('.bluff-question')?.classList.contains('is-revealed')) {
        if (video.paused) video.play().catch(() => {
          const hint = root.querySelector('.bluff-play-hint');
          if (hint) hint.textContent = 'Could not play this clip. Try the video controls or source link.';
        });
        else video.pause();
      }
      return true;
    },
    mount(q, round, options) {
      if (!q.bluff || q.media.kind !== 'none') return null;
      const root = document.getElementById('stage');
      const video = root.querySelector('#bluff-answer-video');
      const cleanup = root.querySelector('.photo-viewer') ? window.QuizPhotoViewer.mount(root, options) : null;
      const list = root.querySelector('.bluff-option-list');
      let teamCount = options?.teamStore?.snapshot().teams.length;
      const stopTeams = options?.teamStore?.subscribe(state => {
        if (teamCount === state.teams.length) return;
        teamCount = state.teams.length;
        list.innerHTML = answerSlots(q, teamCount);
      });
      const save = event => {
        if (!event.target.matches('[data-bluff-slot]')) return;
        saveAnswer(q.id, Number(event.target.dataset.bluffSlot), event.target.value);
      };
      list.addEventListener('input', save);
      list.addEventListener('keydown', event => {
        if (event.key !== 'Enter' || !event.target.matches('[data-bluff-slot]')) return;
        event.preventDefault();
        const index = Number(event.target.dataset.bluffSlot);
        list.querySelector(`[data-bluff-slot="${index + 1}"]`)?.focus();
      });
      return () => {video?.pause(); cleanup?.(); stopTeams?.(); list.removeEventListener('input', save);};
    }
  };
})();
