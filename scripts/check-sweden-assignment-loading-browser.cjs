/* Real cabinet in Chromium, with synthetic sessions and intercepted endpoints. */
'use strict';
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..'), fallback=process.env.SWEDEN_FIX_FIXTURE || root;
const student='11111111-1111-4111-8111-111111111111';
const mime={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',webp:'image/webp'};
const server=createServer(async(req,res)=>{
 const file=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname).slice(1).replace(/\/$/,'/index.html');
 if(file.includes('..'))return res.writeHead(403).end();
 try{
  const data=await readFile(path.join(root,file)).catch(()=>readFile(path.join(fallback,file)));
  res.writeHead(200,{'Content-Type':mime[path.extname(file).slice(1)]||'application/octet-stream'}).end(data);
 }catch{res.writeHead(404).end();}
});
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
const rpc='/rest/v1/rpc/gostudy_assignment_overrides';
async function open(browser,base,mobile=false,speech=null){
 const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile});
 await ctx.addInitScript(({id,speech})=>{
  const session=JSON.stringify({user:{id,email:'preview@example.invalid'},access_token:'synthetic-only',refresh_token:'preview',expires_at:Date.now()+3600000});
  sessionStorage.setItem('gostudy-cloud-session-v1',session);
  localStorage.setItem('gostudy-student-session-v1',session);
  if (speech!==null) {
   window.__speechStarts=0;
   window.SpeechRecognition=undefined;
   window.webkitSpeechRecognition=class {start(){throw new Error('Remote recognition must not be used')}};
   if (speech) window.SpeechRecognition=class {
    static async available(options) {
     if (!options.processLocally || options.langs[0]!=='en-US') throw new Error('Local English recognition required');
     return 'available';
    }
    get processLocally(){return this.local;}
    set processLocally(value){this.local=value;}
    start(){
     if (this.processLocally!==true) throw new Error('Speech is not local');
     window.__speechStarts++;
     window.__recognition=this;
    }
    stop(){}
    abort(){}
   };
  }
 },{id:student,speech});
 const pending=[],errors=[],paths=[];
 let releaseAdapter;
 const adapterDelay=new Promise(r=>releaseAdapter=r);
 await ctx.route('**/assets/gostudy-sweden-assignment-student.js*',async r=>{ await adapterDelay; await r.continue(); });
 await ctx.route('https://**/*',async route=>{
  const url=new URL(route.request().url());
  if(!url.hostname.endsWith('.supabase.co'))return route.abort();
  if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:cors});
  paths.push(url.pathname);
  if(url.pathname===rpc){
   assert.equal(url.searchParams.get('p_student_id'),student);
   const {status=200,body=[]}=await new Promise(resolve=>pending.push(resolve));
   return route.fulfill({status,headers:cors,json:body});
  }
  let answer=[];
  if(url.pathname==='/auth/v1/user')answer={id:student};
  if(url.pathname.endsWith('/gostudy_sweden_words'))answer=[{en:'sofa',ru:'диван'}];
  if(url.pathname.endsWith('gostudy_my_destinations'))answer=[{course:'sweden-a2'}];
  return route.fulfill({status:200,headers:cors,json:answer});
 });
 const page=await ctx.newPage();
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+(speech===null?'/student-sweden.html':'/cabinet/'),{waitUntil:'commit'});
 // The stylesheet/scripts are real files; only external services are mocked.
 const lesson=page.locator('a.lesson-card-link');
 const homework=page.locator('a.homework-link');
 const status=page.locator('.sweden-assignment-status');
 async function answer(data){
  await Promise.race([new Promise((resolve,reject)=>{
   const start=Date.now();
   (function tick(){if(pending.length)return resolve();if(Date.now()-start>3500)return reject(Error('No assignment query'));setTimeout(tick,20);})();
  })]);
  pending.shift()(data);
 }
 async function waitHref(value){
  await page.waitForFunction(href=>document.querySelector('a.lesson-card-link')?.getAttribute('href')===href,value,{timeout:5000});
 }
 return {ctx,page,lesson,homework,status,answer,waitHref,errors,paths,releaseAdapter};
}
const selection03={body:[{student_id:student,course:'sweden-a2',lesson_path:'sweden-a2-03.html',source:'sweden_selection'}]};
const selected02='sweden-a2-02-michael.html';
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.GOSTUDY_CHROME,args:['--no-sandbox']});
 try{
  for(const mobile of [false,true]){
   const f=await open(browser,base,mobile);
   try{
    const {page,lesson,homework,status,errors}=f;
    const enter=lesson.locator('.michael-enter');
    await enter.waitFor({state:'attached'});
    assert.equal(await lesson.getAttribute('href'),null,'no live lesson link even while adapter script is still downloading');
    assert.equal(await homework.getAttribute('href'),null,'no early stale homework');
    f.releaseAdapter();
    await status.waitFor({state:'attached'});
    const hit=await enter.boundingBox();
    if(hit){
     if(mobile)await page.touchscreen.tap(hit.x+hit.width/2,hit.y+hit.height/2);
     else await page.mouse.click(hit.x+hit.width/2,hit.y+hit.height/2);
    }
    await lesson.evaluate(a=>a.focus());
    await page.keyboard.press('Enter');
    assert.ok(page.url().endsWith('/student-sweden.html'));
    assert.equal(await lesson.getAttribute('href'),null);
    assert.equal(await lesson.getAttribute('aria-disabled'),'true');
    assert.equal(await homework.getAttribute('href'),null);
    assert.ok(!f.paths.some(p=>p.endsWith('gostudy_classroom_rooms')),'do not request wrong default room');
    await f.answer({status:503,body:{message:'Synthetic outage'}});
    const retry=status.getByRole('button',{name:'Повторить проверку'});
    const recovery=page.locator('#fluenviaCabinetReadiness');
    await recovery.getByRole('link',{name:'Повторить загрузку'}).waitFor();
    assert.match(await recovery.innerText(),/Не удалось загрузить назначение/);
    assert.equal(await lesson.getAttribute('href'),null);
    await recovery.getByRole('link',{name:'Повторить загрузку'}).click();
    await f.answer(selection03);
    await f.waitHref('sweden-a2-03.html');
    assert.equal(await lesson.getAttribute('aria-disabled'),null);
    assert.equal(await homework.getAttribute('href'),'sweden-a2-03-homework.html');
    assert.equal(await page.locator('details.sweden-legacy-details a').count(),1);
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
    await f.answer({status:503,body:{message:'Synthetic background outage'}});
    await retry.waitFor({state:'visible'});
    assert.match(await status.innerText(),/последний подтверждённый урок/);
    assert.equal(await lesson.getAttribute('href'),'sweden-a2-03.html');
    if(mobile)await enter.tap();
    else{await lesson.focus();await page.keyboard.press('Enter');}
    await page.waitForURL('**/sweden-a2-03.html',{timeout:5000});
    assert.ok(!f.paths.some(p=>p.includes('/functions/v1/gostudy-jaas')),'no automatic video connection on navigation');
    assert.deepEqual(errors,[]);
    console.log('PASS',mobile?'390px touch':'desktop keyboard','initial/failed/retry 03/background preserved, actual CTA');
   } finally {await f.ctx.close();}
  }
  const fallbackCase=await open(browser,base);
  try{
   fallbackCase.releaseAdapter();
   await fallbackCase.answer({body:[]});
   await fallbackCase.waitHref(selected02);
   assert.equal(await fallbackCase.homework.getAttribute('href'),'sweden-a2-02-michael-homework.html');
   assert.equal(await fallbackCase.lesson.getAttribute('aria-disabled'),null);
   assert.deepEqual(fallbackCase.errors,[]);
   console.log('PASS authenticated no override keeps the existing 02 default');
  } finally {await fallbackCase.ctx.close();}
  for(const localSpeech of [true,false]){
   const f=await open(browser,base,!localSpeech,localSpeech);
   try {
    f.releaseAdapter();
    await f.answer(selection03);
    await f.waitHref('/cabinet/lesson/');
    const check=async()=>{
     const {page}=f;
     await page.locator('#practiceCard').click();
     await page.locator('#practiceFromWords').click();
     await page.locator('#fluenvia-vocab-choice').getByRole('button',{name:'Да',exact:true}).click();
     const practice=page.locator('#practiceDialog');
     await practice.getByRole('button',{name:'Сказать слово',exact:true}).click();
     assert.equal(await practice.locator('#practiceQuestion').innerText(),'диван');
     assert.equal(await page.evaluate(()=>window.__speechStarts),0,'No microphone before the explicit click');
     const mic=practice.locator('#practiceSpeechStart');
     const status=practice.locator('#practiceSpeechStatus');
     if(localSpeech){
      await status.getByText('Аудио остаётся на устройстве.',{exact:true}).waitFor();
      await mic.click();
      assert.equal(await page.evaluate(()=>window.__speechStarts),1);
      await page.evaluate(()=>{
       const r=window.__recognition;
       r.onresult({resultIndex:0,results:[Object.assign([{transcript:'sofa'}],{isFinal:true})]});
       r.onend();
      });
     }else{
      await status.getByText(/Можно ответить текстом/).waitFor();
      assert.equal(await mic.isDisabled(),true);
      await practice.getByRole('button',{name:'Ответить текстом'}).click();
      await practice.locator('#practiceInput').fill('sofa');
      await practice.getByRole('button',{name:'Проверить',exact:true}).click();
      assert.equal(await page.evaluate(()=>window.__speechStarts),0,'Never fallback to remote audio');
     }
     assert.match(await practice.locator('#practiceAnswer').innerText(),/Верно.*sofa/);
    };
    await check();await f.page.reload({waitUntil:'commit'});await f.answer(selection03);await f.waitHref('/cabinet/lesson/');
    await check();
    assert.deepEqual(f.errors,[]);
    console.log('PASS canonical Olga cabinet, reload, '+(localSpeech?'opt-in local recognition':'mobile typed fallback; no remote recognition'));
   }finally{await f.ctx.close();}
  }
 }finally{await browser.close();server.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
