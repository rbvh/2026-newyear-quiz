// Shared artwork and slide copy for the two metal-band comparison rounds.
(() => {
  'use strict';
  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function roundBackground(theme) {
    if (theme === 'roses') return `<svg class="round-backdrop botanical-backdrop" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><g id="leaf-branch"><path d="M0 400Q90 270 65 0"/><path d="M40 305Q-65 220 20 215Q65 235 40 305ZM61 220Q155 140 135 225Q115 265 61 220ZM70 135Q-20 65 28 45Q73 70 70 135ZM67 70Q130 20 110 0Q67 5 67 70Z"/></g><g id="line-rose"><path d="M0-15C-28-70-95-30-57 12C-92 58-20 87 5 48C57 87 104 18 53-7C54-70-14-73 0-15ZM0-15C-39-25-38 24-5 26C-4 60 49 34 31 5C53-27 12-45 0-15ZM-5 26Q-30 4 0-15Q26-7 31 5Q15 31-5 26Z"/></g></defs><g fill="none" stroke="currentColor" stroke-width="1.3"><use href="#leaf-branch" transform="translate(80 470) rotate(-35)"/><use href="#leaf-branch" transform="translate(1430 450) rotate(30)"/><use href="#leaf-branch" transform="translate(20 180) rotate(-150)"/><use href="#leaf-branch" transform="translate(1530 230) rotate(155)"/><use href="#line-rose" transform="translate(125 730) scale(1.7)"/><use href="#line-rose" transform="translate(1460 220) scale(1.9)"/><use href="#line-rose" transform="translate(1350 790) scale(1.25)"/></g></svg>`;
    return `<svg class="round-backdrop coaster-backdrop" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><pattern id="supports" width="90" height="160" patternUnits="userSpaceOnUse"><path d="M0 160L45 0L90 160M0 160L90 0M0 80H90" fill="none" stroke="currentColor" stroke-width=".7"/></pattern></defs><rect y="570" width="1600" height="330" fill="url(#supports)"/><g fill="none" stroke="currentColor"><path d="M-100 870C200 820 190 150 420 150C650 150 600 770 960 770S1200 170 1420 170S1670 650 1740 720" stroke-width="8"/><path d="M-100 884C215 834 205 164 420 164C635 164 585 784 960 784S1185 184 1420 184S1655 664 1740 734" stroke-width="2"/><path d="M420 165V890M1420 185V890M330 240L420 890L510 240M1330 280L1420 890L1510 280" stroke-width="1"/><circle cx="1315" cy="158" r="3"/><circle cx="1355" cy="135" r="3"/><circle cx="1397" cy="121" r="3"/><circle cx="1440" cy="122" r="3"/><circle cx="1480" cy="136" r="3"/></g></svg>`;
  }

  function renderRoundIntro(round, { number, imageSrc }) {
    const photos = window.QUIZ_ROUNDS?.[round.id]?.introImages;
    if (round.theme === 'coasters' && photos?.length === 2) {
      return `<section class="round-intro coaster-photo-intro" aria-label="${escapeHTML(round.name)} round introduction"><div class="intro-copy"><p class="eyebrow intro-round-number">ROUND ${String(number).padStart(2, '0')}</p><h1><span class="metal-title">Metal band</span><span class="versus-word">vs.</span><span class="category-title">${escapeHTML(round.title)}</span></h1></div><div class="coaster-intro-photos">${photos.map((photo, index) => `<figure class="coaster-intro-photo coaster-intro-photo-${index + 1}"><a href="${escapeHTML(photo.source)}" target="_blank" rel="noopener noreferrer" title="${escapeHTML(photo.credit)}"><img src="${escapeHTML(photo.src)}" alt="${escapeHTML(photo.alt)}" decoding="async"></a></figure>`).join('')}</div></section>`;
    }
    return `<section class="round-intro" aria-label="${escapeHTML(round.name)} round introduction"><div class="intro-copy"><p class="eyebrow intro-round-number">ROUND ${String(number).padStart(2, '0')}</p><h1><span class="metal-title">Metal band</span><span class="versus-word">vs.</span><span class="category-title">${escapeHTML(round.title)}</span></h1></div><div class="intro-art" aria-hidden="true"><div class="intro-orbit"></div><div class="intro-photo"><img src="${escapeHTML(imageSrc)}" alt=""></div><div class="intro-vinyl"><div class="vinyl-label">SIDE A<span>METAL</span>33⅓ RPM</div></div><span class="intro-spark">✳</span><span class="intro-sticker">${round.theme === 'roses' ? 'PETALS & PEDALS' : 'RIFFS & RIDES'}</span></div></section>`;
  }

  window.QUIZ_PRESENTATIONS = window.QUIZ_PRESENTATIONS || {};
  window.QUIZ_PRESENTATIONS['metal-vs'] = {
    id: 'metal-vs',
    matches: (round) => ['roses', 'coasters'].includes(round.theme),
    questionClass: 'duel-question',
    background: (round) => roundBackground(round.theme),
    intro: renderRoundIntro,
    options: (round) => `<div class="duel-options"><span>Metal band</span><i>or</i><span>${escapeHTML(round.category)}</span></div>`
  };
})();
