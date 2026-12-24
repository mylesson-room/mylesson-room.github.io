/* Real browser navigation; all backend traffic is synthetic and intercepted.
 * No real passwords, production tokens, records or RLS changes.
 * GOSTUDY_BROWSER=webkit selects WebKit; Chromium uses GOSTUDY_CHROME if set.
 */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const playwright=require('playwright');
const root=process.cwd(), student='10000000-0000-4000-8000-000000000003';
const teacher='10000000-0000-4000-8000-000000000001';
const sessionKey='gostudy-cloud-session-v1', savedKey='gostudy-student-session-v1';
const token='synthetic-auth-recovery';
const lesson='pharma-ai-evidence-c1-20261118.html', homework='business-ai-b2c1-03-homework.html';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const file=path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
 if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
 try{res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const engine=process.env.GOSTUDY_BROWSER||'chromium';
 const browser=await playwright[engine].launch({headless:true,...(engine==='chromium'&&process.env.GOSTUDY_CHROME?{executablePath:process.env.GOSTUDY_CHROME}:{} )});
 let passed=0;
 async function scenario(name,options,run){
  const ctx=await browser.newContext({viewport:{width:1280,height:900}});
  const state={mode:'ok',refreshes:0,requests:0,passwords:0,assignmentReads:0,historyPending:false,historyReleased:false};
  const errors=[];
  ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  await ctx.addInitScript(({student,token,sessionKey,savedKey,options})=>{
   if(location.protocol!=='http:' || window.self!==window.top)return;
   // Seed only once per origin: reload/new tabs must use the real client writes.
   if(!localStorage.getItem('auth-test-seeded')){
    localStorage.setItem('auth-test-seeded','1');
    localStorage.setItem('unrelated-progress','preserved');
    if(options.seed){
     const s={user:{id:student,email:'student@example.test'},access_token:token,refresh_token:'synthetic-refresh',expires_at:options.expired?0:Date.now()+3600000};
     if(options.seed==='tab')sessionStorage.setItem(sessionKey,JSON.stringify(s));
     else localStorage.setItem(savedKey,JSON.stringify(s));
    }
   }
   if(options.blockTab)Object.defineProperty(window,'sessionStorage',{get(){throw new DOMException('Test blocked tab store','SecurityError');}});
   if(options.noTimeout)Object.defineProperty(AbortSignal,'timeout',{value:undefined});
   if(options.timeoutFirstLogin&&location.pathname==='/login/'){
    const fetchBackend=window.fetch.bind(window);
    const nativeTimeout=window.setTimeout.bind(window);
    window.setTimeout=(fn,ms,...args)=>nativeTimeout(fn,ms===12000?900:ms,...args);
    let pause=true;
    window.fetch=(input,init)=>{
     if(pause&&String(input).includes('/auth/v1/token?grant_type=password')){
      pause=false;
      return new Promise((resolve,reject)=>init.signal.addEventListener('abort',()=>reject(new DOMException('Canceled by test timer','AbortError')),{once:true}));
     }
     return fetchBackend(input,init);
    };
   }
   // This auth/navigation fixture expects an empty classroom replay. Resolve
   // only that read in-document for this homework; a cross-origin mock GET
   // can be canceled by WebKit when this test reloads/closes its document.
   // Auth, room, assignments, persistence and writes use the normal fixture.
   if(location.pathname==='/business-ai-b2c1-03-homework.html'){
    const fetchBackend=window.fetch.bind(window);
    window.fetch=(input,init)=>{
     const url=new URL(typeof input==='string'||input instanceof URL?input:input.url,location.href);
     const method=init?.method||(input instanceof Request?input.method:'GET');
     if(method.toUpperCase()==='GET'&&url.hostname==='kawfqlohguwvmmplvrny.supabase.co'&&url.pathname==='/rest/v1/gostudy_classroom_events'){
      const headers=new Headers(init?.headers||(input instanceof Request?input.headers:undefined));
      if(headers.get('authorization')==='Bearer '+token)
       return Promise.resolve(new Response('[]',{status:200,headers:{'Content-Type':'application/json'}}));
     }
     return fetchBackend(input,init);
    };
   }
  },{student,token,sessionKey,savedKey,options});
  await ctx.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url());
   if(url.origin===base)return route.continue();
   if(!url.hostname.endsWith('.supabase.co'))return route.abort();
   const cors = {
    'access-control-allow-origin':base,
    'access-control-allow-methods':'GET, POST, PATCH, DELETE, OPTIONS',
    'access-control-allow-headers':req.headers()['access-control-request-headers'] || 'authorization, apikey, content-type, prefer'
   };
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:cors});
   state.requests++;
   const respond=(json,status=200)=>route.fulfill({status,json,headers:cors});
   if(url.pathname==='/auth/v1/token'){
    if(url.searchParams.get('grant_type')==='refresh_token'){
     state.refreshes++;
     if(state.mode==='revoked')return respond({message:'revoked'},401);
     if(state.mode==='refresh503')return respond({message:'unavailable'},503);
    }else{
     assert.equal(req.postDataJSON().email,'student@example.test');
     assert.equal(req.postDataJSON().password,'synthetic-password');
     state.passwords++;
     if(state.mode==='loginOffline'||(state.mode==='loginDropOnce'&&state.passwords===1))return route.abort('failed');
     if(state.mode==='wrongPassword')return respond({message:'invalid'},400);
     if(state.mode==='loginRateLimited')return respond({message:'limited'},429);
    }
    return respond({user:{id:student,email:'student@example.test'},access_token:token,refresh_token:'synthetic-refresh-new',expires_in:3600});
   }
   if(url.pathname.endsWith('/fluenvia_report_technical_failure'))return route.fulfill({status:204,headers:cors});
   assert.equal(req.headers().authorization,'Bearer '+token,'authenticated backend read');
   if(url.pathname.endsWith('/gostudy_classroom_rooms')){
    if(state.mode==='offline')return route.abort('internetdisconnected');
    if(state.mode==='denied')return respond({message:'forbidden'},403);
    if(state.mode==='missing')return respond([]);
    return respond([{id:'10000000-0000-4000-8000-000000000002',student_id:student,teacher_id:teacher,student_label:'Test student'}]);
   }
   if(url.pathname.endsWith('/gostudy_my_destinations'))return respond([{course:options.course||'pharma-c1'}]);
   if(options.holdHistory&&url.pathname.endsWith('/gostudy_classroom_events')&&!state.assignmentReads){
    state.historyPending=true;
    await new Promise(resolve=>setTimeout(resolve,18000));
    state.historyReleased=true;
    return respond([]).catch(()=>{});
   }
   if(url.pathname.endsWith('/gostudy_current_cabinet_assignments')){
    state.assignmentReads++;
    if(options.course==='finance-b1')return respond([{student_id:student,course:'finance-b1',source:'cabinet_assignment',lesson_path:'finance-b1-business-models.html',title:'Finance fixture',homework_path:'finance-b1-business-models-margin-homework.html',homework_title:'Homework fixture',label:'50 минут'}]);
    return respond(['pharma-c1','business-ai'].map(course=>({student_id:student,course,source:'cabinet_assignment',lesson_path:course==='business-ai'?'business-ai-b2c1-03.html':lesson,title:'Auth fixture',homework_path:course==='business-ai'?homework:null,homework_title:course==='business-ai'?'Homework fixture':null,label:'50 минут'})));
   }
   if(url.pathname==='/auth/v1/user')return respond({id:student,email:'student@example.test'});
   // Do not let unrelated features write or read any live backend.
   return respond([]);
  });
  try{
   const page=await ctx.newPage();
   await run({ctx,page,state});
   assert.deepEqual(errors,[],name+': unhandled JS errors');
   assert.equal(await page.evaluate(()=>localStorage.getItem('unrelated-progress')),'preserved');
   console.log('PASS '+engine+' '+name);passed++;
  }catch(error){console.error('Scenario:',name,'Pages:',await Promise.all(ctx.pages().map(async p=>({url:p.url(),status:await p.locator('.classroom-access').textContent().catch(()=>null)}))),'JS errors:',errors);throw error;}finally{await ctx.close();}
 }
 const authorized=async page=>page.waitForFunction(()=>document.body?.classList.contains('classroom-authorized')&&document.querySelector('.classroom-access')?.hidden,{},{timeout:12000});
 const errorShown=async page=>{await page.locator('.classroom-access a').waitFor();await page.waitForFunction(()=>!document.querySelector('.classroom-access')?.textContent.includes('Открываем'),{},{timeout:12000});};
 try{
  for(const [mode,calls,message] of [
   ['loginDropOnce',2,null],
   ['loginTimeoutOnce',1,null],
   ['loginOffline',2,'после двух попыток'],
   ['wrongPassword',1,'Проверьте почту и пароль'],
   ['loginRateLimited',1,'Слишком много попыток входа']
  ]){
   await scenario('password sign-in '+mode,{timeoutFirstLogin:mode==='loginTimeoutOnce'},async({page,state})=>{
    state.mode=mode;
    await page.goto(base+'/login/');
    await page.locator('[name=email]').fill('student@example.test');
    await page.locator('[name=password]').fill('synthetic-password');
    await page.locator('#unified-login button[type=submit]').click();
    if(message){
     await page.waitForFunction(message=>document.querySelector('#unified-status')?.textContent.includes(message),message);
     assert.equal(await page.evaluate(key=>sessionStorage.getItem(key),sessionKey),null);
     assert.equal(await page.locator('[name=password]').inputValue(),'');
    } else {
     await page.waitForURL('**/cabinet/');
     await authorized(page);
    }
    assert.equal(state.passwords,calls);
   });
  }
  await scenario('Ksenia login → cabinet → lesson → reload → new tab',{noTimeout:true},async({ctx,page})=>{
   await page.goto(base+'/login.html');
   await page.locator('[name=email]').fill('student@example.test');
   await page.locator('[name=password]').fill('synthetic-password');
   await page.locator('#unified-login button[type=submit]').click();
   await page.waitForURL('**/student-pharma.html');await authorized(page);
   await page.waitForFunction(()=>document.body.dataset.assignmentSource==='cabinet_assignment');
   assert.equal(await page.locator('#assignment').getAttribute('aria-disabled'),'true','Ksenia currently has no homework assigned');
   const cleanLesson=base+'/cabinet/lesson/';
   const renderedLesson=async p=>{
    await p.locator('#lessonPages .page.active').waitFor({timeout:15000});
    await authorized(p);
    await p.waitForURL(cleanLesson,{timeout:8000});
    assert.equal(p.url(),cleanLesson,'authorized assigned lesson uses the permanent address');
   };
   await page.locator('a[href="'+lesson+'"]').first().click();
   await renderedLesson(page);
   await page.reload();await renderedLesson(page);
   const other=await ctx.newPage();await other.goto(cleanLesson);await renderedLesson(other);await other.close();

  });
  await scenario('shared cabinet → assigned homework → reload → new tab',{seed:'saved'},async({ctx,page})=>{
   await page.goto(base+'/student-business-ai.html');await authorized(page);
   await page.waitForFunction(()=>document.body.dataset.assignmentSource==='cabinet_assignment');
   await Promise.all([page.waitForURL('**/'+homework),page.locator('#assignment').click()]);await authorized(page);
   assert.ok(page.url().endsWith('/'+homework));
   await page.reload();await authorized(page);
   const other=await ctx.newPage();await other.goto(page.url());await authorized(other);await other.close();
  });
  for(const options of [{seed:'saved',blockTab:true},{seed:'saved',blockTab:true,expired:true},{seed:'tab'}]){
   await scenario('stored session '+JSON.stringify(options),options,async({page,state})=>{
    await page.goto(base+'/student-pharma.html');await authorized(page);
    await page.goto(base+'/'+lesson);await authorized(page);
    if(options.expired)assert.equal(state.refreshes,1);
   });
  }
  for(const mode of ['offline','missing','denied']){
   await scenario(mode+' keeps identity, denies room, retries same URL',{seed:'saved'},async({page,state})=>{
    state.mode=mode;await page.goto(base+'/'+lesson);await errorShown(page);
    assert.equal(await page.locator('.classroom-access a').textContent(),'Повторить загрузку');
    assert.equal(await page.evaluate(()=>document.body.classList.contains('classroom-authorized')),false);
    assert.equal(await page.evaluate(()=>GoStudyFinanceAuth.userId()),student);
    state.mode='ok';await page.locator('.classroom-access a').click();await authorized(page);
   });
  }
  await scenario('anonymous direct lesson stays gated and offers login',{},async({page,state})=>{
   await page.goto(base+'/'+lesson);await errorShown(page);
   assert.equal(await page.locator('.classroom-access a').getAttribute('href'),'login.html');
   assert.equal(await page.evaluate(()=>document.body.classList.contains('classroom-authorized')),false);
   assert.equal(state.requests,0);
  });
  for(const mode of ['revoked','refresh503']){
   await scenario(mode+' refresh respects authentication state',{seed:'saved',expired:true,blockTab:true},async({page,state})=>{
    state.mode=mode;await page.goto(base+'/'+lesson);await errorShown(page);
    assert.equal(await page.evaluate(()=>document.body.classList.contains('classroom-authorized')),false);
    if(mode==='revoked'){
     assert.equal(await page.locator('.classroom-access a').getAttribute('href'),'login.html');
     assert.equal(await page.evaluate(key=>localStorage.getItem(key),savedKey),null);
    }else{
     assert.equal(await page.locator('.classroom-access a').textContent(),'Повторить загрузку');
     state.mode='ok';await page.locator('.classroom-access a').click();await authorized(page);
    }
   });
  }
  await scenario('canonical Finance cabinet opens before optional classroom history',{seed:'saved',course:'finance-b1',holdHistory:true},async({page,state})=>{
   await page.goto(base+'/cabinet/');
   await page.waitForFunction(()=>document.body?.dataset.assignmentSource==='cabinet_assignment'&&!document.body.hasAttribute('data-fluenvia-cabinet-wait')&&document.body.classList.contains('classroom-authorized'),{},{timeout:14000});
   assert.ok(state.assignmentReads>=1,'verified assignment fetched');
   assert.equal(state.historyReleased,false,'optional history did not gate the cabinet');
   assert.equal(state.passwords,0);
  });
  await scenario('canonical Finance lesson resolves before optional classroom history',{seed:'saved',course:'finance-b1',holdHistory:true},async({page,state})=>{
   await page.goto(base+'/cabinet/lesson/');
   await page.waitForFunction(()=>document.querySelector('meta[name="fluenvia-document-source"]')?.content==='/finance-b1-business-models.html',{},{timeout:14000});
   assert.ok(state.assignmentReads>=1,'verified assignment fetched');
   assert.equal(state.historyReleased,false,'optional history did not gate the lesson');
   assert.equal(state.passwords,0);
  });
  console.log('PASS '+passed+' auth recovery scenarios in '+engine+' (synthetic backend; not live RLS E2E)');
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
