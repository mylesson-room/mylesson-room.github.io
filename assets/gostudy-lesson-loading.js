/* Shared student lesson-entry screen. Its caller still owns authorization and readiness. */
(() => {
  const active = new WeakSet();
  const isHomework = () => document.body.matches('[data-homework-only],[data-homework-layout],[data-vietnam-homework]')
    || location.hash === '#homework' || /(?:^|[-/])homework(?:-[-\w]+)?\.html$/i.test((document.querySelector('meta[name="fluenvia-document-source"]')?.content || location.pathname));

  function show(status) {
    if (!status || isHomework() || status.hidden || active.has(status)) return;
    if (!status.querySelector('.lesson-loading-track')) {
      const markup = document.createElement('template');
      markup.innerHTML = '<span class="lesson-loading-brand" aria-hidden="true">Fluenvia</span>'
      + '<span class="lesson-loading-title" lang="en">Getting ready…</span>'
      + '<span class="lesson-loading-track" aria-hidden="true"></span>';
      status.replaceChildren(markup.content);
    }
    const title = status.querySelector('.lesson-loading-title');
    active.add(status);
    status.classList.add('lesson-loading-screen');
    document.body.classList.add('lesson-loading-active');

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
      status.replaceChildren('Не удалось завершить загрузку урока. ', retry);
      window.FluenviaDiagnostics?.report('lesson', 'timeout', 12000);
      finish();
    }, 12000);
    return finish;
  }

  window.FluenviaLessonLoading = {show};
})();
