// Playwright regression: real pointer/touch click on Michael's embedded JaaS button.
// Serves the actual lesson HTML/JS locally; stubs external Supabase/Jitsi services.
// No real account or private key used.
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const root = process.cwd();
const mime = { html:'text/html', js:'application/javascript', css:'text/css', svg:'image/svg+xml', png:'image/png' };
const studentId = '11111111-1111-4111-8111-111111111111';
const teacherId = '22222222-2222-4222-8222-222222222222';
const appId = 'vpaas-magic-cookie-synthetic';
const roomName = 'gostudy-finance-' + studentId.replace(/-/g,'');
const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  const resolved = path.resolve(root, '.' + pathname);
  if (!resolved.startsWith(root + path.sep)) return res.writeHead(403).end();
  try {
    const data = await fs.readFile(resolved);
    res.writeHead(200, { 'Content-Type': mime[path.extname(resolved).slice(1)] || 'application/octet-stream' });
    res.end(data);
  } catch { res.writeHead(404).end(); }
});
const fakeExternalApi = `
  window.JitsiMeetExternalAPI = class {
    constructor(domain, options) {
      window.__jitsiStarts = (window.__jitsiStarts || 0) + 1;
      window.__lastJitsiRoom = options.roomName;
      window.__lastJitsiOptions = { interfaceConfigOverwrite: options.interfaceConfigOverwrite, configOverwrite: options.configOverwrite };
      window.__jitsiCommands = [];
      this.audioMuted = true;
      this.videoMuted = false;
      this.events = {};
      this.iframe = document.createElement('iframe');
      // Use a visible mock feed so an attached but covered iframe fails the visual check.
      this.iframe.srcdoc = '<!doctype html><body style="margin:0"><main aria-label="Synthetic participant video" style="position:absolute;inset:0;background:#2d8068"></main></body>';
      options.parentNode.append(this.iframe);
      window.__finishMockVideoJoin = () => this.events.videoConferenceJoined?.({id:'my-video'});
      window.__closeMockBeforeJoin = () => this.events.readyToClose?.();
    }
    addEventListener(event, handler) { this.events[event] = handler; }
    getParticipantsInfo() {
      return [{participantId:'their-video',displayName:'Преподаватель'}];
    }
    pinParticipant(id) { window.__jitsiPinned = id; }
    executeCommand(command) {
      window.__jitsiCommands.push(command);
      if (command === 'toggleAudio') {
        this.audioMuted = !this.audioMuted;
        this.events.audioMuteStatusChanged?.({muted:this.audioMuted});
      }
      if (command === 'toggleVideo') {
        this.videoMuted = !this.videoMuted;
        this.events.videoMuteStatusChanged?.({muted:this.videoMuted});
      }
    }
    dispose() { window.__jitsiDisposed = (window.__jitsiDisposed || 0) + 1; this.iframe.remove(); }
  };
`;
function inside(outer,inner,label) {
  assert.ok(outer && inner && inner.x>=outer.x-1 && inner.y>=outer.y-1 &&
    inner.x+inner.width<=outer.x+outer.width+1 && inner.y+inner.height<=outer.y+outer.height+1,label);
}

