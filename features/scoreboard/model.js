(function (root) {
  'use strict';
  const KEY = 'midnight-quiz-teams-v1';
  const MAX_TEAMS = 16;
  const copy = value => JSON.parse(JSON.stringify(value));
  function validTeams(teams) {
    return Array.isArray(teams) && teams.length <= MAX_TEAMS && new Set(teams.map(t => t?.id)).size === teams.length && teams.every(t => t && typeof t.id === 'string' && t.id.length > 0 && t.id.length <= 100 && typeof t.name === 'string' && t.name.trim().length > 0 && t.name.length <= 40 && Number.isFinite(t.score) && Math.abs(t.score) <= 99999);
  }
  function createStore({ storage, key = KEY, makeId = () => `team-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}` } = {}) {
    let teams = [], history = [], saved = !!storage;
    const listeners = new Set();
    function read(raw) {
      const state = JSON.parse(raw);
      if (state?.version !== 1 || !validTeams(state.teams) || !Array.isArray(state.history) || state.history.length > 30 || state.history.some(items => !validTeams(items))) throw new Error('Invalid saved teams.');
      teams = copy(state.teams); history = copy(state.history);
    }
    try { const raw = storage?.getItem(key); if (raw) read(raw); } catch { saved = false; }
    const snapshot = () => ({ teams: copy(teams), canUndo: history.length > 0, saved });
    const emit = () => listeners.forEach(listener => listener(snapshot()));
    function persist() {
      try { if (!storage) throw new Error('Storage unavailable'); storage.setItem(key, JSON.stringify({ version: 1, teams, history })); saved = true; }
      catch { saved = false; }
      emit();
    }
    function replace(next) {
      if (!validTeams(next)) throw new Error(`Use up to ${MAX_TEAMS} teams, with names of 1–40 characters.`);
      if (JSON.stringify(next) === JSON.stringify(teams)) return false;
      history.push(copy(teams)); history = history.slice(-30); teams = copy(next); persist(); return true;
    }
    function setTeams(entries) {
      if (!Array.isArray(entries) || entries.length > MAX_TEAMS) throw new Error(`Use up to ${MAX_TEAMS} teams.`);
      const used = new Set();
      const next = entries.filter(entry => typeof entry?.name === 'string' && entry.name.trim()).map(entry => {
        const previous = teams.find(t => t.id === entry.id);
        const id = previous ? previous.id : makeId();
        if (used.has(id)) throw new Error('Each team must have its own entry.');
        used.add(id);
        return { id, name: entry.name.trim(), score: previous?.score ?? 0 };
      });
      return replace(next);
    }
    function setScore(id, value) {
      if (!teams.some(team => team.id === id)) throw new Error('This team no longer exists.');
      if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > 99999) throw new Error('Enter a score between −99999 and 99999.');
      const score = Math.round((value + Number.EPSILON) * 100) / 100;
      return replace(teams.map(team => team.id === id ? { ...team, score } : team));
    }
    return {
      snapshot, setTeams, setScore,
      adjust(id, amount) { const team = teams.find(t => t.id === id); if (!team) throw new Error('This team no longer exists.'); return setScore(id, team.score + amount); },
      resetScores() { return replace(teams.map(team => ({ ...team, score: 0 }))); },
      undo() { if (!history.length) return false; teams = history.pop(); persist(); return true; },
      subscribe(listener) { listeners.add(listener); listener(snapshot()); return () => listeners.delete(listener); },
      receive(raw) { if (!raw) return; try { read(raw); saved = true; emit(); } catch { /* Ignore incomplete updates from another tab. */ } }
    };
  }
  const api = { KEY, MAX_TEAMS, validTeams, createStore };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.QuizScoreboard = api;
})(globalThis);
