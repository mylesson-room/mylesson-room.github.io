(() => {
  'use strict';
  const body = document.body;
  if (!body.hasAttribute('data-fluenvia-homework')) return;
  const find = selector => document.querySelector(selector);
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  function label(control, text) {
    const icon = control.querySelector('svg');
    const title = make('span', '', text);
    const count = control.querySelector('#wordCount');
    if (count) count.hidden = true;
    control.replaceChildren(...(icon ? [icon, title] : [title]), ...(count ? [count] : []));
    control.setAttribute('aria-label', text);
    control.removeAttribute('title');
  }
  function mountHeader(header, home, tools) {
    header.classList.add('fluenvia-homework-top');
    if (!tools.isConnected) header.append(tools);
    let brand = header.querySelector('.lesson-brand,.brand,.gostudy-lesson-logo');
    if (!brand) {
      brand = make('span', 'lesson-brand');
      header.prepend(brand);
    }
    const left = make('div', 'fluenvia-homework-brand-group');
    brand.before(left);
    const mark = make('img', '');
    mark.src = 'assets/fluenvia-brand-mark.svg';
    mark.alt = '';
    mark.width = 22;
    mark.height = 24;
    brand.replaceChildren(mark, make('span', '', 'Fluenvia'));
    if (brand.matches('a')) brand.setAttribute('aria-label', 'Fluenvia');
    const originalTitle = header.querySelector('[data-homework-course]');
    const course = originalTitle?.textContent.trim() || window.GoStudyLesson?.title ||
      document.title.split('·').map(part => part.trim()).filter(part =>
        part && !/^(?:homework|домашнее задание|fluenvia|gostudy(?: [a-z0-9]+)?)$/i.test(part)).join(' · ');
    originalTitle?.remove();
    left.append(brand);
    if (course) left.append(make('span', 'fluenvia-homework-course', course));
    home.classList.add('fluenvia-homework-control');
    if (!home.querySelector('svg')) {
      const template = document.createElement('template');
      template.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 10 9-7 9 7M5 9v11h14V9m-9 11v-6h4v6"/></svg>';
      home.prepend(template.content);
    }
    label(home, 'Домой');
  }
  function mount() {
    const bank = find('#lessonSections,.room .sections');
    const legacyMenu = find('#menuBtn');
    const legacyDialog = find('#lessonMenu');
    const dictionary = find('#openLessonDictionary,#dictBtn,.glass-lesson-tools button[aria-label="Открыть словарь"],.glass-lesson-tools button.glass-primary');
    const home = find('header .lesson-home-link,header .cabinet-link,header .gostudy-cabinet-back,header #homework-back');
    const header = home?.closest('header');
    const assignmentHomework = home?.id === 'homework-back';
    if (!header || (!assignmentHomework && (!dictionary || !(bank || (legacyMenu && legacyDialog))))) return false;
    const tools = dictionary?.parentElement === home.parentElement && home.parentElement !== header
      ? home.parentElement : make('div', 'fluenvia-homework-tools');
    tools.classList.add('fluenvia-homework-tools');
    mountHeader(header, home, tools);
    if (assignmentHomework) {
      tools.append(home);
      body.dataset.fluenviaHomeworkReady = '';
      return true;
    }
    dictionary.classList.add('fluenvia-homework-control');
    label(dictionary, 'Словарь');
    if (bank) {
      const group = make('div', 'fluenvia-homework-sections');
      const button = make('button', 'fluenvia-homework-control', 'Разделы');
      button.type = 'button';
      bank.id ||= 'fluenviaHomeworkSections';
      bank.setAttribute('aria-label', 'Разделы домашнего задания');
      button.setAttribute('aria-controls', bank.id);
      button.setAttribute('aria-expanded', 'false');
      bank.classList.add('fluenvia-homework-section-list');
      bank.removeAttribute('hidden');
      group.append(button, bank);
      bank.hidden = true;
      tools.append(group, dictionary, home);
      const set = (open, restoreFocus = false) => {
        button.setAttribute('aria-expanded', String(open));
        bank.hidden = !open;
        if (restoreFocus) button.focus();
      };
      button.addEventListener('click', () => set(bank.hidden));
      // Preserve the workbook's existing section buttons and their closures.
      // The live engine owns active section, saved answers and navigation.
      bank.addEventListener('click', event => {
        if (event.target.closest('button')) set(false, event.detail === 0);
      });
      document.addEventListener('pointerdown', event => {
        if (!bank.hidden && !group.contains(event.target)) set(false);
      });
      group.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !bank.hidden) {
          event.preventDefault(); set(false, true);
        }
      });
    } else {
      legacyMenu.classList.add('fluenvia-homework-control');
      legacyMenu.setAttribute('aria-controls', legacyDialog.id);
      label(legacyMenu, 'Разделы');
      legacyDialog.classList.add('fluenvia-homework-menu-dialog');
      legacyDialog.setAttribute('aria-label', 'Разделы домашнего задания');
      tools.append(legacyMenu, dictionary, home);
      const legacySections = legacyDialog.querySelector('nav');
      if (legacySections && !legacySections.children.length && !legacyMenu.onclick) {
        const anchors = [...document.querySelectorAll('#content .card > h2')];
        for (const heading of anchors) {
          const option = make('button', '', heading.textContent.trim());
          option.type = 'button';
          heading.classList.add('fluenvia-homework-section-anchor');
          option.addEventListener('click', () => {
            legacyDialog.close();
            heading.tabIndex = -1; heading.focus({ preventScroll:true }); heading.scrollIntoView({ block:'start' });
            legacySections.querySelector('[aria-current]')?.removeAttribute('aria-current');
            option.setAttribute('aria-current', 'location');
          });
          legacySections.append(option);
        }
        legacyMenu.addEventListener('click', () => { legacyDialog.showModal(); legacyMenu.setAttribute('aria-expanded','true'); });
        legacyDialog.addEventListener('close', () => legacyMenu.setAttribute('aria-expanded','false'));
      }
      legacyDialog.addEventListener('click', event => {
        // Native backdrop hit, not a click on dialog padding or a section.
        if (event.target !== legacyDialog) return;
        const rect = legacyDialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) legacyDialog.close();
      });
    }
    body.dataset.fluenviaHomeworkReady = '';
    return true;
  }
  if (!mount()) {
    // Protected routes build the workbook only after access is verified.
    const observer = new MutationObserver(() => { if (mount()) observer.disconnect(); });
    observer.observe(body, { childList:true, subtree:true });
  }
})();
