// Standalone image viewer for photo rounds. Mount returns the slide cleanup hook.
(() => {
  'use strict';
  const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  window.QuizPhotoViewer = {
    markup(src, label) {
      return `<dialog class="photo-viewer" aria-label="Enlarged ${escapeHTML(label)}"><div class="photo-viewer-toolbar"><span class="photo-viewer-title">${escapeHTML(label)}</span><div class="photo-viewer-controls"><button type="button" data-photo-zoom="out" aria-label="Zoom out">−</button><output aria-live="polite">100%</output><button type="button" data-photo-zoom="in" aria-label="Zoom in">＋</button><button type="button" data-photo-zoom="reset">Fit image</button></div><button type="button" data-photo-close>Close ✕</button></div><div class="photo-viewer-canvas"><img src="${escapeHTML(src)}" alt="Enlarged ${escapeHTML(label)}" draggable="false"></div><p class="photo-viewer-help">Scroll or use + / − to zoom. Drag to move. Esc to close.</p></dialog>`;
    },
    mount(root, { pauseTimer = () => {} } = {}) {
      const dialog = root.querySelector('.photo-viewer');
      const canvas = dialog.querySelector('.photo-viewer-canvas');
      const image = canvas.querySelector('img');
      const level = dialog.querySelector('output');
      const buttons = [...dialog.querySelectorAll('[data-photo-zoom]')];
      let scale = 1, x = 0, y = 0, drag = null;

      function update() {
        const maxX = Math.max(0, (image.clientWidth * scale - canvas.clientWidth) / 2);
        const maxY = Math.max(0, (image.clientHeight * scale - canvas.clientHeight) / 2);
        x = Math.max(-maxX, Math.min(maxX, x));
        y = Math.max(-maxY, Math.min(maxY, y));
        image.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
        level.value = `${Math.round(scale * 100)}%`;
        canvas.classList.toggle('is-zoomed', scale > 1);
        buttons.find(button => button.dataset.photoZoom === 'out').disabled = scale <= 1;
        buttons.find(button => button.dataset.photoZoom === 'in').disabled = scale >= 4;
      }
      function zoom(action) {
        if (action === 'reset') { scale = 1; x = 0; y = 0; }
        else scale = Math.max(1, Math.min(4, scale + (action === 'in' ? .5 : -.5)));
        update();
      }
      const resize = () => { if (dialog.open) update(); };
      root.querySelector('[data-photo-enlarge]').addEventListener('click', () => {
        pauseTimer();
        dialog.showModal();
        zoom('reset');
      });
      dialog.querySelector('[data-photo-close]').addEventListener('click', () => dialog.close());
      buttons.forEach(button => button.addEventListener('click', () => zoom(button.dataset.photoZoom)));
      dialog.addEventListener('keydown', event => {
        if (!['+', '=', '-', '0'].includes(event.key)) return;
        event.preventDefault();
        zoom(event.key === '0' ? 'reset' : event.key === '-' ? 'out' : 'in');
      });
      canvas.addEventListener('wheel', event => {
        event.preventDefault();
        zoom(event.deltaY < 0 ? 'in' : 'out');
      }, { passive: false });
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
