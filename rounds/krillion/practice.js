(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const MODE_NAMES = { daily: 'Daily', geography: 'Geography', movies: 'Movies', sports: 'Sports', unlimited: 'Unlimited' };
  const questions = window.KRILLION_QUESTIONS;
  document.querySelector('.tier-scale').replaceChildren(...window.KrillionTiers.tiers.map(tier => {
    const item = document.createElement('span');
    item.append(document.createTextNode(`${tier.name} `));
    const points = document.createElement('b');
    points.textContent = String(tier.points);
    item.append(points);
    return item;
  }));
  const checker = window.Krillion.createChecker($('answer-widget'));
  let current;
  let filtered = [];
  let clearPicture = () => {};

  function selectQuestion(question) {
    current = question;
    $('question').textContent = question.prompt;
    $('category').textContent = question.category || 'General knowledge';
    $('question-origin').textContent = `${MODE_NAMES[question.mode]} · ${question.game} · Question ${question.round}`;
    $('source-note').hidden = question.source === 'official';
    $('source-note').textContent = 'Player-submitted list: these answers are not verified. Points are estimated from submission popularity.';
    document.title = `${question.prompt} · Answer Dive`;
    checker.load(question);
    clearPicture();
    clearPicture = window.Krillion.mountPicture($('question-media'), question.id);
    const url = new URL(location.href);
    url.searchParams.set('q', question.id);
    history.replaceState(null, '', url);
    rebuildOptions();
  }

  function rebuildOptions() {
    const search = $('search').value.trim().toLowerCase();
    filtered = questions.filter(question =>
      ($('source-filter').value === 'all' || question.source === 'official') &&
      (!$('category-filter').value || question.category === $('category-filter').value) &&
      `${question.prompt} ${MODE_NAMES[question.mode]} ${question.game}`.toLowerCase().includes(search)
    );
    const options = document.createDocumentFragment();
    options.append(new Option(filtered.length ? 'Choose a question…' : 'No matching questions', ''));
    filtered.forEach(question => options.append(new Option(`${question.prompt} · ${MODE_NAMES[question.mode]} ${question.game} · Q${question.round}`, question.id)));
    $('question-select').replaceChildren(options);
    $('question-select').value = filtered.some(q => q.id === current?.id) ? current.id : '';
    $('question-select').disabled = !filtered.length;
    $('question-count').textContent = `(${filtered.length.toLocaleString()})`;
    $('next-question').disabled = !filtered.some(q => q.id !== current?.id);
  }

  const categories = [...new Set(questions.map(q => q.category).filter(Boolean))].sort();
  $('category-filter').replaceChildren(new Option('All categories', ''), ...categories.map(category => new Option(category, category)));
  ['source-filter', 'category-filter', 'search'].forEach(id => { $(id).disabled = false; });
  const requested = questions.find(q => q.id === new URL(location.href).searchParams.get('q'));
  if (requested?.source === 'popularity') $('source-filter').value = 'all';
  selectQuestion(requested || questions[0]);

  $('source-filter').addEventListener('change', rebuildOptions);
  $('category-filter').addEventListener('change', rebuildOptions);
  $('search').addEventListener('input', rebuildOptions);
  $('question-select').addEventListener('change', () => {
    const question = questions.find(q => q.id === $('question-select').value);
    if (question) selectQuestion(question);
  });
  $('next-question').addEventListener('click', () => {
    const pool = filtered.filter(q => q.id !== current?.id);
    if (pool.length) selectQuestion(pool[Math.floor(Math.random() * pool.length)]);
  });
  window.addEventListener('pagehide', event => {
    if (!event.persisted) { checker.destroy(); clearPicture(); }
  });
})();
