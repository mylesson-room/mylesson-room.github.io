/* End-to-end cabinet vocabulary selection. Synthetic Supabase; no production credentials or data. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const syntheticStudent = '10000000-0000-4000-8000-000000000001';
const syntheticTeacher = '10000000-0000-4000-8000-000000000002';
const vocabulary = [
  { en: 'care', ru: 'забота' },
  { en: 'archive sample', ru: 'слово из архива' },
  { en: 'pursue', ru: 'преследовать' },
  { en: 'thorough', ru: 'тщательный' },
  { en: 'early warning sign', ru: 'ранний признак проблемы' },
  { en: 'drawback', ru: 'недостаток' },
  { en: 'resilient', ru: 'устойчивый' },
  { en: 'without translation', ru: '' },
];
const server = http.createServer((req, res) => {
  const file = path.resolve(root, '.' + new URL(req.url, 'http://local').pathname);
  if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
  try {
    const data = fs.readFileSync(file);
    res.setHeader('Content-Type', { '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' }[path.extname(file)] || 'text/html; charset=utf-8');
    // Only this fixture can reopen the old recognizer. Production has no opt-in.
    if (file.endsWith('.html') && new URL(req.url,'http://fixture').searchParams.get('qa-live-speaking')==='1') {
      res.end(data.toString().replace(/<body(?=\s|>)/,'<body data-fluenvia-live-speaking'));
    } else res.end(data);
  } catch { res.writeHead(404).end(); }
});

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.GOSTUDY_CHROME || undefined, args: ['--no-sandbox'] });
  try {
    for (const testCase of [
      { entry: '/student-business-ai-finance.html', key: 'gostudy-business-ai-shared-v1', mastery: true, supportedSpeech: true, paused: true },
      { entry: '/student-travel-a2.html', key: 'gostudy-travel-a2plus-04-v1', mastery: false, paused: true, mobile: true },
      { entry: '/student-business-ai-finance.html', key: 'gostudy-business-ai-shared-v1', mastery: true, supportedSpeech: true },
      { entry: '/student-business-ai-finance.html', key: 'gostudy-business-ai-shared-v1', mastery: true, mobile: true },
      { entry: '/student-travel-a2.html', key: 'gostudy-travel-a2plus-04-v1', mastery: false },
    ]) {
      const context = await browser.newContext(!testCase.mobile && testCase.mastery ? { viewport: { width: 1440, height: 960 } } :
        { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion:'reduce' });
      const masteryWrites = [];
      const existingMastery = [{ word_key: 'care', studied_at: '2026-01-01T00:00:00Z' },
        { word_key: 'archive sample', studied_at: '2026-01-01T00:00:00Z', archived_at:'2026-01-02T00:00:00Z' }];
      const masteryState = new Map(existingMastery.map(row => [row.word_key, row]));
      await context.addInitScript(({ key, words, id, localSpeech }) => {
        const auth = { access_token: id, refresh_token: 'synthetic', expires_at: Date.now() + 3600000, user: { id, email: 'vocabulary@example.test' } };
        localStorage.setItem('gostudy-student-session-v1', JSON.stringify(auth));
        sessionStorage.setItem('gostudy-cloud-session-v1', JSON.stringify(auth));
        localStorage.setItem(key, JSON.stringify({ words }));
        window.webkitSpeechRecognition = undefined;
        window.__speechStarts = 0;
        window.__speechAborts = 0;
        window.__speechStops = 0;
        window.__speechPackState = 'downloadable';
        if (!localSpeech) {
          window.SpeechRecognition = undefined;
          // Legacy browser might have a server-backed constructor. Never call it.
          window.webkitSpeechRecognition = class { start(){ throw Error('Remote speech must not start'); } };
          return;
        }
        window.SpeechRecognition = class {
          static async available(options) {
            if(!options.processLocally || options.langs[0]!=='en-US')throw Error('Unexpected speech config');
            return window.__speechPackState;
          }
          static async install(options) {
            if(!options.processLocally)throw Error('Unexpected remote language pack');
            window.__speechPackState='available';
            return true;
          }
          get processLocally(){return this.local;}
          set processLocally(value){this.local=value;}
          start() {
            if(this.processLocally!==true)throw Error('Remote speech must not start');
            if(this.continuous!==true || this.interimResults!==true)throw Error('A phrase must allow interim and multiple final segments');
            window.__speechStarts++;
            window.__speechAttempt=this;
          }
          stop(){window.__speechStops++;}
          abort(){window.__speechAborts++;}
        };
      }, { key: testCase.key, words: vocabulary, id: syntheticStudent, localSpeech: Boolean(testCase.supportedSpeech) });
      await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === base) return route.continue();
        if (!url.hostname.endsWith('.supabase.co')) return route.abort();
        const json = data => route.fulfill({ json: data });
        if (url.pathname === '/auth/v1/user') return json({ id: syntheticStudent, email: 'vocabulary@example.test' });
        if (url.pathname.endsWith('/gostudy_finance_room')) return json([{ student_id: syntheticStudent, teacher_id: syntheticTeacher }]);
        if (url.pathname.endsWith('/gostudy_finance_word_progress')) return json([...masteryState.values()]);
        if (url.pathname.endsWith('/rpc/fluenvia_restore_archived_word')) {
          const key = route.request().postDataJSON().p_word_key;
          if (!masteryState.get(key)?.archived_at) return json(null);
          const row = {word_key:key,studied_at:null,archived_at:null};
          masteryState.set(key,row);
          return json(row);
        }
        if (url.pathname.endsWith('/rpc/fluenvia_record_word_mastery')) {
          const attempt = route.request().postDataJSON();
          masteryWrites.push(attempt);
          const {p_word_key:key,p_mode:mode,p_correct:correct} = attempt;
          const previous = masteryState.get(key);
          const modes = correct ? new Set([...(previous?.modes || []),mode]) : new Set();
          const row = {word_key:key,modes,studied_at:correct && (previous?.studied_at || modes.size >= 2) ? '2026-01-02T00:00:00Z' : null};
          masteryState.set(key,row);
          return json(row);
        }
        return json([]);
      });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(base + testCase.entry + (testCase.paused ? '' : '?qa-live-speaking=1'));
      await page.locator('#practiceCard').click();
      assert.equal(await page.locator('.top .nav').isVisible(),false);
      const badge = id => page.locator('[data-word-tab='+id+'] .vocabulary-tab-count');
      await page.waitForFunction(() => document.querySelector('[data-word-tab=learned] .vocabulary-tab-count')?.textContent === '1');
      assert.equal(await badge('learning').textContent(),'6');
      assert.equal(await badge('archived').count(),0);
      assert.equal(await page.locator('#wordsTotal').isVisible(),false);
      const tabs = page.locator('.vocabulary-status-tabs');
      const verifyTabGeometry = () => tabs.evaluate(el => {
        const width = el.getBoundingClientRect().width;
        return [...el.querySelectorAll('button')].every((button,index) => {
          const bounds = button.getBoundingClientRect();
          const child = button.querySelector('.vocabulary-tab-count,svg')?.getBoundingClientRect();
          return Math.abs(bounds.width - width*[.375,.375,.25][index]) < 1 &&
            bounds.height >= 44 && button.scrollWidth <= button.clientWidth + 1 &&
            child && child.left >= bounds.left && child.right <= bounds.right;
        });
      });
      assert.ok(await verifyTabGeometry(),'tab tracks are 37.5/37.5/25% with full touch targets');
      const narrow = testCase.mobile && testCase.paused;
      if (narrow) {
        const originalViewport = page.viewportSize();
        await page.setViewportSize({width:320,height:700});
        assert.ok(await tabs.evaluate(el=>el.scrollWidth <= el.clientWidth),'three tabs fit at 320px');
        await badge('learning').evaluate(el=>{el.textContent='1234';});
        await badge('learned').evaluate(el=>{el.textContent='9999';});
        assert.ok(await verifyTabGeometry(),'four-digit counters fit at 320px');
        assert.ok(await page.locator('#wordsList').evaluate(list => {
          const original = list.querySelector('li');
          if (!original) return false;
          const long = original.cloneNode(true);
          const copy = long.querySelector('.word-action-copy');
          if (!copy) return false;
          copy.textContent = 'LongPracticeWord'.repeat(16);
          list.append(long);
          try { return list.scrollWidth <= list.clientWidth + 1; }
          finally { long.remove(); }
        }),'long unbroken vocabulary entries fit at 320px');
        await badge('learning').evaluate(el=>{el.textContent='6';});
        await badge('learned').evaluate(el=>{el.textContent='1';});
        await page.setViewportSize(originalViewport);
      }
      const words = page.locator('#words');
      assert.equal(await words.getByText('archive sample',{exact:true}).count(),0);
      await page.locator('[data-word-tab=archived]').click();
      await words.getByText('archive sample',{exact:true}).waitFor();
      assert.equal(await page.locator('#practiceFromWords').isVisible(),false);
      await page.locator('[data-word-tab=learning]').click();
      const start = page.locator('#practiceFromWords');
      const prompt = page.locator('#fluenvia-vocab-choice');
      const practice = page.locator('#practiceDialog');
      const startStyle = await start.evaluate(el=>{
        const style=getComputedStyle(el),icon=getComputedStyle(el,'::before');
        return [Math.abs(el.getBoundingClientRect().width-el.parentElement.getBoundingClientRect().width)<1,
          style.backgroundColor,style.borderRadius,icon.content,icon.backgroundImage.startsWith('url(')];
      });
      assert.deepEqual(startStyle,[true,'rgb(255, 255, 255)','999px','""',true],'white full-width capsule with a decorative Play icon');
      const checkChoiceAppearance = async () => {
        await prompt.waitFor();
        const styles = await prompt.locator('[data-practice-all],[data-practice-select]').evaluateAll(buttons => buttons.map(el=>{
          const s=getComputedStyle(el);
          return [s.backgroundColor,s.backgroundImage,s.borderColor,s.color,s.borderRadius];
        }));
        assert.deepEqual(styles[0],styles[1],'Да and Выбрать have the same treatment');
        assert.deepEqual(styles[0].slice(0,2),['rgb(255, 255, 255)','none']);
      };
      const saved = await page.evaluate(key => localStorage.getItem(key), testCase.key);
      if (testCase.paused) {
        await start.click();
        await checkChoiceAppearance();
        await prompt.getByRole('button',{name:'Да',exact:true}).click();
        await practice.waitFor();
        await practice.getByRole('button',{name:'Сказать слово',exact:true}).click();
        await practice.getByRole('heading',{name:'В разработке',exact:true}).waitFor();
        for (const selector of ['#practiceFlashcard','#practiceSpeechStart','#practiceSpeechInstall','#practiceSpeechType','#revealWord','.practice-progress'])
          assert.equal(await practice.locator(selector).isVisible(),false,selector+' is not shown in the paused exercise');
        assert.equal(await page.evaluate(()=>window.__speechStarts),0);
        await practice.getByRole('button',{name:'Карточки',exact:true}).click();
        assert.equal(await practice.getByRole('heading',{name:'В разработке',exact:true}).isVisible(),false);
        assert.equal(await practice.locator('#practiceQuestion').isVisible(),true);
        assert.deepEqual(errors,[]);
        await practice.getByRole('button',{name:'Закрыть',exact:true}).click();
        await page.locator('#practiceCard').click();
        await page.locator('[data-word-tab=learned]').click();
        await start.click();
        await prompt.getByRole('button',{name:'Да',exact:true}).click();
        await practice.waitFor();
        assert.equal(await practice.locator('#practiceProgress').innerText(),'1 из 1');
        assert.equal(await practice.locator('#practiceQuestion').innerText(),'care');
        await practice.getByRole('button',{name:'Закрыть',exact:true}).click();
        await page.locator('#practiceCard').click();
        await page.locator('[data-word-tab=learned]').click();
        await start.click();
        await prompt.getByRole('button',{name:'Выбрать',exact:true}).click();
        assert.equal(await page.getByRole('checkbox').count(),1,'only Learned words can be selected');
        await page.getByRole('checkbox',{name:/care/}).check();
        await start.click();
        await practice.locator('[data-mode=choice]').click();
        assert.deepEqual(await practice.locator('#practiceOptions button').allTextContents(),['забота'],'Learning words are not distractors');
        await practice.locator('[data-mode=cards]').click();
        await practice.locator('#revealWord').click();
        await practice.getByRole('button',{name:'Не вспомнил',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector("#vocabCount").textContent.includes("7 слов"));
        assert.equal(masteryState.get('care').studied_at,null,'wrong review returns legacy Learned word');
        await practice.getByRole('button',{name:'Закрыть',exact:true}).click();
        await page.locator('#practiceCard').click();
        await page.locator('[data-word-tab=learning]').click();
        await page.locator('#words').getByText('care',{exact:true}).waitFor();
        assert.equal(await badge("learned").textContent(),"0");
        await page.locator('[data-word-tab=archived]').click();
        await words.getByRole('button',{name:'Вернуть в тренировку: archive sample'}).click();
        await page.waitForFunction(() => document.querySelector('[data-word-tab=learning] .vocabulary-tab-count')?.textContent === '8');
        await words.getByText('В архиве пока нет слов.',{exact:true}).waitFor();
        await page.locator('[data-word-tab=learning]').click();
        await words.getByText('archive sample',{exact:true}).waitFor();
        await context.close();
        console.log('Speaking placeholder and Learned filtering/demotion PASS:',testCase.entry);
        continue;
      }
      await start.click();
      await prompt.getByRole('heading', { name: 'Тренировать все слова?' }).waitFor();
      await checkChoiceAppearance();
      await prompt.getByRole('button', { name: 'Выбрать', exact: true }).click();
      const withoutTranslation = page.getByRole('checkbox', { name: /without translation/ });
      await withoutTranslation.waitFor();
      assert.ok(await withoutTranslation.isDisabled());
      assert.equal(await page.getByRole('checkbox', { name: /care/ }).count(),0,'Learned words are not selectable in the Learning tab');
      assert.ok(await start.isDisabled(), 'cannot start without a selection');
      assert.equal(await start.innerText(), 'Продолжить');
      await page.getByRole('checkbox', { name: /pursue/ }).check();
      await page.evaluate(() => document.dispatchEvent(new CustomEvent('finance-word')));
      assert.ok(await page.getByRole('checkbox', { name: /pursue/ }).isChecked(), 'selection survives a sync rerender');
      if (testCase.mastery) await page.keyboard.press('Escape');
      else await page.locator('#fluenvia-vocab-selection-cancel').click();
      assert.equal(await start.innerText(), 'Тренировать');
      assert.equal(await page.getByRole('checkbox').count(), 0);
      await start.click();
      await prompt.getByRole('button', { name: 'Выбрать', exact: true }).click();
      assert.ok(!(await page.getByRole('checkbox', { name: /pursue/ }).isChecked()), 'cancel clears selection');
      await page.getByRole('checkbox', { name: /pursue/ }).check();
      assert.equal(await page.evaluate(key => localStorage.getItem(key), testCase.key), saved);
      assert.deepEqual(masteryWrites, [], 'selection does not write progress');
      await start.click();
      await practice.waitFor();
      assert.ok(await practice.locator('button.primary').evaluateAll(buttons=>buttons.length>0 && buttons.every(button=>{
        const style = getComputedStyle(button);
        return style.backgroundColor==='rgb(255, 255, 255)' && style.backgroundImage==='none' &&
          style.borderTopColor==='rgb(229, 228, 234)' && style.color==='rgb(12, 19, 35)';
      })), 'work, feedback-confirmation and finish primary actions use neutral white before feedback');
      if (await practice.locator('[data-mode=speech]').count()) {
        const audio = practice.locator('#speakWord');
        const word = practice.locator('#practiceQuestion');
        const currentMode = practice.locator('#practiceModes [aria-pressed=true]');
        const a = await audio.boundingBox(), w = await word.boundingBox();
        assert.ok(a && w && a.x+a.width<=w.x && Math.abs(a.y+a.height/2-w.y-w.height/2)<3,
          'Speaker is on the left of the prompt, vertically centered');
        assert.deepEqual(await currentMode.evaluate(el=>[getComputedStyle(el).backgroundColor,getComputedStyle(el,'::after').height]),['rgba(0, 0, 0, 0)','2px']);
        assert.ok((await currentMode.boundingBox()).height>=44,'Mode entry preserves a touch target');
        assert.deepEqual(await practice.locator('.practice-card-assessment button').evaluateAll(list=>list.map(el=>getComputedStyle(el).borderRadius)),['999px','999px']);
        for (const selector of ['#practiceFromWords','#revealWord','#nextPracticeMode','#restartPractice','#practiceSpeechStart','[data-practice-select]'])
          assert.equal(await page.locator(selector).evaluate(el=>getComputedStyle(el).borderRadius),'999px',selector+' capsule');
        await practice.locator('[data-mode=listen]').click();
        assert.equal(await word.isVisible(),false,'Listening does not disclose its answer');
        assert.equal(await audio.isVisible(),true,'Listening keeps its playback control');
        await practice.locator('[data-mode=cards]').click();
      }
      assert.equal(await page.locator('#practiceProgress').innerText(), '1 из 1');
      assert.equal(await page.locator('#practiceQuestion').innerText(), 'pursue');
      assert.equal(await practice.locator('.dialog-top .dialog-description').count(), 0);
      const sizes = !testCase.mobile && testCase.mastery ? [page.viewportSize()] : [page.viewportSize(), { width: 320, height: 500 }];
      for (const size of sizes) {
        await page.setViewportSize(size);
        const footer = practice.locator('.dialog-actions');
        const bounds = await practice.boundingBox();
        const footerBounds = await footer.boundingBox();
        assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= size.height);
        for (const mode of ['choice', 'type', 'listen', 'speech', 'cards']) {
          await practice.locator(`[data-mode="${mode}"]`).click();
          assert.deepEqual(await practice.boundingBox(), bounds, `dialog bounds stable in ${mode} at ${size.width}x${size.height}`);
          assert.deepEqual(await footer.boundingBox(), footerBounds, `footer doesn't move in ${mode}`);
          if (size.height === 500 && mode === 'listen') {
            const stage = practice.locator('.practice-stage');
            assert.ok(await stage.evaluate(element => element.scrollHeight > element.clientHeight),
              'small viewports scroll inside the exercise instead of expanding the dialog');
            await practice.locator('#practiceOptions button').last().scrollIntoViewIfNeeded();
            assert.ok(await stage.evaluate(element => element.scrollTop > 0));
            assert.deepEqual(await practice.boundingBox(), bounds, 'scrolling does not move the dialog');
          }
        }
      }
      await page.getByRole('button', { name: 'Выбрать перевод' }).click();
      assert.equal(await page.locator('#practiceOptions button').count(), 4, 'single selected word still has distractors');
      const correctAnswer = page.getByRole('button', { name: 'преследовать', exact: true });
      assert.equal(await page.getByRole('button', { name: 'забота', exact: true }).count(),0,'choices stay within current tab');
      const wrongText=await page.locator('#practiceOptions button').filter({hasNotText:'преследовать'}).first().innerText();
      const wrongAnswer = page.getByRole('button', { name: wrongText, exact: true });
      {
        const audio = practice.locator('#speakWord');
        assert.equal(await audio.innerText(), '');
        assert.equal(await audio.locator('svg[aria-hidden="true"]').count(), 1);
        assert.equal(await audio.getAttribute('aria-label'), 'Прослушать слово');
        // Store the real transient effect before clicking so slow CI
        // cannot miss its short lifetime between browser commands.
        await page.evaluate(()=>{
          const options=document.querySelector('#practiceOptions');
          window.qaVocabularyShards=0;
          const observer=new MutationObserver(records=>{
            for(const record of records) for(const node of record.addedNodes){
              if(node.nodeType===1 && node.matches('.practice-choice-shards')){
                window.qaVocabularyShards=node.querySelectorAll('i').length;
                observer.disconnect();
              }
            }
          });
          observer.observe(options,{childList:true,subtree:true});
          window.qaStopVocabularyObserver=()=>observer.disconnect();
        });
        await wrongAnswer.click();
        const reduceMotion=await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
        if (!reduceMotion) {
          assert.equal(await wrongAnswer.getAttribute('data-choice-result'), 'incorrect');
          assert.equal(await wrongAnswer.isDisabled(),true);
          assert.equal(await wrongAnswer.evaluate(el=>getComputedStyle(el).animationIterationCount),'3');
          await page.waitForFunction(()=>window.qaVocabularyShards>0);
          assert.equal(await page.evaluate(()=>window.qaVocabularyShards),7);
        } else {
          assert.equal(await page.locator('#practiceOptions button[data-choice-result=incorrect]').count(),0);
        }
        await page.locator('#practiceOptions button[data-choice-result=removed]').waitFor({state:'attached'});
        await page.evaluate(()=>window.qaStopVocabularyObserver());
        assert.equal(await wrongAnswer.isVisible(),false);
        assert.equal(await correctAnswer.isEnabled(), true);
        assert.equal(await page.locator('#practiceAnswer').isVisible(), false);
        await correctAnswer.click();
        assert.equal(await correctAnswer.getAttribute('data-choice-result'), 'correct');
        assert.equal(await correctAnswer.isDisabled(), true);
        assert.equal(await correctAnswer.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(215, 238, 224)');
        assert.equal(await correctAnswer.evaluate(el=>getComputedStyle(el).animationName),reduceMotion?'none':'practice-choice-near');
        assert.ok(await page.locator('#practiceOptions button[data-choice-result=fading]').count()>0);
        assert.equal(await page.locator('#practiceOptions button[data-choice-result=incorrect]').count(),0);
        assert.equal(await page.locator('#practiceAnswer').isVisible(), false);
        assert.equal(await page.locator('#nextWord').isVisible(), false);
        await practice.getByRole('heading', { name: 'Keep going!' }).waitFor();
        assert.equal(await practice.locator('#practiceResultScore').innerText(), '0 из 1', 'wrong first choice is not converted to a perfect score by retry');
        assert.equal(await practice.locator('.practice-fireworks').count(), 0);
        assert.match(await page.locator('#practiceProgress').innerText(), /1 из 1/);
        await practice.getByRole('button', { name: 'Следующая тренировка', exact: true }).click();
        assert.equal(await page.locator('#practiceProgress').innerText(), '1 из 1');
        assert.equal(await practice.locator('#practiceQuestion').innerText(), 'преследовать', 'selected words survive mode advance');
        assert.equal(await practice.locator('#speakWord').isVisible(), false, 'typing does not give away the correct English');
        await practice.getByRole('button', { name: 'Выбрать перевод' }).click();
        await correctAnswer.click();
        await practice.getByRole('button', { name: 'Карточки', exact: true }).click();
        await page.waitForTimeout(1100);
        assert.equal(await practice.locator('#practiceQuestion').innerText(), 'pursue', 'changing mode cancels pending advance');
        assert.equal(await practice.locator('#nextPracticeMode').isVisible(), false);
        await practice.locator('#revealWord').click();
        assert.equal(await practice.locator('#nextWord').isVisible(), false, 'passive reveal cannot be counted without self-assessment');
        await practice.getByRole('button',{name:'Вспомнил',exact:true}).click();
        await practice.getByRole('heading', { name: 'Great job!' }).waitFor();
        assert.equal(await practice.locator('#practiceResultScore').innerText(), '1 из 1');
        assert.match(await practice.locator('#practiceResultMessage').innerText(), /Самооценка/);
        assert.equal(await practice.locator('.practice-fireworks').count(), 1, 'perfect self-assessment celebrates');
        await practice.locator('#restartPractice').click();
        assert.equal(await practice.locator('#practiceQuestion').innerText(), 'pursue', 'restart remains available');
        assert.equal(await practice.locator('.practice-fireworks').count(),0,'restart removes celebration');
        await practice.locator('#revealWord').click();
        await practice.getByRole('button',{name:'Не вспомнил',exact:true}).click();
        await practice.getByRole('heading', { name: 'Keep going!' }).waitFor();
        assert.equal(await practice.locator('#practiceResultScore').innerText(), '0 из 1');
        assert.equal(await practice.locator('.practice-fireworks').count(),0,'not remembered gets support without fireworks');
        await practice.getByRole('button', { name: 'Сказать слово', exact: true }).click();
        await practice.locator('#revealWord').click();
        await practice.locator('#nextWord').click();
        await practice.getByRole('heading', { name: 'Keep going!' }).waitFor();
        assert.equal(await practice.locator('#practiceResultScore').innerText(), '0 из 1', 'revealing an objective answer is not scored correct');
        assert.equal(await practice.locator('#nextPracticeMode').isVisible(), false, 'no next mode after the last');
        await practice.getByRole('button', {name:'На слух',exact:true}).click();
        assert.equal(await practice.locator('#practiceQuestion').isVisible(),false);
        await correctAnswer.click();
        await practice.getByRole('heading',{name:'Great job!'}).waitFor();
        assert.equal(await practice.locator('#practiceResultScore').innerText(),'1 из 1','listen correct answer advances on the existing delay');
        assert.equal(await practice.locator('#restartPractice').isVisible(), true);
      }
      {
        assert.deepEqual(masteryWrites.filter(x=>x.p_word_key==='pursue').slice(0,2).map(x=>[x.p_mode,x.p_correct]),
          [['choice',false],['choice',true]], 'retry after a miss never registers a correct attempt; a new run may');
        assert.equal(masteryState.get('pursue').studied_at, null, 'last wrong card cleared earlier successes');
        assert.deepEqual([...masteryState.get('pursue').modes], ['listen']);
        await practice.getByRole('button', { name: 'Выбрать перевод' }).click();
        await correctAnswer.click();
        await page.waitForFunction(() => document.querySelector('#vocabCount').textContent.includes('5 слов'));
        assert.ok(masteryState.get('pursue').studied_at, 'two distinct correct modes promote');

      }
      {
        await practice.getByRole('button', { name: 'Выбрать перевод' }).click();
        await correctAnswer.click();
        await practice.getByRole('button', { name: 'Закрыть', exact: true }).click();
        await page.waitForTimeout(1100);
        assert.equal(await practice.locator('.practice-completion').getAttribute('hidden'),'','closing cancels pending choice advance');
        assert.equal(await practice.locator('.practice-fireworks').count(),0,'closed dialog never fires a delayed celebration');
      }
      await page.locator('#practiceCard').click();
      await start.click();
      await prompt.getByRole('button', { name: 'Да', exact: true }).click();
      await practice.waitFor();
      assert.equal(await page.locator('#practiceProgress').innerText(), '1 из 4');
      const question=practice.locator('#practiceQuestion');
      const visibleEnglish=await question.innerText();
      const expected=vocabulary.find(x=>x.en===visibleEnglish);
      assert.ok(expected);
      assert.equal(await practice.locator('#revealWord').innerText(),'Показать перевод');
      await practice.locator('#revealWord').click();
      assert.match(await practice.locator('#practiceAnswer').innerText(),new RegExp(expected.ru));

      {
        const scoreHeading = name => practice.getByRole('heading',{name,exact:true});
        for (const [correctCount,heading] of [[4,'Great job!'],[3,'Almost there!'],[2,'Good progress!'],[1,'Keep going!']]) {
          await practice.getByRole('button',{name:'Ввести слово',exact:true}).click();
          for (let i=0;i<4;i++) {
            const q = await question.innerText();
            if (i<correctCount || i===correctCount) {
              if (i===correctCount) {
                await practice.locator('#practiceInput').fill('not the correct word');
                await practice.getByRole('button',{name:'Проверить',exact:true}).click();
                const input = practice.locator('#practiceInput');
                assert.equal(await input.inputValue(), 'not the correct word');
                assert.equal(await input.getAttribute('aria-invalid'), 'true');
                assert.equal(await input.isEditable(),true);
                assert.equal(await question.innerText(),q,'wrong answer leaves the same prompt');
                const motion = await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
                const check = practice.getByRole('button',{name:'Проверить',exact:true});
                assert.equal(await check.evaluate(el=>getComputedStyle(el).animationName),motion?'none':'practice-choice-wrong');
                if (!motion) assert.equal(await check.evaluate(el=>getComputedStyle(el).animationIterationCount),'3');
              }
              await practice.locator('#practiceInput').fill(vocabulary.find(word=>word.ru===q).en);
              const check = practice.getByRole('button',{name:'Проверить',exact:true});
              await check.click();
              assert.equal(await check.getAttribute('data-typed-result'),'correct');
              assert.equal(await practice.locator('#practiceAnswer').isVisible(),false);
              assert.equal(await practice.locator('#nextWord').isVisible(),false);
              await page.waitForFunction(({q,last})=>last
                ? !document.querySelector('.practice-completion').hidden
                : document.querySelector('#practiceQuestion').textContent!==q,{q,last:i===3});
            } else {
              await practice.locator('#revealWord').click();
              await practice.locator('#nextWord').click();
            }
          }
          await scoreHeading(heading).waitFor();
          assert.equal(await practice.locator('#practiceResultScore').innerText(), correctCount+' из 4');
          assert.match(await practice.locator('#practiceResultMessage').innerText(), /с первой попытки, без подсказок/);
          const fireworks = practice.locator('.practice-fireworks');
          assert.equal(await fireworks.count(), correctCount === 4 ? 1 : 0);
          if (correctCount===4) {
            const animation = await fireworks.locator('i').first().evaluate(el=>getComputedStyle(el).animationName);
            const reduced=await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
            assert.equal(animation, reduced?'none':'fluenvia-perfect-spark');
          }
          await practice.locator('#restartPractice').click();
          assert.equal(await fireworks.count(),0,'starting another round removes the prior celebration');
        }
        await practice.getByRole('button',{name:'Сказать слово',exact:true}).click();
        assert.equal(await question.innerText(),expected.ru);
        await practice.locator('#speakWord').waitFor({state:'hidden'});
        const mic=practice.locator('#practiceSpeechStart'), status=practice.locator('#practiceSpeechStatus');
        assert.equal(await page.evaluate(()=>window.__speechStarts),0);
        if(testCase.supportedSpeech) {
          await practice.getByRole('button',{name:'Скачать английский для распознавания'}).click();
          assert.ok(await mic.isEnabled());
          await mic.click();
          await page.evaluate(()=>window.__speechAttempt.onerror({error:'no-speech'}));
          assert.match(await status.innerText(),/Не удалось распознать/);
          assert.equal(await practice.locator('#nextWord').isVisible(),false);
          const result = (segments,resultIndex=0) => page.evaluate(({segments,resultIndex}) => {
            window.__speechAttempt.onresult({resultIndex,results:segments.map(([transcript,isFinal])=>
              Object.assign([{transcript}],{isFinal}))});
          },{segments,resultIndex});
          const end = () => page.evaluate(()=>window.__speechAttempt.onend());
          const next = practice.locator('#nextWord');
          await mic.click();
          await result([['unrelated word',true]]);
          assert.equal(await next.isVisible(),false);
          assert.doesNotMatch(await status.innerText(),/unrelated word/);
          await end();
          assert.match(await status.innerText(),/unrelated word/);
          assert.equal(await next.isVisible(),false);
          if (expected.en!=='early warning sign') {
            await mic.click();
            await result([[expected.en.toUpperCase()+'.',true]]);
            await mic.click();
            await end();
            assert.match(await practice.locator('#practiceAnswer').innerText(),/Верно/);
            await next.click();
            for (let i=0;i<3 && await question.innerText()!=='ранний признак проблемы';i++) {
              await practice.locator('#revealWord').click();
              await next.click();
            }
          }
          assert.equal(await question.innerText(),'ранний признак проблемы');
          await mic.click();
          assert.match(await mic.innerText(),/Готово/);
          await result([['Ear',false]]);
          assert.equal(await next.isVisible(),false,'An interim fragment is not graded');
          assert.match(await mic.innerText(),/Готово/);
          await result([['EARLY WARNING',true],['si',false]]);
          const stops=await page.evaluate(()=>window.__speechStops);
          await mic.click();
          assert.equal(await page.evaluate(()=>window.__speechStops),stops+1,'Done calls stop, not abort');
          assert.equal(await next.isVisible(),false,'Wait for the late final segment');
          await result([['EARLY WARNING',true],['sign.',true]],1);
          assert.equal(await next.isVisible(),false,'Wait for the recognizer to end');
          await end();
          assert.match(await practice.locator('#practiceAnswer').innerText(),/Верно.*early warning sign/);
          assert.equal(await page.evaluate(()=>window.__speechAborts),1,'A normal Done preserves final results');
          // Leave while listening; a late provider callback is ignored.
          await practice.locator('[data-mode="type"]').click();
          await practice.locator('[data-mode="speech"]').click();
          await mic.click();
          await page.evaluate(()=>{window.__staleSpeechEnd=window.__speechAttempt.onend;});
          await practice.getByRole('button',{name:'Закрыть',exact:true}).click();
          await page.waitForFunction(()=>window.__speechAborts===2);
          await page.evaluate(()=>window.__staleSpeechEnd());
        } else {
          assert.ok(await mic.isDisabled());
          assert.match(await status.innerText(),/Можно ответить текстом/);
          await practice.getByRole('button',{name:'Ответить текстом'}).click();
          await practice.locator('#practiceInput').fill(expected.en);
          await practice.getByRole('button',{name:'Проверить',exact:true}).click();
          assert.match(await practice.locator('#practiceAnswer').innerText(),/Верно/);
          assert.equal(await page.evaluate(()=>window.__speechStarts),0);
        }
      }
      assert.equal(await page.evaluate(key => localStorage.getItem(key), testCase.key), saved);
      assert.deepEqual(errors, []);
      await context.close();
      console.log('Vocabulary selection PASS:', testCase.entry);
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
