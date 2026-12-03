/* Classroom presentation pilot. Reuses the canonical lesson, dictionary,
   chat and video nodes; never owns authentication, answers or persistence. */
(() => {
  'use strict';
  const body = document.body;
  if (body.dataset.fluenviaClassroom !== 'michael' || body.hasAttribute('data-homework-layout')) return;
  const $ = selector => document.querySelector(selector);
  const lesson = window.GoStudyLesson;
  const sidebar = $('#lessonVideo');
  const menu = $('.lesson-section-menu');
  const chat = $('.finance-chat');
  const dictionary = $('#lessonDictionary');
  const dictionaryButton = $('#openLessonDictionary');
  if (!lesson || !sidebar || !menu || !chat || !dictionary || !dictionaryButton) return;

  const icon = (paths) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const brand = $('.lesson-brand');
  brand.querySelector('img').src = 'assets/fluenvia-brand-mark.svg';
  const brandName = document.createElement('span');
  brandName.textContent = 'Fluenvia';
  brand.append(brandName);
  const course = document.createElement('span');
  course.className = 'fluenvia-course-title';
  course.textContent = lesson.title;
  brand.after(course);
  const home = $('.lesson-home-link');
  home.append(document.createTextNode('Домой'));
  home.setAttribute('aria-label', 'Домой');

  const divider = $('#lessonDivider');
  divider.setAttribute('data-fluenvia-docked', '');
  divider.setAttribute('aria-label', 'Ширина видео и заданий');
  divider.setAttribute('aria-valuemin', '30');
  divider.setAttribute('aria-valuemax', '50');
  divider.setAttribute('aria-valuetext', '33 % ширины рабочей области');

  const utilities = document.createElement('div');
  utilities.className = 'fluenvia-class-tools';
  const chatButton = document.createElement('button');
  chatButton.id = 'openClassroomChat';
  chatButton.type = 'button';
  chatButton.innerHTML = icon('<path d="M21 11a9 9 0 0 1-9 9H4l-3 2 2-7A9 9 0 1 1 21 11Z"/><path d="M7 9h8M7 13h5"/>') + '<span>Чат</span>';
  chatButton.setAttribute('aria-controls', 'classroomChatPanel');
  const unreadBadge = document.createElement('span');
  unreadBadge.className = 'fluenvia-chat-unread';
  unreadBadge.hidden = true;
  unreadBadge.setAttribute('aria-live', 'polite');
  chatButton.append(unreadBadge);
  const closeTools = document.createElement('button');
  closeTools.type = 'button';
  closeTools.className = 'fluenvia-panel-close';
  closeTools.textContent = '×';
  closeTools.hidden = true;
  utilities.append(chatButton, dictionaryButton, closeTools);
  $('.video-workspace').after(utilities);

  const slot = document.createElement('div');
  slot.className = 'fluenvia-class-slot';
  utilities.after(slot);
  const sections = document.createElement('div');
  sections.className = 'fluenvia-class-sections';
  const heading = document.createElement('div');
  heading.className = 'fluenvia-sections-heading';
  const title = document.createElement('h2');
  title.textContent = 'Разделы урока';
  const duration = document.createElement('span');
  const minutes = (lesson.labels || lesson.steps || []).reduce((sum, part) => sum + (Number(part.minutes) || 0), 0);
  duration.textContent = minutes ? `${minutes} мин` : '';
  heading.append(title, duration);
  menu.open = true;
  menu.querySelector('summary').hidden = true;
  const transfer = document.createElement('div');
  transfer.className = 'fluenvia-teacher-transfer';
  const studentPosition = document.createElement('p');
  studentPosition.hidden = true;
  transfer.append(studentPosition, $('#moveStudent'));
  sections.append(heading, menu, transfer);
  slot.append(sections);

  const chatPanel = document.createElement('section');
  chatPanel.id = 'classroomChatPanel';
  chatPanel.className = 'fluenvia-side-panel';
  chatPanel.setAttribute('aria-label', 'Чат урока');
  chatPanel.hidden = true;
  chat.querySelector('h2')?.remove();
  chatPanel.append(chat);
  slot.append(chatPanel, dictionary);
  dictionary.setAttribute('aria-modal', 'false');
  dictionary.removeAttribute('aria-labelledby');
  dictionary.setAttribute('aria-label', 'Словарь урока');
  const wordCount = dictionary.querySelector('#wordCountSidebar');
  if (wordCount) {
    wordCount.setAttribute('aria-hidden', 'true');
    dictionaryButton.append(wordCount);
  }
  dictionaryButton.setAttribute('aria-label', 'Dictionary');
  dictionary.querySelector('.lesson-dictionary-heading')?.remove();
  dictionaryButton.setAttribute('aria-haspopup', 'false');

  let activePanel = null;
  let unread = 0;
  function updateTools() {
    chatButton.setAttribute('aria-expanded', String(activePanel === 'chat'));
    dictionaryButton.setAttribute('aria-expanded', String(activePanel === 'dictionary'));
    closeTools.hidden = activePanel === null;
    closeTools.setAttribute('aria-label', activePanel === 'dictionary' ? 'Закрыть словарь' : 'Закрыть чат');
    unreadBadge.hidden = unread === 0;
    unreadBadge.textContent = unread > 99 ? '99+' : String(unread);
  }
  function closePanel(focus = true) {
    const previous = activePanel;
    activePanel = null;
    if (dictionary.open) dictionary.close();
    chatPanel.hidden = true;
    sections.hidden = false;
    updateTools();
    if (focus && previous) (previous === 'chat' ? chatButton : dictionaryButton).focus();
  }
  function openPanel(name) {
    if (activePanel === name) { closePanel(); return; }
    closePanel(false);
    activePanel = name;
    sections.hidden = true;
    if (name === 'dictionary') {
      dictionary.show();
      $('#dictionarySource').focus();
    } else {
      unread = 0;
      chatPanel.hidden = false;
      const messages = $('#finance-messages');
      messages.scrollTop = messages.scrollHeight;
      const input = $('#finance-chat-form input');
      (input.disabled ? chatButton : input).focus();
    }
    updateTools();
  }
  chatButton.addEventListener('click', () => openPanel('chat'));
  closeTools.addEventListener('click', () => closePanel());
  dictionary.addEventListener('close', () => {
    // close() queues its event. A switch to chat must not close the new panel.
    if (activePanel === 'dictionary' && !dictionary.open) closePanel();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && activePanel) { event.preventDefault(); closePanel(); }
  });
  document.addEventListener('finance-event', event => {
    const {kind, own, initial} = event.detail || {};
    if (kind === 'chat' && !own && !initial && activePanel !== 'chat') { unread++; updateTools(); }
  });

  const metadata = document.createElement('div');
  metadata.className = 'fluenvia-lesson-meta';
  metadata.innerHTML = '<span>Business English</span><b>B2</b>';
  $('.hero').prepend(metadata);
  const pager = $('.pager');
  $('.lesson').append(pager);
  const progressGroup = document.createElement('div');
  progressGroup.className = 'fluenvia-class-progress';
  const progress = document.createElement('progress');
  progress.setAttribute('aria-label', 'Положение в уроке');
  const counter = document.createElement('span');
  counter.setAttribute('aria-live', 'polite');
  progressGroup.append(progress, counter);
  $('#back').after(progressGroup);
  $('#back').textContent = 'Back';

  window.FluenviaClassroom = {
    openDictionary: () => openPanel('dictionary'),
    updatePage(index, parts) {
      progress.max = parts.length;
      progress.value = index + 1;
      counter.textContent = `${index + 1} / ${parts.length}`;
      $('#next').textContent = 'Continue';
      for (const [i, button] of [...$('#lessonSections').children].entries()) {
        if (button.dataset.fluenviaSection) continue;
        button.dataset.fluenviaSection = 'true';
        const number = document.createElement('span');
        number.className = 'fluenvia-section-number';
        number.textContent = String(i + 1).padStart(2, '0');
        const label = document.createElement('span');
        label.textContent = button.textContent;
        const time = document.createElement('span');
        time.className = 'fluenvia-section-time';
        time.textContent = parts[i]?.minutes ? `${parts[i].minutes} мин` : '';
        button.replaceChildren(number, label, time);
      }
    },
    updateStudentPage(index) {
      const teacher = window.FinanceLive?.connected() && window.FinanceLive.teacher();
      studentPosition.hidden = !teacher || index === null;
      studentPosition.textContent = teacher && index !== null
        ? `Ученик: ${(lesson.labels || lesson.steps)[index]?.label || ''}` : '';
    }
  };
  updateTools();
})();
