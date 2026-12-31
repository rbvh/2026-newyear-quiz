(() => {
  'use strict';
  window.QuizSoundCheck = {
    markup() {
      return `<section class="sound-check">
        <div class="sound-check-copy"><p class="eyebrow"><span class="tiny-dot"></span> BEFORE WE BEGIN</p><h1>Sound<br><em>check.</em></h1><p class="sound-check-intro">Let’s make sure everyone can hear.</p><p class="sound-check-instructions">Play the test sound. You should hear three short beeps.<br>Adjust your TV or speaker volume until it’s comfortable.</p>
          <div class="sound-check-controls"><button class="next-button" id="sound-check-play" type="button" aria-pressed="false" aria-controls="sound-check-audio">▶ Play test sound</button><label class="sound-check-volume" for="sound-check-volume">Test volume <output id="sound-check-level" for="sound-check-volume">100%</output><input id="sound-check-volume" type="range" min="0" max="100" value="100" step="1" aria-label="Test sound volume"></label></div>
          <p class="sound-check-status" id="sound-check-status" role="status" aria-live="polite">Press play, or use P on your keyboard.</p><button class="quiet-button sound-check-continue" id="sound-check-continue" type="button">Ready? Continue to the quiz <span>→</span></button>
        </div>
        <div class="sound-check-art" aria-hidden="true"><div class="sound-check-ring"></div><div class="sound-check-speaker"><svg viewBox="0 0 180 180" fill="none"><path d="M80 48 48 73H29v34h19l32 25V48Z" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path class="sound-check-wave" d="M101 67a33 33 0 0 1 0 46m17-64a58 58 0 0 1 0 82m17-100a84 84 0 0 1 0 118" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></div><div class="sound-check-dots"><i></i><i></i><i></i></div><p>ONE, TWO, THREE.</p></div>
        <audio id="sound-check-audio" src="features/sound-check/test-tone.wav" preload="metadata"></audio>
      </section>`;
    },
    mount(root, { onContinue }) {
      const section = root.querySelector('.sound-check');
      const audio = root.querySelector('#sound-check-audio');
      const play = root.querySelector('#sound-check-play');
      const volume = root.querySelector('#sound-check-volume');
      const level = root.querySelector('#sound-check-level');
      const status = root.querySelector('#sound-check-status');
      const update = () => {
        const playing = !audio.paused && !audio.ended;
        section.classList.toggle('is-playing', playing);
        play.textContent = playing ? 'Ⅱ Pause test sound' : '▶ Play test sound';
        play.setAttribute('aria-pressed', String(playing));
      };
      const onPlay = () => {update(); status.textContent = 'Playing — listen for three short beeps.';};
      const onPause = () => {update(); if (!audio.ended) status.textContent = 'Test paused. Press play to continue.';};
      const onEnded = () => {update(); status.textContent = 'Test finished. Heard all three? You’re ready to play.';};
      const onError = () => {update(); status.textContent = 'Could not load the test sound. Refresh the page and try again.';};
      const onVolume = () => {
        volume.value = String(Math.round(audio.volume * 100));
        level.value = `${volume.value}%`;
      };
      const toggle = () => {
        if (!audio.paused) {audio.pause(); return;}
        if (audio.ended) audio.currentTime = 0;
        audio.play().catch(onError);
      };
      const changeVolume = () => {audio.volume = Number(volume.value) / 100;};
      play.addEventListener('click', toggle);
      volume.addEventListener('input', changeVolume);
      root.querySelector('#sound-check-continue').addEventListener('click', onContinue);
      audio.addEventListener('play', onPlay);
      audio.addEventListener('pause', onPause);
      audio.addEventListener('ended', onEnded);
      audio.addEventListener('error', onError);
      audio.addEventListener('volumechange', onVolume);
      return () => {
        audio.pause();
        audio.removeEventListener('play', onPlay);
        audio.removeEventListener('pause', onPause);
        audio.removeEventListener('ended', onEnded);
        audio.removeEventListener('error', onError);
        audio.removeEventListener('volumechange', onVolume);
        play.removeEventListener('click', toggle);
        volume.removeEventListener('input', changeVolume);
        root.querySelector('#sound-check-continue').removeEventListener('click', onContinue);
      };
    }
  };
})();
