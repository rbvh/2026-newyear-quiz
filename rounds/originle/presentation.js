(() => {
  'use strict';
  const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function mediaURL(value) {
    if (!value) return '';
    try { const url = new URL(value, location.href); return ['http:', 'https:', 'file:'].includes(url.protocol) ? escapeHTML(url.href) : ''; }
    catch { return ''; }
  }
  const pad = number => String(number).padStart(2, '0');
  const words = number => ({ 1: 'One', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven' })[number] || String(number);
  const progress = (step, total) => `<ol class="originle-progress" aria-label="${step > total ? 'All clues complete' : `Hint ${step} of ${total}`}">${Array.from({ length: total }, (_, index) => `<li class="${index + 1 === step ? 'is-current' : index + 1 < step ? 'is-seen' : ''}"${index + 1 === step ? ' aria-current="step"' : ''}>${pad(index + 1)}</li>`).join('')}</ol>`;
  function film(clip, label, caption, button = '▶ Play clip') {
    return `<figure class="originle-film"><div class="originle-film-screen"><video class="originle-video" src="${mediaURL(clip.src)}" controls playsinline preload="metadata"${clip.poster ? ` poster="${mediaURL(clip.poster)}"` : ''} aria-label="${escapeHTML(label)}">${clip.captions ? `<track kind="subtitles" src="${mediaURL(clip.captions)}" srclang="en" label="English" default>` : ''}</video></div><figcaption><span>${escapeHTML(caption)}</span><button class="originle-play" type="button">${escapeHTML(button)}</button></figcaption><p class="originle-playback-note" role="status" hidden></p></figure>`;
  }
  function mountVideo({ pauseTimer = () => {}, revealOnEnd = false } = {}) {
    const video = document.querySelector('.originle-video');
    if (!video) return () => {};
    const play = document.querySelector('.originle-play');
    const note = document.querySelector('.originle-playback-note');
    const initialLabel = play.textContent;
    let active = true;
    const showSubtitles = () => {
      for (const track of video.textTracks) if (track.kind === 'subtitles') track.mode = 'showing';
    };
    showSubtitles();
    video.addEventListener('loadedmetadata', showSubtitles, { once: true });
    video.addEventListener('play', () => { pauseTimer(); play.textContent = 'Ⅱ Pause clip'; note.hidden = true; });
    video.addEventListener('pause', () => { play.textContent = video.ended ? '↻ Replay clip' : initialLabel; });
    video.addEventListener('ended', () => {
      play.textContent = '↻ Replay clip';
      if (revealOnEnd && document.getElementById('answer')?.hidden) document.getElementById('reveal')?.click();
    });
    const unavailable = () => {
      if (!active) return;
      note.textContent = 'Could not play this clip. Check that the video is available and try again.';
      note.hidden = false;
    };
    video.addEventListener('error', unavailable);
    play.addEventListener('click', async () => {
      if (!video.paused) { video.pause(); return; }
      if (video.ended) video.currentTime = 0;
      try { await video.play(); } catch { unavailable(); }
    });
    const hide = () => { if (document.hidden) video.pause(); };
    document.addEventListener('visibilitychange', hide);
    return () => {
      active = false;
      video.removeEventListener('loadedmetadata', showSubtitles);
      document.removeEventListener('visibilitychange', hide);
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  }

  window.QUIZ_PRESENTATIONS = window.QUIZ_PRESENTATIONS || {};
  window.QUIZ_PRESENTATIONS.originle = {
    id: 'originle',
    matches: round => round.theme === 'originle',
    background: () => '<div class="round-backdrop originle-atlas" aria-hidden="true"><div class="originle-map-lines"></div><div class="originle-route"></div></div>',
    intro(round, { number }) {
      const guest = window.ORIGINLE_GUESTS[round.originleGuest];
      const count = round.clueCount;
      const heading = round.slot === 'tiebreaker' ? 'OPTIONAL TIEBREAKER' : `${round.slot === 'standalone' ? 'STANDALONE' : 'ROUND'} ${pad(number)}`;
      return `<section class="originle-intro originle-intro-with-video"><div class="originle-intro-copy"><p class="eyebrow">${heading} <span>·</span> MEET ${escapeHTML(guest.name.toUpperCase())}</p><h1>Originle<span>.</span></h1><p class="originle-intro-tagline">One guest. ${escapeHTML(words(count).toLowerCase())} clues. Where are they from?</p><p class="originle-intro-rules">Meet the guest, then write down a country after each clue.<br>Your ${escapeHTML(words(count).toLowerCase())} answer lines start on the next slide.<br>Keep your earlier answers. You can repeat the same country.</p><div class="originle-scoring"><strong>0.5</strong><span>points for every correct line<br><b>${count * 0.5} points maximum</b></span></div></div>${film(guest.intro, `${guest.name}: welcome video`, `MEET ${guest.name} · WELCOME`, '▶ Play welcome')}</section>`;
    },
    mountIntro(round, context) {
      document.getElementById('next').innerHTML = 'First clue <span>→</span>';
      return mountVideo(context);
    },
    question(q, round) {
      q = window.OriginleSelection.resolve(q);
      const reveal = q.originleRole === 'reveal';
      const countWord = words(q.originleTotal).toLowerCase();
      const clip = { src: q.media.src, poster: q.originlePoster, captions: q.originleCaptions };
      const answer = reveal ? `<div id="answer" class="originle-answer" hidden><p class="eyebrow">${escapeHTML(q.originleName)} IS FROM</p><div class="answer-text">${escapeHTML(q.answer)}</div><p class="answer-detail">${escapeHTML(q.answerDetail)}</p><a class="originle-credit" href="${mediaURL(q.answerSource)}" target="_blank" rel="noopener noreferrer">${escapeHTML(q.answerCredit)} ↗</a></div>` : '';
      const instruction = reveal
        ? `<p class="originle-write-line">Pens down. Let’s find out.</p><p class="originle-reminder">Play the guest’s reveal, then score your ${countWord} answer lines.</p>`
        : `<p class="originle-write-line">Answer line <strong>${q.originleStep}</strong> of ${q.originleTotal}</p><p class="originle-reminder">${q.originleStep === 1 ? 'Make your first guess. A hunch is enough.' : 'Keep your earlier answers. Still sure? Write the same country again.'}</p>`;
      return `<section class="question-slide originle-question${reveal ? ' originle-reveal' : ''}"><div class="question-meta"><p class="eyebrow round-label"><span class="tiny-dot"></span>ORIGINLE <span>·</span> ${escapeHTML(q.originleName)}</p><span class="question-number">${reveal ? 'THE REVEAL' : `HINT ${pad(q.originleStep)} / ${pad(q.originleTotal)}`}</span></div><div class="originle-question-layout">${film(clip, `${q.originleName}: ${q.originleTitle}`, reveal ? 'THE REVEAL' : `${pad(q.originleStep)} / ${q.originleTitle}`, reveal ? '▶ Play reveal' : '▶ Play clip')}<div class="originle-question-copy">${progress(q.originleStep, q.originleTotal)}<h1>${escapeHTML(q.text)}</h1>${instruction}${answer}<p class="originle-points">0.5 points per correct line <span>·</span> ${q.originleTotal * 0.5} points maximum</p></div></div><div class="question-actions originle-actions"><span>${reveal ? `No new answer to write. Check your ${countWord} guesses.` : 'Watch with sound, then start the timer.'}</span>${reveal ? '<button class="answer-button" id="reveal" aria-expanded="false" aria-controls="answer">Show country <span>↗</span></button>' : `<span class="originle-answer-later">Country revealed after all ${countWord} clues</span>`}</div></section>`;
    },
    mount(q, round, context) {
      if (q.originleRole === 'clue') {
        document.getElementById('next').innerHTML = q.originleStep < q.originleTotal ? 'Next clue <span>→</span>' : 'Reveal guest <span>→</span>';
      }
      return mountVideo({ ...context, revealOnEnd: q.originleRole === 'reveal' });
    }
  };
})();
