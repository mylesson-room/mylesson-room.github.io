/* Two enhancements for the authenticated travel-a2-everyday-customs lesson only. */
(() => {
  'use strict';
  if (document.body.dataset.lessonSlug !== 'travel-a2-everyday-customs') return;
  const el = (tag, cls, text) => {
    const item = document.createElement(tag);
    if (cls) item.className = cls;
    if (text !== undefined) item.textContent = text;
    return item;
  };
  const button = (cls, text) => {
    const item = el('button', cls, text);
    item.type = 'button';
    return item;
  };
  function panel(config, id) {
    const index = config.steps.findIndex(step => step.id === id);
    if (index < 0) return {};
    return { step: config.steps[index], node: document.querySelector('#lessonPages #page-' + index + ' > .panel') };
  }
  function dragPractice(step, node) {
    const source = Array.isArray(step.source) ? step.source : [];
    const words = String(source[0] || '').split('·').map(x => x.trim());
    const prompts = source.slice(1, 6).map((x, i) => String(x).replace(new RegExp('^' + (i+1) + '\\.\\s*'), '').split('___'));
    const article = node.querySelector(':scope > .article');
    if (!article || words.length !== 5 || new Set(words).size !== 5 || prompts.length !== 5 || prompts.some(x => x.length !== 2)) return;
    const expected = ['entrance', 'take off their shoes', 'save a seat', 'take turns', 'stay at the table'];
    if (!expected.every(x => words.includes(x))) return;
    const practice = el('section','kat-drill');
    practice.setAttribute('aria-label','Вставь слова в предложения');
    const bank = el('div','kat-bank');
    bank.setAttribute('role','group');
    bank.setAttribute('aria-label','Фразы для упражнения');
    const list = el('ol','kat-drill-list');
    const announce = el('p','kat-sr');
    announce.setAttribute('role','status');
    const values = new Map();
    let selected = '', dragging = '';
    const wordButtons = new Map();
    const slots = [];
    function correctAt(index) { return values.get(index) === expected[index]; }
    function consumed(word, except) {
      return slots.some((_, i) => i !== except && correctAt(i) && values.get(i) === word);
    }
    function select(word) {
      selected = selected === word ? '' : word;
      refresh();
      if (selected) announce.textContent = 'Выбрано: ' + selected + '. Теперь выбери пропуск.';
    }
    function refresh() {
      for (const [word, item] of wordButtons) {
        const used = consumed(word);
        item.disabled = used;
        item.draggable = !used;
        item.setAttribute('aria-pressed',String(word === selected));
      }
      for (const [i,{slot,word,feedback}] of slots.entries()) {
        const value = values.get(i);
        const state = value ? (correctAt(i) ? 'right' : 'wrong') : 'empty';
        slot.dataset.result = state;
        slot.setAttribute('aria-label',(i+1) + ': ' + (value ? value + (state === 'right' ? ', верно' : ', неверно. Можно заменить') : 'пустой пропуск'));
        word.textContent = value || 'Сюда';
        feedback.textContent = state === 'empty' ? '' : state === 'right' ? '✓ Верно' : '× Неверно';
        feedback.dataset.result = state;
      }
    }
    function put(index, word) {
      if (!wordButtons.has(word) || correctAt(index) || consumed(word,index)) return;
      for (const [other, value] of values) if (other !== index && value === word) values.delete(other);
      values.set(index, word);
      selected = '';
      refresh();
      announce.textContent = 'Предложение ' + (index+1) + ': ' + (correctAt(index) ? 'верно.' : 'неверно. Выбери другую фразу.');
    }
    for (const word of words) {
      const item = button('kat-token',word);
      item.addEventListener('click', () => select(word));
      item.addEventListener('dragstart', event => {
        if (item.disabled || !event.dataTransfer) return;
        dragging = word;
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain',word);
      });
      item.addEventListener('dragend',() => {
        dragging = '';
        for (const {slot} of slots) slot.classList.remove('kat-target');
      });
      wordButtons.set(word,item);
      bank.append(item);
    }
    for (const [i,[before,after]] of prompts.entries()) {
      const row = el('li','kat-drill-row');
      const slot = button('kat-slot');
      const word = el('span','kat-slot-word');
      const feedback = el('span','kat-feedback');
      feedback.setAttribute('aria-hidden','true');
      slot.append(word);
      slot.addEventListener('click', () => {
        if (selected) put(i,selected);
        else if (values.has(i) && !correctAt(i)) {
          values.delete(i); refresh();
        }
      });
      slot.addEventListener('dragover', event => {
        if (!dragging || correctAt(i) || consumed(dragging,i)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        slot.classList.add('kat-target');
      });
      slot.addEventListener('dragleave',event => {
        if (!slot.contains(event.relatedTarget)) slot.classList.remove('kat-target');
      });
      slot.addEventListener('drop',event => {
        slot.classList.remove('kat-target');
        if (!dragging) return;
        event.preventDefault();
        put(i,dragging);
        dragging = '';
      });
      row.append(before.trimEnd()+' ',slot,(after.startsWith(' ') ? ' ' : '')+after.trimStart(),feedback);
      list.append(row);
      slots.push({slot,word,feedback});
    }
    const tip = el('p','kat-drill-tip',source.slice(6).join(' '));
    practice.append(bank,list,announce,tip);
    article.replaceWith(practice);
    const lead = node.querySelector(':scope > .lead');
    if (lead) lead.textContent = 'Перетащи фразу в пропуск. На телефоне: нажми на фразу, затем на пропуск. После этого прочитай два предложения вслух.';
    const draft = node.querySelector(':scope > .field-label');
    if (draft?.firstChild?.nodeType === Node.TEXT_NODE) draft.firstChild.nodeValue = 'Черновик (необязательно)';
    refresh();
  }
  function speaking(step, node) {
    const old = node.querySelector(':scope > .gostudy-real-photo');
    const oldCards = node.querySelector(':scope > .case-column');
    const oldSupport = node.querySelector(':scope > .article');
    if (!old || !oldCards || !oldSupport || !step.photo?.src) return;
    const header = node.querySelector('h2');
    if (header) header.textContent = '06 · Что видно? Какой это обычай?';
    const lead = node.querySelector(':scope > .lead');
    if (lead) lead.textContent = 'Посмотри на каждое фото и скажи два предложения по-английски: что ты видишь и какой обычай это показывает. Используй подсказку под фото.';
    const model = el('aside','kat-model');
    model.append(el('strong','', 'Пример: Япония'),el('p','','1. I can see shoes by the door.'),el('p','','2. People take off their shoes before they go inside.'));
    const grid = el('div','kat-scenes');
    const scenes = [
      ['A · Singapore','assets/customs-a2-singapore-tissues.webp','A packet of tissues on a table in a Singapore food hall.','save a seat'],
      ['B · Spain',step.photo.src,step.photo.alt,'stay at the table']
    ];
    for (const [title,src,alt,hint] of scenes) {
      const section = el('section','kat-scene');
      section.append(el('h3','',title));
      const img = el('img');
      img.src = src; img.alt = alt; img.decoding = 'async';
      const steps = el('ol','kat-speaking-steps');
      steps.append(el('li','','Скажи, что видишь.'),el('li','','Объясни обычай.'));
      const help = el('p','kat-hint','Подсказка: ');
      help.append(el('strong','',hint));
      section.append(img,steps,help);
      grid.append(section);
    }
    old.replaceWith(model,grid);
    oldCards.remove();
    oldSupport.remove();
    const draft = node.querySelector(':scope > .field-label');
    if (draft?.firstChild?.nodeType === Node.TEXT_NODE) draft.firstChild.nodeValue = 'Можно записать свои предложения здесь';
  }
  function reading(node) {
    const rows = [...node.querySelectorAll(':scope > .unified-question')];
    if (rows.length !== 13) return;
    const countryHeadings = new Set(['Sweden: Time for fika','New Zealand: A welcome for guests','South Korea: A New Year’s greeting']);
    for (const paragraph of node.querySelectorAll(':scope > .article > p')) {
      if (countryHeadings.has(paragraph.textContent)) paragraph.replaceWith(el('h3','kat-reading-country',paragraph.textContent));
    }
    const tf = el('h3','kat-section-heading','1 · True or False?');
    tf.append(el('small','','Read each statement. Choose True or False. Correct the false statements aloud.'));
    const vocab = el('h3','kat-section-heading','2 · Vocabulary');
    vocab.append(el('small','','Choose the word or phrase that completes each sentence.'));
    rows[0].before(tf); rows[7].before(vocab);
  }
  function scan() {
    const data = document.getElementById('lesson-data');
    if (!data || !document.querySelector('#lessonPages > .page')) return false;
    try {
      const config = JSON.parse(data.textContent);
      if (config.key !== 'gostudy-travel-a2-everyday-customs-v1') return true;
      for (const [id, callback] of [
        ['a2-customs-practice',dragPractice],
        ['a2-customs-transfer',speaking],
        ['a2-customs-more-reading',(_,node)=>reading(node)]
      ]) {
        const {step,node} = panel(config,id);
        if (node) callback(step,node);
      }
      return true;
    } catch (error) {
      console.warn('Optional lesson activities could not be enhanced.',error);
      return true;
    }
  }
  if (scan()) return;
  const observer = new MutationObserver(() => { if (scan()) observer.disconnect(); });
  observer.observe(document.body,{childList:true,subtree:true});
})();
