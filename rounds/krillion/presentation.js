(() => {
  'use strict';
  const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const byId = new Map(window.KRILLION_QUESTIONS.map(question => [question.id, question]));
  const tierLegend = window.KrillionTiers.tiers.map(tier => `${escapeHTML(tier.name)} ${tier.points}`).join(' · ');
  window.QUIZ_PRESENTATIONS = window.QUIZ_PRESENTATIONS || {};
  window.QUIZ_PRESENTATIONS.krillion = {
    id: 'krillion',
    matches: round => round.theme === 'krillion',
    background: () => '<div class="round-backdrop krillion-ocean" aria-hidden="true"></div>',
    intro: () => '<section class="krillion-intro" aria-label="Krillion round introduction"><h1>Krillion</h1></section>',
    question(q, round, { ordinal, total }) {
      return `<section class="question-slide krillion-question"><div class="question-meta"><p class="eyebrow round-label"><span class="tiny-dot"></span>${escapeHTML(round.name)}</p><span class="question-number">${String(ordinal).padStart(2, '0')} / ${String(total).padStart(2, '0')}</span></div><div class="krillion-question-content"><h1>${escapeHTML(q.text)}</h1><p class="krillion-instruction">Name one answer. The rarer it is, the more points it earns.</p><div class="krillion-slide-picture"></div><div class="krillion-slide-checker"></div><p class="krillion-tier-hint">${tierLegend}</p></div></section>`;
    },
    mount(q) {
      const checker = window.Krillion.createChecker(document.querySelector('.krillion-slide-checker'));
      checker.load(byId.get(q.krillionId));
      const clearPicture = window.Krillion.mountPicture(document.querySelector('.krillion-slide-picture'), q.krillionId);
      return () => { checker.destroy(); clearPicture(); };
    }
  };
})();
