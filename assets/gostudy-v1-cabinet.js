(() => {
  const settings = JSON.parse(document.querySelector('#cabinet-settings').textContent);
  function leaveSignedOutCabinet() {
    // The tab may restore an older cabinet DOM from browser history after logout.
    try {
      if (sessionStorage.getItem('fluenvia-student-signed-out-v1') && !sessionStorage.getItem('gostudy-cloud-session-v1')) {
        location.replace('login.html?entry=student-signout');
        return true;
      }
    } catch { /* Continue through the normal authorization gate. */ }
    return false;
  }
  if (leaveSignedOutCabinet()) return;
  window.addEventListener('pageshow', event => {
    if (event.persisted) leaveSignedOutCabinet();
  });
  const markup = `
<p class="classroom-access" role="status"><span lang="en">Getting ready…</span> <a href="">Повторить загрузку</a></p>
<header class="top">
<div class="brand"><a href="%%CABINET%%"><svg viewBox="350 140 835 650" width="55" height="43" aria-hidden="true" focusable="false"><defs><linearGradient id="crownGold" x1="0" y1="1" x2=".72" y2="0" gradientUnits="objectBoundingBox"><stop stop-color="#3a2815"/><stop offset=".36" stop-color="#765019"/><stop offset=".68" stop-color="#e9ad50"/><stop offset=".83" stop-color="#9c621a"/><stop offset="1" stop-color="#d89b3e"/></linearGradient></defs><g fill="url(#crownGold)"><path d="M770 150Q786 246 865 257Q786 269 770 365Q754 269 675 257Q754 246 770 150Z"/><path d="M574 301Q580 341 614 346Q580 352 574 392Q568 352 533 346Q568 341 574 301ZM968 301Q974 341 1008 346Q974 352 968 392Q962 352 928 346Q962 341 968 301Z"/><path d="M360 379C535 516 710 570 770 327C830 570 1005 516 1176 381C1109 478 1065 557 1046 623L1041 619C1046 569 1060 523 1084 474C931 576 806 534 770 365C734 534 609 576 454 474C478 523 492 569 496 619L491 623C472 558 427 478 360 379Z"/><path d="M430 679C571 571 690 599 767 702C679 614 568 614 430 679ZM1108 679C967 571 850 599 773 702C861 614 970 614 1108 679Z"/><path d="M367 747C521 631 663 645 770 738C877 645 1018 631 1171 747C1009 674 868 669 770 782C672 669 530 674 367 747Z"/></g></svg><span>GoStudy</span></a><button type="button" class="round" aria-label="Добавить" disabled><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div>
<nav class="nav" aria-label="Разделы кабинета"><a href="#main" aria-current="page">Главная</a><a href="#assignment">Домашка</a><button id="openWords" type="button" aria-haspopup="dialog">Словарь</button><button type="button" disabled>Практика <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><button type="button" disabled>История <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></nav>
<div class="account"><button class="round" type="button" aria-label="Чат" disabled><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path fill="currentColor" stroke="none" d="M11 3a8 8 0 0 0-6.6 12.5L3 19l4-1.4a8 8 0 1 0 4-14.6Zm8.2 5.2a9 9 0 0 1-4.4 11l4.3 1.8-.7-3A6.5 6.5 0 0 0 19.2 8.2Z"/></svg></button><button class="balance" type="button" aria-label="Баланс" disabled><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="17" height="14" rx="3" fill="currentColor" stroke="none"/><path d="M17 12h1" stroke="white"/></svg><span>—</span></button><span class="avatar" aria-hidden="true">У</span><div class="profile"><span>%%STUDENT%%</span><strong>Английский</strong></div><span class="profile-chevron"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></span></div>
</header>
<main id="main">

<div class="hello"><h1 lang="en">Hi!</h1></div>
<div class="cards">
%%HOMEWORK_CARD%%
<a class="card lesson-card lesson-card-link" %%LESSON_ATTR%% aria-label="%%LESSON_LABEL%%"><small>Текущий урок · %%COURSE%%</small><h2>%%TITLE%%</h2><span class="lesson-date">%%LESSON_NOTE%%</span><span class="tile-arrow" aria-hidden="true">›</span></a>
</div>

<section class="vocabulary-home" aria-label="Тренировки и искусственный интеллект">
  <button class="vocab-feature vocab-feature--practice vocab-feature--action vocab-feature--whole" id="practiceCard" type="button" aria-haspopup="dialog" aria-controls="practiceDialog" aria-label="Тренировки слов — открыть тренировку">
    <span class="vocab-feature__icon" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="17" stroke="#287DEF" stroke-width="5"/><circle cx="24" cy="24" r="10" stroke="#80B5FF" stroke-width="4"/><circle cx="24" cy="24" r="4" fill="#287DEF"/><path d="M24 24 39 9m0 0h-9m9 0v9" stroke="#154CA7" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
    <span class="vocab-feature__copy"><strong>Тренировки слов</strong><span>Закрепляйте лексику из урока<br>в разных форматах</span><span class="vocab-feature__meta" id="vocabCount">Проверяем словарь…</span></span>
    <span class="vocab-feature__art vocab-feature__art--cards" aria-hidden="true"><span class="flashcard flashcard--back"></span><span class="flashcard flashcard--front">trade-off <svg viewBox="0 0 24 24" fill="none" stroke="#238bea" stroke-width="2.2" stroke-linecap="round"><path d="M5 9H2v6h3l5 4V5L5 9Z"/><path d="M14 8a6 6 0 0 1 0 8M17 5a10 10 0 0 1 0 14"/></svg></span></span>
    <span class="tile-arrow" aria-hidden="true">›</span>
  </button>
  <button class="vocab-feature vocab-feature--ai vocab-feature--action vocab-feature--whole" type="button" disabled aria-label="Поговорить с ИИ — в разработке">
    <span class="vocab-feature__icon" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none"><path d="m23 5 4.5 12L40 22l-12.5 4.5L23 39l-4.5-12.5L6 22l12.5-5Z" fill="#3F86E6"/><path d="m38 3 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#8FBCFF"/></svg></span>
    <span class="vocab-feature__copy"><strong>Поговорить с ИИ</strong><span>Практикуйте английский<br>в диалоге с умным ассистентом</span><span class="vocab-feature__meta">Голосовой собеседник</span></span>
    <span class="vocab-feature__art vocab-feature__art--robot" aria-hidden="true"><svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="robotMetal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#9bbdf4"/></linearGradient><linearGradient id="robotFace" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#1a3675"/><stop offset="1" stop-color="#081e4c"/></linearGradient></defs><ellipse cx="92" cy="155" rx="49" ry="12" fill="#9bb8ea" opacity=".3"/><rect x="57" y="104" width="73" height="55" rx="24" fill="url(#robotMetal)" stroke="#a2b9e3"/><circle cx="68" cy="134" r="9" fill="#c3d8fb"/><circle cx="116" cy="134" r="9" fill="#c3d8fb"/><path d="M84 134q9-9 18 0" fill="none" stroke="#d5a23c" stroke-width="4" stroke-linecap="round"/><rect x="36" y="28" width="116" height="98" rx="42" fill="url(#robotMetal)" stroke="#9fbde8" stroke-width="4"/><rect x="44" y="39" width="100" height="75" rx="33" fill="url(#robotFace)"/><path d="M66 75q8-14 16 0M105 75q8-14 16 0" stroke="#6cdbff" stroke-width="7" stroke-linecap="round" fill="none"/><circle cx="36" cy="82" r="12" fill="#7ca8ec" stroke="white" stroke-width="4"/><circle cx="152" cy="82" r="12" fill="#7ca8ec" stroke="white" stroke-width="4"/><path d="m69 10-3 9m61-13 6 9" stroke="#429af3" stroke-width="6" stroke-linecap="round"/></svg></span>
    <span class="ai-development-status" aria-hidden="true">В разработке</span>
  </button>
</section>
</main>

<dialog id="words" class="vocab-dialog" aria-labelledby="wordsTitle">
  <div class="dialog-top"><h2 id="wordsTitle">Мой словарь</h2><form method="dialog"><button aria-label="Закрыть">×</button></form></div>
%%IMPORT_WORDS%%
  <p id="wordsTotal" class="dialog-description" aria-live="polite"></p>
  <ul id="wordsList"></ul>
  <p id="wordsEmpty" hidden>Слов пока нет. Добавьте слова в уроке — они появятся здесь.</p>
  <div class="dialog-actions"><button type="button" class="primary" id="practiceFromWords">Тренировать</button></div>
</dialog>
<dialog id="practiceDialog" class="vocab-dialog practice-dialog" aria-labelledby="practiceTitle">
<div class="dialog-top"><h2 id="practiceTitle">Тренировки слов</h2><form method="dialog"><button aria-label="Закрыть">×</button></form></div>
<div id="practiceModes" class="practice-modes" role="group" aria-label="Режим тренировки">
<button type="button" data-mode="cards" aria-pressed="true">Карточки</button><button type="button" data-mode="choice" aria-pressed="false">Выбрать перевод</button><button type="button" data-mode="type" aria-pressed="false">Ввести слово</button><button type="button" data-mode="listen" aria-pressed="false">На слух</button>${document.body.hasAttribute("data-fluenvia-speech-practice") ? '<button type="button" data-mode="speech" aria-pressed="false">Сказать слово</button>' : ''}
</div>
<div class="practice-progress"><p id="practiceProgress" class="dialog-description" role="status"></p><div class="practice-meter" aria-hidden="true"><span id="practiceMeter"></span></div></div>
<div class="practice-stage">
<div class="practice-flashcard" id="practiceFlashcard">
  <span class="practice-flashcard__label" id="practicePrompt">Переведите слово</span>
  <strong id="practiceQuestion"></strong>
  <button type="button" id="speakWord" class="practice-speak" aria-label="Прослушать слово">🔊 Озвучить</button>
  <div id="practiceOptions" class="practice-options" hidden></div>
  <div id="practiceSpeech" class="practice-speech" hidden>
    <button id="practiceSpeechStart" class="primary" type="button" disabled><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5 10.5a7 7 0 0 0 14 0M12 17.5V21m-4 0h8"/></svg><span>Сказать в микрофон</span></button>
    <button id="practiceSpeechInstall" type="button" class="secondary" hidden>Скачать английский для распознавания</button>
    <button id="practiceSpeechType" type="button" class="secondary">Ответить текстом</button>
    <p id="practiceSpeechStatus" role="status"></p>
  </div>
  <form id="practiceTypeForm" hidden><label for="practiceInput">Ваш ответ на английском</label><input id="practiceInput" autocomplete="off" spellcheck="false" required><button type="submit" class="primary">Проверить</button></form>
  <span class="practice-flashcard__answer" id="practiceAnswer" role="status" hidden></span>
</div>
<p id="practiceEmpty" class="dialog-description" hidden>Для тренировки нужны слова с переводами. Добавьте их в словарь на уроке.</p>
</div>
<div class="dialog-actions"><button class="primary" id="revealWord" type="button">Показать перевод</button><button class="primary" id="nextWord" type="button" hidden>Следующее слово →</button><button class="secondary" id="restartPractice" type="button" hidden>Начать заново</button></div>
</dialog>
`;
  const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  // Student home deliberately displays only the currently assigned lesson.
  // Legacy lessons remain intact in storage for historical progress/rollback.
  const homeworkAvailable = typeof settings.homework === 'string' && settings.homework.trim() !== '';
  const waitForAssignment = settings.deferAssignmentLinks === true;
  const pendingLink = 'role="link" aria-disabled="true"';
  const homeworkCard = homeworkAvailable
    ? '<a id="assignment" class="card homework homework-link" '+(waitForAssignment ? pendingLink : 'href="'+escape(settings.homework)+'"')+' aria-label="Открыть домашнее задание"><h2>Домашнее задание</h2><p class="homework-subject">'+escape(waitForAssignment ? 'Проверяем назначение…' : settings.homeworkTitle || settings.title)+'</p>'+(settings.duration?'<small>'+escape(settings.duration)+'</small>':'')+'<span class="tile-arrow" aria-hidden="true">›</span></a>'
    : '<div id="assignment" class="card homework homework--unavailable" aria-disabled="true" role="group" aria-label="Домашнее задание пока не назначено"><h2>Домашнее задание</h2><p class="homework-subject">Пока не назначено</p><span class="homework-hint">Преподаватель ещё не опубликовал задание</span></div>';
  const values = {
    LESSON_LABEL:escape(settings.lessonLabel || "Открыть урок "+settings.course), CABINET:escape(settings.cabinet), COURSE:escape(settings.course), TITLE:escape(waitForAssignment ? 'Проверяем назначение…' : settings.title),
    HOMEWORK_CARD:homeworkCard, LESSON_ATTR:waitForAssignment ? pendingLink : 'href="'+escape(settings.lesson)+'"', STUDENT:escape(settings.student || 'Ученик'),
    LESSON_NOTE:escape(waitForAssignment ? '' : settings.schedule || 'Открыть урок'),
    IMPORT_WORDS:settings.importWords ? '<button type="button" id="importFinanceWords" class="secondary" hidden>Перенести старые слова из этого браузера</button><p id="financeImportStatus" role="status"></p>' : '',
    HOMEWORK_DURATION:settings.duration ? '<small>'+escape(settings.duration)+'</small>' : '',
  };
  document.body.insertAdjacentHTML('afterbegin', markup.replace(/%%([A-Z_]+)%%/g, (_,key) => values[key]));

  function mountStudentProfile() {
    const account = document.querySelector('.top .account');
    if (!account || new URLSearchParams(location.search).has('classStudent')) return;
    const avatar = account.querySelector('.avatar');
    const profile = account.querySelector('.profile');
    const chevron = account.querySelector('.profile-chevron');

    const disclosure = document.createElement('div');
    disclosure.className = 'student-account-menu';
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'student-account-menu__trigger';
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', 'student-account-panel');
    trigger.append(avatar, profile, chevron);
    const panel = document.createElement('div');
    panel.id = 'student-account-panel';
    panel.hidden = true;
    const logout = document.createElement('button');
    logout.type = 'button';
    logout.className = 'student-account-menu__logout';
    logout.textContent = 'Выйти';
    const lessonBalance = settings.lessonWalletBalance;
    const wallet = document.createElement('div');
    wallet.className = 'student-account-menu__lessons';
    wallet.innerHTML = '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7l12-4m6 9h-5a2 2 0 0 0 0 4h5"/></svg>';
    if (Number.isSafeInteger(lessonBalance) && lessonBalance >= 0) {
      const value = document.createElement('span');
      const plural = new Intl.PluralRules('ru').select(lessonBalance);
      value.textContent = lessonBalance + ' ' + ({one:'урок',few:'урока',many:'уроков',other:'урока'})[plural];
      wallet.append(value);
    } else {
      wallet.setAttribute('role', 'img');
      wallet.setAttribute('aria-label', 'Кошелёк');
      wallet.title = 'Кошелёк';
    }
    panel.append(wallet, logout);
    disclosure.append(trigger, panel);
    account.append(disclosure);
    account.closest('header')?.classList.add('has-student-account-menu');

    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = 'assets/fluenvia-student-account.css?v=lesson-balance-1';
    document.head.append(style);
    const setOpen = (open, restoreFocus = false) => {
      panel.hidden = !open;
      trigger.setAttribute('aria-expanded', String(open));
      if (restoreFocus) trigger.focus();
    };
    trigger.addEventListener('click', () => setOpen(panel.hidden));
    document.addEventListener('pointerdown', event => {
      if (!disclosure.contains(event.target)) setOpen(false);
    });
    disclosure.addEventListener('focusout', event => {
      if (event.relatedTarget && !disclosure.contains(event.relatedTarget)) setOpen(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !panel.hidden) setOpen(false, disclosure.contains(document.activeElement));
    });
    logout.addEventListener('click', () => {
      if (window.GoStudyPrivateAccess?.userId?.()) window.GoStudyPrivateAccess.signOutStudent();
      else window.GoStudyStudentSession?.signOut();
    });
  }
  mountStudentProfile();
  if(document.body.hasAttribute('data-word-mastery') || document.body.hasAttribute('data-fluenvia-speech-practice')){
    const navWords=document.querySelector('#openWords');
    if(navWords)navWords.textContent='Словарь и тренировка слов';
    const title=document.querySelector('.vocab-feature--practice .vocab-feature__copy strong');
    if(title)title.textContent='Словарь и тренировка слов';
    const dialogTitle=document.getElementById('wordsTitle');
    if(dialogTitle)dialogTitle.textContent='Словарь и тренировка слов';
    const start=document.getElementById('practiceFromWords');
    if(start)start.textContent='Тренировать';
    const card=document.querySelector('#practiceCard');
    if(card){
      card.setAttribute('aria-label','Словарь и тренировка слов — открыть список слов');
      card.setAttribute('aria-controls','words');
    }
  }

  // Presentation opt-in only: retain the shared nodes, assignment selectors and listeners.
  // The generic presentation is opt-in; existing cabinets keep their original UI.
  const michaelLegacyDesign = settings.design === 'michael-approved' && settings.cabinet === 'student-business-ai-finance.html';
  if (settings.design === 'fluenvia-v2' || michaelLegacyDesign) {
    document.body.classList.add('fluenvia-cabinet-v2');
    // The shared dashboard may restore focus when a pointer-closed dialog returns.
    // Preserve the indicator for keyboard, but not for that pointer path.
    document.addEventListener('pointerdown', () => document.body.setAttribute('data-cabinet-pointer',''), true);
    document.addEventListener('keydown', event => {
      if (event.key === 'Tab') document.body.removeAttribute('data-cabinet-pointer');
    }, true);
    if(settings.cabinet === 'student-business-ai-finance.html') document.body.classList.add('michael-approved');
    const icon = paths => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths+'</svg>';
    const book = icon('<path d="M12 5C8 2 4 3 2 4v15c3-1 7-1 10 2 3-3 7-3 10-2V4c-2-1-6-2-10 1v16"/>');
    const target = icon('<circle cx="11" cy="13" r="9"/><circle cx="11" cy="13" r="5"/><path d="m11 13 9-10m-4 0h4v4"/>');
    const spark = icon('<path d="m11 2 2.5 7.5L21 12l-7.5 2.5L11 22l-2.5-7.5L1 12l7.5-2.5L11 2ZM20 1v6m-3-3h6"/>');
    const documentIcon = icon('<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 7h8M8 11h8M8 15h5"/>');
    const camera = icon('<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4"/>');
    const brand = document.querySelector('.brand a');
    brand.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><path fill="#5484ff" d="M3 29 15 6h16L19 31c-2 5-7 6-11 6H4c-3 0-4-4-1-8Z"/><path fill="#153caa" d="M13 11c2-5 5-7 9-7h13c4 0 4 3 2 7l-3 6H10Z"/><path fill="#2e64ed" d="M8 21h20l-5 10H3Z" opacity=".85"/></svg><span>Fluenvia</span>';
    document.querySelector('.brand > button').remove();
    // No notification system or balance exists; do not represent either as an active feature.
    document.querySelectorAll('.account > .round,.account > .balance').forEach(node => node.remove());
    const nav = document.querySelector('.nav');
    nav.children[0].insertAdjacentHTML('afterbegin',icon('<path d="m2 10 10-8 10 8M5 8v13h5v-7h4v7h5V8"/>'));
    nav.children[1].insertAdjacentHTML('afterbegin',book);
    const words = document.querySelector('#openWords');
    words.innerHTML = icon('<path d="m12 2 10 5-10 5L2 7l10-5ZM2 12l10 5 10-5M2 17l10 5 10-5"/>')+'Словарь';
    const practiceNav = document.createElement('button');
    practiceNav.type = 'button';
    practiceNav.className = 'michael-practice-nav';
    practiceNav.innerHTML = target+'Тренировка слов';
    practiceNav.setAttribute('aria-haspopup','dialog');
    practiceNav.setAttribute('aria-controls','words');
    practiceNav.addEventListener('click',() => document.querySelector('#practiceCard').click());
    words.after(practiceNav);
    document.querySelector('.hello').insertAdjacentHTML('beforeend','<p class="michael-subtitle" lang="en">Ready for your next English lesson?</p>');
    const main = document.querySelector('main');
    const layout = document.createElement('div');
    layout.className = 'michael-dashboard';
    main.append(layout);
    layout.append(document.querySelector('.cards'),document.querySelector('.vocabulary-home'));
    const lessonCard = document.querySelector('.lesson-card-link');
    if (settings.cabinet === 'student-business-ai-finance.html') lessonCard.querySelector(':scope > small').textContent = 'Текущий урок';
    lessonCard.querySelector('.tile-arrow').remove();
    lessonCard.insertAdjacentHTML('beforeend','<span class="michael-enter">'+camera+'Войти в класс</span>');
    const homework = document.querySelector('#assignment');
    if (homeworkAvailable) {
      homework.querySelector('h2').innerHTML = documentIcon+'Домашнее задание';
      homework.querySelectorAll('small,.tile-arrow').forEach(node => node.remove());
    }
    const practiceCard = document.querySelector('#practiceCard');
    practiceCard.querySelector('strong').textContent = 'Тренировки слов';
    practiceCard.querySelector('.vocab-feature__icon').innerHTML = book;
    practiceCard.querySelector('.tile-arrow').innerHTML = icon('<path d="M5 12h14m-6-6 6 6-6 6"/>');
    const aiCard = document.querySelector('.vocab-feature--ai');
    aiCard.querySelector('.vocab-feature__icon').innerHTML = spark;
    document.querySelectorAll('.vocab-feature__art').forEach(node => node.remove());
    // The preview does not load the AI client or accept learner messages.
    // The existing Olga pilot owns its tile, server checks and full dialog.
    if (!document.body.hasAttribute('data-fluenvia-ai-pilot') && settings.design === 'fluenvia-v2') {
      aiCard.classList.add('fluenvia-ai-preview-card');
      aiCard.querySelector('.vocab-feature__copy strong').textContent = 'Чат с ИИ';
      aiCard.querySelector('.vocab-feature__copy > span').textContent = 'Практика английского';
      aiCard.querySelector('.ai-development-status').textContent = 'Готовится к запуску';
      aiCard.setAttribute('aria-label','Чат с ИИ: о функции');
      aiCard.setAttribute('aria-haspopup','dialog');
      aiCard.setAttribute('aria-controls','fluenviaAiPreview');
      aiCard.disabled = false;
      const art = document.createElement('img');
      art.src = 'assets/fluenvia-ai-android-7.webp';
      art.alt = '';
      art.width = 320;
      art.height = 360;
      art.decoding = 'async';
      art.className = 'fluenvia-ai-preview-art';
      aiCard.append(art);
      const preview = document.createElement('dialog');
      preview.className = 'vocab-dialog fluenvia-ai-preview';
      preview.id = 'fluenviaAiPreview';
      preview.setAttribute('aria-labelledby','fluenviaAiPreviewTitle');
      preview.innerHTML = '<div class="dialog-top"><h2 id="fluenviaAiPreviewTitle">Чат с ИИ</h2><form method="dialog"><button aria-label="Закрыть">×</button></form></div>'
        + '<p class="dialog-description">Привет! Здесь можно будет попрактиковать английский: обсудить тему урока, разобрать фразу или потренировать новые слова.</p>'
        + '<p class="dialog-description">Чат ещё не подключён к твоему кабинету.</p>';
      document.body.append(preview);
      aiCard.addEventListener('click', () => { if (!preview.open) preview.showModal(); });
    }
  }

  // Shared presentation boundary for authenticated assignment adapters.
  // A partial patch never infers homework from the lesson path. Existing course
  // adapters remain responsible for authorization, room routing and selections.
  const assignmentCard = document.querySelector('.lesson-card-link');
  function assignmentPath(value) {
    if(typeof value !== 'string' || !value.trim()) throw new TypeError('Missing assignment path');
    const url = new URL(value, document.baseURI);
    if(url.origin !== location.origin || !url.pathname.endsWith('.html') || url.username || url.password)
      throw new TypeError('Invalid assignment path');
    return value;
  }
  function assignmentSnapshot() {
    const hw = document.querySelector('#assignment');
    return Object.freeze({
      lesson: assignmentCard.getAttribute('href'),
      title: assignmentCard.querySelector('h2').textContent,
      label: assignmentCard.querySelector('.lesson-date')?.textContent || '',
      homework: hw?.matches('a.homework-link') ? hw.getAttribute('href') : null,
      homeworkTitle: hw?.matches('a.homework-link') ? hw.querySelector('.homework-subject')?.textContent || '' : ''
    });
  }
  function applyAssignment(patch) {
    if(!patch || typeof patch !== 'object') throw new TypeError('Invalid assignment');
    // Validate both links before mutating anything.
    const lesson = Object.hasOwn(patch,'lesson') ? assignmentPath(patch.lesson) : null;
    const changesHomework = Object.hasOwn(patch,'homework');
    const homework = changesHomework && patch.homework != null && patch.homework !== '' ? assignmentPath(patch.homework) : null;
    const before = assignmentSnapshot();
    if(lesson) assignmentCard.setAttribute('href',lesson);
    if(typeof patch.title === 'string') assignmentCard.querySelector('h2').textContent = patch.title;
    if(typeof patch.ariaLabel === 'string') assignmentCard.setAttribute('aria-label',patch.ariaLabel);
    else if(typeof patch.title === 'string') assignmentCard.setAttribute('aria-label','Открыть урок: '+patch.title);
    if(typeof patch.label === 'string') {
      const note = assignmentCard.querySelector('.lesson-date');
      if(note) note.textContent = patch.label;
    }
    let hw = document.querySelector('#assignment');
    if(changesHomework && hw) {
      const available = hw.matches('a.homework-link');
      if(Boolean(homework) !== available) {
        const replacement = document.createElement(homework ? 'a' : 'div');
        replacement.id = 'assignment';
        replacement.className = 'card homework '+(homework?'homework-link':'homework--unavailable');
        const heading = document.createElement('h2');
        heading.textContent = 'Домашнее задание';
        const subject = document.createElement('p');
        subject.className = 'homework-subject';
        replacement.append(heading,subject);
        if(homework) {
          replacement.setAttribute('aria-label','Открыть домашнее задание');
          if(patch.duration && !document.body.classList.contains('fluenvia-cabinet-v2')) {
            const duration = document.createElement('small');
            duration.textContent = patch.duration;
            replacement.append(duration);
          }
          if(!document.body.classList.contains('fluenvia-cabinet-v2')) {
            const arrow = document.createElement('span');
            arrow.className = 'tile-arrow';
            arrow.setAttribute('aria-hidden','true');
            arrow.textContent = '›';
            replacement.append(arrow);
          }
        } else {
          replacement.setAttribute('aria-disabled','true');
          replacement.setAttribute('role','group');
          replacement.setAttribute('aria-label','Домашнее задание пока не назначено');
          subject.textContent = 'Пока не назначено';
          const hint = document.createElement('span');
          hint.className = 'homework-hint';
          hint.textContent = 'Преподаватель ещё не опубликовал задание';
          replacement.append(hint);
        }
        hw.replaceWith(replacement);
        hw = replacement;
      }
      if(homework) hw.setAttribute('href',homework);
    }
    if(hw?.matches('a.homework-link') && typeof patch.homeworkTitle === 'string'){
      const subject = hw.querySelector('.homework-subject');
      if(subject) subject.textContent = patch.homeworkTitle;
    }
    const after = assignmentSnapshot();
    if(JSON.stringify(before)!==JSON.stringify(after))
      document.dispatchEvent(new CustomEvent('fluenvia-assignment-change',{detail:after}));
    return after;
  }
  window.FluenviaAssignmentView = Object.freeze({read:assignmentSnapshot,apply:applyAssignment});

  const greeting = document.querySelector('.hello h1');
  const cyrillic = {
    а:'a', б:'b', в:'v', г:'g', д:'d', е:'e', ё:'yo', ж:'zh', з:'z', и:'i',
    й:'y', к:'k', л:'l', м:'m', н:'n', о:'o', п:'p', р:'r', с:'s', т:'t',
    у:'u', ф:'f', х:'kh', ц:'ts', ч:'ch', ш:'sh', щ:'shch', ъ:'', ы:'y',
    ь:'', э:'e', ю:'yu', я:'ya',
  };
  function latinFirstName(value) {
    if (typeof value !== 'string') return '';
    const name = value.trim();
    if (!/^[A-Za-zÀ-ÖØ-öø-ÿА-Яа-яЁё'’ -]+$/.test(name) ||
        /^(ученик|ученица|student|пользователь|user|unknown)$/i.test(name)) return '';
    return name.split(/ +/, 1)[0].replace(/[А-Яа-яЁё]/g, letter => {
      const lower = letter.toLowerCase();
      const latin = cyrillic[lower];
      return letter === lower ? latin : latin.charAt(0).toUpperCase() + latin.slice(1);
    });
  }

  let profileName = '';
  let roomName = '';
  const cleanName = value => latinFirstName(value) ? value.trim() : '';
  const configuredName = cleanName(settings.student);
  const profileLabel = document.querySelector('.account .profile span');
  const avatar = document.querySelector('.avatar');
  function renderGreeting() {
    const display = profileName || roomName || configuredName;
    const name = latinFirstName(display);
    greeting.textContent = name ? 'Hi, ' + name + '!' : 'Hi!';
    if(profileLabel)profileLabel.textContent = display || 'Ученик';
    if(avatar)avatar.textContent = display ? display[0].toUpperCase() : 'У';
  }
  function useProfile(metadata) {
    profileName = [metadata?.display_name, metadata?.given_name, metadata?.first_name, metadata?.full_name, metadata?.name]
      .map(cleanName).find(Boolean) || '';
    renderGreeting();
  }
  const readProfile = () => useProfile(
    (window.GoStudyPrivateAccess?.getUser?.() || window.GoStudyFinanceAuth?.getUser?.())?.user_metadata
  );
  document.addEventListener('DOMContentLoaded', readProfile, {once:true});
  document.addEventListener('gostudy-private-authorized', readProfile);
  document.addEventListener('gostudy-private-signed-out', () => {
    profileName = roomName = '';
    renderGreeting();
  });
  document.addEventListener('gostudy-cabinet-profile', event => useProfile(event.detail));
  document.addEventListener('finance-ready', event => {
    roomName = cleanName(event.detail?.student_label);
    renderGreeting();
  });
  renderGreeting();
})();