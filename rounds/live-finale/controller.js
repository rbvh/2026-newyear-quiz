(() => {
  'use strict';
  function judge(challenge, bid, actual, flew = true, timedOut = false) {
    if (!Number.isFinite(actual) || actual < 0) throw new Error('Enter a valid result.');
    if (challenge.mode === 'count' && !Number.isInteger(actual)) throw new Error('Enter a whole number.');
    return challenge.mode === 'time' ? !timedOut && flew && actual <= bid : actual >= bid;
  }
  function createController({ challenge, initial, now = () => performance.now(), requestFrame = requestAnimationFrame, cancelFrame = cancelAnimationFrame, onChange = () => {}, onCue = () => {} }) {
    let data = { phase: 'auction', team: '', bid: challenge.defaultBid, stake: 4, elapsedMs: 0, timedOut: false, actual: null, points: null, ...initial };
    if (data.phase === 'running') data.phase = 'paused';
    let frame = null, startedAt = 0, offset = data.elapsedMs, active = true;
    const limit = () => (challenge.mode === 'time' ? data.bid : challenge.seconds) * 1000;
    const snapshot = () => ({ ...data, remainingMs: Math.max(0, limit() - data.elapsedMs), limitMs: limit() });
    const emit = () => { if (active) onChange(snapshot()); };
    const cancel = () => { if (frame !== null) cancelFrame(frame); frame = null; };
    function tick() {
      cancel();
      if (!active || data.phase !== 'running') return;
      data.elapsedMs = Math.min(limit(), offset + Math.max(0, now() - startedAt));
      if (data.elapsedMs >= limit()) {
        data.phase = 'judging'; data.timedOut = true;
        onCue('record-end');
      } else frame = requestFrame(tick);
      emit();
    }
    function lock({ team, bid, stake }) {
      if (data.phase !== 'auction') return;
      if (typeof team !== 'string' || !team.trim() || team.length > 100) throw new Error('Enter the winning team and champion.');
      const max = challenge.mode === 'time' ? 120 : 500;
      if (!Number.isFinite(bid) || bid < 1 || bid > max || (challenge.mode === 'count' && !Number.isInteger(bid))) throw new Error(`Enter a ${challenge.mode === 'count' ? 'whole-number ' : ''}bid from 1 to ${max}.`);
      if (!Number.isInteger(stake) || stake < 1 || stake > 20) throw new Error('Choose a stake from 1 to 20 points.');
      Object.assign(data, { team: team.trim(), bid, stake, phase: 'ready' }); emit();
    }
    function pause() {
      if (data.phase !== 'running') return;
      tick(); cancel();
      if (data.phase === 'running') data.phase = 'paused';
      emit();
    }
    function primary() {
      if (!active) return;
      if (data.phase === 'running') {
        if (challenge.mode === 'count') pause();
        else { tick(); cancel(); if (data.phase === 'running') data.phase = 'judging'; emit(); }
      } else if (['ready', 'paused'].includes(data.phase)) {
        offset = data.elapsedMs; startedAt = now(); data.phase = 'running';
        onCue('record-start'); tick();
      }
    }
    function record(actual, flew) {
      if (data.phase !== 'judging') return;
      if (challenge.mode === 'time') actual = data.elapsedMs / 1000;
      const success = judge(challenge, data.bid, actual, flew, data.timedOut);
      Object.assign(data, { phase: 'result', actual, success, flew, points: success ? data.stake : -data.stake }); emit();
    }
    function reset() {
      cancel(); data = { phase: 'auction', team: '', bid: challenge.defaultBid, stake: 4, elapsedMs: 0, timedOut: false, actual: null, points: null }; emit();
    }
    emit();
    return { lock, primary, pause, record, reset, snapshot, destroy() { pause(); active = false; cancel(); } };
  }
  // Host-led version: no team, bid, stake or result entry is needed to run it.
  function createTimer({ challenge, initial, now = () => performance.now(), requestFrame = requestAnimationFrame, cancelFrame = cancelAnimationFrame, onChange = () => {}, onCue = () => {} }) {
    const countdown = challenge.mode === 'count';
    const limitMs = countdown ? challenge.seconds * 1000 : null;
    let phase = initial?.phase || 'ready';
    let elapsedMs = Math.max(0, Number(initial?.elapsedMs) || 0);
    if (countdown) elapsedMs = Math.min(limitMs, elapsedMs);
    if (phase === 'running') phase = 'paused';
    let frame = null, startedAt = 0, offset = elapsedMs, active = true;
    const snapshot = () => ({ phase, elapsedMs, remainingMs: countdown ? Math.max(0, limitMs - elapsedMs) : null, limitMs });
    const emit = () => { if (active) onChange(snapshot()); };
    const cancel = () => { if (frame !== null) cancelFrame(frame); frame = null; };
    function tick() {
      cancel();
      if (!active || phase !== 'running') return;
      elapsedMs = offset + Math.max(0, now() - startedAt);
      if (countdown && elapsedMs >= limitMs) {
        elapsedMs = limitMs; phase = 'finished'; onCue('record-end');
      } else frame = requestFrame(tick);
      emit();
    }
    function pause() {
      if (!active || phase !== 'running') return;
      tick(); cancel();
      if (phase === 'running') phase = 'paused';
      emit();
    }
    function reset() { if (!active) return; cancel(); phase = 'ready'; elapsedMs = 0; offset = 0; emit(); }
    function primary() {
      if (!active) return;
      if (phase === 'running') {
        if (countdown) pause();
        else { tick(); cancel(); phase = 'finished'; onCue('record-end'); emit(); }
        return;
      }
      if (phase === 'finished') reset();
      offset = elapsedMs; startedAt = now(); phase = 'running';
      onCue('record-start'); tick();
    }
    emit();
    return { primary, pause, reset, snapshot, destroy() { pause(); active = false; cancel(); } };
  }
  Object.assign(window.QuizFinale, { judge, createController, createTimer });
})();
