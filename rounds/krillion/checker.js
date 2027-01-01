// Shared answer field and result UI for quiz slides and standalone practice.
(() => {
  'use strict';
  const baseURL = new URL('./', document.currentScript.src);
  const DIVE_TIERS = window.KrillionTiers.tiers;
  const REVEAL_PREFERENCE = 'krillion-dive-reveal-v1';
  const DIVE_TIMING = { start: 400, move: 650, pause: 350, settle: 950 };
  let widgetNumber = 0;
  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  function createChecker(container, { onMatch } = {}) {
    const diveSound = window.KrillionDiveSound?.create();
    container.classList.add('krillion-widget');
    container.innerHTML = `<form class="krillion-form"><label>Your answer<input class="krillion-input" name="answer" placeholder="What comes to mind?" maxlength="200" autocomplete="off" autocapitalize="off" spellcheck="false" required disabled></label><button class="krillion-check" disabled>Check answer ↗</button></form><div class="krillion-answer-options"><p class="krillion-help">Small spelling slips are okay. Press Enter to check.</p><label class="krillion-reveal-setting"><input class="krillion-reveal-toggle" type="checkbox">Dive reveal</label></div><p class="krillion-motion-note" hidden>Reduced motion is on. Enable Dive reveal to see the sinking animation.</p><p class="krillion-status" role="status"></p><div class="krillion-error" role="alert" hidden><p></p><button class="krillion-retry" type="button">Try loading again</button></div><section class="krillion-result" aria-label="Answer result" aria-live="polite" aria-atomic="true" hidden></section>`;
    const input = container.querySelector('.krillion-input');
    const helpId = `krillion-help-${++widgetNumber}`;
    container.querySelector('.krillion-help').id = helpId;
    input.setAttribute('aria-describedby', helpId);
    const check = container.querySelector('.krillion-check');
    const status = container.querySelector('.krillion-status');
    const errorBox = container.querySelector('.krillion-error');
    const resultBox = container.querySelector('.krillion-result');
    const revealToggle = container.querySelector('.krillion-reveal-toggle');
    const abyssButton = element('button', 'krillion-reveal-abyss', 'Reveal abyss answers');
    abyssButton.type = 'button';
    abyssButton.disabled = true;
    abyssButton.setAttribute('aria-haspopup', 'dialog');
    container.querySelector('.krillion-answer-options').insertBefore(abyssButton, revealToggle.parentElement);
    const abyssDialog = element('dialog', 'krillion-abyss-dialog');
    abyssDialog.id = `krillion-abyss-${widgetNumber}`;
    abyssButton.setAttribute('aria-controls', abyssDialog.id);
    const abyssHeading = element('h2', '', 'The abyss');
    abyssHeading.id = `${abyssDialog.id}-title`;
    abyssDialog.setAttribute('aria-labelledby', abyssHeading.id);
    const abyssClose = element('button', 'krillion-abyss-close', 'Close');
    abyssClose.type = 'button';
    abyssClose.autofocus = true;
    abyssClose.addEventListener('click', () => abyssDialog.close());
    const abyssHeader = element('div', 'krillion-abyss-heading');
    abyssHeader.append(abyssHeading, abyssClose);
    const abyssPrompt = element('p', 'krillion-abyss-prompt');
    const abyssNote = element('p', 'krillion-abyss-note');
    const abyssList = element('ul', 'krillion-abyss-list');
    abyssList.setAttribute('aria-live', 'polite');
    abyssDialog.append(abyssHeader, abyssPrompt, abyssNote, abyssList);
    container.append(abyssDialog);
    const motionNote = container.querySelector('.krillion-motion-note');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let revealPreference = null;
    try {
      const saved = localStorage.getItem(REVEAL_PREFERENCE);
      if (saved === 'on' || saved === 'off') revealPreference = saved;
    } catch { /* The toggle still works for this question without storage. */ }
    function updateRevealPreference() {
      revealToggle.checked = revealPreference === 'on' || (revealPreference === null && !reducedMotion.matches);
      container.dataset.diveMotion = revealPreference === 'on' ? 'enabled' : 'system';
      motionNote.hidden = !reducedMotion.matches || revealToggle.checked;
    }
    updateRevealPreference();
    reducedMotion.addEventListener('change', updateRevealPreference);
    let worker;
    let question;
    let requestId = 0;
    let ready = false;
    let checking = false;
    let destroyed = false;
    let cancelDive = () => {};
    let pendingReveal = null;

    function stopDive() {
      diveSound?.stop();
      cancelDive();
      cancelDive = () => {};
      pendingReveal = null;
      resultBox.removeAttribute('aria-busy');
    }

    function setEnabled(enabled) {
      input.disabled = !enabled && !checking;
      input.readOnly = checking;
      check.disabled = !enabled;
      abyssButton.disabled = !ready || checking;
      check.textContent = checking ? 'Checking…' : 'Check answer ↗';
    }

    function showError(message) {
      stopDive();
      abyssDialog.close();
      container.classList.remove('has-active-dive');
      ready = false;
      checking = false;
      setEnabled(false);
      status.textContent = '';
      errorBox.querySelector('p').textContent = message;
      errorBox.hidden = false;
    }

    function presentResult(result, guess) {
      stopDive();
      const depth = result.status === 'match' ? DIVE_TIERS.findIndex(tier => tier.key === result.entry.tier) : -1;
      if (depth < 0) {
        checking = false;
        setEnabled(true);
        renderResult(result, guess);
        return;
      }

      const animated = revealToggle.checked;
      checking = animated;
      setEnabled(!animated);
      if (animated) check.textContent = 'Diving…';
      container.classList.add('has-active-dive');
      resultBox.replaceChildren();
      resultBox.classList.add('has-dive-result');
      resultBox.dataset.kind = 'diving';
      resultBox.setAttribute('aria-busy', 'true');
      resultBox.hidden = false;
      const dive = element('div', 'krillion-dive');
      // Announce the completed result, rather than every intermediate tier.
      dive.setAttribute('aria-hidden', 'true');
      const ocean = element('div', 'krillion-dive-ocean');
      ocean.setAttribute('aria-hidden', 'true');
      ocean.style.setProperty('--dive-move-duration', `${DIVE_TIMING.move}ms`);
      ocean.innerHTML = '<div class="krillion-dive-surface"></div><div class="krillion-dive-line"></div><i class="krillion-dive-bubble"></i><i class="krillion-dive-bubble"></i><i class="krillion-dive-bubble"></i><div class="krillion-dive-marker"><svg viewBox="0 0 42 32" focusable="false"><path d="M10 15C11 4 25 3 30 12L37 10L34 17L38 23L29 21C24 30 12 27 10 18L4 24M11 16L3 13M18 22L17 29M23 23L24 29M28 20L31 26" fill="#f2b1a3" stroke="#ffd5c8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="15" cy="12" r="2" fill="#0a2638"/><path d="M11 10Q4 5 1 8M12 9Q9 0 3 2" fill="none" stroke="#ffd5c8" stroke-width="1.2" stroke-linecap="round"/></svg></div>';
      const levels = DIVE_TIERS.map((tier, index) => {
        const level = element('div', 'krillion-dive-level');
        level.style.setProperty('--level', index + 1);
        level.append(element('span', 'krillion-depth-name', tier.name), element('span', 'krillion-depth-points', String(tier.points)));
        ocean.append(level);
        return level;
      });
      const copy = element('div', 'krillion-dive-copy');
      const caption = element('p', 'krillion-dive-caption', 'HOW DEEP WILL IT GO?');
      const answer = element('h2', 'krillion-dive-answer', result.entry.answer);
      const tier = element('div', 'krillion-dive-tier', 'Below the surface…');
      const hint = element('p', 'krillion-dive-hint', 'Deeper answers earn more points.');
      copy.append(caption, answer, tier, hint);
      dive.append(ocean, copy);
      resultBox.append(dive);
      status.textContent = animated ? 'Diving to reveal your answer’s rarity…' : '';

      let timeout;
      let cancelled = false;
      let completed = false;
      const later = (callback, delay) => {
        timeout = setTimeout(() => { if (!cancelled && !destroyed) callback(); }, delay);
      };
      const finish = (instant = false) => {
        if (completed || destroyed) return;
        if (instant) diveSound?.stop();
        else diveSound?.finish();
        completed = true;
        cancelled = true;
        clearTimeout(timeout);
        cancelDive = () => {};
        pendingReveal = null;
        const verified = question.source === 'official';
        dive.classList.add('has-landed', 'is-complete');
        if (instant) dive.classList.add('is-instant');
        ocean.style.setProperty('--dive-level', depth + 1);
        levels.forEach((level, index) => {
          level.classList.toggle('is-passed', index <= depth);
          level.classList.toggle('is-current', index === depth);
        });
        caption.textContent = verified ? 'ANSWER ACCEPTED' : 'FOUND IN PLAYER SUBMISSIONS';
        tier.textContent = DIVE_TIERS[depth].name;
        const detail = [];
        if (result.corrected) detail.push(`Spelling matched from “${guess}”.`);
        if (!verified) detail.push('Estimated points. Answer not verified.');
        hint.textContent = detail.join(' · ');
        hint.hidden = !detail.length;
        const again = element('button', 'krillion-again', 'Try another answer');
        again.type = 'button';
        again.addEventListener('click', () => {
          resultBox.hidden = true;
          container.classList.remove('has-active-dive');
          input.value = '';
          input.focus();
        });
        copy.append(again);
        const score = element('div', 'krillion-score', String(result.entry.score));
        const unit = result.entry.score === 1 ? 'point' : 'points';
        score.append(element('small', '', `${verified ? '' : 'est. '}${unit} / 5`));
        copy.insertBefore(score, again);
        dive.removeAttribute('aria-hidden');
        resultBox.dataset.kind = 'match';
        resultBox.removeAttribute('aria-busy');
        status.textContent = '';
        checking = false;
        setEnabled(true);
        onMatch?.(result.entry);
      };
      const descend = index => {
        diveSound?.descend(index + 1);
        ocean.style.setProperty('--dive-level', index + 1);
        later(() => {
          levels[index].classList.add('is-passed');
          levels.forEach((level, position) => level.classList.toggle('is-current', position === index));
          tier.textContent = DIVE_TIERS[index].name;
          hint.textContent = index === 0 ? 'A little deeper…' : 'Still going…';
          if (index < depth) later(() => descend(index + 1), DIVE_TIMING.pause);
          else {
            hint.textContent = 'Found your depth.';
            dive.classList.add('has-landed');
            later(() => finish(), DIVE_TIMING.settle);
          }
        }, DIVE_TIMING.move);
      };
      cancelDive = () => { cancelled = true; clearTimeout(timeout); status.textContent = ''; };
      pendingReveal = { finish };
      if (animated) {
        diveSound?.start(DIVE_TIMING.start + (depth + 1) * DIVE_TIMING.move + depth * DIVE_TIMING.pause + DIVE_TIMING.settle);
        later(() => descend(0), DIVE_TIMING.start);
      }
      else finish(true);
    }

    function renderResult(result, guess) {
      container.classList.remove('has-active-dive');
      resultBox.classList.remove('has-dive-result');
      resultBox.replaceChildren();
      resultBox.dataset.kind = result.status;
      resultBox.hidden = false;
      if (result.status === 'match') {
        const verified = question.source === 'official';
        const copy = element('div', 'krillion-result-copy');
        copy.append(element('p', 'krillion-result-label', verified ? 'ANSWER ACCEPTED' : 'FOUND IN PLAYER SUBMISSIONS'));
        copy.append(element('h2', '', result.entry.answer));
        const detail = [window.KrillionTiers.label(result.entry.tier)];
        if (result.corrected) detail.push(`Spelling matched from “${guess}”.`);
        if (!verified) detail.push('Estimated points. Answer not verified.');
        copy.append(element('p', '', detail.join(' · ')));
        const again = element('button', 'krillion-again', 'Try another answer');
        again.type = 'button';
        again.addEventListener('click', () => {
          resultBox.hidden = true;
          input.value = '';
          input.focus();
        });
        copy.append(again);
        const score = element('div', 'krillion-score', String(result.entry.score));
        const unit = result.entry.score === 1 ? 'point' : 'points';
        score.append(element('small', '', `${verified ? '' : 'est. '}${unit} / 5`));
        resultBox.append(copy, score);
        onMatch?.(result.entry);
      } else if (result.status === 'ambiguous') {
        resultBox.append(element('h2', '', 'Which answer did you mean?'));
        resultBox.append(element('p', '', 'Choose yours, or edit your spelling.'));
        const choices = element('div', 'krillion-choices');
        result.candidates.forEach(entry => {
          const button = element('button', 'krillion-choice', entry.answer);
          button.type = 'button';
          button.addEventListener('click', () => {
            diveSound?.unlock();
            input.value = entry.answer;
            presentResult({ status: 'match', entry, corrected: true }, guess);
          });
          choices.append(button);
        });
        resultBox.append(choices);
        if (result.more) resultBox.append(element('p', '', 'More matches exist. Type a more precise answer if yours is missing.'));
      } else {
        resultBox.append(element('h2', '', result.status === 'empty' ? 'Type an answer first.' : 'No match in this answer list.'));
        resultBox.append(element('p', '', result.status === 'empty' ? 'Use letters, numbers, or the symbols + and #.' : 'Try a different spelling or another answer. This local list may not include every valid answer.'));
      }
    }

    function getWorker() {
      if (worker) return worker;
      worker = new Worker(new URL('worker.js?v=dive-5', baseURL));
      worker.onmessage = ({ data }) => {
        if (destroyed || data.id !== requestId) return;
        if (data.type === 'ready') {
          ready = true;
          setEnabled(true);
          status.textContent = '';
        } else if (data.type === 'error') {
          showError(`${data.message}\nCheck the rounds/krillion/answers folder, then try again.`);
        } else if (data.type === 'result') {
          presentResult(data.result, data.guess);
        } else if (data.type === 'abyss') {
          abyssList.replaceChildren(...data.answers.map(answer => element('li', '', answer)));
          abyssNote.textContent = data.answers.length
            ? `${data.answers.length === 1 ? '1 answer' : `${data.answers.length} answers`} · ${DIVE_TIERS.at(-1).points} points${question.source === 'official' ? '' : ' (estimated; player submissions, unverified)'}`
            : 'No abyss answers in this question’s answer list.';
          abyssList.removeAttribute('aria-busy');
        }
      };
      worker.onerror = event => {
        event.preventDefault();
        worker?.terminate();
        worker = null;
        if (!destroyed) showError('The answer checker could not start. Try loading again, or reload this page.');
      };
      return worker;
    }

    function load(nextQuestion) {
      if (destroyed) return;
      stopDive();
      container.classList.remove('has-active-dive');
      question = nextQuestion;
      requestId++;
      ready = false;
      checking = false;
      abyssDialog.close();
      abyssList.replaceChildren();
      setEnabled(false);
      input.value = '';
      resultBox.hidden = true;
      resultBox.replaceChildren();
      errorBox.hidden = true;
      container.querySelector('.krillion-retry').hidden = false;
      if (!question) { showError('This Krillion question is missing from the catalog. Check the question ID in the round settings.'); return; }
      if (location.protocol === 'file:') {
        showError('To check answers, serve the quiz folder locally:\npython3 -m http.server 8000 --bind 127.0.0.1\nThen open http://localhost:8000.');
        container.querySelector('.krillion-retry').hidden = true;
        return;
      }
      status.textContent = `Loading ${question.count.toLocaleString()} answers…`;
      try {
        getWorker().postMessage({ type: 'load', id: requestId, path: new URL(question.path, baseURL).href, count: question.count });
      } catch {
        showError('The answer checker could not start. Reload the page using the local web server.');
      }
    }

    container.querySelector('.krillion-form').addEventListener('submit', event => {
      event.preventDefault();
      if (!ready || checking || !input.value.trim()) return;
      diveSound?.unlock();
      checking = true;
      setEnabled(false);
      status.textContent = '';
      resultBox.hidden = true;
      worker.postMessage({ type: 'check', id: requestId, guess: input.value.trim() });
    });
    input.addEventListener('input', () => { resultBox.hidden = true; });
    abyssButton.addEventListener('click', () => {
      if (!ready || checking) return;
      abyssPrompt.textContent = question.prompt;
      abyssNote.textContent = 'Revealing the deepest answers…';
      abyssList.replaceChildren();
      abyssList.setAttribute('aria-busy', 'true');
      abyssDialog.showModal();
      worker.postMessage({ type: 'reveal-abyss', id: requestId });
    });
    revealToggle.addEventListener('change', () => {
      revealPreference = revealToggle.checked ? 'on' : 'off';
      try { localStorage.setItem(REVEAL_PREFERENCE, revealPreference); } catch { /* Session-only preference. */ }
      updateRevealPreference();
      if (!revealToggle.checked && pendingReveal) {
        pendingReveal.finish(true);
      }
    });
    container.querySelector('.krillion-retry').addEventListener('click', () => load(question));

    return {
      load,
      destroy() {
        destroyed = true;
        stopDive();
        diveSound?.destroy();
        abyssDialog.close();
        reducedMotion.removeEventListener('change', updateRevealPreference);
        worker?.terminate();
        worker = null;
        container.replaceChildren();
      }
    };
  }

  function pictureSource(src) {
    if (typeof src !== 'string' || !src.trim()) return null;
    try {
      const url = new URL(src, baseURL);
      return ['http:', 'https:', 'file:'].includes(url.protocol) ? url.href : null;
    } catch { return null; }
  }

  // Shared configuration for practice and presentation; relative picture paths
  // are always resolved against this directory, regardless of the host page.
  const mediaSettings = window.KRILLION_MEDIA ? Promise.resolve(window.KRILLION_MEDIA)
    : location.protocol === 'file:' ? Promise.resolve({})
    : fetch(new URL('media.json', baseURL)).then(response => response.ok ? response.json() : {}).catch(() => ({}));

  function mountPicture(container, questionId) {
    let active = true;
    mediaSettings.then(settings => {
      const picture = settings?.[questionId];
      const src = pictureSource(picture?.src);
      if (!active || !src) return;
      const figure = element('figure', 'krillion-picture');
      const image = element('img');
      image.alt = typeof picture.alt === 'string' ? picture.alt : 'Picture for this question';
      image.onload = () => { if (active) figure.hidden = false; };
      image.onerror = () => { figure.hidden = true; };
      figure.hidden = true;
      figure.append(image);
      if (typeof picture.caption === 'string' && picture.caption) figure.append(element('figcaption', '', picture.caption));
      container.append(figure);
      image.src = src;
    });
    return () => { active = false; container.replaceChildren(); };
  }

  window.Krillion = { createChecker, mountPicture, baseURL };
})();
