(function (scope) {
  'use strict';
  const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function rankTeams(teams) {
    const ordered = teams.map((team, index) => ({ ...team, index })).sort((a, b) => b.score - a.score || a.index - b.index);
    let rank = 0;
    return ordered.map((team, index) => {
      if (!index || team.score !== ordered[index - 1].score) rank = index + 1;
      const { index: originalIndex, ...entry } = team;
      return { ...entry, rank };
    });
  }
  function trophy() {
    return `<svg class="champion-trophy" viewBox="0 0 240 230" aria-hidden="true"><defs><linearGradient id="champion-gold" x1="0" x2="1" y1="0" y2=".5"><stop stop-color="#b78239"/><stop offset=".3" stop-color="#ffe5a0"/><stop offset=".6" stop-color="#d8aa55"/><stop offset="1" stop-color="#ffe7a7"/></linearGradient></defs><g fill="none" stroke="url(#champion-gold)" stroke-width="10"><path d="M69 51H37V73Q37 113 81 119M171 51H203V73Q203 113 159 119"/></g><path d="M65 36H175L167 105Q162 144 129 153V180H158V192H82V180H111V153Q78 144 73 105Z" fill="url(#champion-gold)"/><path d="M78 40L85 104Q88 122 102 132" fill="none" stroke="#fff2bd" stroke-width="5" opacity=".55"/><path d="M120 59L129 78L150 81L135 96L139 117L120 107L101 117L105 96L90 81L111 78Z" fill="#8b632d" opacity=".78"/><rect x="72" y="192" width="96" height="18" rx="4" fill="#aa793d"/><path d="M38 20V38M29 29H47M198 134V150M190 142H206" stroke="#f8d68c" stroke-width="3" stroke-linecap="round"/></svg>`;
  }
  function mount(stage, { store, onManage = () => {} }) {
    stage.innerHTML = `<section class="finish-leaderboard" aria-label="Final leaderboard"><div class="finish-confetti" aria-hidden="true"></div><div class="champion-card"><div class="champion-halo" aria-hidden="true"></div>${trophy()}<p class="champion-label"></p><h1 class="champion-names"></h1><p class="champion-score"></p><button class="answer-button finish-add-teams" type="button" hidden>Add teams ↗</button></div><div class="finish-standings"><div class="finish-heading"><h2>Leaderboard</h2><span>POINTS</span></div><ol class="finish-team-list" aria-label="Teams ranked by score"></ol></div><p class="finish-announcement" role="status" aria-live="polite" aria-atomic="true"></p></section>`;
    const root = stage.querySelector('.finish-leaderboard');
    const list = root.querySelector('.finish-team-list');
    const card = root.querySelector('.champion-card');
    const names = root.querySelector('.champion-names');
    const score = root.querySelector('.champion-score');
    const label = root.querySelector('.champion-label');
    const add = root.querySelector('.finish-add-teams');
    const announcement = root.querySelector('.finish-announcement');
    const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
    let previousWinners;
    function celebrate() {
      const particles = root.querySelector('.finish-confetti');
      particles.replaceChildren();
      root.classList.remove('champion-celebrating');
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      // Restart only when the winning team(s) change, not on every score edit.
      void root.offsetWidth;
      root.classList.add('champion-celebrating');
      for (let i = 0; i < 36; i++) {
        const piece = document.createElement('span');
        piece.style.cssText = `--x:${(i * 37 + 8) % 100}%;--delay:${i % 9 * .13}s;--duration:${3.2 + i % 5 * .25}s;--turn:${i % 2 ? 540 : -540}deg;--drift:${i % 2 ? 60 : -60}px;--color:${['#f5d58b', '#f7eed6', '#d58c9f', '#99b9b1'][i % 4]}`;
        particles.append(piece);
      }
    }
    const unsubscribe = store.subscribe(state => {
      const ranked = rankTeams(state.teams);
      const winners = ranked.filter(team => team.rank === 1);
      const signature = JSON.stringify(winners.map(team => team.id).sort());
      const scrollTop = list.scrollTop;
      root.dataset.count = String(ranked.length);
      card.classList.toggle('champion-tied', winners.length > 1);
      card.classList.toggle('champion-long-name', winners.some(team => team.name.length > 26));
      card.classList.toggle('champion-empty', !ranked.length);
      label.textContent = !ranked.length ? 'FINAL SCORES' : winners.length > 1 ? 'JOINT CHAMPIONS' : 'CHAMPION';
      names.innerHTML = !ranked.length ? 'Leaderboard' : winners.length > 2 ? `${winners.length} teams tied` : winners.map(team => `<span>${escape(team.name)}</span>`).join('');
      score.textContent = winners.length ? `${number.format(winners[0].score)} ${winners[0].score === 1 ? 'point' : 'points'}` : '';
      add.hidden = !!ranked.length;
      list.innerHTML = ranked.map(team => `<li class="finish-team" data-rank="${team.rank}" data-team="${escape(team.id)}"><span class="finish-rank" aria-label="Rank ${team.rank}">${String(team.rank).padStart(2, '0')}</span><span class="finish-team-name">${escape(team.name)}</span><strong class="finish-team-score">${number.format(team.score)}</strong></li>`).join('');
      list.scrollTop = scrollTop;
      root.querySelector('.finish-standings').hidden = !ranked.length;
      announcement.textContent = !ranked.length ? 'No teams have been added yet.' : `${winners.map(team => team.name).join(' and ')} ${winners.length > 1 ? 'share first place' : 'wins'} with ${number.format(winners[0].score)} points.`;
      if (signature !== previousWinners) {
        if (winners.length) celebrate();
        else { root.classList.remove('champion-celebrating'); root.querySelector('.finish-confetti').replaceChildren(); }
        previousWinners = signature;
      }
    });
    add.addEventListener('click', onManage);
    return () => { unsubscribe(); root.getAnimations({ subtree: true }).forEach(animation => animation.cancel()); };
  }
  const api = { rankTeams, mount };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else scope.QuizLeaderboard = api;
})(globalThis);
