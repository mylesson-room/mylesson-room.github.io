const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const asset = name => fs.readFileSync(path.join(__dirname, '..', 'assets', 'fluenvia-ai-pilot.' + name), 'utf8');
const loginProgram = `window.user = null;
window.gets = 0; window.posts = [];
window.FluenviaStudentChatAuth = { userId: () => 'wrong', token: () => 'wrong', request: () => { throw Error('private facade must win') } };
window.GoStudyPrivateAccess = { supportsResponseStream:true, userId: () => window.user, token: () => 'fake_verified_token',
  request: (url, options) => {
    if (options.method === 'GET') {
      gets++;
      if(window.user === 'student-one' && window.holdProbe) {
        return new Promise(resolve => { window.finishProbe = () => resolve({ok:true, data:{enabled:true,readReceipts:url.includes('?readReceipts=1')}}); });
      }
      if (window.user === 'tutor-enabled') return {ok:true,data:{enabled:true,voice:true,phoneCallUi:true,voicePreferences:true,selectedVoice:'marin'}};
      return window.user === 'restricted' ? {ok:false, data:{error:'region_unavailable'}}
        : window.user === 'forbidden' ? {ok:false, data:{error:'forbidden'}} : {ok:true, data:{enabled:true,readReceipts:url.includes('?readReceipts=1') && user!=='legacy'}};
    }
    posts.push(options.body);
    if (!options.onResponse) return new Promise(resolve => { window.resolveChat = reply => resolve({ok:true, data:{reply}}); });
    if (window.denyPost) return options.onResponse(new Response(JSON.stringify({error:'daily_limit'}),{status:429}));
    return options.onResponse(new Response(new ReadableStream({start(controller) {
      const emit = event => controller.enqueue(new TextEncoder().encode(JSON.stringify(event)+'\\n'));
      window.acceptChat = () => emit({type:'accepted'});
      window.resolveChat = reply => {
        emit(reply ? {type:'reply',reply} : {type:'error',error:'unavailable'});
        controller.close();
      };
    }}),{headers:{'content-type':'application/x-ndjson'}}));
  }
};
window.login = id => { user = id; document.dispatchEvent(new Event('gostudy-private-authorized')); };
setTimeout(() => {
  const tile = document.createElement('button');
  tile.disabled = true; tile.className = 'vocab-feature--ai';
  tile.innerHTML = '<span class="vocab-feature__copy"><strong>Поговорить с ИИ</strong><span>Старое описание</span></span><span class="ai-development-status">В разработке</span>';
  document.body.append(tile);
}, 200);`;
const html = '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>' + asset('css') +
  '</style><body data-fluenvia-ai-pilot><script>' + loginProgram + '</script><script>' + asset('js') + '</script></body>';
