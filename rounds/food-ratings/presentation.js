(() => {
  'use strict';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeURL = value => {
    try { const url = new URL(value, location.href); return ['file:', 'http:', 'https:'].includes(url.protocol) ? url.href : ''; }
    catch { return ''; }
  };
  const pad = number => String(number).padStart(2, '0');
  const countries = { AUS: 'Australia', BOL: 'Bolivia', BRA: 'Brazil', CAM: 'Cambodia', CAN: 'Canada', CHN: 'China', CZE: 'Czechia', ENG: 'England', ESP: 'Spain', FIN: 'Finland', FRA: 'France', GER: 'Germany', IDN: 'Indonesia', IRL: 'Ireland', JPN: 'Japan', MEX: 'Mexico', NIR: 'Northern Ireland', POL: 'Poland', POR: 'Portugal', SCO: 'Scotland', USA: 'United States', VIE: 'Vietnam', WAL: 'Wales' };
  const button = '<button class="answer-button" id="reveal" aria-expanded="false" aria-controls="answer">Reveal answer <span>↗</span></button>';
  window.QUIZ_PRESENTATIONS = window.QUIZ_PRESENTATIONS || {};
  window.QUIZ_PRESENTATIONS['food-ratings'] = {
    id: 'food-ratings',
    matches: round => round.theme === 'food-ratings',
    background: () => '<div class="round-backdrop food-backdrop" aria-hidden="true"><div class="food-checks food-checks-left"></div><div class="food-checks food-checks-right"></div></div>',
    intro(round, { number, imageSrc }) {
      return `<section class="food-intro"><div class="food-intro-copy"><p class="eyebrow">SET ${pad(number)} <span>·</span> THE CROWD HAS SPOKEN</p><h1>Rate the<br><em>Plate.</em></h1><p class="food-tagline">Good taste is a matter of opinion.</p><p class="food-instructions">Two photos. Which food has the higher Scrandle rating?<br>Write down <b>A</b> or <b>B</b> for each pair.</p><div class="food-menu-stamp"><span>FIVE PAIRS</span><span>ONE POINT EACH</span></div></div><div class="food-intro-art"><img src="${escape(safeURL(imageSrc || round.image))}" alt="Two illustrated dinner plates marked A and B on a checkered tablecloth"><p>ON TONIGHT’S MENU <span>·</span> YOUR BEST GUESS</p></div></section>`;
    },
    question(q, round, { ordinal, total }) {
      // Preserve custom questions that previously occupied this placeholder slot.
      if (!q.foodRatings) return null;
      const items = q.foodRatings.items;
      const high = Math.max(...items.map(item => item.rating));
      const plates = items.map((item, index) => {
        const side = index ? 'B' : 'A';
        const winner = item.rating === high;
        // Earlier browser saves predate venue/country fields. Match their frozen
        // source photo so locations appear without replacing saved content.
        const source = window.FOOD_RATINGS_POOL?.pairs.find(pair => pair.id === q.foodRatings.pairId)?.items.find(food => food.images_new.includes(item.imageSource));
        const venue = item.venue ?? source?.club;
        const code = item.country ?? source?.country;
        const location = [venue, countries[code] || code].filter(Boolean).join(' · ');
        return `<figure class="food-plate ${winner ? 'food-winner' : 'food-loser'}"><div class="food-photo"><img src="${escape(safeURL(item.image))}" alt="${side}: ${escape(item.title)}${item.subtitle ? `, ${escape(item.subtitle)}` : ''}" decoding="async"><span class="food-side">${side}</span><div class="food-rating"><span class="food-result-label">${winner ? '✓ HIGHER RATED' : '✕ LOWER RATED'}</span><strong>${item.rating.toFixed(2)}<span>%</span></strong><span class="food-rating-label">SCRANDLE RATING</span></div></div><figcaption><h2>${escape(item.title)}</h2>${item.subtitle ? `<p>${escape(item.subtitle)}</p>` : ''}${location ? `<p class="food-location">${escape(location)}</p>` : ''}</figcaption></figure>`;
      }).join('');
      return `<section class="question-slide food-question"><div class="question-meta"><div><p class="eyebrow">RATE THE PLATE</p><h1 class="food-prompt">${escape(q.text)}</h1></div><span class="question-number">PAIR ${pad(ordinal)} <i>/</i> ${pad(total)}</span></div><div class="food-plates">${plates}<span class="food-versus" aria-hidden="true">or</span></div><div class="food-result-row"><div class="food-answer-space"><div id="answer" class="food-answer" role="status" hidden><strong>${escape(q.answer)}</strong><span>${escape(q.answerDetail)}</span></div><span class="food-write-hint">Write down A or B.</span></div>${button}</div></section>`;
    }
  };
})();
