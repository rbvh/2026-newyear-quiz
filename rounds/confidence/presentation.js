(() => {
  'use strict';
  const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeURL = value => {
    try { const url = new URL(value, location.href); return ['file:', 'http:', 'https:'].includes(url.protocol) ? url.href : ''; }
    catch { return ''; }
  };
  function photograph(q) {
    const src = escapeHTML(safeURL(q.media.src));
    if (q.confidence?.target === 'eiffel-second-floor' && q.media.src === 'media/confidence-candidates/eiffel-tower.jpg') {
      // The photo stays untouched. This SVG adds a destination label at its
      // native coordinates, so it remains aligned at any screen size.
      return `<svg class="cf-photo-image" viewBox="0 0 1920 1439" role="img" aria-label="Eiffel Tower with nearby buildings for scale; an arrow marks the second-floor platform"><image href="${src}" width="1920" height="1439"/><g fill="none" stroke="#102c37" stroke-width="12"><path d="M1000 608H1150"/><circle cx="1000" cy="608" r="10"/></g><g stroke="#c5f5d6" stroke-width="5" fill="none"><path d="M1000 608H1150"/><circle cx="1000" cy="608" r="10"/></g><rect x="1148" y="579" width="230" height="58" rx="8" fill="#102c37" stroke="#c5f5d6" stroke-width="3"/><text x="1263" y="617" text-anchor="middle" fill="#f0f8ee" font-family="Arial,sans-serif" font-size="28" font-weight="700">2ND FLOOR</text></svg>`;
    }
    return `<img class="cf-photo-image" src="${src}" alt="${escapeHTML(q.confidence?.photoAlt || 'Reference photograph for the estimate')}">`;
  }
  function stakes() {
    return window.QuizConfidence.bands.map(b => `<div class="cf-band"><span>${escapeHTML(b.name)}</span><strong>±${b.margin}%</strong><b>${b.points} ${b.points === 1 ? 'point' : 'points'}</b></div>`).join('');
  }
  window.QUIZ_PRESENTATIONS = window.QUIZ_PRESENTATIONS || {};
  window.QUIZ_PRESENTATIONS.confidence = {
    id: 'confidence', matches: round => round.theme === 'confidence',
    background: () => '<div class="round-backdrop cf-backdrop" aria-hidden="true"><div class="cf-grid"></div><div class="cf-scale"></div><div class="cf-orbit"></div></div>',
    question(q, round) {
      const hasPhoto = q.media.kind === 'image' && safeURL(q.media.src);
      const photo = hasPhoto ? photograph(q) : '';
      const numericAnswer = /^\d+(?:\.\d+)?(?:\s|$)/.test(q.answer) ? Number.parseFloat(q.answer) : NaN;
      const ranges = window.QuizConfidence.bands.map(b => {
        const range = window.QuizConfidence.acceptedRange(numericAnswer, b.margin);
        return range ? `<tr><th scope="row">${escapeHTML(b.name)} <span>±${b.margin}%</span></th><td>${range.low.toLocaleString('en-GB')}–${range.high.toLocaleString('en-GB')}</td><td>+${b.points} / −${b.points}</td></tr>` : '';
      }).join('');
      const source = q.answerSource ? `<a href="${escapeHTML(safeURL(q.answerSource))}" target="_blank" rel="noopener noreferrer">${escapeHTML(q.answerCredit || 'Answer source')} ↗</a>` : escapeHTML(q.answerCredit || '');
      const photoLabel = q.confidence?.target === 'eiffel-second-floor' ? 'Climb to the marked second-floor platform' : q.confidence?.photoAlt || 'Reference photograph';
      const photoCaption = q.confidence?.photoAlt ? `<figcaption>${escapeHTML(q.confidence.photoAlt)}</figcaption>` : '';
      return `<section class="question-slide cf-question"><div class="question-meta"><p class="eyebrow">HOW SURE ARE YOU?</p><span class="question-number">ESTIMATE <i>×</i> CONFIDENCE</span></div><div class="cf-layout"><div class="cf-copy"><h1>${escapeHTML(q.text)}</h1><div class="cf-brief"><p class="cf-instructions">Write one whole-number estimate.<br>Choose your confidence.</p><div class="cf-bands">${stakes()}</div><p class="cf-margin-note">Your margin is a percentage of the true answer.</p></div><div id="answer" class="cf-answer" hidden><p class="eyebrow">THE ANSWER</p><div class="answer-text">${escapeHTML(q.answer)}</div><p class="answer-detail">${escapeHTML(q.answerDetail || '')}</p>${ranges ? `<table class="cf-ranges"><caption>Accepted guesses${q.confidence?.unit ? ` · ${escapeHTML(q.confidence.unit)}` : ''} · inclusive</caption><thead><tr><th scope="col">Confidence</th><th scope="col">Guess</th><th scope="col">Hit / miss</th></tr></thead><tbody>${ranges}</tbody></table>` : ''}<div class="cf-credit">${source}</div></div></div>${hasPhoto ? `<figure class="cf-photo">${photo}${photoCaption}<button class="cf-enlarge" data-cf-enlarge type="button" aria-haspopup="dialog">⛶ Enlarge image</button></figure>` : `<div class="cf-placeholder"><img src="${escapeHTML(safeURL(round.image))}" alt="Three estimate ranges with a shared centre"></div>`}</div><div class="question-actions"><p class="cf-scoring"><span>INSIDE YOUR MARGIN</span> Win your stake <i>·</i> <span>OUTSIDE</span> Lose your stake</p><button class="answer-button" id="reveal" aria-expanded="false" aria-controls="answer">Reveal answer <span>↗</span></button></div>${hasPhoto ? `<dialog class="cf-viewer" aria-label="Enlarged reference photograph"><div class="cf-viewer-bar"><p>${escapeHTML(photoLabel)}</p><button type="button" data-cf-close>Close · Esc</button></div>${photo}</dialog>` : ''}</section>`;
    },
    mount(q, round, { pauseTimer = () => {} } = {}) {
      const root = document.getElementById('stage');
      const dialog = root.querySelector('.cf-viewer');
      if (!dialog) return null;
      root.querySelector('[data-cf-enlarge]').addEventListener('click', () => { pauseTimer(); dialog.showModal(); });
      dialog.querySelector('[data-cf-close]').addEventListener('click', () => dialog.close());
      return () => { if (dialog.open) dialog.close(); };
    }
  };
})();
