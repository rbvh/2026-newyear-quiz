(() => {
  'use strict';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeURL = value => {
    if (!value) return '';
    try { const url = new URL(value, location.href); return ['file:', 'http:', 'https:'].includes(url.protocol) ? url.href : ''; }
    catch { return ''; }
  };
  const pad = number => String(number).padStart(2, '0');
  window.QUIZ_PRESENTATIONS = window.QUIZ_PRESENTATIONS || {};
  window.QUIZ_PRESENTATIONS['mystery-objects'] = {
    id: 'mystery-objects',
    matches: round => round.theme === 'mystery-objects',
    background: () => '<div class="round-backdrop mo-backdrop" aria-hidden="true"><div class="mo-panelling"></div><div class="mo-spotlight"></div></div>',
    intro(round, { number, imageSrc }) {
      const scoring = round.mysteryScoring;
      const hard = scoring?.maximum > scoring?.base;
      const rule = hard ? `Most objects: ${scoring.base} point. The hard one: ${scoring.maximum} points.` : 'One point for each correct use.';
      const ticket = hard ? `5 OBJECTS <i>·</i> ${scoring.total} POINTS` : '5 OBJECTS <i>·</i> 1 POINT EACH';
      return `<section class="mo-intro"><div class="mo-intro-copy"><p class="eyebrow">SET ${pad(number)} <span>·</span> THE CURIOSITY CABINET</p><h1>What on<br>earth <em>is it?</em></h1><p class="mo-tagline">Five curious objects. Five hidden purposes.</p><p class="mo-instructions">Look closely. Work out what each object was used for.<br>Write down its use — a description is enough.<br>${escape(rule)}</p><div class="mo-admission"><span>ADMIT ONE CURIOUS MIND</span><strong>${ticket}</strong></div></div><div class="mo-intro-art"><img src="${escape(safeURL(imageSrc || round.image))}" alt="An illustrated glass cabinet of curious shapes with brass specimen labels"><p>THE COLLECTION <span>№ ${pad(number)}</span> OBJECTS OF UNKNOWN PURPOSE</p></div></section>`;
    },
    question(q, round, { ordinal, total }) {
      if (!q.mysteryObject || q.media.kind !== 'image') return null;
      const label = `Object ${pad(ordinal)}`;
      const src = safeURL(q.media.src);
      const source = safeURL(q.answerSource);
      const licence = safeURL(q.mysteryObject.licenceURL);
      const answerSrc = safeURL(q.answerImage);
      const clip = q.mysteryObject.answerVideo;
      const clipSrc = safeURL(clip?.src);
      const points = q.mysteryObject.points;
      const pointLabel = `${points} ${points === 1 ? 'point' : 'points'}`;
      const badge = points > 1 ? `<div class="mo-hard-badge" aria-label="Hard one, ${pointLabel}"><span>HARD ONE</span><strong>${points}</strong><span>POINTS</span></div>` : '';
      const context = clipSrc
        ? `<div id="answer-photo" class="mo-context-video" hidden><video id="mo-answer-video" src="${escape(clipSrc)}" poster="${escape(safeURL(clip.poster))}" controls playsinline preload="none" aria-label="${escape(clip.description)}"></video><p>A SIMILAR MACHINE IN ACTION <span>·</span> PRESS P TO PLAY / PAUSE</p></div>`
        : answerSrc ? `<div id="answer-photo" class="mo-context-photo" hidden><img src="${escape(answerSrc)}" alt="${escape(q.answerAlt || 'Historical illustration of the apparatus in use')}" decoding="async"><p>HISTORICAL ILLUSTRATION · A SIMILAR MACHINE IN USE</p></div>` : '';
      const clipSource = safeURL(clip?.source);
      return `<section class="question-slide mo-question">
        <div class="question-meta"><p class="eyebrow">THE CURIOSITY CABINET</p><span class="question-number">OBJECT ${pad(ordinal)} <i>/</i> ${pad(total)}</span></div>
        <div class="mo-exhibit">
          <figure class="mo-photo${context ? ' mo-has-context' : ''}${clipSrc ? ' mo-has-video' : ''}">
            <img src="${escape(src)}" alt="${label}: identify what this museum object was used for" decoding="async">
            ${context}<span class="mo-inventory" aria-hidden="true">EXHIBIT ${pad(ordinal)}</span>${badge}
            <button class="mo-enlarge" data-photo-enlarge type="button" aria-haspopup="dialog">⛶ Enlarge ${answerSrc ? 'image' : 'object'}</button>
          </figure>
          <div class="mo-label-column"><span class="mo-label-number" aria-hidden="true">${pad(ordinal)}</span><h1>${escape(q.text)}</h1>
            <div class="mo-sealed"><span class="mo-label-rule"></span><p>Study the shape.<br> Imagine the job.</p><span class="mo-point">${pointLabel.toUpperCase()} FOR THE USE</span></div>
            <div id="answer" class="mo-answer" role="status" hidden><p class="eyebrow">THE OBJECT${points > 1 ? ` · ${pointLabel.toUpperCase()}` : ''}</p><div class="mo-object-name">${escape(q.mysteryObject.name)}</div><p class="mo-use">${escape(q.answer)}</p><p class="answer-detail">${escape(q.answerDetail)}</p>
              <div class="mo-credit">${clipSource ? `<a href="${escape(clipSource)}" target="_blank" rel="noopener noreferrer">${escape(clip.credit)} ↗</a>` : ''}${answerSrc && q.mysteryObject.answerImageCredit ? `<p>${escape(q.mysteryObject.answerImageCredit)}</p>` : ''}${source ? `<a href="${escape(source)}" target="_blank" rel="noopener noreferrer">${escape(q.answerCredit || 'Museum record')} ↗</a>` : escape(q.answerCredit)}${licence ? `<a href="${escape(licence)}" target="_blank" rel="noopener noreferrer">${escape(q.mysteryObject.imageLicence)} ↗</a>` : ''}</div>
            </div>
          </div>
        </div>
        <div class="question-actions"><span class="mo-look-hint">Describe what it did. The name is optional.</span><button class="answer-button" id="reveal" aria-expanded="false" aria-controls="answer${context ? ' answer-photo' : ''}">Reveal answer <span>↗</span></button></div>
        ${window.QuizPhotoViewer.markup(src, label)}
      </section>`;
    },
    onReveal(q, revealed) {
      const root = document.getElementById('stage');
      const video = root.querySelector('#mo-answer-video');
      if (!video) return;
      root.querySelector('[data-photo-enlarge]').hidden = revealed;
      if (!revealed) { video.pause(); if (video.readyState) video.currentTime = 0; }
    },
    action(action, q) {
      if (action !== 'play' || !q?.mysteryObject?.answerVideo) return false;
      const root = document.getElementById('stage');
      const video = root.querySelector('#mo-answer-video');
      // A hidden answer must never start playing through the global P shortcut.
      if (video && root.querySelector('.mo-question').classList.contains('is-revealed')) {
        if (video.paused) video.play().catch(() => {
          if (!root.querySelector('.mo-video-error')) video.after(Object.assign(document.createElement('p'), { className: 'mo-video-error', textContent: 'Could not play the demonstration. Try the video controls or open the source link.' }));
        });
        else video.pause();
      }
      return true;
    },
    mount(q, round, options) {
      if (!q.mysteryObject || q.media.kind !== 'image') return null;
      const root = document.getElementById('stage');
      const button = root.querySelector('[data-photo-enlarge]');
      const video = root.querySelector('#mo-answer-video');
      const syncPhoto = () => {
        const answerVisible = root.querySelector('.mo-question').classList.contains('is-revealed');
        const image = root.querySelector('.photo-viewer-canvas img');
        image.src = safeURL(answerVisible && q.answerImage ? q.answerImage : q.media.src);
        image.alt = answerVisible && q.answerImage ? (q.answerAlt || 'Historical illustration of the apparatus in use') : 'Enlarged mystery object';
      };
      button.addEventListener('click', syncPhoto, true);
      const cleanup = window.QuizPhotoViewer.mount(root, options);
      return () => { video?.pause(); button.removeEventListener('click', syncPhoto, true); cleanup(); };
    }
  };
})();