async function checkLessonControls(page, events) {
  await page.locator('#back').click();
  await page.locator('#page-0 .questions li').first().evaluate(item => {
    const node = item.firstChild;
    const phrase = 'financial future';
    const start = node.textContent.indexOf(phrase);
    const range = document.createRange();
    range.setStart(node,start);
    range.setEnd(node,start+phrase.length);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    item.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));
  });
  const popup=page.locator('#selectionTranslate');
  const play=popup.getByRole('button',{name:'Прослушать',exact:true});
  await play.waitFor();
  assert.ok((await play.boundingBox()).y > (await popup.locator('#selectionSave').boundingBox()).y);
  await play.click();
  assert.equal(await page.evaluate(()=>window.__pronunciation.at(-1)),'financial future');
  await page.keyboard.press('Escape');
  await page.locator('#openLessonDictionary').click();
  await page.getByRole('button',{name:'Прослушать: liquidity'}).click();
  assert.equal(await page.evaluate(()=>window.__pronunciation.at(-1)),'liquidity');
  await page.getByRole('button',{name:'Удалить из словаря: liquidity'}).click();
  await page.getByRole('button',{name:'Прослушать: liquidity'}).waitFor({state:'detached'});
  assert.ok(events.some(event=>event.payload?.removed===true && event.payload.en==='liquidity'));
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('#finance-live-status')?.textContent.includes('Онлайн'));
  await page.locator('#openLessonDictionary').click();
  assert.equal(await page.getByRole('button',{name:'Прослушать: liquidity'}).count(),0);
  await page.keyboard.press('Escape');
  await page.locator('#lessonSections button').nth(4).evaluate(button=>button.click());
  const answer=page.locator('#decisionNotes');
  await answer.pressSequentially('AI can flag unusual payments.');
  await answer.evaluate(el=>el.setSelectionRange(7,7));
  await answer.pressSequentially('quickly ');
  await answer.press('Backspace');
  await answer.press('Space');
  events.push({seq:events.length+1,actor:teacherId,kind:'answer',payload:{key:'decisionNotes',value:'An earlier edit'}});
  await page.waitForTimeout(1250);
  assert.equal(await answer.inputValue(),'AI can quickly flag unusual payments.');
  assert.equal(await answer.evaluate(el=>el.selectionStart),15);
  assert.ok(events.some(event=>event.payload?.value==='AI can quickly flag unusual payments.'));
}

