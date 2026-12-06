/* Hold initial cabinet presentation until its existing assignment adapter decides. */
(() => {
  const body = document.body;
  const screen = document.getElementById('fluenviaCabinetReadiness');
  if (!screen || !body.hasAttribute('data-fluenvia-cabinet-wait')) return;
  const title = screen.querySelector('.lesson-loading-title');
  const track = screen.querySelector('.lesson-loading-track');
  const action = screen.querySelector('a');
  let timeout;
  function unavailable(login = false, retry = null) {
    if (!body.hasAttribute('data-fluenvia-cabinet-wait')) return;
    if (window.FluenviaStudentRoutes?.phase === 'cabinet')
      window.FluenviaStudentRoutes.status(login ? 'Нужно снова войти.' : 'Не удалось загрузить назначение.');
    clearTimeout(timeout);
    title.lang = 'ru';
    title.textContent = login ? 'Войдите в Fluenvia' : 'Не удалось загрузить назначение';
    track.hidden = true;
    action.href = login ? 'login.html' : location.href;
    action.textContent = login ? 'Войти' : 'Повторить загрузку';
    action.hidden = false;
    action.onclick = retry ? event => {
      event.preventDefault();
      title.lang = 'en';
      title.textContent = 'Getting ready…';
      action.hidden = true;
      track.hidden = false;
      timeout = setTimeout(() => unavailable(false, retry), 16000);
      retry();
    } : null;
  }
  timeout = setTimeout(unavailable, 16000);
  function ready() {
    clearTimeout(timeout);
    screen.hidden = true;
    body.removeAttribute('data-fluenvia-cabinet-wait');
  }
  window.FluenviaCabinetReadiness = Object.freeze({ready, unavailable});
})();
