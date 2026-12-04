/* Classroom presentation pilot. Reuses the canonical lesson, dictionary,
   chat and video nodes; never owns authentication, answers or persistence. */
(() => {
  'use strict';
  const body = document.body;
  if (!['michael', 'shared'].includes(body.dataset.fluenviaClassroom) || body.hasAttribute('data-homework-layout') || window.FluenviaClassroom) return;
  const michael = body.dataset.fluenviaClassroom === 'michael';
  const videoPanelPilot = body.hasAttribute('data-fluenvia-video-panel-pilot');
  const connectLabel = videoPanelPilot ? 'Connect' : 'Войти в звонок';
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

  const workspace = sidebar.querySelector('.video-workspace');
  const actions = workspace.querySelector('.jaas-control-bar');
  const join = workspace.querySelector('.jaas-connect');
  if (actions && join) {
    const preview = workspace.querySelector('.video-preview');
    preview.removeAttribute('role');
    preview.removeAttribute('tabindex');
    preview.removeAttribute('aria-label');
    preview.removeAttribute('title');
    const label = join.querySelector('span');
    label.className = 'fluenvia-join-label';
    label.textContent = connectLabel;
    label.lang = videoPanelPilot ? 'en' : 'ru';

    const dock = document.createElement('div');
    dock.className = 'fluenvia-call-dock';
    dock.setAttribute('role', 'group');
    dock.setAttribute('aria-label', 'Управление звонком');
    const share = actions.querySelector('.jaas-share');
    const expand = workspace.querySelector('.jaas-expand');
    const size = workspace.querySelector('.jaas-size');
    const leave = actions.querySelector('.jaas-leave');
    dock.append(actions.querySelector('.jaas-mic'), actions.querySelector('.jaas-camera'));
    if (videoPanelPilot) {
      // Keep the lesson divider and participant tile resizing, not the extra menu.
      for (const control of [share, expand, size]) control?.remove();
      dock.append(leave);
    } else {
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'fluenvia-call-more';
      more.setAttribute('aria-label', 'Ещё настройки видео');
      more.setAttribute('aria-expanded', 'false');
      more.setAttribute('aria-controls', 'fluenviaCallOptions');
      more.innerHTML = icon('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>');
      const options = document.createElement('div');
      options.id = 'fluenviaCallOptions';
      options.hidden = true;
      const shareLabel = document.createElement('span');
      shareLabel.textContent = share.getAttribute('aria-label');
      share.append(shareLabel);
      options.append(share, expand, size);
      dock.append(more, leave, options);
      function setOptions(open, restoreFocus = false) {
        options.hidden = !open;
        more.setAttribute('aria-expanded', String(open));
        if (restoreFocus) more.focus({preventScroll:true});
      }
      more.addEventListener('click', () => setOptions(options.hidden));
      options.addEventListener('click', event => {
        if (event.target.closest('button:not(:disabled)')) setOptions(false, true);
      });
      document.addEventListener('pointerdown', event => {
        if (!dock.contains(event.target)) setOptions(false);
      });
      dock.addEventListener('focusout', event => {
        if (event.relatedTarget && !dock.contains(event.relatedTarget)) setOptions(false);
      });
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !options.hidden) {
          event.preventDefault();
          setOptions(false, dock.contains(document.activeElement));
        }
      });
      new MutationObserver(() => {
        if (!workspace.classList.contains('jaas-on-call')) setOptions(false);
      }).observe(workspace, {attributes:true, attributeFilter:['class']});
      new MutationObserver(() => {
        shareLabel.textContent = share.getAttribute('aria-label');
      }).observe(share, {attributes:true, attributeFilter:['aria-label']});
    }
    actions.append(dock);
    const callStatus = document.createElement('span');
    callStatus.className = 'fluenvia-call-status';
    callStatus.setAttribute('aria-hidden', 'true'); // The shared status is announced separately.
    callStatus.textContent = 'В звонке';
    workspace.append(callStatus);
    workspace.classList.add('fluenvia-call-layout');

    function updateJoinLabel() {
      const joining = join.getAttribute('aria-busy') === 'true';
      label.textContent = joining ? (videoPanelPilot ? 'Connecting…' : 'Подключаемся…') : connectLabel;
      const name = joining ? label.textContent : connectLabel;
      label.lang = videoPanelPilot ? 'en' : 'ru';
      if (join.getAttribute('aria-label') !== name) join.setAttribute('aria-label', name);
    }
    updateJoinLabel();
    new MutationObserver(updateJoinLabel).observe(join, {attributes:true, attributeFilter:['aria-busy','aria-label']});
    leave.addEventListener('click', () => join.focus({preventScroll:true}));
  }

  const utilities = document.createElement('div');
  utilities.className = 'fluenvia-class-tools';
  utilities.setAttribute('role', 'tablist');
  utilities.setAttribute('aria-label', 'Панель урока');
  const sectionsButton = document.createElement('button');
  sectionsButton.type = 'button';
  sectionsButton.id = 'openClassroomSections';
  sectionsButton.textContent = 'Разделы';
  const chatButton = document.createElement('button');
  chatButton.id = 'openClassroomChat';
  chatButton.type = 'button';
  chatButton.innerHTML = '<span>Чат</span>';
  const unreadBadge = document.createElement('span');
  unreadBadge.className = 'fluenvia-chat-unread';
  unreadBadge.hidden = true;
  unreadBadge.setAttribute('aria-live', 'polite');
  chatButton.append(unreadBadge);
  const wordCount = dictionary.querySelector('#wordCountSidebar');
  // The workbook still owns this count; it no longer needs to be visible.
  if (wordCount) { wordCount.hidden = true; dictionary.append(wordCount); }
  dictionaryButton.textContent = 'Словарь';
  dictionaryButton.removeAttribute('aria-label');
  dictionaryButton.removeAttribute('aria-haspopup');
  if (videoPanelPilot) {
    utilities.classList.add('fluenvia-class-tools--inline');
    const toolLabel = (paths, label) => icon(paths) + `<span>${label}</span>`;
    sectionsButton.innerHTML = toolLabel('<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 9h8m-8 5h8"/>', 'Sections');
    chatButton.innerHTML = toolLabel('<path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm3 5h10m-10 4h6"/>', 'Chat');
    chatButton.append(unreadBadge);
    dictionaryButton.innerHTML = toolLabel('<path d="M12 6c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v15"/>', 'Words');
  }
  utilities.append(sectionsButton, chatButton, dictionaryButton);
  workspace.after(utilities);

  const slot = document.createElement('div');
  slot.className = 'fluenvia-class-slot';
  utilities.after(slot);
  const sections = document.createElement('div');
  sections.id = 'classroomSectionsPanel';
  sections.className = 'fluenvia-class-sections';
  menu.open = true;
  menu.querySelector('summary').hidden = true;
  const transfer = document.createElement('div');
  transfer.className = 'fluenvia-teacher-transfer';
  const studentPosition = document.createElement('p');
  studentPosition.hidden = true;
  transfer.append(studentPosition, $('#moveStudent'));
  sections.append(menu);

  const chatPanel = document.createElement('section');
  chatPanel.id = 'classroomChatPanel';
  chatPanel.className = 'fluenvia-side-panel';
  chat.querySelector('h2')?.remove();
  const liveStatus = chat.querySelector('#finance-live-status');
  // Hide the routine connected label only, keeping connection errors visible.
  if (liveStatus) {
    const updateChatStatus = () => {
      liveStatus.hidden = liveStatus.textContent.trim() === 'Онлайн · общая комната';
    };
    updateChatStatus();
    new MutationObserver(updateChatStatus).observe(liveStatus, {childList:true, subtree:true, characterData:true});
  }
  const legacyChat = chat.closest('.lesson-chat-dropdown');
  chatPanel.append(chat);
  legacyChat?.remove();
  const send = chat.querySelector('#finance-chat-form button');
  send.setAttribute('aria-label', 'Отправить');
  send.title = 'Отправить';
  send.innerHTML = icon('<path d="M12 20V4m-6 6 6-6 6 6"/>');
  dictionary.querySelector('.lesson-dictionary-heading')?.remove();
  dictionary.querySelector('form[method="dialog"]')?.remove();
  dictionary.removeAttribute('aria-modal');
  dictionary.removeAttribute('aria-label');
  slot.append(sections, chatPanel, dictionary);

  const tabs = [sectionsButton, chatButton, dictionaryButton];
  const panels = [sections, chatPanel, dictionary];
  tabs.forEach((tab, index) => {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[index].id);
    panels[index].setAttribute('role', 'tabpanel');
    panels[index].setAttribute('aria-labelledby', tab.id);
  });
  const closeTool = document.createElement('button');
  closeTool.type = 'button';
  closeTool.className = 'fluenvia-tool-close';
  closeTool.setAttribute('aria-label', 'Свернуть панель');
  closeTool.title = 'Свернуть панель';
  closeTool.innerHTML = icon('<path d="m6 6 12 12M18 6 6 18"/>');
  if (videoPanelPilot) slot.append(closeTool);
  let activePanel = videoPanelPilot ? -1 : 0;
  let unread = 0;
  function updateTools() {
    tabs.forEach((tab, index) => {
      tab.setAttribute('aria-selected', String(index === activePanel));
      tab.tabIndex = index === Math.max(0,activePanel) ? 0 : -1;
      panels[index].hidden = index !== activePanel;
    });
    slot.hidden = activePanel < 0;
    unreadBadge.hidden = unread === 0;
    unreadBadge.textContent = unread > 99 ? '99+' : String(unread);
  }
  function openPanel(index, focus = false) {
    activePanel = index;
    if (index === 1) unread = 0;
    updateTools();
    if (index === 2 && !dictionary.open) {
      dictionary.show();
      focus = true; // Non-modal dialog.show() can otherwise autofocus the word field.
    }
    if (index !== 2 && dictionary.open) dictionary.close();
    if (index === 1) {
      const messages = $('#finance-messages');
      messages.scrollTop = messages.scrollHeight;
    }
    if (focus) tabs[index].focus({preventScroll:true});
  }
  function collapsePanel() {
    const previous = activePanel;
    openPanel(videoPanelPilot ? -1 : 0);
    if (previous >= 0) tabs[previous].focus({preventScroll:true});
  }
  function togglePanel(index) {
    if (videoPanelPilot && activePanel === index) collapsePanel();
    else openPanel(index);
  }
  closeTool.addEventListener('click', collapsePanel);
  sectionsButton.addEventListener('click', () => togglePanel(0));
  chatButton.addEventListener('click', () => togglePanel(1));
  // The workbook owns the Dictionary button's click and refreshes the word list.
  utilities.addEventListener('keydown', event => {
    const index = tabs.indexOf(event.target);
    if (index < 0) return;
    const next = {ArrowRight:(index+1)%tabs.length, ArrowLeft:(index+tabs.length-1)%tabs.length, Home:0, End:tabs.length-1}[event.key];
    if (next === undefined) return;
    event.preventDefault();
    tabs[next].click();
    tabs[next].focus({preventScroll:true});
  });
  dictionary.addEventListener('close', () => {
    if (activePanel === 2 && !dictionary.open) collapsePanel();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.defaultPrevented && (videoPanelPilot ? activePanel >= 0 : activePanel !== 0) &&
        (utilities.contains(event.target) || slot.contains(event.target))) {
      event.preventDefault();
      collapsePanel();
    }
  });
  document.addEventListener('finance-event', event => {
    const {kind, own, initial} = event.detail || {};
    if (kind === 'chat' && !own && !initial && activePanel !== 1) { unread++; updateTools(); }
  });

  if (michael) {
    const metadata = document.createElement('div');
    metadata.className = 'fluenvia-lesson-meta';
    metadata.innerHTML = '<span>Business English</span><b>B2</b>';
    $('.hero').prepend(metadata);
  }
  const pager = $('.pager');
  $('.lesson').append(pager);
  const progressGroup = document.createElement('div');
  progressGroup.className = 'fluenvia-class-progress';
  const progress = document.createElement('progress');
  progress.setAttribute('aria-label', 'Положение в уроке');
  const counter = document.createElement('span');
  counter.setAttribute('aria-live', 'polite');
  const progressReadout = document.createElement('div');
  progressReadout.className = 'fluenvia-progress-readout';
  progressReadout.append(progress, counter);
  progressGroup.append(progressReadout, transfer);
  $('#back').after(progressGroup);
  $('#back').textContent = 'Back';

  window.FluenviaClassroom = {
    openDictionary: () => togglePanel(2),
    updatePage(index, parts) {
      progress.max = parts.length;
      progress.value = index + 1;
      counter.textContent = `${index + 1} / ${parts.length}`;
      if (michael) $('#next').textContent = 'Continue';
      for (const [i, button] of [...$('#lessonSections').children].entries()) {
        if (button.dataset.fluenviaSection) continue;
        button.dataset.fluenviaSection = 'true';
        const title = [...button.childNodes].filter(node => !node.matches?.('.num')).map(node => node.textContent).join('').trim();
        const hasPrefix = /^\d{1,3}\s*[·.):-–—]\s/.test(title);
        // Keep numbering already present in the title. Plain titles receive
        // one inline prefix, not an additional separate number column.
        button.textContent = hasPrefix ? title : `${String(i + 1).padStart(2, '0')} · ${title}`;
      }
    },
    updateStudentPage(index) {
      const teacher = window.FinanceLive?.connected() && window.FinanceLive.teacher();
      const item = (lesson.labels || lesson.steps || [])[index];
      const label = item?.label || item?.title;
      studentPosition.hidden = !teacher || index === null || !label;
      studentPosition.textContent = studentPosition.hidden ? '' : `Ученик: ${label}`;
    }
  };
  body.setAttribute('data-fluenvia-ui-ready', '');
  updateTools();
})();