async function exercise(browser, origin, opts) {
  const { mobile, fail } = opts;
  let releaseToken;
  let tokenCalls = 0, scriptCalls = 0;
  const tokenGate = new Promise(resolve => { releaseToken = resolve; });
  const context = await browser.newContext({
    viewport: mobile ? { width:390, height:844 } : { width:1365, height:850 },
    isMobile:mobile, hasTouch:mobile
  });
  const events = [{seq:1,actor:studentId,kind:'word',payload:{en:'liquidity',ru:'ликвидность'}}];
  try {
    await context.addInitScript(({id}) => {
      window.__pronunciation = [];
      speechSynthesis.speak = utterance => window.__pronunciation.push(utterance.text);
      const s = JSON.stringify({user:{id},access_token:'synthetic-jwt',expires_at:Date.now()+3600000});
      sessionStorage.setItem('gostudy-cloud-session-v1',s);
      localStorage.setItem('gostudy-student-session-v1',s);
    }, {id:studentId});
    await context.route('https://*.supabase.co/**', async route => {
      const url = new URL(route.request().url());
      if (url.pathname.endsWith('/functions/v1/gostudy-jaas-token')) {
        tokenCalls++;
        await tokenGate;
        const result = opts.recovery?.admission?.[tokenCalls - 1];
        if (result === 'network') return route.abort('failed');
        if (result === 'timeout') return; // Leave the request pending until the browser aborts it.
        if (result === 429) return route.fulfill({status:429,json:{error:'Слишком много попыток (тест)'}});
        if (result && result !== 200) return route.fulfill({status:result,body:'Gateway unavailable'});
        return fail
          ? route.fulfill({status:403,json:{error:'Проверка доступа не пройдена (тест)'}})
          : route.fulfill({status:200,json:{appId,room:roomName,jwt:'synthetic-video-jwt'}});
      }
      if (url.pathname.endsWith('/gostudy_finance_room'))
        return route.fulfill({json:[{teacher_id:teacherId,student_id:studentId}]});
      if (url.pathname.endsWith('/gostudy_finance_events')) {
        if (route.request().method()==='POST') {
          events.push({...route.request().postDataJSON(),seq:events.length+1,actor:studentId});
          return route.fulfill({json:[]});
        }
        const since=Number(url.searchParams.get('seq')?.slice(3) || 0);
        return route.fulfill({json:events.filter(event => event.seq > since)});
      }
      if (url.pathname.endsWith('/auth/v1/user'))
        return route.fulfill({json:{id:studentId}});
      return route.fulfill({json:[]});
    });
    await context.route('https://8x8.vc/**', route => {
      if (!route.request().url().endsWith('/external_api.js')) return route.abort();
      scriptCalls++;
      if (scriptCalls <= (opts.recovery?.scriptFailures || 0)) return route.abort();
      return route.fulfill({status:200,contentType:'application/javascript',body:fakeExternalApi});
    });
    await context.route('https://translate.googleapis.com/**', route => route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error=>errors.push(error.message));
    await page.goto(origin+'/business-ai-finance-b2-02.html');
    if (opts.fromCabinet) {
      assert.equal(await page.locator('.jaas-frame').count(),0,'Direct lesson links do not start a call');
      await page.goto(origin+'/student-business-ai-finance.html');
      await page.locator('.lesson-card-link').click();
      await page.waitForURL('**/business-ai-finance-b2-02.html');
      await page.locator('.jaas-connect').waitFor({state:'visible'});
      assert.equal(await page.locator('.jaas-frame').count(),0,'Opening the class does not start a call');
      assert.equal(await page.evaluate(() => window.__jitsiStarts || 0),0);
      return;
    }
    if (opts.frameTimeoutAfterReload) {
      releaseToken();
      const connect = page.locator('.jaas-connect');
      const inRoom = page.locator('.video-workspace.jaas-in-room');
      await connect.click();
      await page.locator('.jaas-frame iframe').waitFor();
      await page.evaluate(() => window.__finishMockVideoJoin());
      await inRoom.waitFor();
      await page.reload();
      await connect.waitFor();
      assert.equal(tokenCalls,1,'Reload itself must not activate video.');
      await page.evaluate(() => {
        const timer=window.setTimeout.bind(window);
        window.setTimeout=(fn,ms,...args)=>timer(fn,ms===25000?450:ms,...args);
      });
      await connect.click();
      if (opts.unexpectedPrejoinClose) {
        await page.locator('.jaas-frame iframe').waitFor();
        await page.evaluate(()=>window.__closeMockBeforeJoin());
      }
      await page.waitForFunction(()=>window.__jitsiStarts===2);
      assert.equal(await page.evaluate(()=>window.__jitsiDisposed),1,'Stalled iframe was disposed before retry.');
      assert.equal(await page.locator('.jaas-frame iframe').count(),1,'Only one iframe is present.');
      assert.equal(tokenCalls,3,'Retry requests a new token for the meeting.');
      assert.equal(await page.evaluate(()=>window.__lastJitsiRoom),appId+'/'+roomName);
      await page.evaluate(() => window.__finishMockVideoJoin());
      await inRoom.waitFor();
      return;
    }
    if (opts.recovery) {
      const { admission, scriptFailures = 0, errorText } = opts.recovery;
      const connect = page.locator('.jaas-connect');
      if (admission.includes('timeout')) {
        await page.evaluate(() => {
          const original = window.setTimeout.bind(window);
          window.setTimeout = (fn, ms, ...args) => original(fn, ms === 15000 ? 350 : ms, ...args);
        });
      }
      releaseToken();
      if (mobile) await connect.tap();
      else await connect.click();
      if (errorText) {
        await page.locator('.jaas-message').getByText(errorText).waitFor();
        assert.equal(await connect.isEnabled(),true);
        assert.equal(await page.locator('.jaas-frame').count(),0);
      } else {
        await page.locator('.jaas-frame iframe').waitFor({state:'attached'});
        await page.evaluate(() => window.__finishMockVideoJoin());
        await page.waitForFunction(() => document.querySelector('.video-state')?.textContent === 'Собеседник в видеокомнате');
        assert.equal(await page.evaluate(() => window.__jitsiStarts),1);
      }
      assert.equal(tokenCalls,admission.length,'Exactly the intended number of admission attempts');
      assert.equal(scriptCalls,admission.at(-1) === 200 ? Math.min(scriptFailures + 1,2) : 0);
      return;
    }
    const header=page.locator('header').first();
    const home=header.getByRole('link',{name:'Домой'});
    assert.ok((await header.boundingBox()).height<=54,'Lesson header stays compact');
    assert.ok((await home.boundingBox()).height>=44,'Home retains a touch-sized target');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Header does not introduce horizontal overflow');
    const pager = page.locator('.pager');
    const back = pager.locator('#back');
    const move = pager.locator('#moveStudent');
    assert.ok((await pager.boundingBox()).height<=54,'Footer stays compact for a student');
    assert.ok((await back.boundingBox()).height >= (mobile ? 44 : 40),'Back keeps a usable target');
    assert.equal(await move.isVisible(),false,'Student does not see the teacher action');
    // Exercise the teacher layout without changing role/authorization coverage.
    await move.evaluate(el => { el.hidden=false; });
    assert.ok((await pager.boundingBox()).height<=58,'Footer stays compact with the teacher action');
    assert.ok((await move.boundingBox()).height >= (mobile ? 44 : 40),'Teacher action keeps a usable target');
    const footer = await pager.boundingBox();
    inside(footer,await move.boundingBox(),'Teacher action stays within the footer');
    await move.evaluate(el => { el.hidden=true; });
    const button = page.locator('#lessonVideo .jaas-connect');
    await button.waitFor({state:'visible'});
    assert.equal(await button.isEnabled(),true,'Button disabled before clicking');
    assert.equal(await page.locator('#lessonVideo a[href*="telemost.yandex.ru"]').count(),0,'Michael video UI still contains Telemost');
    const panel = page.locator('#lessonVideo .video-preview');
    const cards = panel.locator('.jaas-person-tile');
    assert.equal(await cards.count(),2,'Video preview must show both participants');
    assert.equal(await cards.locator('.jaas-person-label').count(),0,'Role captions are not shown in video placeholders');
    assert.match(await panel.evaluate(el=>getComputedStyle(el.parentElement).backgroundImage), /rgb\(248, 250, 252\).*rgb\(239, 242, 246\)/,'Neutral Fog is the idle panel');
    assert.equal(await panel.locator('.jaas-person-icon').first().evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(230, 235, 241)','Neutral avatar surface');
    const primaryTile = await cards.nth(0).boundingBox();
    assert.ok(primaryTile?.width > 0,'Main video preview remains visible');
    assert.equal(await cards.nth(1).isVisible(),false,'Hide the decorative miniature before joining');
    const dock = page.locator('#lessonVideo .jaas-control-bar');
    assert.equal(await dock.isVisible(),true,'Minimal controls must be visible before connecting');
    assert.equal(await dock.evaluate(el=>getComputedStyle(el).flexDirection),'row');
    assert.equal(await page.locator('#lessonVideo .jaas-mic').isVisible(),false);
    assert.equal(await page.locator('#lessonVideo .jaas-connect').isVisible(),true);
    assert.equal(await page.locator('#lessonVideo .jaas-camera').isVisible(),false);
    assert.equal(await page.locator('#lessonVideo .jaas-leave').isVisible(),false);
    assert.equal(await button.getAttribute('aria-label'),'Connect');
    assert.equal(await button.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(253, 254, 255)','White Connect button in the approved idle panel');
    assert.equal(await button.evaluate(el=>getComputedStyle(el).color),'rgb(41, 58, 84)','Dark readable icon/text in the light panel');
    inside(await panel.boundingBox(),await button.boundingBox(),'Join button must be inside the preview');
    if (!mobile) {
      const grip=page.getByRole('separator',{name:'Ширина видео и заданий'});
      const standard=await panel.boundingBox();
      await grip.press('Home');
      const narrow=await panel.boundingBox();
      assert.equal(Math.round(narrow.width),220,'Idle preview preserves compact width');
      assert.ok(narrow.height>=141 && narrow.height<=144,'Compact preview retains its usable pre-call height');
      const gripBox=await grip.boundingBox();
      const x=gripBox.x+gripBox.width/2, y=gripBox.y+Math.min(100,gripBox.height/2);
      await page.mouse.move(x,y);
      await page.mouse.down();
      await page.mouse.move(x+600,y,{steps:8});
      await page.mouse.up();
      const wide=await panel.boundingBox();
      assert.ok(wide.width>standard.width+80 && wide.height>standard.height+45,'Dragging right enlarges both idle media dimensions');
      assert.ok(Math.abs(wide.height-wide.width*9/16)<2,'The expanded desktop preview follows 16:9');
      const tabs=page.getByRole('tablist',{name:'Панель урока'});
      assert.ok((await tabs.boundingBox()).y>wide.y+wide.height,'Tool tabs remain below expanded media');
      await tabs.getByRole('tab',{name:'Sections'}).click();
      await page.locator('#lessonSections button').first().waitFor({state:'visible'});
      assert.ok(await page.locator('.lesson-content').evaluate(el=>['auto','scroll'].includes(getComputedStyle(el).overflowY)),'Lesson content remains scrollable');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Expanded preview does not overflow horizontally');
      await page.locator('.layout').evaluate(el=>el.style.removeProperty('--fluenvia-sidebar-drag-width'));
    }
    if (mobile) await button.tap({timeout:6500});
    else await button.click({timeout:6500});
    const notice = page.locator('#lessonVideo .jaas-message');
    async function checkConnecting(surface) {
      await page.waitForFunction(() => document.querySelector('#lessonVideo .jaas-message')?.textContent === 'Connecting…');
      assert.equal(await notice.getAttribute('lang'),'en');
      const [video,badge,tools] = await Promise.all([surface.boundingBox(),notice.boundingBox(),page.locator('.fluenvia-class-tools').boundingBox()]);
      inside(video,badge,'Connecting label must stay inside the video');
      assert.ok(Math.abs(video.x + video.width / 2 - badge.x - badge.width / 2) < 2,'Connecting label must be horizontally centered');
      assert.ok(Math.abs(video.y + video.height - badge.y - badge.height - 12) < 2,'Connecting label sits 12px above the video bottom');
      assert.ok(badge.y + badge.height < tools.y,'Connecting label must not overlap the lesson tabs');
    }
    await checkConnecting(panel);
    assert.match(await panel.evaluate(el=>getComputedStyle(el.parentElement).backgroundImage), /rgb\(46, 55, 73\).*rgb\(17, 24, 39\)/,'Connecting keeps the original dark video surface');
    releaseToken();
    if (fail) {
      await page.locator('.jaas-message').getByText(/Проверка доступа не пройдена/).waitFor({timeout:5000});
      assert.equal(await button.isEnabled(),true,'Button must recover from errors');
      assert.equal(await page.locator('.jaas-frame').count(),0);
      assert.equal(tokenCalls,1,'A real access denial must never be retried');
    } else {
      try {
        await page.locator('.jaas-frame iframe').waitFor({state:'attached',timeout:12000});
      } catch (error) {
        console.error('MICHAEL JaaS setup diagnostics:', await page.evaluate(()=>({
          videoStatus:document.querySelector('.jaas-message')?.textContent,
          liveStatus:document.querySelector('#finance-live-status')?.textContent,
          signedIn:window.GoStudyFinanceAuth?.userId?.(),
          hasFinanceAuth:!!window.GoStudyFinanceAuth,
          scripts:[...document.scripts].filter(x=>x.src.includes('jaas')).map(x=>x.src)
        })));
        console.error('BROWSER ERRORS',errors);
        throw error;
      }
      await checkConnecting(page.locator('.jaas-frame'));
      await page.evaluate(() => window.__finishMockVideoJoin());
      await page.waitForFunction(() => document.querySelector('.video-state')?.textContent === 'Собеседник в видеокомнате',{timeout:6500});
      assert.equal(await page.evaluate(() => window.__lastJitsiRoom),appId+'/'+roomName);
      assert.equal(await page.evaluate(() => window.__lastJitsiOptions.configOverwrite.prejoinConfig.enabled),false,'Manual video click skips the Jitsi setup screen');

      assert.equal(await page.evaluate(() => window.__lastJitsiOptions.interfaceConfigOverwrite.TILE_VIEW_MAX_COLUMNS),1,'Participants must stack vertically in Jitsi tile view');
      await page.waitForFunction(() => window.__jitsiCommands.includes('setTileView'));
      const microphone = page.locator('#lessonVideo .jaas-mic');
      const camera = page.locator('#lessonVideo .jaas-camera');
      const endCall = page.locator('#lessonVideo .jaas-leave');
      const liveFrame=page.locator('.jaas-frame');
      const controls=page.locator('.fluenvia-call-dock');
      const assertMobileCallLayout = async () => {
        const [media, dock, task] = await Promise.all([
          liveFrame.boundingBox(), controls.boundingBox(), page.locator('.lesson').boundingBox()
        ]);
        assert.ok(media && dock && task,'Media, controls and exercise must be visible');
        assert.ok(dock.y >= media.y + media.height - 1,'Phone call controls must not cover any of the live image');
        assert.ok(dock.y + dock.height <= task.y + 1,'Phone call controls must not cover the exercise');
        assert.ok(dock.height <= 49,'Phone controls must stay slim');
        for (const control of [microphone,camera,endCall]) {
          const bounds = await control.boundingBox();
          assert.ok(bounds.width >= 44 && bounds.height >= 44,'Touch targets must stay accessible');
        }
      };
      if(mobile) await assertMobileCallLayout();
      else inside(await liveFrame.boundingBox(),await controls.boundingBox(),'Desktop controls must overlay the video');
      const opacity=()=>controls.evaluate(el=>getComputedStyle(el).opacity);
      if(mobile){
        assert.equal(await opacity(),'1','No hover required on touch screens');
      } else {
        const [f,d]=await Promise.all([liveFrame.boundingBox(),controls.boundingBox()]);
        await page.mouse.move(f.x+f.width/2,f.y+18);
        assert.equal(await opacity(),'1','Hover over the top of the picture reveals controls');
        await page.mouse.move(f.x+f.width/2,f.y+f.height/2);
        assert.equal(await opacity(),'1','Hover over the center of the video reveals controls');
        await page.mouse.move(d.x+d.width/2,d.y+d.height/2);
        assert.equal(await opacity(),'1','Moving onto the controls keeps them visible');
        await page.mouse.move(4,4);
        assert.equal(await opacity(),'0','Moving outside the video hides controls again');
        // Keyboard users can reach the first call action even if the bar is hidden.
        await microphone.focus();
        await microphone.press('Tab');
        assert.ok(await camera.evaluate(el=>document.activeElement===el && el.matches(':focus-visible')));
        assert.equal(await opacity(),'1','Keyboard focus should reveal the controls');
      }
      assert.equal(await microphone.isEnabled(),true);
      assert.equal(await camera.isEnabled(),true);
      const strike = control => control.evaluate(el => getComputedStyle(el,'::after').content !== 'none' &&
        getComputedStyle(el,'::after').backgroundColor === 'rgb(255, 111, 121)');
      assert.equal(await strike(microphone),true,'Muted microphone shows the red strike');
      assert.equal(await strike(camera),false,'Active camera has no strike');
      await microphone.click();
      assert.equal(await microphone.getAttribute('aria-pressed'),'true','Microphone UI must follow real mute event');
      assert.equal(await strike(microphone),false,'Unmuted microphone has no strike');
      await camera.click();
      assert.equal(await camera.getAttribute('aria-pressed'),'false','Camera UI must follow real mute event');
      assert.equal(await strike(camera),true,'Disabled camera shows the red strike');
      await camera.click();
      assert.equal(await strike(camera),false,'Re-enabled camera has no strike');
      const commands = await page.evaluate(() => window.__jitsiCommands);
      assert.ok(commands.includes('toggleAudio') && commands.includes('toggleVideo'),'UI controls must use real Jitsi commands');
      assert.equal(await endCall.isVisible(),true);
      assert.equal(await page.locator('#lessonVideo .fluenvia-call-more, #fluenviaCallOptions').count(),0);
      assert.equal(await page.locator('#lessonVideo :is(.jaas-share,.jaas-expand,.jaas-size)').count(),0);
      assert.equal(await controls.getByRole('button').count(),3,'Only mute, camera and hangup remain');
      const before = await page.evaluate(() => {
        window.__savedJitsiIframe = document.querySelector('.jaas-frame iframe');
        return window.__jitsiStarts;
      });
      await page.locator('#next').click();
      await page.locator('#page-1.active').waitFor({timeout:5000});
      assert.equal(await page.evaluate(() => window.__savedJitsiIframe === document.querySelector('.jaas-frame iframe')),true,'Video iframe replaced when moving to next exercise');
      assert.equal(await page.evaluate(() => window.__jitsiStarts),before,'Video call restarted on page change');
      assert.equal(await page.evaluate(() => window.__jitsiDisposed || 0),0,'Video disposed on exercise navigation');
      const call = page.locator('.video-workspace.jaas-on-call');
      assert.match(await call.evaluate(el=>getComputedStyle(el).backgroundImage), /rgb\(46, 55, 73\).*rgb\(17, 24, 39\)/,'Joined calls keep the original dark video surface');
      if (mobile) {
        assert.equal(await page.locator('.jaas-compact').count(),1,'Phone starts with compact video within the layout');
        assert.equal(await page.locator('.jaas-frame').isVisible(),true,'Video hidden on mobile');
        const compact = await page.locator('.jaas-frame').boundingBox();
        assert.ok(compact.height <= 844/4,'Compact media frame exceeds one quarter of the screen');
        assert.notEqual(await call.evaluate(el=>getComputedStyle(el).position),'fixed','Video must stay docked on mobile');
        const task = await page.locator('.lesson').boundingBox();
        const docked = await call.boundingBox();
        assert.ok(docked.y + docked.height <= task.y,'In-call video must not cover the exercise');
        assert.equal(await page.evaluate(() => window.__jitsiPinned),'their-video');
        await page.getByRole('button',{name:'Показать обоих участников'}).tap();
        assert.equal(await page.locator('.jaas-compact').count(),0,'Mobile should be able to expand without reconnecting');
        await assertMobileCallLayout();
        assert.ok((await page.locator('.jaas-frame').boundingBox()).height > compact.height, 'Expanded video provides larger actual media');
        await page.getByRole('button',{name:'Оставить в мини-окне: Вы'}).tap();
        assert.equal(await page.evaluate(() => window.__jitsiPinned),'my-video','Tapping self must select the local tile');
        assert.equal(await page.locator('.jaas-compact').count(),1,'Selecting a video must collapse the panel');
        await assertMobileCallLayout();
      } else {
        const oldFrame = await page.locator('.jaas-frame').boundingBox();
        async function assertRenderedMockFeed(label) {
          const frame = page.locator('.jaas-frame iframe');
          const tile = page.frameLocator('.jaas-frame iframe').getByRole('main', {name:'Synthetic participant video'});
          await tile.waitFor({state:'visible'});
          const bounds = await frame.boundingBox();
          inside(bounds,await tile.boundingBox(),label + ': participant media fits its frame');
          const x = Math.floor(bounds.x + bounds.width / 2);
          const y = Math.floor(bounds.y + bounds.height / 2);
          assert.ok(await frame.evaluate((node,p)=>document.elementFromPoint(p.x,p.y)===node,{x,y}),label + ': media is not covered by the classroom');
          const pixel = await page.screenshot({clip:{x,y,width:1,height:1}});
          const rgb = await page.evaluate(async data => {
            const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,'+data)).blob());
            const canvas=document.createElement('canvas');
            canvas.width=canvas.height=1;
            const context=canvas.getContext('2d');
            context.drawImage(bitmap,0,0,1,1);
            return Array.from(context.getImageData(0,0,1,1).data).slice(0,3);
          },pixel.toString('base64'));
          assert.deepEqual(rgb,[45,128,104],label + ': actual rendered synthetic participant color remains visible');
        }
        await assertRenderedMockFeed('Default desktop width');
        const grip = page.getByRole('separator',{name:'Ширина видео и заданий'});
        await grip.press('End');
        const newFrame = await page.locator('.jaas-frame').boundingBox();
        assert.ok(newFrame.width > oldFrame.width + 80 && newFrame.height > oldFrame.height + 45,'Resizing the separator expands both live video dimensions');
        assert.ok(Math.abs(newFrame.height-newFrame.width*9/16)<2,'The expanded live desktop viewport follows 16:9');
        const task = await page.locator('.lesson').boundingBox();
        assert.ok(newFrame.x + newFrame.width <= task.x,'Resized video must not cover the exercise');
        await grip.press('Home');
        const compactDesktop=await page.locator('.jaas-frame').boundingBox();
        assert.equal(Math.round(compactDesktop.width),220,'Home reaches the compact desktop minimum');
        assert.equal(await grip.getAttribute('aria-valuenow'),await grip.getAttribute('aria-valuemin'));
        inside(compactDesktop,await page.locator('.fluenvia-call-dock').boundingBox(),'Call controls remain inside the compact desktop video');
        await assertRenderedMockFeed('Compact 220px desktop width');
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'No horizontal page overflow at the compact desktop width');
      }
      assert.equal(await page.evaluate(() => window.__savedJitsiIframe === document.querySelector('.jaas-frame iframe')),true,'Resizing or participant switching must not replace the live video iframe');
      assert.equal(await page.evaluate(() => window.__jitsiStarts),before,'Resizing or participant switching must not reconnect');
      await endCall.click();
      assert.equal(await page.locator('.jaas-frame').count(),0,'Hangup must dispose media iframe');
      assert.equal(await button.isEnabled(),true,'Should be able to restart after hangup');
      assert.equal(await page.locator('.jaas-person-tile').count(),2,'Pre-call tiles must return after hanging up');
      if (!mobile) await checkLessonControls(page,events);
    }
    assert.deepEqual(errors.filter(x=>x.includes('gostudy-jaas-video.js')),[],'JavaScript video adapter error');
    await page.close();
  } finally { await context.close(); }
}
(async () => {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch(process.env.GOSTUDY_CHROME
    ? {executablePath:process.env.GOSTUDY_CHROME}
    : {});
  try {
    const origin='http://127.0.0.1:'+server.address().port;
    await exercise(browser,origin,{mobile:false,fail:false});
    await exercise(browser,origin,{mobile:true,fail:false});
    await exercise(browser,origin,{mobile:false,fail:true});
    await exercise(browser,origin,{mobile:false,fail:false,fromCabinet:true});
    await exercise(browser,origin,{mobile:true,fail:false,fromCabinet:true});
    await exercise(browser,origin,{mobile:false,fail:false,frameTimeoutAfterReload:true});
    await exercise(browser,origin,{mobile:true,fail:false,frameTimeoutAfterReload:true,unexpectedPrejoinClose:true});
    for (const opts of [
      {mobile:false,recovery:{admission:['network',200]}},
      {mobile:true,recovery:{admission:['timeout',200],scriptFailures:1}},
      {mobile:false,recovery:{admission:[502,200]}},
      {mobile:true,recovery:{admission:['network','network'],errorText:/\(V2\)/}},
      {mobile:true,recovery:{admission:[200],scriptFailures:2,errorText:/\(V3\)/}},
      {mobile:false,recovery:{admission:[401],errorText:/\(V1\)/}},
      {mobile:false,recovery:{admission:[429],errorText:/Слишком много попыток/}},
    ]) {
      await exercise(browser,origin,opts);
    }
    console.log('JaaS recovery: transient failure, timeout, gateway, blocked library, auth and rate limits PASS');
    console.log('JaaS design: cabinet-colored preview, inset student tile, desktop click/mobile tap, Jitsi controls, persisted iframe PASS');
  } finally { await browser.close();server.close(); }
})().catch(error => {console.error(error);server.close();process.exitCode=1;});
