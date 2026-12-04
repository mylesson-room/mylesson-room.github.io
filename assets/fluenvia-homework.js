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
    home.querySelector('span')?.remove();
    home.title = 'Домой';
    home.classList.add('fluenvia-homework-home');
  }
  const icons = [
    'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
    'M4 5h6a2 2 0 0 1 2 2v13a3 3 0 0 0-3-2H4zM20 5h-6a2 2 0 0 0-2 2v13a3 3 0 0 1 3-2h5z'
  ];
  function sidebar(layout, sections, dictionary, words, nativeWorkbook) {
    const aside = make('aside', 'fluenvia-homework-sidebar');
    aside.setAttribute('aria-label', 'Панель домашнего задания');
    const tabs = make('div', 'fluenvia-homework-tabs');
    const panel = make('div', 'fluenvia-homework-panel');
    const close = make('button', 'fluenvia-homework-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Свернуть панель');
    const button = make('button', '', 'Разделы');
    button.type = 'button';
    sections.id ||= 'fluenviaHomeworkSections';
    sections.setAttribute('aria-label', 'Разделы домашнего задания');
    sections.classList.add('fluenvia-homework-section-list');
    const buttons = [button, dictionary];
    const views = [sections, words];
    buttons.forEach((control, index) => {
      control.removeAttribute('aria-haspopup');
      control.querySelector('svg')?.remove();
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      for (const [key, value] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.7','stroke-linejoin':'round','stroke-linecap':'round','aria-hidden':'true'})) svg.setAttribute(key, value);
      const path = document.createElementNS(svg.namespaceURI, 'path');
      path.setAttribute('d', icons[index]);
      svg.append(path);
      control.prepend(svg);
      control.setAttribute('aria-controls', views[index].id);
      tabs.append(control);
    });
    words.querySelector('.lesson-dictionary-heading')?.setAttribute('hidden', '');
    words.removeAttribute('aria-labelledby');
    words.setAttribute('aria-label', 'Словарь');
    panel.append(close, ...views);
    aside.append(tabs, panel);
    layout.prepend(aside);
    layout.classList.add('fluenvia-homework-layout');
    let active = -1;
    function set(index, restore = false) {
      const previous = active;
      active = index;
      panel.hidden = index < 0;
      buttons.forEach((control, i) => control.setAttribute('aria-expanded', String(i === index)));
      views.forEach((view, i) => { view.hidden = index !== i; });
      if (index !== 1 && words.open) words.close();
      if (index === 1 && !words.open) {
        words.show();
        dictionary.focus({preventScroll:true});
      }
      if (restore && previous >= 0) buttons[previous].focus({preventScroll:true});
    }
    close.addEventListener('click', () => set(-1, true));
    aside.addEventListener('keydown', event => {
      if (event.key === 'Escape' && active !== -1) {
        event.preventDefault();
        set(-1, true);
      }
    });
    words.addEventListener('close', () => {
      if (active === 1 && !words.open) set(-1, true);
    });
    button.addEventListener('click', () => set(active === 0 ? -1 : 0));
    if (nativeWorkbook) window.FluenviaHomework = {toggleDictionary: () => set(active === 1 ? -1 : 1)};
    else dictionary.addEventListener('click', () => set(active === 1 ? -1 : 1));
    sections.addEventListener('click', event => {
      if (event.target.closest('button') && matchMedia('(max-width:800px)').matches) set(-1, true);
    });
    set(-1);
  }
  function assignmentSidebar(main, root) {
    const tasks = [...root.querySelectorAll('.homework-task')];
    if (!tasks.length || main.closest('.fluenvia-homework-layout')) return;
    const layout = make('div', 'fluenvia-homework-assigned');
    main.before(layout);
    layout.append(main);
    const nav = make('nav', 'fluenvia-homework-section-list');
    tasks.forEach((task, index) => {
      const heading = task.querySelector('h2');
      const button = make('button', '', heading?.textContent || ('Упражнение '+(index + 1)));
      button.type = 'button';
      button.addEventListener('click', () => {
        nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
        button.setAttribute('aria-current', 'location');
        (heading || task).tabIndex = -1;
        requestAnimationFrame(() => {
          (heading || task).focus({preventScroll:true});
          task.scrollIntoView({block:'start'});
        });
      });
      nav.append(button);
    });
    const words = make('dialog', 'lesson-dictionary');
    words.id = 'fluenviaHomeworkWords';
    const status = make('p', 'fluenvia-homework-word-status', 'Загружаем слова…');
    const list = make('div', 'fluenvia-homework-word-list');
    status.setAttribute('role', 'status');
    words.append(status, list);
    const dictionary = make('button', '', 'Словарь');
    dictionary.type = 'button';
    let pending = false;
    dictionary.addEventListener('click', async () => {
      if (pending || dictionary.getAttribute('aria-expanded') === 'true') return;
      pending = true;
      try {
        const data = await window.GoStudyHomework.readWords();
        list.replaceChildren(...data.map(word => {
          const row = make('div', 'fluenvia-homework-word');
          const sound = make('button', '', '🔊');
          sound.type = 'button';
          sound.setAttribute('aria-label', 'Озвучить '+word.en);
          sound.addEventListener('click', () => {
            if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
            const voice = new SpeechSynthesisUtterance(word.en);
            voice.lang = 'en-US';
            speechSynthesis.speak(voice);
          });
          if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) sound.hidden = true;
          row.append(sound, make('strong', '', word.en), make('span', '', word.ru));
          return row;
        }));
        status.textContent = data.length ? '' : 'В словаре пока нет слов.';
      } catch { status.textContent = 'Словарь не загрузился. Закройте и откройте его, чтобы повторить.'; }
      finally { pending = false; }
    });
    sidebar(layout, nav, dictionary, words, false);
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
      const root = find('#homework-root');
      if (root) {
        const attach = () => assignmentSidebar(root.closest('main'), root);
        new MutationObserver(attach).observe(root, {childList:true});
        attach();
      }
      body.dataset.fluenviaHomeworkReady = '';
      return true;
    }
    dictionary.classList.add('fluenvia-homework-control');
    label(dictionary, 'Словарь');
    const layout = find('.layout');
    const words = find('#lessonDictionary');
    if (bank && layout && words) {
      tools.append(home);
      sidebar(layout, bank, dictionary, words, true);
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
