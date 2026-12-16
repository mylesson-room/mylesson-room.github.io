/* Account history UI smoke test: simulated authenticated backend and model only. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
const require = createRequire(import.meta.url);
const {chromium} = require(process.env.FLUENVIA_PLAYWRIGHT_PATH || 'playwright');
const asset = name => readFile(new URL('../assets/fluenvia-ai-pilot.'+name,import.meta.url),'utf8');
const [script,style]=await Promise.all([asset('js'),asset('css')]);
const fixtureUrl='https://fluenvia-test.invalid/cabinet/';
const html='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>'+style+'</style><body data-fluenvia-ai-pilot><button class=vocab-feature--ai disabled>Open</button><script>'+script+'</script>';

test('two devices restore, import and clear only their own account; authorized written-chat students sync even without pilot flags',async()=>{
  const browser = await chromium.launch({executablePath:process.env.FLUENVIA_CHROME || process.env.GOSTUDY_CHROME || undefined});
  const sessions = new Map([['a',{epoch:0,revision:0,turns:[]}],['b',{epoch:0,revision:0,turns:[]}],['a1-student',{epoch:0,revision:0,turns:[]}]]);
  let requestsOpened = 0;
  const tutorRequests = [];
  let lessonTitle = 'Pilot lesson <img src=x onerror=alert(1)>';
  const request = async({identity,path,method,body}) => {
    if(path.startsWith('/functions/v1/')) {
      tutorRequests.push({identity,method,path,body});
      if(method==='GET') return {ok:true,data:{enabled:true,accountHistory:sessions.has(identity),assignmentContextReady:identity==='a',...(identity === 'a' && path.includes('assignmentContext=1')
        ? {assignmentContext:{status:'current',lesson:{title:lessonTitle,status:'available'},homework:null}} : {})}};
      requestsOpened++;
      return {ok:true,data:{reply:'Reply to: '+body.messages.at(-1).content}};
    }
    assert.equal(path,'/rest/v1/rpc/fluenvia_ai_history');
    const account=sessions.get(identity);
    if(!account) return {ok:true,data:{enabled:false}};
    let status='ok';
    if(body.p_action==='get') { /* read only */ }
    else if(body.p_epoch!==account.epoch) status='changed';
    else if(body.p_action==='clear') { account.epoch++; account.revision++; account.turns=[]; }
    else if(body.p_action==='import'&&account.epoch!==0) status='import_closed';
    else if(body.p_action==='import') { account.turns.unshift(...body.p_turns);account.revision++; }
    else if(body.p_action==='append') { account.turns.push(...body.p_turns);account.revision++; }
    else assert.fail(body.p_action);
    return {ok:true,data:{enabled:true,status,...account}};
  };
  const device=async (owner,local) => {
    const c=await browser.newContext(owner==='a1-student'?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{});
    await c.route('**/*',r=>r.request().url()===fixtureUrl?r.fulfill({body:html,contentType:'text/html'}):r.fulfill({status:404}));
    const page=await c.newPage();
    page.setDefaultTimeout(12000); page.on("pageerror",e=>console.error("page error",e));
    await page.exposeFunction('fakeRequest',request);
    await page.addInitScript(({owner,local})=>{
      if (local) localStorage.setItem('fluenvia.ai.history.v1:'+owner,JSON.stringify(local));
      window.FluenviaStudentChatAuth={userId:()=>owner,token:()=>owner,
        request:(path,{method,body},identity)=>window.fakeRequest({identity,path,method,body})};
    },{owner,local});
    page.on('dialog',dialog=>dialog.accept());
    await page.goto(fixtureUrl);
    await page.getByRole('button',{name:'Чат с ИИ'}).click();
    return page;
  };
  const textInput = page=>page.locator('#fluenviaAiInput');
  const send = async (page,text)=> {
    await textInput(page).fill(text);
    await page.getByRole('button',{name:'Отправить'}).click();
    await page.getByText('Reply to: '+text,{exact:true}).waitFor();
  };
  const details = async page=>page.getByLabel('О чате и данных').click();
  const legacy=[{role:'user',content:'a message from the old local browser'},{role:'assistant',content:'local legacy answer'}];
  try {
    const a1=await device('a',legacy);
    await a1.getByText(/На этом устройстве есть старая/).waitFor();
    assert.ok(tutorRequests.some(x=>x.identity==='a' && x.method==='GET'),'eligible account can discover tutor capabilities');
    assert.equal(await a1.getByText('Урок: '+lessonTitle,{exact:true}).count(),0,'assignment title is not shown');
    assert.equal(await a1.getByText('Домашка не назначена.',{exact:true}).count(),0,'homework summary is not shown');
    assert.equal(await a1.locator('.ai-chat-assignment').count(),0,'no assignment-summary DOM or content is inserted');
    assert.equal(await a1.getByText(legacy[0].content,{exact:true}).count(),0,'legacy requires consent');
    const a2=await device('a',legacy);
    await details(a1);
    await a1.getByRole('button',{name:'Перенести переписку из этого браузера'}).click();
    await a1.getByText('Переписка перенесена.').waitFor();
    assert.equal(sessions.get('a').turns.length,1);
    await a2.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await a2.getByText(legacy[0].content,{exact:true}).waitFor();
    const b=await device('b');
    await details(b);
    await b.getByRole('button',{name:'Удалить историю на всех устройствах'}).waitFor();
    assert.equal(await b.getByText(legacy[0].content,{exact:true}).count(),0,'different account sees nothing');
    await send(a1,'new account text');
    await a1.waitForFunction(()=>!document.querySelector('.ai-chat-clear').disabled);
    await a2.getByText('new account text',{exact:true}).waitFor(); // poll while both devices stay open
    await a2.reload();
    await a2.getByRole('button',{name:'Чат с ИИ'}).click();
    await a2.getByText('new account text',{exact:true}).waitFor();
    if ((await a1.locator('.ai-chat-data').getAttribute('open')) === null) await details(a1);
    await a1.getByRole('button',{name:'Удалить историю на всех устройствах'}).click();
    await a1.getByText('История в аккаунте удалена.').waitFor();
    assert.equal(sessions.get('a').turns.length,0);
    await a2.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await a2.waitForFunction(()=>!document.querySelector('#fluenviaAiMessages').textContent.includes('legacy answer'));
    assert.equal(await a2.evaluate(()=>localStorage.getItem('fluenvia.ai.history.v1:a')),null);
    lessonTitle = 'Newly assigned lesson';
    await a1.getByRole('button',{name:'Закрыть'}).click();
    await a1.getByRole('button',{name:'Чат с ИИ'}).click();
    await a1.waitForFunction(()=>document.querySelector('.ai-chat-clear')?.disabled===false);
    assert.equal(await a1.getByText('Урок: '+lessonTitle,{exact:true}).count(),0,'the updated title is also not shown');
    assert.equal(await b.locator('.ai-chat-assignment').count(),0,'other accounts have no assignment teaser');
    assert.equal(tutorRequests.some(x=>/[?&]assignmentContext=/.test(x.path)),false,'browser never requests assignment summaries, even when the backend advertises context readiness');
    const disabled=await device('not-pilot',legacy);
    await disabled.getByText(legacy[0].content,{exact:true}).waitFor();
    await send(disabled,'still can use local chat');
    await disabled.waitForFunction(()=>localStorage.getItem('fluenvia.ai.history.v1:not-pilot')?.includes('still can use local chat'));
    const ordinary1=await device('a1-student'), ordinary2=await device('a1-student');
    await send(ordinary1,'ordinary A1 account');
    await ordinary2.getByText('Reply to: ordinary A1 account',{exact:true}).waitFor();
    assert.equal(await b.getByText('ordinary A1 account',{exact:true}).count(),0);
    assert.equal(requestsOpened,3,'never retry or invoke the model during history calls');
    assert.ok(tutorRequests.some(x=>x.identity==='a' && x.method==='POST' && x.body?.messages?.at(-1)?.content==='new account text'),'eligible account still sends and receives chat');
    assert.equal(tutorRequests.some(x=>x.body && ['assignmentContext','lesson','homework','level'].some(key=>Object.hasOwn(x.body,key))),false,'browser never supplies trusted assignment or level');
  } finally { await browser.close(); }
});
