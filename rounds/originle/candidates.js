(() => {
  'use strict';
  const notes = {
    sofia: 'Optional tiebreaker after the finish slide. Welcome and reveal are fixed; choose five of the seven later clues.',
    leena: 'The kitchen, full-moon holidays, landscapes and religious mix allow several South and Southeast Asian guesses before the clues come together.',
    aya: 'Lebanon · Day 1. The welcome is fixed on the intro slide. Choose five of the seven later hints; the guest’s own reveal plays at the end.',
    jordan: 'Jamaica · Day 7. Language comes first: source clue 5, followed by 3, 6, 7, 8.'
  };
  const create = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const mediaURL = src => new URL('../../' + src, location.href).href;
  const pauseOtherVideos = active => document.querySelectorAll('video').forEach(video => {
    if (video !== active) video.pause();
  });
  const rounds = Object.values(window.QUIZ_ROUNDS).filter(round => round.presentation === 'originle');
  rounds.forEach(round => {
    const guest = window.ORIGINLE_GUESTS[round.originleGuest];
    let draft = window.OriginleSelection.read(guest.id, round.selectedClues);
    const section = create('section', 'host-guest');
    section.id = guest.id;
    const anchor = create('a', '', `${guest.name} · ${guest.country}`);
    anchor.href = '#' + guest.id;
    document.querySelector('.host-nav').append(anchor);
    const header = create('header', 'host-guest-header');
    const title = create('div');
    title.append(create('p', 'host-eyebrow', round.name.toUpperCase()), create('h2', '', `${guest.name} · ${guest.country}`));
    title.append(create('p', 'host-note', notes[guest.id] || 'Choose five clues that make a satisfying progression.'));
    const source = create('a', 'host-source', 'Original guest on Originle ↗');
    source.href = guest.source;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    title.append(source);
    const controls = create('div', 'host-selection-controls');
    const count = create('strong', 'host-count');
    const save = create('button', 'host-save', 'Use these five');
    const reset = create('button', 'host-reset', 'Reset to planned order');
    save.type = reset.type = 'button';
    const status = create('p', 'host-save-status');
    status.setAttribute('role', 'status');
    controls.append(count, save, reset, status);
    header.append(title, controls);
    const fixed = create('details', 'host-fixed-clips');
    fixed.append(create('summary', '', 'Welcome and reveal videos · always included'));
    const fixedGrid = create('div', 'host-clips host-bookend-grid');
    const videoFor = (clip, label) => {
      const player = create('div', 'host-player');
      const video = create('video');
      video.src = mediaURL(clip.src);
      if (clip.poster) video.poster = mediaURL(clip.poster);
      video.controls = true;
      video.playsInline = true;
      video.muted = false;
      video.volume = 1;
      video.preload = 'none';
      video.setAttribute('aria-label', label);
      if (clip.captions) {
        const track = create('track');
        track.kind = 'subtitles'; track.label = 'English'; track.srclang = 'en'; track.src = mediaURL(clip.captions);
        video.append(track);
      }
      const actions = create('div', 'host-video-actions');
      const play = create('button', 'host-video-play', '▶ Play with sound');
      const sound = create('button', 'host-video-sound');
      play.type = sound.type = 'button';
      const error = create('p', 'host-video-error');
      error.hidden = true;
      error.setAttribute('role', 'status');
      let lastVolume = 1;
      const audible = () => !video.muted && video.volume > 0;
      function updateControls() {
        if (video.volume > 0) lastVolume = video.volume;
        play.textContent = video.paused ? '▶ Play with sound' : 'Ⅱ Pause';
        play.setAttribute('aria-label', `${video.paused ? 'Play with sound' : 'Pause'}: ${label}`);
        sound.textContent = audible() ? 'Mute' : 'Enable sound';
        sound.setAttribute('aria-label', `${audible() ? 'Mute' : 'Enable'} sound: ${label}`);
      }
      function enableSound() {
        video.muted = false;
        if (video.volume === 0) video.volume = lastVolume;
        updateControls();
      }
      play.addEventListener('click', () => {
        if (!video.paused) { video.pause(); return; }
        // Keep unmuting and play in the click itself for browser audio permission.
        pauseOtherVideos(video);
        enableSound();
        if (video.ended) video.currentTime = 0;
        error.hidden = true;
        video.play().catch(failure => {
          if (failure.name === 'AbortError' && video.paused) return;
          error.textContent = 'Could not play this clip. Try Play with sound again.';
          error.hidden = false;
          updateControls();
        });
      });
      sound.addEventListener('click', () => {
        if (audible()) video.muted = true;
        else enableSound();
        updateControls();
      });
      ['play', 'pause', 'ended', 'volumechange'].forEach(event => video.addEventListener(event, updateControls));
      updateControls();
      actions.append(play, sound);
      player.append(video, actions, error);
      return player;
    };
    [[guest.intro, 'Welcome · intro slide'], [guest.reveal, 'Reveal · after the five guesses']].forEach(([clip, label]) => {
      const card = create('article', 'host-clip');
      card.append(videoFor(clip, `${guest.name}: ${label}`), create('p', 'host-fixed-label', label));
      fixedGrid.append(card);
    });
    fixed.append(fixedGrid);
    const grid = create('div', 'host-clips');
    const order = create('div', 'host-clue-order');
    const orderList = create('ol', 'host-order-list');
    orderList.setAttribute('aria-label', `${guest.name}: playback order`);
    order.append(create('h3', 'host-clue-heading', 'Playback order'), orderList);
    const inputs = [];
    function update(message = '') {
      count.textContent = `${draft.length} / 5 selected`;
      save.disabled = draft.length !== 5;
      inputs.forEach(input => { input.checked = draft.includes(Number(input.value)); input.closest('.host-clip').classList.toggle('is-selected', input.checked); });
      orderList.replaceChildren(...draft.map((number, index) => {
        const clue = guest.clues.find(clue => clue.number === number);
        const item = create('li');
        item.dataset.clue = String(number);
        item.tabIndex = -1;
        item.append(create('span', 'host-order-title', `${index + 1}. ${String(number).padStart(2, '0')} · ${clue.title}`));
        const moves = create('div', 'host-order-moves');
        [['↑', -1, 'earlier'], ['↓', 1, 'later']].forEach(([symbol, offset, direction]) => {
          const button = create('button', '', symbol);
          button.type = 'button';
          button.disabled = index + offset < 0 || index + offset >= draft.length;
          button.setAttribute('aria-label', `Move clue ${number}, ${clue.title}, ${direction}`);
          button.addEventListener('click', () => {
            [draft[index], draft[index + offset]] = [draft[index + offset], draft[index]];
            update('Playback order updated. Use these five to save.');
            [...orderList.children].find(item => item.dataset.clue === String(number)).focus();
          });
          moves.append(button);
        });
        item.append(moves);
        return item;
      }));
      status.textContent = message;
    }
    guest.clues.filter(clue => clue.number > 1).forEach(clue => {
      const card = create('article', 'host-clip');
      const video = videoFor(clue, `${guest.name}: ${clue.title}`);
      const label = create('label', 'host-clip-label');
      const input = create('input');
      input.type = 'checkbox'; input.value = String(clue.number);
      inputs.push(input);
      label.append(input, create('span', '', `${String(clue.number).padStart(2, '0')} · ${clue.title}`));
      input.addEventListener('change', () => {
        const number = Number(input.value);
        draft = input.checked ? [...draft, number] : draft.filter(selected => selected !== number);
        update(draft.length === 5 ? 'Ready to save.' : draft.length < 5 ? `Select ${5 - draft.length} more to make five.` : `Unselect ${draft.length - 5} to make five.`);
      });
      card.append(video, label, create('p', 'host-duration', clue.duration ? `${Math.round(clue.duration)} seconds` : 'Video clue'));
      grid.append(card);
    });
    save.addEventListener('click', () => {
      try {
        window.OriginleSelection.write(guest.id, draft);
        update('Saved. Reload the quiz tab to use these clues.');
      } catch {
        status.textContent = 'Could not save. Open this page through the local quiz server and allow browser storage.';
      }
    });
    reset.addEventListener('click', () => { draft = [...round.selectedClues]; update('Planned order restored. Use these five to save.'); });
    section.append(header, order, fixed, create('h3', 'host-clue-heading', 'Choose five of these seven clues'), grid);
    document.getElementById('guests').append(section);
    update();
  });
  // Only one person speaks at a time while the host compares clues.
  document.addEventListener('play', event => {
    if (event.target.tagName !== 'VIDEO' || event.target.paused) return;
    pauseOtherVideos(event.target);
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) document.querySelectorAll('video').forEach(video => video.pause());
  });
})();
