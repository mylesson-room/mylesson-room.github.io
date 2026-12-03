(() => {
  const root = document.documentElement;
  if (root.hasAttribute('data-fluenvia-input')) return;

  const usePointer = () => { root.dataset.fluenviaInput = 'pointer'; };
  const useKeyboard = () => { root.dataset.fluenviaInput = 'keyboard'; };
  // Native dialog autofocus can match :focus-visible after a pointer click.
  // Track the interaction before focus moves instead of blurring the control.
  usePointer();
  if ('PointerEvent' in window) {
    document.addEventListener('pointerdown', usePointer, true);
  } else {
    document.addEventListener('mousedown', usePointer, true);
    document.addEventListener('touchstart', usePointer, { capture: true, passive: true });
  }

  const navigationKeys = new Set([
    'Tab', 'Escape', 'Enter', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft',
    'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown',
  ]);
  document.addEventListener('keydown', event => {
    if (!navigationKeys.has(event.key) || event.isComposing || event.metaKey || event.altKey || event.ctrlKey) return;
    // Tab and dismissal can transfer focus even from an editing field. The
    // other keys may just be editing text, which shouldn't bring back a ring.
    const editing = event.target instanceof HTMLElement &&
      (event.target.isContentEditable ||
        event.target.matches('textarea, input:not([type]), input:is([type=text],[type=search],[type=email],[type=url],[type=tel],[type=password],[type=number])'));
    if (!editing || event.key === 'Tab' || event.key === 'Escape') useKeyboard();
  }, true);

  // Activation from virtual cursors or keyboard has no pointer press.
  document.addEventListener('click', event => {
    if (event.isTrusted && event.detail === 0 && !event.pointerType) useKeyboard();
  }, true);
})();