const initial = 'https://fluenvia-test.invalid/cabinet/';
(async () => {
  const browser = await chromium.launch({executablePath: process.env.GOSTUDY_CHROME || undefined});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', r => r.request().url() === initial ? r.fulfill({body:html,contentType:'text/html'}) : r.fulfill({status:404}));
    const expect = (fn, arg) => page.waitForFunction(fn, arg);
    const tile = () => page.locator('.vocab-feature--ai');
    const drawer = () => page.locator('dialog[open]');
    const bubbles = () => drawer().locator('ol li');
    const login = id => page.evaluate(id => window.login(id), id);
    async function open() { await tile().click(); await drawer().waitFor(); }
    async function close() { await drawer().getByRole('button',{name:'Закрыть'}).click(); await drawer().waitFor({state:'hidden'}); }
    async function submit(text) {
      await drawer().getByRole('textbox',{name:'Сообщение'}).fill(text);
      await drawer().getByRole('button',{name:'Отправить'}).click();
      await expect(() => typeof window.resolveChat === 'function');
    }
    await page.goto(initial);
    await tile().waitFor();
    assert.equal(await tile().isDisabled(), true);
    assert.equal(await tile().getByText('Чат с ИИ',{exact:true}).count(),1,'current copy mounts before authorization');
    assert.doesNotMatch(await tile().innerText(),/В разработке|Поговорить с ИИ/);
    assert.equal(await page.evaluate(() => gets), 0);
    const cta = tile().locator('.fluenvia-ai-cta');
    assert.equal(await cta.innerText(),'');
    assert.equal(await cta.locator('svg').count(),1);
    assert.equal(await cta.getAttribute('aria-hidden'),'true');
    assert.equal(await tile().getAttribute('aria-label'),'Чат с ИИ');
    assert.equal(await tile().locator('.vocab-feature__copy > span + .fluenvia-ai-cta').count(),1,'arrow retains the CTA position below the description');
    assert.equal(await tile().locator('button').count(),0,'visual CTA must remain part of the same accessible card');
    const cardFrame = () => tile().evaluate(el => {
      const badge = el.querySelector('.fluenvia-ai-card-tab');
      const arrow = el.querySelector('.fluenvia-ai-cta');
      const style = getComputedStyle(arrow);
      const bounds = node => {
        const {x,y,width,height} = node.getBoundingClientRect();
        return {x,y,width,height};
      };
      return {badge:badge.textContent, badgeBox:bounds(badge), card:bounds(el),
        overflow:getComputedStyle(el).overflow, arrowBox:bounds(arrow),
        opacity:style.opacity, color:style.color, background:style.backgroundColor};
    });
    const firstFrame = await cardFrame();
    assert.equal(firstFrame.badge,'работает с ВПН');
    assert.ok(firstFrame.badgeBox.height > 0 && firstFrame.badgeBox.y < firstFrame.card.y,
      'badge is visible above the card on its first render, before API availability');
    assert.equal(firstFrame.overflow,'visible');
    assert.equal(firstFrame.opacity,'1','first arrow has the final contrast');
    await page.evaluate(() => { window.holdProbe = true; });
    await login('student-one');
    await expect(() => typeof window.finishProbe === 'function');
    assert.equal(await tile().isDisabled(), true,'the visual card must not bypass the availability gate');
    assert.equal(await drawer().count(),0);
    assert.deepEqual(await cardFrame(),firstFrame,'slow API check must not restyle the card');
    await page.evaluate(() => { window.holdProbe = false; window.finishProbe(); });
    await expect(() => !document.querySelector('.vocab-feature--ai').disabled);
    assert.deepEqual(await cardFrame(),firstFrame,'API approval changes interaction, not first-paint appearance');
    await cta.tap();
    await drawer().waitFor();
    assert.equal(await drawer().getByRole('heading').count(), 1);
    assert.equal(await drawer().locator('.ai-chat-footer details').count(),0,'composer has no extra disclosure row');
    assert.equal(await drawer().locator('#fluenviaAiForm').getAttribute('novalidate'),'');
    const send=drawer().getByRole('button',{name:'Отправить'});
    const input=drawer().getByRole('textbox',{name:'Сообщение'});
    assert.equal(await send.isDisabled(),true);
    await input.fill('   ');
    assert.equal(await send.isDisabled(),true);
    assert.equal(await page.evaluate(()=>posts.length),0);
    const info=drawer().getByLabel('О чате и данных');
    assert.equal(await drawer().getByText(/отправляются в OpenAI/).isVisible(),false);
    await info.click();
    await drawer().getByText(/отправляются в OpenAI/).waitFor();
    assert.equal(await drawer().getByRole('button',{name:'Удалить историю на этом устройстве'}).isVisible(),true);
    const popup=await drawer().locator('.ai-chat-data-panel').boundingBox();
    assert.ok(popup.x>=0 && popup.x+popup.width<=390);
    await page.keyboard.press('Escape');
    assert.equal(await drawer().isVisible(),true,'Escape closes info, not the chat');
    assert.equal(await drawer().getByText(/отправляются в OpenAI/).isVisible(),false);

    assert.match(await bubbles().first().innerText(), /потренировать новые слова/);
    await drawer().getByRole('button',{name:'Поговорить'}).click();
    assert.equal(await drawer().getByRole('textbox').inputValue(), 'Давай поговорим по-английски.');
    assert.equal(await page.evaluate(() => posts.length), 0);
    await input.fill('Practice "sail"');
    await input.press('Shift+Enter');
    assert.equal(await input.inputValue(), 'Practice "sail"\n');
    assert.equal(await page.evaluate(() => posts.length),0);
    await input.evaluate(el=>el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true,bubbles:true})));
    assert.equal(await page.evaluate(() => posts.length),0);
    await input.press('Enter');
    await expect(() => typeof window.resolveChat === 'function');
    assert.equal(await drawer().getByText('Typing…',{exact:true}).isVisible(),false);
    assert.equal(await drawer().getByText('Read',{exact:true}).count(),0);
    assert.equal(await drawer().locator('li[data-role=user] time').count(),0);
    assert.deepEqual(await page.evaluate(() => posts[0].messages),[{role:'user',content:'Practice "sail"'}]);
    assert.equal(await page.evaluate(() => posts[0].stream),true);
    await page.evaluate(() => acceptChat());
    const receipt = drawer().getByText('Read',{exact:true});
    assert.equal(await receipt.count(),0);
    await receipt.waitFor();
    const bubbleRect = await bubbles().last().locator('.ai-chat-bubble').boundingBox();
    const readRect = await receipt.boundingBox();
    assert.ok(readRect.y >= bubbleRect.y + bubbleRect.height);
    assert.ok(Math.abs(bubbleRect.x + bubbleRect.width - readRect.x - readRect.width) < 6);
    await drawer().getByText('Typing…',{exact:true}).waitFor();
    await close();
    await page.evaluate(() => resolveChat('<img src=x onerror=alert(1)> sail'));
    await open();
    assert.equal(await bubbles().count(), 2);
    await drawer().getByText('Read',{exact:true}).waitFor();
    assert.equal(await drawer().getByText('Typing…',{exact:true}).isVisible(),false);
    assert.equal(await bubbles().last().locator('img').count(), 0);
    assert.match(await bubbles().last().innerText(), /<img src=x/);
    await page.reload(); await login('student-one'); await open();
    assert.match(await bubbles().last().innerText(), /sail/);
    assert.equal(await drawer().locator('li[data-role=user] time').count(),0);
    assert.equal(await drawer().getByText('Read',{exact:true}).count(),1);

    await submit('old account secret');
    await login('student-two');
    await expect(() => !document.querySelector('dialog[open]'));
    await page.evaluate(() => { acceptChat(); resolveChat('secret response'); });
    await open();
    assert.equal(await bubbles().count(), 1);
    assert.doesNotMatch(await page.evaluate(() => Object.values(localStorage).join()), /old account secret|secret response|fake_verified_token/);
    await page.evaluate(() => { window.denyPost = true; });
    await input.fill('Deny this'); await send.click();
    await drawer().getByText(/лимит сообщений/).waitFor();
    assert.equal(await receipt.count(),0);
    assert.equal(await drawer().getByText('Typing…',{exact:true}).isVisible(),false);
    assert.equal(await input.inputValue(),'Deny this');
    await page.evaluate(() => { window.denyPost = false; window.resolveChat = undefined; });
    await submit('Accept then fail');
    await page.evaluate(() => acceptChat());
    await drawer().getByText('Typing…',{exact:true}).waitFor();
    await page.evaluate(() => resolveChat(null));
    await drawer().getByText(/Не удалось получить/).waitFor();
    assert.equal(await receipt.count(),0);
    assert.equal(await drawer().getByText('Typing…',{exact:true}).isVisible(),false);
    await close();

    await login('legacy'); await open();
    await submit('Legacy JSON');
    assert.equal(await page.evaluate(() => posts.at(-1).stream),undefined);
    await page.evaluate(() => resolveChat('Legacy reply'));
    await drawer().getByText('Legacy reply',{exact:true}).waitFor();
    assert.equal(await receipt.count(),1);
    assert.equal(await drawer().getByText('Typing…',{exact:true}).isVisible(),false);
    await close();

    await login('restricted'); await open();
    await expect(() => document.querySelector('#fluenviaAiStatus')?.textContent.includes('регионе'));
    assert.equal(await drawer().getByRole('button',{name:'Отправить'}).isDisabled(), true);
    assert.doesNotMatch(await drawer().innerText(), /VPN|ВПН/);
    await close();

    await login('forbidden');
    await expect(() => document.querySelector('.vocab-feature--ai')?.disabled === true);
    assert.equal(await page.locator('dialog').count(), 0);

    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('no storage'); } }));
    await page.reload(); await login('storage-blocked'); await open();
    await submit('Still works');
    await page.evaluate(() => { acceptChat(); resolveChat('Yes it does'); });
    await expect(() => document.querySelector('#fluenviaAiStatus')?.textContent.includes('Не удалось сохранить'));
    assert.equal(await bubbles().last().innerText(), 'Yes it does');
    // Classroom and homework share the same authorized dock and do not expose
    // a teaser to denied users (unlike the existing cabinet tile).
    for(const kind of ['lesson','homework']){
      const direct = 'https://fluenvia-test.invalid/'+kind+'/';
      const surface = html.replace('<body data-fluenvia-ai-pilot>',
          '<body data-fluenvia-ai-surface><header><div><a class="lesson-home-link" href="/">Домой</a></div></header>');
      await page.route(direct, r => r.fulfill({body:surface, contentType:'text/html'}));
      await page.goto(direct);
      const entry = page.locator('.fluenvia-ai-lesson-entry');
      await entry.waitFor({state:'attached'});
      assert.equal(await entry.isVisible(),false);
      await login('forbidden');
      await expect(()=>window.gets > 0);
      assert.equal(await entry.isVisible(),false);
      await page.reload();
      await login('tutor-enabled');
      await entry.click();
      await drawer().waitFor();
      assert.equal(await drawer().getByRole('heading',{name:'Чат с ИИ'}).count(),1);
      assert.equal(await drawer().locator('.ai-chat-phone-call').count(),1);
      await page.evaluate(()=>window.login(null));
      await expect(()=>!document.querySelector('.fluenvia-ai-lesson-entry:not([hidden])') && !document.querySelector('dialog[open]'));
    }
    assert.deepEqual(errors, []);
    console.log('AI drawer: mobile; delayed tile/auth; no unauthorized requests; chips; safe text; close/in-flight; reload; cross-account; region; storage denied: PASS');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
