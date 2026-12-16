(() => {
  'use strict';
  window.QUIZ_PRESENTATIONS = window.QUIZ_PRESENTATIONS || {};
  // Use the normal question/media renderer so any future audio, video or image
  // question can fill this slot without requiring another presentation.
  window.QUIZ_PRESENTATIONS.standalone = {
    id: 'standalone',
    matches: round => round.theme === 'standalone',
    questionClass: 'standalone-question',
    background: () => '<div class="round-backdrop standalone-backdrop" aria-hidden="true"><span>✳</span></div>'
  };
})();
