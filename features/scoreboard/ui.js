(() => {
  'use strict';
  const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function mount({ header, onManage, announce = () => {} }) {
    let storage;
    try { storage = localStorage; } catch { /* In-memory scoring still works. */ }
    const store = window.QuizScoreboard.createStore({ storage });
    const panel = document.createElement('aside');
    panel.className = 'scoreboard'; panel.setAttribute('aria-label', 'Team scores');
    header.append(panel); document.body.classList.add('scoreboard-enabled');
    const report = error => announce(error.message);
    let renderedTeams;
    function render(state) {
      const signature = JSON.stringify(state.teams.map(team => [team.id, team.name]));
      const highScore = Math.max(...state.teams.map(t => t.score));
      const differentScores = new Set(state.teams.map(t => t.score)).size > 1;
      if (renderedTeams === signature) {
        state.teams.forEach(team => {
          const input = [...panel.querySelectorAll('[data-score]')].find(input => input.dataset.score === team.id);
          if (input && document.activeElement !== input) input.value = team.score;
          input?.closest('.scoreboard-team').setAttribute('data-leading', String(differentScores && team.score === highScore));
        });
        panel.querySelector('.scoreboard-undo').disabled = !state.canUndo;
        panel.querySelector('.scoreboard-unsaved').hidden = state.saved;
        return;
      }
      renderedTeams = signature;
      document.body.classList.toggle('scoreboard-many-teams', state.teams.length > 2);
      // Keep a focused number field stable while the host is typing in it.
      const activeId = panel.contains(document.activeElement) ? document.activeElement?.dataset.score : null;
      const selection = activeId ? document.activeElement.value : null;
      panel.dataset.count = String(state.teams.length);
      const high = Math.max(...state.teams.map(t => t.score));
      const varied = new Set(state.teams.map(t => t.score)).size > 1;
      panel.innerHTML = `<div class="scoreboard-heading"><button type="button" class="scoreboard-manage">${state.teams.length ? 'TEAMS & SCORES' : 'ADD YOUR TEAMS'} <span>↗</span></button><button type="button" class="scoreboard-undo" ${state.canUndo ? '' : 'disabled'} title="Undo the last team or score change">↶ Undo</button></div><div class="scoreboard-teams">${state.teams.map(team => `<div class="scoreboard-team" data-leading="${varied && team.score === high}"><span class="scoreboard-name" title="${escape(team.name)}">${escape(team.name)}</span><button type="button" data-adjust="-1" data-team="${escape(team.id)}" aria-label="Subtract one point from ${escape(team.name)}" title="Subtract 1 point">−1</button><button type="button" data-adjust="-0.5" data-team="${escape(team.id)}" aria-label="Subtract half a point from ${escape(team.name)}" title="Subtract ½ point">−½</button><input type="number" step="any" min="-99999" max="99999" value="${team.score}" data-score="${escape(team.id)}" aria-label="Score for ${escape(team.name)}"><button type="button" data-adjust="0.5" data-team="${escape(team.id)}" aria-label="Add half a point to ${escape(team.name)}" title="Add ½ point">+½</button><button type="button" data-adjust="1" data-team="${escape(team.id)}" aria-label="Add one point to ${escape(team.name)}" title="Add 1 point">+1</button></div>`).join('')}</div>${!state.teams.length ? '<p class="scoreboard-empty">Set up names to start keeping score.</p>' : ''}<span class="scoreboard-unsaved" ${state.saved ? 'hidden' : ''}>Scores are not saved in this browser.</span>`;
      if (activeId) {
        const input = [...panel.querySelectorAll('[data-score]')].find(input => input.dataset.score === activeId);
        if (input) { input.focus({ preventScroll: true }); if (selection !== null && document.activeElement === input) input.value = selection; }
      }
    }
    const unsubscribe = store.subscribe(render);
    panel.addEventListener('click', event => {
      if (event.target.closest('.scoreboard-manage')) onManage();
      else if (event.target.closest('.scoreboard-undo')) { store.undo(); announce('Last change undone.'); }
      else {
        const button = event.target.closest('[data-adjust]');
        if (button) try { store.adjust(button.dataset.team, Number(button.dataset.adjust)); } catch (e) { report(e); }
      }
    });
    panel.addEventListener('change', event => {
      const input = event.target.closest('[data-score]'); if (!input) return;
      try {
        if (!input.value.trim()) throw new Error('Enter a score.');
        store.setScore(input.dataset.score, Number(input.value));
      } catch (e) { input.value = store.snapshot().teams.find(team => team.id === input.dataset.score)?.score ?? 0; report(e); render(store.snapshot()); }
    });
    panel.addEventListener('keydown', event => {
      // Score controls should never advance slides or trigger video shortcuts.
      if (!event.target.matches('[data-score]')) return;
      event.stopPropagation();
      if (event.key === 'Enter' && event.target.matches('[data-score]')) { event.preventDefault(); event.target.blur(); }
    });
    const storageChanged = event => { if (event.key === window.QuizScoreboard.KEY) store.receive(event.newValue); };
    window.addEventListener('storage', storageChanged);
    function setupMarkup(returning = false) {
      return `<section class="teams-slide"><div class="teams-intro"><p class="eyebrow"><span class="tiny-dot"></span>BEFORE WE BEGIN</p><h1>Who’s<br><em>playing?</em></h1><p>Give every team a name.<br>The scoreboard stays with you all night.</p><div class="teams-how"><span>−½</span><strong>12</strong><span>+½</span><p>Use ±1 or ±½ to award points.<br>Click a score to enter any total.</p></div></div><div class="teams-card"><div class="teams-card-heading"><div><p class="eyebrow">TONIGHT’S LINE-UP</p><h2>The teams</h2></div><button type="button" class="teams-reset">Reset scores</button></div><form class="teams-form"><div class="teams-entries"></div><button type="button" class="teams-add">+ Add team</button><p class="teams-error" role="alert" hidden></p><div class="teams-save"><button class="next-button" type="submit">${returning ? 'Save & return' : 'Save & start'} <span>↗</span></button><p>Enter adds another team.<br>Names and scores are saved here.</p></div></form></div></section>`;
    }
    function mountSetup(root, onContinue) {
      const form = root.querySelector('.teams-form'), list = root.querySelector('.teams-entries');
      const error = root.querySelector('.teams-error'), add = root.querySelector('.teams-add');
      let dirty = false;
      function addRow(team = {}, focus = false) {
        const row = document.createElement('div'); row.className = 'team-entry'; row.dataset.team = team.id || '';
        row.innerHTML = `<span class="team-entry-number"></span><label><span class="sr-only">Team name</span><input class="team-name-input" maxlength="40" placeholder="Team name" value="${escape(team.name || '')}" autocomplete="off"></label><span class="team-entry-score" title="Current score">${team.score ?? 0} pts</span><button type="button" class="team-remove" aria-label="Remove team">×</button>`;
        list.append(row); updateRows(); if (focus) row.querySelector('input').focus();
      }
      function updateRows() {
        [...list.children].forEach((row, i) => { row.querySelector('.team-entry-number').textContent = String(i + 1).padStart(2, '0'); row.querySelector('input').setAttribute('aria-label', `Team ${i + 1} name`); row.querySelector('.team-remove').setAttribute('aria-label', `Remove team ${i + 1}`); });
        add.disabled = list.children.length >= window.QuizScoreboard.MAX_TEAMS;
      }
      function refresh(state) {
        if (!dirty) {
          list.replaceChildren();
          if (state.teams.length) state.teams.forEach(team => addRow(team)); else for (let i = 0; i < 3; i++) addRow();
        } else for (const row of list.children) { const team = state.teams.find(team => team.id === row.dataset.team); row.querySelector('.team-entry-score').textContent = `${team?.score ?? 0} pts`; }
      }
      const stop = store.subscribe(refresh);
      function save({ requireTeam = true } = {}) {
        try {
          const entries = [...list.children].map(row => ({ id: row.dataset.team, name: row.querySelector('input').value }));
          if (requireTeam && !entries.some(entry => entry.name.trim())) throw new Error('Add at least one team name to start.');
          dirty = false; store.setTeams(entries); error.hidden = true; return true;
        } catch (e) { dirty = true; error.textContent = e.message; error.hidden = false; return false; }
      }
      add.addEventListener('click', () => { if (!add.disabled) { dirty = true; addRow({}, true); } });
      list.addEventListener('input', () => { dirty = true; });
      list.addEventListener('click', event => { const button = event.target.closest('.team-remove'); if (button) { dirty = true; button.closest('.team-entry').remove(); updateRows(); } });
      list.addEventListener('keydown', event => {
        if (event.key !== 'Enter' || !event.target.matches('input')) return;
        event.preventDefault(); const next = event.target.closest('.team-entry').nextElementSibling;
        if (next) next.querySelector('input').focus(); else if (!add.disabled) { dirty = true; addRow({}, true); }
      });
      root.querySelector('.teams-reset').addEventListener('click', () => { store.resetScores(); announce('Scores reset. Use Undo to restore them.'); });
      form.addEventListener('submit', event => { event.preventDefault(); if (save()) onContinue(); });
      return { save, destroy: stop };
    }
    return { store, setupMarkup, mountSetup, destroy() { unsubscribe(); window.removeEventListener('storage', storageChanged); panel.remove(); document.body.classList.remove('scoreboard-enabled'); } };
  }
  Object.assign(window.QuizScoreboard, { mount });
})();
