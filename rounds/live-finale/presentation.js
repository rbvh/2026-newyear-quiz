(() => {
  'use strict';
  const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sessions = new Map();
  let controller;
  const artwork = item => `<img src="${escape(item.poster)}" alt="${escape(item.photoAlt || `${item.title} challenge`)}">`;
  window.QUIZ_PRESENTATIONS = window.QUIZ_PRESENTATIONS || {};
  window.QUIZ_PRESENTATIONS['live-finale'] = {
    id: 'live-finale', matches: round => round.theme === 'live-finale',
    background: () => '<div class="round-backdrop finale-backdrop" aria-hidden="true"><div class="finale-halo"></div><span>Ⅲ</span></div>',
    intro() {
      return `<section class="finale-intro"><p class="eyebrow">THE FINAL AUCTION</p><h1>Your turn<span>.</span></h1><p class="finale-intro-deck">You’ve seen the records. Now back your team.</p><div class="finale-lineup">${window.QuizFinale.challenges.map((item, i) => `<article>${artwork(item)}<div><span>0${i + 1} / ${escape(item.people)}</span><h2>${escape(item.title)}</h2><p>${item.mode === 'time' ? 'Lowest time wins the bid.' : 'Highest count wins the bid.'}</p></div></article>`).join('')}</div><div class="finale-house-rules"><p><b>01</b> Nominate your champion(s) before bidding.</p><p><b>02</b> Win the auction. Get one attempt.</p></div></section>`;
    },
    question(q, round, { ordinal = 1 } = {}) {
      const item = q.finale;
      const diagram = item.diagram;
      return `<section class="question-slide finale-question finale-${escape(item.id)}" data-phase="ready"><div class="question-meta"><p class="eyebrow"><span class="tiny-dot"></span>THE FINAL AUCTION</p><span class="finale-small">${String(ordinal).padStart(2, '0')} / 03</span></div><div class="finale-grid"><figure class="finale-photo">${artwork(item)}<figcaption>${escape(item.people)}</figcaption></figure><div class="finale-brief"><p class="finale-bid-direction">${item.mode === 'time' ? 'BID THE TIME DOWN' : 'BID THE NUMBER UP'}</p><h1>${escape(q.text)}</h1><ol>${item.rules.map(rule => `<li>${escape(rule)}</li>`).join('')}</ol>${diagram ? `<button class="finale-diagram" type="button" data-photo-enlarge><img src="${escape(diagram)}" alt="Six steps to fold the required paper dart"><span>Folding diagram ↗</span></button>` : ''}<p class="finale-props">${escape(item.props)}</p><div class="finale-timing"><div class="finale-timer-heading"><p class="finale-status" role="status" aria-live="polite">READY WHEN YOU ARE</p><span>${item.mode === 'time' ? 'STOPWATCH' : 'ONE MINUTE'}</span></div><output class="finale-clock" role="timer" aria-live="off">${item.mode === 'time' ? '0.00 s' : '01:00'}</output>${item.mode === 'time' ? '' : '<div class="finale-meter"><span></span></div>'}<div class="finale-timer-controls"><button type="button" class="answer-button finale-primary">${item.mode === 'time' ? 'Start stopwatch' : 'Start attempt'}</button>${item.mode === 'time' ? '<button type="button" class="finale-pause" hidden>Pause</button>' : ''}<button class="finale-reset" type="button" hidden>↺ Reset</button></div><p class="finale-shortcut">SPACE / P / T · ${item.mode === 'time' ? 'START / STOP AT RELEASE' : 'START / PAUSE'}</p></div></div></div>${diagram ? window.QuizPhotoViewer.markup(diagram, 'Paper-plane folding pattern') : ''}</section>`;
    },
    action(action) {
      if (!controller || !['reveal', 'play', 'timer', 'pause'].includes(action)) return false;
      if (action === 'pause') controller.pause(); else controller.primary();
      return true;
    },
    mount(q, round, { pauseTimer, playCue = () => {} }) {
      const root = document.querySelector('.finale-question'), item = q.finale;
      const primary = root.querySelector('.finale-primary'), reset = root.querySelector('.finale-reset');
      const pause = root.querySelector('.finale-pause');
      const status = root.querySelector('.finale-status');
      let lastStatus;
      const local = window.QuizFinale.createTimer({ challenge: item, initial: sessions.get(q.id), onCue: playCue, onChange(s) {
        sessions.set(q.id, s); root.dataset.phase = s.phase;
        reset.hidden = s.phase === 'ready';
        if (pause) pause.hidden = s.phase !== 'running';
        primary.textContent = s.phase === 'running' ? item.mode === 'time' ? 'Plane released — stop' : 'Pause attempt' : s.phase === 'paused' ? 'Resume' : s.phase === 'finished' ? 'Start again' : item.mode === 'time' ? 'Start stopwatch' : 'Start attempt';
        const message = s.phase === 'running' ? 'GO!' : s.phase === 'paused' ? 'PAUSED' : s.phase === 'finished' ? item.mode === 'time' ? 'RELEASED · CHECK THE TWO-METRE FLIGHT' : item.id === 'sticky-notes' ? 'HANDS AWAY · WAIT FIVE SECONDS, THEN COUNT' : 'TIME’S UP · COUNT THE CATCHES' : 'READY WHEN YOU ARE';
        if (message !== lastStatus) { status.textContent = message; lastStatus = message; }
        root.querySelector('.finale-clock').textContent = item.mode === 'time' ? `${(s.elapsedMs / 1000).toFixed(2)} s` : `${String(Math.floor(Math.ceil(s.remainingMs / 1000) / 60)).padStart(2, '0')}:${String(Math.ceil(s.remainingMs / 1000) % 60).padStart(2, '0')}`;
        const meter = root.querySelector('.finale-meter span');
        if (meter) meter.style.width = `${100 * s.remainingMs / s.limitMs}%`;
      } });
      controller = local;
      primary.addEventListener('click', local.primary);
      reset.addEventListener('click', local.reset);
      pause?.addEventListener('click', local.pause);
      const closeViewer = item.diagram ? window.QuizPhotoViewer.mount(root, { pauseTimer: () => { pauseTimer(); local.pause(); } }) : () => {};
      return () => { closeViewer(); local.destroy(); if (controller === local) controller = null; };
    }
  };
})();
