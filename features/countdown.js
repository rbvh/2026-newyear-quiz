/* Shared optional countdown for every question presentation. */
(function (root) {
  'use strict';

  const formatTime = seconds => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  function validateDuration(duration) {
    if (!Number.isInteger(duration) || duration < 0 || duration > 3600) throw new Error('Timer duration must be 0–3600 whole seconds.');
  }

  function dialPosition(remainingMs, duration) {
    const elapsed = Math.max(0, Math.min(duration, duration - remainingMs / 1000));
    const cycle = elapsed > 0 && elapsed % 60 === 0 ? 60 : elapsed % 60;
    return { angle: elapsed * 6, lit: Math.floor(cycle) };
  }

  function clockFace() {
    const ticks = Array.from({ length: 60 }, (_, i) => `<line class="countdown-tick ${i % 5 === 0 ? 'major' : ''}" data-tick="${i}" x1="160" y1="${i % 5 === 0 ? 40 : 33}" x2="160" y2="23" transform="rotate(${i * 6} 160 160)"/>`).join('');
    return `<svg class="countdown-dial" viewBox="0 0 320 320" aria-hidden="true"><circle class="clock-rim-outer" cx="160" cy="160" r="157"/><circle class="clock-rim-inner" cx="160" cy="160" r="148"/><circle class="clock-blue-face" cx="160" cy="160" r="142"/>${ticks}<g class="clock-labels"><text x="160" y="72">60</text><text x="255" y="168">15</text><text x="160" y="264">30</text><text x="65" y="168">45</text></g><circle class="clock-inner-ring" cx="160" cy="160" r="66"/><g class="countdown-hand"><path class="clock-hand-shadow" d="M156 186L151 58L160 37L169 58L164 186Z"/><path class="clock-hand-fill" d="M156 182L154 59L160 43L166 59L164 182Z"/></g><circle class="clock-hub-outer" cx="160" cy="160" r="13"/><circle class="clock-hub" cx="160" cy="160" r="6"/></svg>`;
  }

  class Clock {
    constructor({ duration = 60, now = () => performance.now(), schedule = fn => setInterval(fn, 100), cancel = id => clearInterval(id), onChange = () => {}, onCue = () => {} } = {}) {
      validateDuration(duration);
      Object.assign(this, { duration, now, schedule, cancel, onChange, onCue });
      this.remainingMs = duration * 1000;
      this.state = duration ? 'idle' : 'disabled';
      this.interval = null;
      this.warned = new Set();
      this.destroyed = false;
    }

    snapshot() {
      return {
        state: this.state, duration: this.duration, remainingMs: this.remainingMs,
        seconds: Math.ceil(this.remainingMs / 1000),
        fraction: this.duration ? this.remainingMs / (this.duration * 1000) : 0,
        expanded: !['idle', 'disabled'].includes(this.state)
      };
    }

    publish() { if (!this.destroyed) this.onChange(this.snapshot()); }

    stopInterval() {
      if (this.interval !== null) this.cancel(this.interval);
      this.interval = null;
    }

    start() {
      if (this.destroyed || !this.duration || this.state === 'running') return;
      if (!this.remainingMs) {
        this.remainingMs = this.duration * 1000;
        this.warned.clear();
      }
      this.state = 'running';
      this.deadline = this.now() + this.remainingMs;
      this.interval = this.schedule(() => this.tick());
      this.tick();
    }

    tick() {
      if (this.destroyed || this.state !== 'running') return;
      this.remainingMs = Math.max(0, this.deadline - this.now());
      const seconds = Math.ceil(this.remainingMs / 1000);
      if (!seconds) {
        this.state = 'expired';
        this.stopInterval();
        this.publish();
        this.onCue('finished', 0);
        return;
      }
      this.publish();
      // Emit only the current second, never a burst of missed ticks after lag.
      if (seconds <= 5 && !this.warned.has(seconds)) {
        this.warned.add(seconds);
        this.onCue('warning', seconds);
      }
    }

    pause() {
      if (this.destroyed || this.state !== 'running') return;
      this.remainingMs = Math.max(0, this.deadline - this.now());
      this.stopInterval();
      this.state = this.remainingMs ? 'paused' : 'expired';
      this.publish();
    }

    reset() {
      if (this.destroyed) return;
      this.stopInterval();
      this.remainingMs = this.duration * 1000;
      this.state = this.duration ? 'idle' : 'disabled';
      this.warned.clear();
      this.publish();
    }

    setDuration(duration) {
      if (this.destroyed) return;
      validateDuration(duration);
      this.duration = duration;
      this.reset();
    }

    toggle() { this.state === 'running' ? this.pause() : this.start(); }
    destroy() { this.stopInterval(); this.destroyed = true; }
  }

  function mount(stage, { duration = 60, unlockAudio = () => {}, onCue = () => {}, onTick = () => {}, stopAudio = () => {} } = {}) {
    if (!duration) return null;
    const panel = document.createElement('aside');
    panel.className = 'quiz-countdown';
    panel.setAttribute('aria-label', 'Question countdown');
    panel.innerHTML = `<div class="countdown-face"><p class="countdown-caption">TIMER</p>${clockFace()}<div id="timer-number" class="countdown-number" role="timer" aria-live="off"></div></div><div class="countdown-controls"><div class="countdown-presets" role="group" aria-label="Start a countdown"><button class="countdown-preset" type="button" data-duration="30">30s</button><button class="countdown-preset" type="button" data-duration="60">1 min</button></div><div class="countdown-playback"><button id="toggle-timer" class="countdown-toggle" type="button" hidden>Pause</button><button id="reset-timer" class="countdown-reset" type="button" aria-label="Reset timer" hidden>Reset</button></div></div><p class="countdown-announcement" role="status" aria-live="polite" aria-atomic="true"></p>`;
    stage.append(panel);
    stage.classList.add('has-countdown');
    const number = panel.querySelector('.countdown-number');
    const caption = panel.querySelector('.countdown-caption');
    const toggle = panel.querySelector('.countdown-toggle');
    const reset = panel.querySelector('.countdown-reset');
    const announcement = panel.querySelector('.countdown-announcement');
    const hand = panel.querySelector('.countdown-hand');
    const ticks = panel.querySelectorAll('.countdown-tick');
    const presets = panel.querySelectorAll('[data-duration]');
    let active = true;
    let lastPhase;
    const clock = new Clock({
      duration,
      onChange(snapshot) {
        onTick(snapshot);
        const warning = snapshot.seconds > 0 && snapshot.seconds <= 5 && snapshot.expanded;
        const phase = snapshot.state === 'expired' ? 'finished' : warning ? 'warning' : 'normal';
        stage.classList.toggle('countdown-expanded', snapshot.expanded);
        stage.classList.toggle('countdown-warning', phase === 'warning' && snapshot.state === 'running');
        stage.classList.toggle('countdown-finished', phase === 'finished');
        panel.dataset.state = snapshot.state;
        panel.dataset.phase = phase;
        const text = formatTime(snapshot.seconds);
        if (number.textContent !== text) number.textContent = text;
        number.setAttribute('aria-label', `${snapshot.seconds} seconds remaining`);
        const dial = dialPosition(snapshot.remainingMs, snapshot.duration);
        hand.style.transform = `rotate(${dial.angle}deg)`;
        ticks.forEach((tick, i) => tick.classList.toggle('is-lit', i === 0 ? dial.lit === 60 : i <= dial.lit));
        caption.textContent = snapshot.state === 'expired' ? 'TIME’S UP' : snapshot.state === 'paused' ? 'PAUSED' : warning ? 'FINAL FIVE SECONDS' : snapshot.state === 'idle' ? 'TIMER' : 'TIME REMAINING';
        toggle.textContent = snapshot.state === 'running' ? 'Pause' : snapshot.state === 'paused' ? 'Resume' : snapshot.state === 'expired' ? 'Restart' : 'Start timer';
        toggle.setAttribute('aria-label', `${toggle.textContent} ${snapshot.duration}-second timer`);
        toggle.hidden = !snapshot.expanded;
        reset.hidden = !snapshot.expanded;
        presets.forEach(button => {
          const seconds = Number(button.dataset.duration);
          button.setAttribute('aria-pressed', String(snapshot.duration === seconds));
          const label = `${snapshot.expanded ? 'Restart with' : 'Start'} ${seconds} seconds`;
          button.setAttribute('aria-label', label);
          button.title = label;
        });
        if (phase !== lastPhase) {
          announcement.textContent = phase === 'finished' ? 'Time’s up.' : phase === 'warning' ? `${snapshot.seconds} seconds remaining.` : '';
          lastPhase = phase;
        }
      },
      onCue(kind, seconds) { if (active) onCue(kind, seconds); }
    });
    function toggleTimer() {
      if (!active) return;
      // Unlock audio on the Start click/key press, before the final-five alert.
      if (clock.state !== 'running') {
        try { Promise.resolve(unlockAudio()).catch(() => {}); } catch { /* Visual countdown still works. */ }
      }
      if (clock.state === 'running') stopAudio();
      clock.toggle();
    }
    toggle.addEventListener('click', toggleTimer);
    presets.forEach(button => button.addEventListener('click', () => {
      if (!active) return;
      stopAudio();
      clock.setDuration(Number(button.dataset.duration));
      toggleTimer();
    }));
    reset.addEventListener('click', () => { stopAudio(); clock.reset(); });
    clock.publish();
    return {
      toggle: toggleTimer,
      pause() { stopAudio(); clock.pause(); },
      destroy() {
        active = false;
        clock.destroy();
        stopAudio();
        panel.remove();
        stage.classList.remove('has-countdown', 'countdown-expanded', 'countdown-warning', 'countdown-finished');
      }
    };
  }

  const api = { Clock, formatTime, dialPosition, mount };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.QuizCountdown = api;
})(globalThis);
