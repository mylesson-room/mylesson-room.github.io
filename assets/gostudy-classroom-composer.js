/* Shared keyboard behavior for human classroom chat only. */
(() => {
  'use strict';
  const composing = new WeakSet();
  const selector = 'textarea[data-lesson-chat-composer]';
  document.addEventListener('compositionstart', event => {
    if (event.target.matches?.(selector)) composing.add(event.target);
  });
  document.addEventListener('compositionend', event => {
    if (event.target.matches?.(selector)) composing.delete(event.target);
  });
  document.addEventListener('keydown', event => {
    const input = event.target;
    if (event.defaultPrevented || event.key !== 'Enter' || !input.matches?.(selector) ||
        event.shiftKey || event.ctrlKey || event.altKey || event.metaKey ||
        event.isComposing || event.keyCode === 229 || composing.has(input)) return;
    const form = input.form;
    if (!form) return;
    event.preventDefault();
    const send = form.querySelector('button[type="submit"]');
    if (event.repeat || input.disabled || !send || send.disabled || !input.value.trim()) return;
    form.requestSubmit(send);
  });
})();
