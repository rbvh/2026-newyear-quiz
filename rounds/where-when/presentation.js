(() => {
  'use strict';
  const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeURL = value => {
    try { const url = new URL(value, location.href); return ['file:', 'http:', 'https:'].includes(url.protocol) ? url.href : ''; }
    catch { return ''; }
  };
  const pad = number => String(number).padStart(2, '0');

  window.QUIZ_PRESENTATIONS = window.QUIZ_PRESENTATIONS || {};
  window.QUIZ_PRESENTATIONS['where-when'] = {
    id: 'where-when',
    matches: round => round.theme === 'where-when',
    background: () => '<div class="round-backdrop ww-backdrop" aria-hidden="true"><div class="ww-grain"></div><div class="ww-film-edge ww-film-left"></div><div class="ww-film-edge ww-film-right"></div><div class="ww-registration"></div></div>',
    intro(round, { number, imageSrc }) {
      return `<section class="ww-intro"><div class="ww-intro-copy"><p class="eyebrow">ROUND ${pad(number)} <span>·</span> THE PHOTO ARCHIVE</p><h1>Where<br><em>&amp; when?</em></h1><p class="ww-tagline">Five photographs. A country and a year.</p><p class="ww-instructions">Look for the details. Think about the moment.<br>Write down where and when each photo was taken.</p><div class="ww-answer-pair"><span><b>01</b> COUNTRY</span><span><b>02</b> YEAR</span></div></div><div class="ww-intro-art"><img src="${escapeHTML(safeURL(imageSrc || round.image))}" alt="An illustrated photographic negative with a globe and a clock"><p>PLACES CHANGE <span>·</span> MOMENTS REMAIN</p></div></section>`;
    },
    question(q, round, { ordinal, total }) {
      const label = `PHOTOGRAPH ${pad(ordinal)}`;
      const src = safeURL(q.media.src);
      // Keep the normal answer editor authoritative: split the displayed answer,
      // rather than duplicating country/year in hidden custom metadata.
      const parts = q.answer.split(' · ');
      const answer = parts.length === 2
        ? `<div class="ww-facts"><div><span>COUNTRY</span><strong>${escapeHTML(parts[0])}</strong></div><div><span>YEAR</span><strong class="ww-year">${escapeHTML(parts[1])}</strong></div></div>`
        : `<div class="ww-custom-answer">${escapeHTML(q.answer)}</div>`;
      const source = q.answerSource ? `<a href="${escapeHTML(safeURL(q.answerSource))}" target="_blank" rel="noopener noreferrer">${escapeHTML(q.answerCredit || 'Source')} ↗</a>` : escapeHTML(q.answerCredit || '');
      return `<section class="question-slide ww-question"><div class="question-meta"><h1 class="ww-prompt">${escapeHTML(q.text)}</h1><span class="question-number">${label} <i>/</i> ${pad(total)}</span></div><div class="ww-photo-layout"><figure class="ww-photo"><img src="${escapeHTML(src)}" alt="Photograph ${pad(ordinal)}: identify the country and year" decoding="async"><button class="ww-enlarge" data-photo-enlarge type="button" aria-haspopup="dialog">⛶ Enlarge image</button></figure><div class="ww-answer-column"><div id="answer" class="ww-answer" hidden><p class="eyebrow">THE MOMENT REVEALED</p>${answer}<p class="answer-detail">${escapeHTML(q.answerDetail || '')}</p><div class="ww-credit">${source}</div></div></div></div><div class="question-actions"><span class="ww-look-hint">A country. A year. Look a little closer.</span><button class="answer-button" id="reveal" aria-expanded="false" aria-controls="answer">Reveal answer <span>↗</span></button></div>${window.QuizPhotoViewer.markup(src, label)}</section>`;
    },
    mount(q, round, options) {
      return window.QuizPhotoViewer.mount(document.getElementById('stage'), options);
    }
  };
})();
