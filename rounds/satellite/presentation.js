(() => {
  'use strict';
  const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeImage = value => {
    try { const url = new URL(value, location.href); return ['file:', 'http:', 'https:'].includes(url.protocol) ? url.href : ''; }
    catch { return ''; }
  };

  window.QUIZ_PRESENTATIONS = window.QUIZ_PRESENTATIONS || {};
  window.QUIZ_PRESENTATIONS.satellite = {
    id: 'satellite',
    matches: round => round.theme === 'satellite',
    background: () => '<div class="round-backdrop satellite-sky" aria-hidden="true"><div class="satellite-grid"></div><div class="satellite-orbit satellite-orbit-one"></div><div class="satellite-orbit satellite-orbit-two"></div></div>',
    intro(round, { number, imageSrc }) {
      return `<section class="satellite-intro"><div class="satellite-intro-copy"><p class="eyebrow">ROUND ${String(number).padStart(2, '0')} <span>·</span> THE PICTURE ROUND</p><h1>What event<br><em>is this?</em></h1><p class="satellite-intro-tagline">Five images. One planet.</p></div><div class="satellite-intro-art"><img src="${escapeHTML(imageSrc)}" alt="An illustrated Earth with orbital paths"><div class="satellite-art-caption"><span>EARTH OBSERVATION</span><span>A DIFFERENT PERSPECTIVE</span></div></div></section>`;
    },
    question(q, round, { ordinal, total }) {
      const number = String(ordinal).padStart(2, '0');
      const src = escapeHTML(safeImage(q.media.src));
      const credit = q.answerSource ? `<a href="${escapeHTML(q.answerSource)}" target="_blank" rel="noopener noreferrer">${escapeHTML(q.answerCredit || 'Image source')} ↗</a>` : escapeHTML(q.answerCredit || '');
      return `<section class="question-slide satellite-question"><div class="question-meta"><h1 class="satellite-prompt">${escapeHTML(q.text)}</h1><span class="question-number">IMAGE ${number} / ${String(total).padStart(2, '0')}</span></div><div class="satellite-question-layout"><figure class="satellite-frame"><img src="${src}" alt="Image ${number}: view of Earth from above" decoding="async"><button id="satellite-enlarge" class="satellite-enlarge" type="button" aria-haspopup="dialog">⛶ Enlarge image</button><span class="satellite-frame-corner" aria-hidden="true"></span></figure><div class="satellite-question-copy"><div id="answer" class="satellite-answer" hidden><p class="eyebrow">THE ANSWER</p><div class="answer-text">${escapeHTML(q.answer)}</div><p class="answer-detail">${escapeHTML(q.answerDetail || '')}</p><div class="satellite-credit">${credit}${q.imageModification ? `<p>${escapeHTML(q.imageModification)}</p>` : ''}</div></div></div></div><div class="question-actions"><span class="satellite-look-hint">Take a closer look. There’s no rush.</span><button class="answer-button" id="reveal" aria-expanded="false" aria-controls="answer">Reveal answer <span>↗</span></button></div><dialog class="satellite-viewer" aria-labelledby="satellite-viewer-title"><div class="satellite-viewer-toolbar"><span id="satellite-viewer-title">IMAGE ${number}</span><div class="satellite-zoom-controls"><button type="button" data-zoom="out" aria-label="Zoom out">−</button><output class="satellite-zoom-level" aria-live="polite">100%</output><button type="button" data-zoom="in" aria-label="Zoom in">＋</button><button type="button" data-zoom="reset">Fit image</button></div><button type="button" class="satellite-viewer-close" aria-label="Close enlarged image">Close ✕</button></div><div class="satellite-viewer-canvas"><img src="${src}" alt="Enlarged image ${number}: view of Earth from above" draggable="false"></div><p class="satellite-viewer-help">Scroll or use + / − to zoom. Drag to move. Esc to close.</p></dialog></section>`;
    },
    mount() {
      const dialog = document.querySelector('.satellite-viewer');
      const canvas = dialog.querySelector('.satellite-viewer-canvas');
      const image = canvas.querySelector('img');
      const level = dialog.querySelector('output');
      const buttons = [...dialog.querySelectorAll('[data-zoom]')];
      let scale = 1;
      let x = 0;
      let y = 0;
      let drag = null;

      function update() {
        const maxX = Math.max(0, (image.clientWidth * scale - canvas.clientWidth) / 2);
        const maxY = Math.max(0, (image.clientHeight * scale - canvas.clientHeight) / 2);
        x = Math.max(-maxX, Math.min(maxX, x));
        y = Math.max(-maxY, Math.min(maxY, y));
        image.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
        level.value = `${Math.round(scale * 100)}%`;
        canvas.classList.toggle('is-zoomed', scale > 1);
        buttons.find(button => button.dataset.zoom === 'out').disabled = scale <= 1;
        buttons.find(button => button.dataset.zoom === 'in').disabled = scale >= 4;
      }
      function zoom(action) {
        if (action === 'reset') { scale = 1; x = 0; y = 0; }
        else scale = Math.max(1, Math.min(4, scale + (action === 'in' ? .5 : -.5)));
        update();
      }
      const resize = () => { if (dialog.open) update(); };
      document.getElementById('satellite-enlarge').addEventListener('click', () => { dialog.showModal(); zoom('reset'); });
      dialog.querySelector('.satellite-viewer-close').addEventListener('click', () => dialog.close());
      buttons.forEach(button => button.addEventListener('click', () => zoom(button.dataset.zoom)));
      dialog.addEventListener('keydown', event => {
        if (['+', '=', '-', '0'].includes(event.key)) {
          event.preventDefault();
          zoom(event.key === '0' ? 'reset' : event.key === '-' ? 'out' : 'in');
        }
      });
      canvas.addEventListener('wheel', event => { event.preventDefault(); zoom(event.deltaY < 0 ? 'in' : 'out'); }, { passive: false });
      canvas.addEventListener('pointerdown', event => {
        if (scale === 1 || event.button !== 0) return;
        drag = { id: event.pointerId, startX: event.clientX - x, startY: event.clientY - y };
        canvas.setPointerCapture(event.pointerId);
        canvas.classList.add('is-dragging');
      });
      canvas.addEventListener('pointermove', event => {
        if (!drag || drag.id !== event.pointerId) return;
        x = event.clientX - drag.startX;
        y = event.clientY - drag.startY;
        update();
      });
      const stopDrag = () => { drag = null; canvas.classList.remove('is-dragging'); };
      canvas.addEventListener('pointerup', stopDrag);
      canvas.addEventListener('pointercancel', stopDrag);
      dialog.addEventListener('close', stopDrag);
      image.addEventListener('load', resize);
      window.addEventListener('resize', resize);
      return () => { window.removeEventListener('resize', resize); if (dialog.open) dialog.close(); };
    }
  };
})();
