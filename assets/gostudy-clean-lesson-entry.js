/* A display address only. Existing login, assignment and classroom checks
   remain authoritative. Never use the navigation intent to grant access. */
(() => {
  'use strict';
  const cleanPath = '/cabinet/lesson/';
  const cabinetPath = '/student-business-ai-finance.html';
  const pilotLessons = new Set([
    '/business-ai-finance-b2-02.html',
    '/business-ai-finance-b2-02-new.html',
    '/business-ai-finance-b2-03.html'
  ]);
  const key = 'fluenvia-clean-lesson-intent-v1';
  const validFor = 5 * 60 * 1000;
  const path = location.pathname;
  function save(next) {
    try { sessionStorage.setItem(key, JSON.stringify({...next, at: Date.now()})); return true; }
    catch { return false; }
  }
  function read() {
    try {
      const value = JSON.parse(sessionStorage.getItem(key) || 'null');
      return value && Number.isFinite(value.at) && value.at <= Date.now() && Date.now()-value.at < validFor ? value : null;
    } catch { return null; }
  }
  function clear() {
    try { sessionStorage.removeItem(key); } catch {}
  }
  if (path === cleanPath || path === cleanPath+'index.html') {
    save({kind:'entry'});
    location.replace('/login.html');
    return;
  }
  if (path === cabinetPath) {
    // Resolve from the current class link only after the normal authorized
    // cabinet finishes its assignment lookup, never from a cached lesson slug.
    function target(link) {
      if (!link) return null;
      const url = new URL(link.href);
      return url.origin === location.origin && !url.search && !url.hash && pilotLessons.has(url.pathname) ? url.pathname : null;
    }
    document.addEventListener('click', event => {
      const link = event.target.closest?.('a.lesson-card-link');
      if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const next = target(link);
      if (next && !document.body.hasAttribute('data-cabinet-loading') && window.GoStudyFinanceAuth?.userId()) {
        save({kind:'lesson',path:next});
      }
    });
    document.addEventListener('fluenvia-cabinet-assignment-ready', () => {
      if (read()?.kind !== 'entry') return;
      const next = target(document.querySelector('a.lesson-card-link'));
      if (next && window.GoStudyFinanceAuth?.userId() && save({kind:'lesson',path:next})) location.replace(next);
      else clear();
    }, {once:true});
    return;
  }
  if (!pilotLessons.has(path) || location.search || location.hash) return;
  document.addEventListener('finance-ready', () => {
    const intent = read();
    const auth = window.GoStudyFinanceAuth;
    if (intent?.kind !== 'lesson' || intent.path !== path || !auth?.userId() ||
        auth.classroomStudent !== null || window.FinanceLive?.teacher() !== false) return;
    clear();
    // Keep relative resources, help links and navigation rooted at the
    // underlying document. The live room already resolved its canonical key.
    const fallbackBase = new URL('.', location.href).href;
    const previous = document.head.querySelector('base[href]');
    const base = previous || Object.assign(document.createElement('base'), {href:fallbackBase});
    if (!previous) document.head.prepend(base);
    try { history.replaceState(history.state, '', cleanPath); }
    catch { if (!previous) base.remove(); }
  }, {once:true});
})();
