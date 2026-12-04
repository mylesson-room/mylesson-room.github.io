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
  { en: 'pursue', ru: 'преследовать' },
  { en: 'thorough', ru: 'тщательный' },
  { en: 'without translation', ru: '' },
];
const server = http.createServer((req, res) => {
  const file = path.resolve(root, '.' + new URL(req.url, 'http://local').pathname);
  if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
  try {
    const data = fs.readFileSync(file);
    res.setHeader('Content-Type', { '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' }[path.extname(file)] || 'text/html; charset=utf-8');
    res.end(data);
  } catch { res.writeHead(404).end(); }
});

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.GOSTUDY_CHROME || undefined, args: ['--no-sandbox'] });
  try {
    for (const testCase of [
      { entry: '/student-business-ai-finance.html', key: 'gostudy-business-ai-shared-v1', mastery: true, supportedSpeech: true },
      { entry: '/student-business-ai-finance.html', key: 'gostudy-business-ai-shared-v1', mastery: true, mobile: true },
      { entry: '/student-travel-a2.html', key: 'gostudy-travel-a2plus-04-v1', mastery: false },
    ]) {
      const context = await browser.newContext(!testCase.mobile && testCase.mastery ? { viewport: { width: 1440, height: 960 } } :
        { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      const masteryWrites = [];
      const existingMastery = testCase.mastery ? [{ word_key: 'care', studied_at: '2026-01-01T00:00:00Z' }] : [];
      await context.addInitScript(({ key, words, id, localSpeech }) => {
        const auth = { access_token: id, refresh_token: 'synthetic', expires_at: Date.now() + 3600000, user: { id, email: 'vocabulary@example.test' } };
        localStorage.setItem('gostudy-student-session-v1', JSON.stringify(auth));
        sessionStorage.setItem('gostudy-cloud-session-v1', JSON.stringify(auth));
        localStorage.setItem(key, JSON.stringify({ words }));
        window.webkitSpeechRecognition = undefined;
        window.__speechStarts = 0;
        window.__speechAborts = 0;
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
            window.__speechStarts++;
            window.__speechAttempt=this;
          }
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
        if (url.pathname.endsWith('/gostudy_finance_word_progress')) {
          if (route.request().method() === 'POST') {
            masteryWrites.push(route.request().postDataJSON());
            return route.fulfill({ status: 204 });
          }
          return json([...existingMastery, ...masteryWrites]);
        }
        return json([]);
      });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(base + testCase.entry);
      await page.locator(testCase.mastery ? '#practiceCard' : '#openWords').click();
      if (testCase.mastery) await page.waitForFunction(() => document.querySelector('#wordsTotal').textContent.endsWith('Изучено: 1'));
      const start = page.locator('#practiceFromWords');
      const prompt = page.locator('#fluenvia-vocab-choice');
      const practice = page.locator('#practiceDialog');
      const saved = await page.evaluate(key => localStorage.getItem(key), testCase.key);
      await start.click();
      await prompt.getByRole('heading', { name: 'Тренировать все слова?' }).waitFor();
      await prompt.getByRole('button', { name: 'Выбрать', exact: true }).click();
      const withoutTranslation = page.getByRole('checkbox', { name: /without translation/ });
      await withoutTranslation.waitFor();
      assert.ok(await withoutTranslation.isDisabled());
      assert.ok(await page.getByRole('checkbox', { name: /care/ }).isEnabled(), 'previously studied words are selectable');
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
        for (const mode of ['choice', 'type', 'listen', ...(testCase.mastery ? ['speech'] : []), 'cards']) {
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
      assert.equal(await page.locator('#practiceOptions button').count(), 3, 'single selected word still has distractors');
      const correctAnswer = page.getByRole('button', { name: 'преследовать', exact: true });
      const wrongAnswer = page.getByRole('button', { name: 'забота', exact: true });
      if (testCase.mastery) {
        const audio = practice.locator('#speakWord');
        assert.equal(await audio.innerText(), '');
        assert.equal(await audio.locator('svg[aria-hidden="true"]').count(), 1);
        assert.equal(await audio.getAttribute('aria-label'), 'Прослушать слово');
        await wrongAnswer.click();
        assert.equal(await wrongAnswer.getAttribute('data-choice-result'), 'incorrect');
        assert.equal(await correctAnswer.isEnabled(), true);
        assert.equal(await page.locator('#practiceAnswer').isVisible(), false);
        await correctAnswer.click();
        assert.equal(await correctAnswer.getAttribute('data-choice-result'), 'correct');
        assert.equal(await correctAnswer.isDisabled(), true);
        assert.equal(await correctAnswer.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(215, 238, 224)');
        assert.equal(await wrongAnswer.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(249, 229, 231)');
        assert.equal(await page.locator('#practiceAnswer').isVisible(), false);
        assert.equal(await page.locator('#nextWord').isVisible(), false);
        await practice.getByRole('heading', { name: 'Great job!' }).waitFor();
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
        await practice.locator('#nextWord').click();
        await practice.getByRole('heading', { name: 'Great job!' }).waitFor();
        await practice.locator('#restartPractice').click();
        assert.equal(await practice.locator('#practiceQuestion').innerText(), 'pursue', 'restart remains available');
        await practice.getByRole('button', { name: 'Сказать слово', exact: true }).click();
        await practice.locator('#revealWord').click();
        await practice.locator('#nextWord').click();
        await practice.getByRole('heading', { name: 'Great job!' }).waitFor();
        assert.equal(await practice.locator('#nextPracticeMode').isVisible(), false, 'no next mode after the last');
        assert.equal(await practice.locator('#restartPractice').isVisible(), true);
      } else {
        await correctAnswer.click();
        assert.match(await page.locator('#practiceAnswer').innerText(), /Верно/);
        await page.getByRole('button', { name: /Следующее слово/ }).click();
        assert.match(await page.locator('#practiceProgress').innerText(), /1 из 1/);
        assert.equal(await practice.locator('#nextPracticeMode').count(), 0);
      }
      if (testCase.mastery) {
        await page.waitForFunction(() => document.querySelector('#vocabCount').textContent.includes('2 слова'));
        assert.equal(masteryWrites.length, 1);
        assert.equal(masteryWrites[0].word_key, 'pursue');
      } else assert.deepEqual(masteryWrites, []);
      await practice.getByRole('button', { name: 'Закрыть', exact: true }).click();
      await page.locator(testCase.mastery ? '#practiceCard' : '#openWords').click();
      await start.click();
      await prompt.getByRole('button', { name: 'Да', exact: true }).click();
      await practice.waitFor();
      assert.equal(await page.locator('#practiceProgress').innerText(), '1 из 3');
      const question=practice.locator('#practiceQuestion');
      const visibleEnglish=await question.innerText();
      const expected=vocabulary.find(x=>x.en===visibleEnglish);
      assert.ok(expected);
      assert.equal(await practice.locator('#revealWord').innerText(),'Показать перевод');
      await practice.locator('#revealWord').click();
      assert.match(await practice.locator('#practiceAnswer').innerText(),new RegExp(expected.ru));

      if(testCase.mastery){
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
          await mic.click();
          await page.evaluate(()=>window.__speechAttempt.onresult({results:[[{transcript:'unrelated word'}]]}));
          assert.match(await status.innerText(),/unrelated word/);
          assert.equal(await practice.locator('#nextWord').isVisible(),false);
          await mic.click();
          await page.evaluate(answer=>window.__speechAttempt.onresult({results:[[{transcript:answer}]]}),expected.en.toUpperCase()+'.');
          assert.match(await practice.locator('#practiceAnswer').innerText(),/Верно/);
          assert.equal(await page.evaluate(()=>window.__speechStarts),3);
          await practice.locator('#nextWord').click();
          await mic.click();
          await practice.getByRole('button',{name:'Закрыть',exact:true}).click();
          await page.waitForFunction(()=>window.__speechAborts===4);
        } else {
          assert.ok(await mic.isDisabled());
          assert.match(await status.innerText(),/Можно ответить текстом/);
          await practice.getByRole('button',{name:'Ответить текстом'}).click();
          await practice.locator('#practiceInput').fill(expected.en);
          await practice.getByRole('button',{name:'Проверить',exact:true}).click();
          assert.match(await practice.locator('#practiceAnswer').innerText(),/Верно/);
          assert.equal(await page.evaluate(()=>window.__speechStarts),0);
        }
      } else assert.equal(await practice.locator('[data-mode="speech"]').count(),0,'Speech pilot is not enabled in other cabinets');
      assert.equal(await page.evaluate(key => localStorage.getItem(key), testCase.key), saved);
      assert.deepEqual(errors, []);
      await context.close();
      console.log('Vocabulary selection PASS:', testCase.entry);
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
