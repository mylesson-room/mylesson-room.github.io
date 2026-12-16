(() => {
  function render(lesson, escape) {
    const singlePageHomework = document.body.hasAttribute("data-homework-single-page");
    const reviewedSlug = document.body.getAttribute('data-reviewed-lesson') || document.body.getAttribute('data-lesson-slug');
    const reviewedLesson = ![
      'data-homework-single-page','data-homework-only','data-homework-layout',
      'data-fluenvia-homework','data-finance-homework','data-vietnam-homework',
      'data-localized-exercise-labels',
    ].some(name=>document.body.hasAttribute(name)) &&
      document.body.hasAttribute('data-reviewed-lesson') &&
      document.body.getAttribute('data-page-scope') !== 'general-a1-1a' &&
      !window.FluenviaReviewedPrivate?.has(reviewedSlug);
    const reviewedPrivate = ![
      'data-homework-single-page','data-homework-only','data-homework-layout',
      'data-fluenvia-homework','data-finance-homework','data-vietnam-homework',
    ].some(name=>document.body.hasAttribute(name)) &&
      window.FluenviaReviewedPrivate?.resolve(reviewedSlug,lesson);
    // Only typed renderer steps have a known media/instruction contract. Hand-authored
    // HTML is deliberately left to its own template migration, rather than guessed at.
    const reviewedTypes = new Set(['choice','match','gap','order','write']);
    let reviewedNumber = 0;
    const fields = new Map();
    const groups = [];
    const sections = [];
    const optionPicker = window.GoStudyOptionPicker;
    const normalize = value => String(value ?? '').trim().toLowerCase().replace(/\s+/g,' ');
    const register = (key, page, expected, step, slot) => {
      fields.set(key,{page,expected,step,slot});
      sections[page].push(key);
      if (expected !== undefined) groups[page].push(key);
    };
    function visual(data) {
      if (!data) return '';
      const cards = (rows,className) => '<div class="'+className+'">'+rows.map(row =>
        '<section class="material-card"><strong>'+escape(row[0])+' '+escape(row[1])+'</strong><p>'+row.slice(2).map(escape).join('<br>')+'</p></section>'
      ).join('')+'</div>';
      if (data.kind === 'cards') return cards(data.cards,'case-column');
      if (data.kind === 'route') return cards(data.stops,'case-column');
      return '<div class="tip"><strong>'+escape(data.icon)+' '+escape(data.title)+'</strong><p>'+escape(data.detail)+'</p></div>';
    }
    const pickerPlaceholder = (singlePageHomework || document.body.hasAttribute('data-localized-exercise-labels')) ? 'Выбрать' : 'Choose…';
    function exercise(step, page, scoped) {
      const mark = i => scoped?.rows[i] ? ' data-reviewed-row="'+scoped.rows[i]+'"' : '';
      if (step.type === 'choice' || step.type === 'match' || step.type === 'gap') {
        return step.items.map(([prompt,options,correct],slot) => {
          const key = step.id+':'+slot;
          register(key,page,correct,step.id,slot);
          if (step.type === 'choice') {
            return '<fieldset class="question-item unified-question" data-answer-row'+mark(slot)+'><legend>'+escape(prompt)+'</legend><div class="options">'+options.map((item,i) =>
              '<label><input type="radio" name="'+escape(key)+'" data-exercise-field="'+escape(key)+'" value="'+i+'"> '+escape(item)+'</label>'
            ).join('')+'</div><p class="result" data-grade></p></fieldset>';
          }
          const [before,after] = prompt.split('___');
          const picker = optionPicker.markup(options.map((label,value)=>({label,value})),pickerPlaceholder,prompt)
            .replace('<details ', '<details data-exercise-field="'+escape(key)+'" ');
          return '<div class="gap-item unified-gap" data-answer-row'+mark(slot)+'><div class="gap-prompt">'+escape(before)+
            ' '+picker+' '+escape(after ?? '')+'</div><small class="feedback" data-grade></small></div>';
        }).join('');
      }
      if (step.type === 'order') {
        register(step.id,page,step.order,step.id);
        return '<div class="unified-order" data-answer-row><ol data-order="'+escape(step.id)+'"></ol><p class="feedback" data-grade></p></div>';
      }
      if (step.type === 'write') {
        register(step.id,page,undefined,step.id);
        return '<label class="field-label"'+mark(0)+'>'+(singlePageHomework ? 'Твой ответ' : 'Your answer')+'<textarea rows="5" data-exercise-field="'+escape(step.id)+'"></textarea></label>';
      }
      return '';
    }
    const panels = lesson.steps.map((step,page) => {
      sections.push([]);
      groups.push([]);
      const scoped = reviewedPrivate?.[page];
      let content = step.html || '';
      if (!step.html) {
        if (page === 0 && lesson.cover) content += '<img class="unified-cover" src="'+escape(lesson.cover)+'" alt="'+escape(lesson.coverAlt || '')+'">';
        const photoGrid = Array.isArray(step.photos) && step.photos.length === 3 &&
          step.photos.every(item => typeof item?.src === 'string' && /^https:\/\//.test(item.src));
        if (photoGrid) {
          content += '<div class="gostudy-photo-grid" aria-label="Pictures A to C">'+step.photos.map((item,index)=>
            '<figure class="gostudy-photo-tile"><img src="'+escape(item.src)+'" alt="'+escape(item.alt || '')+'" loading="'+(page===0?'eager':'lazy')+
              '" referrerpolicy="no-referrer" decoding="async"><span aria-hidden="true">'+String.fromCharCode(65+index)+'</span></figure>'
          ).join('')+'</div>';
        } else if (step.photo?.src && /^https:\/\//.test(step.photo.src)) {
          const credit = step.photo.credit || 'Real football photograph';
          const source = step.photo.source || step.photo.src;
          content += '<figure class="gostudy-real-photo"><img src="'+escape(step.photo.src)+'" alt="'+escape(step.photo.alt || credit)+'" loading="'+(page===0?'eager':'lazy')+'" referrerpolicy="no-referrer" decoding="async"><figcaption><span>'+escape(step.photo.caption || '')+'</span><a href="'+escape(source)+'" rel="noopener noreferrer" target="_blank">'+escape(credit)+'</a>'+
            (step.photo.prompt ? '<p class="gostudy-photo-question">'+escape(step.photo.prompt)+'</p>' : '')+'</figcaption></figure>';
        }
        content += visual(step.visual);
        if (step.source?.length) content += '<article class="article">'+step.source.map(paragraph=>'<p>'+escape(paragraph)+'</p>').join('')+'</article>';
        if (Array.isArray(step.references) && step.references.length) {
          content += '<aside class="gostudy-verified-sources" aria-label="Verified academy sources"><strong>Verified real-world sources</strong><ul>'+
            step.references.filter(ref=>/^https:\/\//.test(ref.url||'')).map(ref=>
              '<li><a href="'+escape(ref.url)+'" target="_blank" rel="noopener noreferrer">'+escape(ref.name)+'</a></li>'
            ).join('')+'</ul></aside>';
        }
        if (step.audio) {
          const {src,title,transcript,accentButton} = step.audio;
          const audioTitle = title || 'Listening';
          content += (accentButton ? '<section class="tip gostudy-audio-feature"><div class="gostudy-audio-heading"><strong>'+escape(audioTitle)+'</strong>'+
            '<button type="button" data-lesson-audio-toggle hidden>▶ Play audio</button></div>' : '<section class="tip"><strong>'+escape(audioTitle)+'</strong>')+
            '<audio controls preload="metadata" src="'+escape(src)+'"></audio>'+
            (transcript ? '<details><summary>Transcript</summary><p>'+escape(Array.isArray(transcript) ? transcript.join('\n') : transcript)+'</p></details>' : '')+'</section>';
        }
        // Preserve existing YouTube material when adapting legacy workbook steps.
        // The ID is strictly validated; arbitrary URLs/HTML cannot be injected.
        if (step.video && /^[A-Za-z0-9_-]{11}$/.test(step.video.youtubeId || '')) {
          content += '<figure class="unified-video"><iframe loading="lazy" title="'+escape(step.video.title || 'Lesson video')+
            '" src="https://www.youtube-nocookie.com/embed/'+step.video.youtubeId+
            '" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></figure>';
        }
        if (step.video?.siteUrl === 'https://learnenglish.britishcouncil.org/free-resources/general/video-series/wots/flathunting/flathunting-scene-1') {
          // Preserve the original official British Council video and transcript.
          // Some publishers refuse iframe embedding; the external link remains available.
          content += '<figure class="unified-video"><iframe loading="lazy" title="British Council · Flathunting Scene 1" src="https://learnenglish.britishcouncil.org/free-resources/general/video-series/wots/flathunting/flathunting-scene-1" referrerpolicy="strict-origin-when-cross-origin" allow="fullscreen;picture-in-picture" allowfullscreen></iframe><figcaption><a target="_blank" rel="noopener noreferrer" href="https://learnenglish.britishcouncil.org/free-resources/general/video-series/wots/flathunting/flathunting-scene-1">Open the official video and transcript</a></figcaption></figure>';
        }
        if (step.cityChoices?.length) {
          const cityKey = step.cityChoicesKey || step.id;
          register(cityKey,page,undefined,cityKey);
          content += '<fieldset class="unified-question" data-answer-row><legend>'+escape(step.cityChoicesLabel || 'Choose your city')+'</legend><div class="options">'+step.cityChoices.map(city=>
            '<label><input type="radio" name="'+escape(cityKey)+'" data-exercise-field="'+escape(cityKey)+'" value="'+escape(city)+'"> '+escape(city)+'</label>'
          ).join('')+'</div></fieldset>';
        }
        if (step.cityTwist) content += '<details class="tip"><summary>✨ Reveal a new detail</summary><p>'+escape(step.cityTwist)+'</p></details>';
        if (step.vocabularyActions && Array.isArray(lesson.lessonWords)) {
          const glossary = step.vocabularyGlossary;
          const detailed = Array.isArray(glossary) && glossary.length === lesson.lessonWords.length &&
            glossary.every(row => typeof row?.definition === 'string' && typeof row?.example === 'string');
          content += detailed
            ? '<ul class="unified-vocabulary-glossary">'+lesson.lessonWords.map((word,index)=>
              '<li><div><strong>'+escape(word.en)+'</strong><p>'+escape(glossary[index].definition)+'</p><p><em>'+escape(glossary[index].example)+'</em></p></div>'+
              '<button type="button" data-lesson-word="'+index+'" aria-label="'+escape('Add '+word.en+' to vocabulary')+'">+</button></li>'
            ).join('')+'</ul>'
            : '<div class="unified-vocabulary-actions">'+lesson.lessonWords.map((word,index)=>
              '<button type="button" data-lesson-word="'+index+'">+ '+escape(word.en)+'</button>'
            ).join('')+'</div>';
        }
      }
      if (!step.html || step.sharedExerciseAfterHtml === true) {
        if (step.teacherNotes) {
          content += '<details data-teacher-only hidden><summary>Карточка преподавателя</summary><p>'+escape(step.teacherNotes)+'</p></details>';
        }
        content += exercise(step,page,scoped);
      }
      const authored = step.html && step.reviewed02?.legacy === true &&
        Number.isInteger(step.reviewed02.mechanism) && step.reviewed02.mechanism >= 1 && step.reviewed02.mechanism <= 52;
      if (scoped || (reviewedLesson && (authored || (!step.html && (reviewedTypes.has(step.type) ||
          step.source?.length || step.photo?.src || step.photos?.length))))) {
        const title = String(step.title || '').replace(/^\d+\s*[.·:]\s*/, '');
        const translation = scoped && !scoped.locale && step.reviewed02Translation;
        const translated = translation?.source === step.instruction &&
          typeof translation?.english === 'string' && translation.english.trim().length > 0 &&
          translation.english.length <= 1200 && !/[А-Яа-яЁё]/.test(translation.english);
        const instruction = String((translated
          ? translation.english : (scoped?.instruction ?? (authored ? step.reviewed02.instruction : step.instruction))) || '').trim();
        const number = ++reviewedNumber;
        // For reading/media the title belongs with the material; the instruction comes first.
        const head = instruction
          ? '<p class="lead reviewed-exercise-instruction"'+(translated?' lang="en"':'')+'>'+escape(instruction)+'</p>'
          : '<h2 class="reviewed-exercise-title">'+escape(title)+'</h2>';
        return '<section id="page-'+page+'" class="page"><div class="panel" data-fluenvia-exercise-presentation="reviewed-02"'+
          (scoped ? ' data-reviewed-private'+(scoped.variant ? ' data-reviewed-variant="native-hybrid"' : ' data-reviewed-mechanism="'+scoped.mechanism+'"')+
            (scoped.locale ? ' data-reviewed-locale="'+scoped.locale+'"' : '') : '')+
          (authored && !scoped ? ' data-reviewed-mechanism="'+step.reviewed02.mechanism+'" data-reviewed-authored'+
            (step.reviewed02.variant ? ' data-reviewed-variant="'+escape(step.reviewed02.variant)+'"' : '') : '')+'>'+
          '<div class="activity-head"><div class="reviewed-exercise-head"><span class="reviewed-exercise-number" aria-hidden="true">'+number+'</span>'+head+'</div></div>'+
          (instruction && title && title!==instruction ? '<h2 class="reviewed-exercise-title">'+escape(title)+'</h2>' : '')+
          content+'</div></section>';
      }
      const title = singlePageHomework ? 'Задание '+(page+1)+'. '+step.title.replace(/^\d+\s*·\s*/, '') : step.title;
      return '<section id="page-'+page+'" class="page"'+(singlePageHomework ? ' aria-labelledby="homework-task-'+page+'"' : '')+'><div class="panel">'+
        '<div class="activity-head"><div class="activity-titles"><h2'+(singlePageHomework ? ' id="homework-task-'+page+'"' : '')+'>'+escape(title)+'</h2></div></div>'+
        (step.instruction ? '<p class="lead">'+escape(step.instruction)+'</p>' : '')+content+'</div></section>';
    });
    document.addEventListener('finance-ready',()=> {
      if (window.FinanceLive?.teacher()) document.querySelectorAll('[data-teacher-only]').forEach(el=>el.hidden=false);
    });
    const pages = document.getElementById('lessonPages');
    pages.innerHTML = panels.join('');
    // The manifest identifies the exact existing authored nodes; no structural rewrite.
    if (reviewedPrivate) reviewedPrivate.forEach((spec,page)=>{
      const panel=pages.children?.[page];
      const translations = lesson.steps[page].reviewed02TextTranslations;
      if (panel && !spec.locale && spec.html && Array.isArray(translations) &&
          translations.length > 0 && translations.length <= 16 && document.createTreeWalker) {
        const walker = document.createTreeWalker(panel, 4); // SHOW_TEXT, preserving authored markup and controls.
        const nodes = [];
        for(let node=walker.nextNode();node;node=walker.nextNode()) {
          if (node.parentElement?.closest('p,li,strong,summary,h3,h4') &&
              !node.parentElement.closest('[data-teacher-only],button,label,select,textarea,iframe,script,style,[contenteditable],.reviewed-exercise-head')) {
            nodes.push(node);
          }
        }
        const pending = translations.map(entry=>{
          if (typeof entry?.source !== 'string' || typeof entry.english !== 'string' ||
              !entry.source.trim() || !entry.english.trim() || entry.english.length > 500 ||
              /[А-Яа-яЁё]/.test(entry.english)) return null;
          const matches = nodes.filter(node=>node.nodeValue===entry.source);
          return matches.length===1 ? [matches[0],entry.english] : null;
        });
        // All exact guards must pass together; do not partly translate a changed exercise.
        if(pending.every(Boolean) && new Set(pending.map(([node])=>node)).size===pending.length){
          pending.forEach(([node,english])=>{node.nodeValue=english;});
        }
      }
      for(const [id,mechanism] of Object.entries(spec.custom)){
        for(const field of panel?.querySelectorAll('[data-exercise-field="'+id+'"],[data-answer="'+id+'"],[id="'+id+'"],[name="'+id+'"]') || []){
          const row=field.closest('.question-item,.gap-item,.field-label,[data-answer-row]')||field;
          row.setAttribute('data-reviewed-row',String(mechanism));
        }
      }
    });
    for (const audioPanel of pages.querySelectorAll('.gostudy-audio-feature')) {
      const audio = audioPanel.querySelector('audio');
      const toggle = audioPanel.querySelector('[data-lesson-audio-toggle]');
      if (!audio || !toggle) continue;
      const sync = () => { toggle.textContent = audio.paused || audio.ended ? '▶ Play audio' : '⏸ Pause audio'; };
      for (const event of ['play','pause','ended','error']) audio.addEventListener(event, sync);
      toggle.addEventListener('click', () => {
        if (audio.paused || audio.ended) audio.play().catch(sync);
        else audio.pause();
      });
      toggle.hidden = false;
    }
    for (const field of pages.querySelectorAll('select[data-gap]')) {
      const page = Number(field.closest('.page').id.slice(5));
      register(field.id,page,field.dataset.gap,field.id);
      const choices = [...field.options].filter(option=>option.value !== '')
        .map(option=>({label:option.textContent,value:option.value}));
      const template = document.createElement('template');
      template.innerHTML = optionPicker.markup(choices,singlePageHomework ? pickerPlaceholder : (field.options[0]?.textContent || pickerPlaceholder),field.getAttribute('aria-label') || '');
      const picker = template.content.firstElementChild;
      picker.id = field.id;
      picker.dataset.exerciseField = field.id;
      const reviewedMechanism = field.getAttribute('data-reviewed-mechanism');
      if (reviewedMechanism && field.closest('[data-reviewed-authored]')) {
        picker.setAttribute('data-reviewed-mechanism',reviewedMechanism);
        field.parentElement.setAttribute('data-reviewed-row',reviewedMechanism);
      }
      field.parentElement.setAttribute('data-answer-row','');
      field.nextElementSibling?.setAttribute('data-grade','');
      field.replaceWith(picker);
    }
    for (const field of pages.querySelectorAll('[data-exercise-field]')) {
      const key = field.dataset.exerciseField;
      if (!fields.has(key)) register(key, Number(field.closest('.page').id.slice(5)), field.dataset.expected, key);
    }
    const controls = new Map();
    for (const field of pages.querySelectorAll('[data-exercise-field],[data-order]')) {
      const key = field.dataset.exerciseField || field.dataset.order;
      if (!controls.has(key)) controls.set(key,[]);
      controls.get(key).push(field);
    }
    const orderSteps = new Map(lesson.steps.filter(step=>step.type==='order').map(step=>[step.id,step]));
    const completion = new Set();
    function drawOrder(key, field, value, set) {
      const step = orderSteps.get(key);
      const order = Array.isArray(value) ? value : step.items.map((_,i)=>i);
      field.replaceChildren(...order.map((item,i)=>{
        const row = document.createElement('li');
        const label = document.createElement('span');
        label.textContent = step.items[item];
        row.append(label);
        for (const [delta,title,icon] of [[-1,'Move up','↑'],[1,'Move down','↓']]) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'outline';
          button.textContent = icon;
          button.setAttribute('aria-label',title+': '+label.textContent);
          button.disabled = i+delta<0 || i+delta>=order.length;
          button.onclick = () => {
            const next = order.slice();
            [next[i],next[i+delta]] = [next[i+delta],next[i]];
            set(key,next,true);
            field.children[i+delta]?.querySelector(delta<0?'button:first-of-type':'button:last-of-type')?.focus();
          };
          row.append(button);
        }
        return row;
      }));
    }
    function valid(key,value) {
      const field = fields.get(key);
      if (!field) return false;
      const order = orderSteps.get(key);
      if (order) return Array.isArray(value) && value.length === order.items.length &&
        new Set(value).size === value.length && value.every(item=>Number.isInteger(item) && item>=0 && item<value.length);
      if (field.slot !== undefined && value !== null && value !== '') {
        const index = Number(value);
        return Number.isInteger(index) && index >= 0 &&
          index < lesson.steps[field.page].items[field.slot][1].length;
      }
      return value === null || typeof value === 'string';
    }
    function redraw(key,value,set) {
      for (const control of controls.get(key) || []) {
        if (control.dataset.order) drawOrder(key,control,value,set);
        else if (control.classList.contains('definition-picker')) optionPicker.show(control,value);
        else if (control.type === 'checkbox') control.checked = value === 'true';
        else if (control.type === 'radio') control.checked = value !== '' && control.value === String(value);
        else if (control.value !== String(value ?? '')) control.value = value ?? '';
      }
    }
    function grade(page,get,animate) {
      if (lesson.deferGrading) return false;
      const keys = groups[page];
      if (!keys?.length) return false;
      let points = 0;
      for (const key of keys) {
        const value = get(key);
        const expected = fields.get(key).expected;
        const attempted = value !== '' && value != null;
        const correct = attempted && (Array.isArray(expected) ?
          JSON.stringify(expected) === JSON.stringify(value) : normalize(value) === normalize(expected));
        if (correct) points++;
        const control = controls.get(key)?.[0];
        const row = control?.closest('[data-answer-row]');
        const result = row?.querySelector('[data-grade]');
        if (result) {
          result.textContent = !attempted ? '' : correct ? (singlePageHomework ? '✓ Верно' : '✓ Correct') : (singlePageHomework ? 'Попробуй ещё раз' : 'Try again');
          result.classList.toggle('good',correct);
          result.classList.toggle('bad',attempted && !correct);
        }
        row?.classList.toggle('finance-correct',correct);
        if (control?.matches('.definition-picker')) control.classList.toggle('correct',correct);
      }
      const score = pages.children[page].querySelector('[data-section-score]');
      if (score && (animate || score.textContent)) score.textContent = points + ' / ' + keys.length + ' correct';
      const allCorrect = points === keys.length;
      const celebrate = animate && allCorrect && !completion.has(page);
      if (allCorrect) completion.add(page); else completion.delete(page);
      return celebrate;
    }
    function fromSaved(saved) {
      const values = {};
      if (!saved || typeof saved!=='object') return values;
      for (const [key,{step,slot}] of fields) {
        const answer = saved[step] ?? (/^original-\d+$/.test(step) ? saved[step.slice(9)] : undefined);
        let value = slot === undefined ? answer : answer?.[slot];
        // B1's old relocation widget stored the city in the writing step ID.
        // Restore its choice into a distinct field without dropping prior notes.
        if(value === undefined && step === 'newhome-relocation-city' &&
           ['Porto','Da Nang','Kyoto'].includes(saved['newhome-relocation']))
          value = saved['newhome-relocation'];
        const options = controls.get(key) || [];
        if (options[0]?.type === 'checkbox' && typeof value === 'boolean') value = value ? 'true' : '';
        if (value === undefined) {
          const previous = options.find(input => input.dataset.legacyKey && saved[input.dataset.legacyKey] === true);
          if (previous) value = previous.value;
        }
        if (value != null && valid(key,value)) values[key] = value;
      }
      return values;
    }
    function toSaved(values,previous={}) {
      const answers = {...previous};
      for (const step of new Set([...fields.values()].map(field=>field.step))) {
        delete answers[step];
        if (/^original-\d+$/.test(step)) delete answers[step.slice(9)];
      }
      for (const fields of controls.values()) {
        for (const input of fields) if (input.dataset.legacyKey) delete answers[input.dataset.legacyKey];
      }
      for (const [key,{step,slot}] of fields) {
        const value = values[key];
        if (value === undefined || value === '' || value === null) continue;
        if (slot === undefined) answers[step] = value;
        else (answers[step] ||= [])[slot] = Number(value);
      }
      return answers;
    }
    return {fields,sections,valid,redraw,grade,fromSaved,toSaved,controls};
  }
  window.GoStudyExercises = {render};
})();
