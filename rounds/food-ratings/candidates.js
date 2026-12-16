(() => {
  'use strict';
  const pool = window.FOOD_RATINGS_POOL;
  const $ = id => document.getElementById(id);
  const create = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const countries = { AUS: 'Australia', BOL: 'Bolivia', BRA: 'Brazil', CAM: 'Cambodia', CAN: 'Canada', CHN: 'China', CZE: 'Czechia', ENG: 'England', ESP: 'Spain', FIN: 'Finland', FRA: 'France', GER: 'Germany', IDN: 'Indonesia', IRL: 'Ireland', JPN: 'Japan', MEX: 'Mexico', NIR: 'Northern Ireland', POL: 'Poland', POR: 'Portugal', SCO: 'Scotland', USA: 'United States', VIE: 'Vietnam', WAL: 'Wales' };
  const country = code => countries[code] || code;
  const number = pair => String(pair.number).padStart(2, '0');
  const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let storage;
  try { storage = window.localStorage; }
  catch { storage = { getItem() { return null; }, setItem() { throw new Error('Storage unavailable'); } }; }
  const selection = window.FoodPairSelection.createSelection(pool, storage);
  let chosen = selection.readDraft() ?? selection.readSaved() ?? [];
  const byId = new Map(pool.pairs.map(pair => [pair.id, pair]));
  const suggested = new Set(pool.recommended_pair_ids);
  const favourites = new Set(pool.favourite_pair_ids);
  $('pool-count').textContent = pool.pairs.length;
  $('pool-count').parentElement.setAttribute('aria-label', `${pool.pairs.length} pairs, choose 5`);
  const cards = new Map();
  const checks = new Map();
  const results = [];

  function sourceLabel(pair) {
    if (pair.remixed) return `${pair.category} · Remixed from the frozen snapshot`;
    if (pair.batch.startsWith('random')) return `Random set ${pair.batch.split('-').at(-1)}`;
    const date = new Date(pair.game_date + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
    return `${pair.batch.startsWith('archive') ? 'Archive' : 'Daily'} · ${date}`;
  }
  function sourceLink(url, label) {
    const a = create('a', '', label);
    try {
      const parsed = new URL(url);
      if (!['https:', 'http:'].includes(parsed.protocol)) return create('span', '', label);
      a.href = parsed.href;
    } catch { return create('span', '', label); }
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  }
  function photo(item, side, lazy = true) {
    const img = create('img');
    img.src = item.local_image;
    img.alt = `${side}: ${item.title}, ${item.club}, ${country(item.country)}`;
    img.decoding = 'async';
    if (lazy) img.loading = 'lazy';
    img.addEventListener('error', () => {
      if (!img.dataset.fallback) {
        img.dataset.fallback = 'true';
        img.src = item.images_new[0];
      } else {
        img.hidden = true;
        if (!img.parentElement.querySelector('.photo-missing')) img.parentElement.append(create('p', 'photo-missing', 'Photo unavailable. Use the source link under the ratings.'));
      }
    });
    return img;
  }
  function enlarge(pair) {
    $('viewer-title').textContent = `Pair ${number(pair)}`;
    $('viewer-photos').replaceChildren(...pair.items.map((item, index) => {
      const side = index ? 'B' : 'A';
      const figure = create('figure');
      const caption = create('figcaption', '', `${side} · ${item.title}`);
      caption.append(create('span', '', `${item.club} · ${country(item.country)}`));
      figure.append(photo(item, side, false), caption);
      return figure;
    }));
    $('photo-viewer').showModal();
  }

  function ratings(pair) {
    const detail = create('details', 'pair-result');
    const summary = create('summary', '', 'Reveal ratings');
    const grid = create('div', 'rating-grid');
    const winner = window.FoodPairSelection.winner(pair);
    const isScore = pair.rating_metric === 'scrandle-score';
    pair.items.forEach((item, index) => {
      const side = index ? 'B' : 'A';
      const cell = create('div', `rating-cell${winner === side ? ' is-winner' : ''}`);
      cell.append(create('span', 'rating-side', `${side} · ${item.title}`), create('strong', 'rating-number', `${item.rating.toFixed(2)}${isScore ? '' : '%'}`), create('span', 'rating-unit', isScore ? 'Scrandle score / 100' : 'Archive live percentage'));
      const track = create('div', 'rating-track');
      track.setAttribute('aria-hidden', 'true');
      track.style.setProperty('--rating', `${item.rating}%`);
      track.append(create('span'));
      cell.append(track);
      grid.append(cell);
    });
    const gap = Math.abs(pair.items[0].rating - pair.items[1].rating).toFixed(2);
    const verdict = create('p', 'verdict', winner === 'tie' ? 'A tie: both plates have the same displayed rating.' : `${winner} was rated higher, by ${gap} ${isScore ? 'points' : 'percentage points'}.`);
    const links = create('div', 'source-links');
    pair.items.forEach((item, index) => {
      if (item.url) links.append(sourceLink(item.url, `${index ? 'B' : 'A'} · Original post ↗`));
      links.append(sourceLink(item.images_new[0], `${index ? 'B' : 'A'} · Source photo ↗`));
    });
    if (pair.remixed) pair.origins.forEach((origin, index) => {
      const original = byId.get(origin.pair_id);
      links.append(sourceLink(origin.source, `${index ? 'B' : 'A'} · From pair ${number(original)}, ${origin.side} ↗`));
    });
    else links.append(sourceLink(pair.source, 'Source game data ↗'));
    const note = create('p', 'rating-note', isScore
      ? pair.remixed ? 'Existing scores compared in a new pairing; no head-to-head poll was held for this remix.' : 'Frozen player rating; this is not a simple approval percentage.'
      : 'Original archive pairing, kept together. These live percentages are excluded from remixes.');
    detail.append(summary, grid, verdict, note, links);
    detail.addEventListener('toggle', () => {
      summary.textContent = detail.open ? 'Hide ratings' : 'Reveal ratings';
      syncRatingsButton();
    });
    results.push(detail);
    return detail;
  }

  pool.pairs.forEach(pair => {
    const card = create('article', 'pair-card');
    card.id = `pair-${number(pair)}`;
    card.dataset.pairId = pair.id;
    const heading = create('div', 'pair-heading');
    heading.append(create('span', 'pair-number', `PAIR ${number(pair)}`));
    const label = create('label', 'choose-pair');
    const checkbox = create('input');
    checkbox.type = 'checkbox';
    checkbox.value = pair.id;
    checkbox.setAttribute('aria-label', `Choose pair ${number(pair)}: ${pair.items.map(item => item.title).join(' versus ')}`);
    label.append(checkbox, create('span', '', 'Choose this pair'));
    heading.append(label);
    checks.set(pair.id, checkbox);
    checkbox.addEventListener('change', () => {
      if (checkbox.checked && chosen.length < 5) chosen.push(pair.id);
      else chosen = chosen.filter(id => id !== pair.id);
      changed();
    });
    const plates = create('div', 'plates');
    pair.items.forEach((item, index) => {
      const side = index ? 'B' : 'A';
      const figure = create('figure', 'plate');
      const button = create('button', 'photo-button');
      button.type = 'button';
      button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-label', `Enlarge pair ${number(pair)}, ${side}: ${item.title}`);
      button.append(photo(item, side), create('span', 'side-label', side));
      button.addEventListener('click', () => enlarge(pair));
      const caption = create('figcaption', 'plate-copy');
      caption.append(create('h3', '', item.title));
      if (item.subtitle) caption.append(create('p', 'plate-subtitle', item.subtitle));
      caption.append(create('p', 'plate-venue', `${item.club} · ${country(item.country)}`));
      figure.append(button, caption);
      plates.append(figure);
    });
    const footer = create('div', 'pair-footer');
    footer.append(create('p', 'pair-source', sourceLabel(pair)), ratings(pair));
    card.append(heading);
    if (favourites.has(pair.id) || pair.remixed) card.append(create('p', 'pair-category', favourites.has(pair.id) ? 'Your favourite' : `${pair.category} · New pairing`));
    card.append(plates, footer);
    cards.set(pair.id, { card, search: normalize([number(pair), pair.batch, pair.category || '', ...pair.items.flatMap(item => [item.title, item.subtitle, item.club, item.club_legacy, item.country, country(item.country)])].join(' ')) });
    $('pair-grid').append(card);
  });

  function message(text, error = false) {
    $('save-status').textContent = text;
    $('save-status').dataset.error = String(error);
  }
  function filterCards() {
    const query = normalize($('search').value.trim());
    let visible = 0;
    for (const [id, entry] of cards) {
      entry.card.hidden = !entry.search.includes(query) || ($('selected-only').checked && !chosen.includes(id)) || ($('suggested-only').checked && !suggested.has(id));
      if (!entry.card.hidden) visible++;
    }
    $('results-count').textContent = `${visible} of ${pool.pairs.length} pairs shown`;
    $('no-results').hidden = visible > 0;
  }
  function syncRatingsButton() {
    const allOpen = results.length > 0 && results.every(detail => detail.open);
    $('toggle-ratings').textContent = allOpen ? 'Hide all ratings' : 'Show all ratings';
    $('toggle-ratings').setAttribute('aria-pressed', String(allOpen));
  }
  function updateSelection() {
    $('selection-count').textContent = `${chosen.length} / 5`;
    $('save-selection').disabled = $('export-selection').disabled = chosen.length !== 5;
    $('clear-selection').disabled = chosen.length === 0;
    $('shortlist-empty').hidden = chosen.length > 0;
    for (const [id, checkbox] of checks) {
      checkbox.checked = chosen.includes(id);
      checkbox.disabled = chosen.length === 5 && !checkbox.checked;
      cards.get(id).card.classList.toggle('is-selected', checkbox.checked);
    }
    $('shortlist').replaceChildren(...chosen.map((id, index) => {
      const pair = byId.get(id);
      const item = create('li');
      item.dataset.pairId = id;
      item.tabIndex = -1;
      const copy = create('div', 'shortlist-copy');
      copy.append(create('b', '', `PAIR ${number(pair)}`), create('p', '', pair.items.map(item => item.title).join(' vs ')));
      item.append(create('span', 'shortlist-number', String(index + 1)), copy);
      const controls = create('div', 'shortlist-controls');
      [['↑', -1, 'earlier'], ['↓', 1, 'later']].forEach(([symbol, offset, direction]) => {
        const button = create('button', '', symbol);
        button.type = 'button';
        button.disabled = index + offset < 0 || index + offset >= chosen.length;
        button.setAttribute('aria-label', `Move pair ${number(pair)} ${direction}`);
        button.addEventListener('click', () => {
          [chosen[index], chosen[index + offset]] = [chosen[index + offset], chosen[index]];
          changed();
          [...$('shortlist').children].find(item => item.dataset.pairId === id).focus();
        });
        controls.append(button);
      });
      const remove = create('button', '', '×');
      remove.type = 'button';
      remove.setAttribute('aria-label', `Remove pair ${number(pair)}`);
      remove.addEventListener('click', () => {
        chosen = chosen.filter(selected => selected !== id);
        changed();
        ($('shortlist').children[Math.min(index, chosen.length - 1)] || $('search')).focus();
      });
      controls.append(remove);
      item.append(controls);
      return item;
    }));
    filterCards();
  }
  function changed() {
    updateSelection();
    try {
      selection.writeDraft(chosen);
      const saved = selection.readSaved();
      message(JSON.stringify(saved) === JSON.stringify(chosen) ? 'Your five pairs are saved in this browser.' : chosen.length === 5 ? 'Five chosen. Save your question, or unselect a pair to choose another.' : `${chosen.length} chosen. Choose ${5 - chosen.length} more to make five.`);
    } catch { message('Could not save in this browser. Download your selection to keep a copy.', true); }
  }
  $('save-selection').addEventListener('click', () => {
    try {
      selection.save(chosen);
      message(`Saved in this browser: pairs ${chosen.map(id => number(byId.get(id))).join(', ')}.`);
    } catch { message('Could not save in this browser. Download your selection to keep a copy.', true); }
  });
  $('export-selection').addEventListener('click', () => {
    const record = selection.exportSelection(chosen);
    const url = URL.createObjectURL(new Blob([JSON.stringify(record, null, 2) + '\n'], { type: 'application/json' }));
    const link = create('a');
    link.href = url;
    link.download = 'rate-the-plate-five-pairs.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    message('Selection downloaded with all five pairs, ratings and source links.');
  });
  $('clear-selection').addEventListener('click', () => { chosen = []; changed(); });
  $('search').addEventListener('input', filterCards);
  $('selected-only').addEventListener('change', filterCards);
  $('suggested-only').addEventListener('change', filterCards);
  $('toggle-ratings').addEventListener('click', () => {
    const open = !results.every(detail => detail.open);
    results.forEach(detail => { detail.open = open; });
    syncRatingsButton();
  });
  $('close-viewer').addEventListener('click', () => $('photo-viewer').close());
  $('photo-viewer').addEventListener('close', () => $('viewer-photos').replaceChildren());
  updateSelection();
  if (chosen.length && JSON.stringify(selection.readSaved()) === JSON.stringify(chosen)) message('Your five pairs are saved in this browser.');
  else if (chosen.length) message(`${chosen.length} choices restored. Save these five when your question is ready.`);
})();
