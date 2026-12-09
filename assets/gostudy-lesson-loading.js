/* Shared student lesson-entry screen. Its caller still owns authorization and readiness. */
(() => {
  const active = new WeakMap();

  function fail(status, message, retry) {
    const screen = active.get(status);
    if (!screen || status.hidden) return false;
    clearTimeout(screen.timeout);
    screen.title.lang = 'ru';
    screen.title.textContent = message;
    status.querySelector('.lesson-loading-track').hidden = true;
    status.querySelector('a')?.remove();
    status.append(retry);
    return true;
  }
  const isHomework = () => document.body.matches('[data-homework-only],[data-homework-layout],[data-vietnam-homework]')
    || location.hash === '#homework' || /(?:^|[-/])homework(?:-[-\w]+)?\.html$/i.test((document.querySelector('meta[name="fluenvia-document-source"]')?.content || location.pathname));

  function show(status) {
    if (!status || isHomework() || active.has(status) ||
        (status.hidden && !status.hasAttribute('data-fluenvia-access-pending'))) return;
    if (!status.querySelector('.lesson-loading-track')) {
      const markup = document.createElement('template');
      markup.innerHTML = '<span class="lesson-loading-brand" aria-hidden="true">Fluenvia</span>'
      + '<span class="lesson-loading-title" lang="en">Getting ready…</span>'
      + '<span class="lesson-loading-track" aria-hidden="true"></span>';
      status.replaceChildren(markup.content);
    }
    const title = status.querySelector('.lesson-loading-title');
    status.classList.add('lesson-loading-screen');
    document.body.classList.add('lesson-loading-active');
    status.hidden = false;

    const onHashChange = () => {
      if (isHomework()) status.hidden = true;
    };
    const finish = () => {
      clearTimeout(timeout);
      observer.disconnect();
      window.removeEventListener('hashchange', onHashChange);
      status.classList.remove('lesson-loading-screen','lesson-loading-initial');
      active.delete(status);
      if (!document.querySelector('.lesson-loading-screen')) {
        document.body.classList.remove('lesson-loading-active');
      }
    };

    const observer = new MutationObserver(() => {
      if (!status.isConnected || status.hidden || !status.contains(title)) finish();
    });
    observer.observe(status, {childList:true, attributes:true, attributeFilter:['hidden']});
    // Observe only the owner for removal; ignore unrelated mutations inside the lesson.
    observer.observe(status.parentElement, {childList:true});
    window.addEventListener('hashchange', onHashChange);
    const timeout = setTimeout(() => {
      const retry = document.createElement('a');
      retry.href = location.href;
      retry.textContent = 'Попробовать снова';
      fail(status,'Не удалось завершить загрузку урока.',retry);
      window.FluenviaDiagnostics?.report('lesson', 'timeout', 12000);
    }, 12000);
    active.set(status,{title,timeout});
    return finish;
  }

  window.FluenviaLessonLoading = {show,fail};
})();
