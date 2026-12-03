/* Real pages in Chromium/WebKit; all network and account data are synthetic. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const playwright=require('playwright');
const root=process.cwd(),student='e4f31916-6d4c-49c8-9b80-0e2a233fc6c6',teacher='acf2f6a1-f38b-45ef-836d-6cc9a9a5a832';
const privatePayload={title:'Private fixture',hero:'Private fixture',cabinet:'student-business-ai-finance.html',key:'loading-private',wordsKey:'loading-vocab',steps:[{id:'warm-up',title:'Warm-up',html:'<p>Private lesson fixture</p>'}]};
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
  try{res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}
  catch{res.writeHead(404).end();}
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  const engine=process.env.GOSTUDY_BROWSER||'chromium';
  const browser=await playwright[engine].launch({headless:true,...(engine==='chromium'&&process.env.GOSTUDY_CHROME?{executablePath:process.env.GOSTUDY_CHROME}:{} )});
  async function scenario(routePath,{hold='',deny=false,mobile=false,authorized=true,reducedMotion='no-preference',never=false}={},run){
    const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:800},reducedMotion});
    if(authorized) await ctx.addInitScript(({student})=>{
      const token={user:{id:student,email:'student@example.test'},access_token:'synthetic',refresh_token:'synthetic',expires_at:Date.now()+3600000};
      localStorage.setItem('gostudy-student-session-v1',JSON.stringify(token));
      sessionStorage.setItem('gostudy-cloud-session-v1',JSON.stringify(token));
    },{student});
    let release;
    const waiting=new Promise(resolve=>release=resolve);
    await ctx.route('**/*',async route=>{
      const req=route.request(),url=new URL(req.url());
      if(url.origin===base)return route.continue();
      if(!url.hostname.endsWith('.supabase.co'))return route.abort();
      const headers={
        'access-control-allow-origin':base,
        'access-control-allow-methods':'GET, POST, PATCH, DELETE, OPTIONS',
        'access-control-allow-headers':req.headers()['access-control-request-headers']||'authorization, apikey, content-type, prefer',
      };
      if(req.method()==='OPTIONS') return route.fulfill({status:204,headers});
      if(url.pathname===hold) await waiting;
      const send=(json,status=200)=>route.fulfill({status,json,headers}).catch(()=>{});
      if(url.pathname==='/auth/v1/user') return send({id:student,email:'student@example.test'});
      if(/gostudy_(classroom_rooms|finance_room)$/.test(url.pathname)) return send(deny?[]:[{id:'10000000-0000-4000-8000-000000000002',student_id:student,teacher_id:teacher,student_label:'Test Student'}]);
      if(url.pathname.endsWith('/gostudy_private_lessons')) return send(deny?[]:[{student_id:student,teacher_id:teacher,lesson_payload:privatePayload}]);
      return send([]);
    });
    const page=await ctx.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    try {
      if(never) await page.clock.install();
      await page.goto(base+'/'+routePath,{waitUntil:'domcontentloaded'});
      await run(page,release);
      assert.deepEqual(errors,[],routePath+' has no uncaught JS errors');
      console.log('PASS '+engine+' '+routePath);
    }finally{
      release();
      await ctx.close();
    }
  }
  const spinner=page=>page.locator('.lesson-loading-screen');
  async function checkSpinner(page,{fontSize='40px',reduced=false}={}){
    await spinner(page).waitFor({state:'visible'});
    assert.equal(await spinner(page).count(),1,'only one branded loader');
    const style=await spinner(page).evaluate(n=>{
      const t=n.querySelector('.lesson-loading-title');
      return [t.textContent,getComputedStyle(n).backgroundColor,getComputedStyle(n).color,
         getComputedStyle(t).fontSize,getComputedStyle(t).fontFamily,getComputedStyle(n.querySelector('.lesson-loading-track'),'::before').animationName];
    });
    assert.deepEqual(style.slice(0,4),['Getting ready…','rgb(248, 247, 249)','rgb(12, 19, 35)',fontSize]);
    assert.ok(style[4].startsWith('Manrope'));
    assert.equal(style[5],reduced?'none':'lesson-loading-sweep');
  }
  const settled=async page=>{
    await spinner(page).waitFor({state:'hidden'});
    assert.equal(await page.locator('body.lesson-loading-active').count(),0);
  };
  try{
    await scenario('business-ai-finance-b2-02.html',{hold:'/rest/v1/gostudy_finance_room'},async(page,release)=>{
      await checkSpinner(page);
      release();
      await settled(page);
      const chat=page.locator('#openClassroomChat');
      const dictionary=page.locator('#openLessonDictionary');
      await chat.click();
      assert.equal(await chat.getAttribute('aria-expanded'),'true');
      assert.equal(await page.locator('#classroomChatPanel h2').count(),0);
      await page.getByRole('button',{name:'Закрыть чат',exact:true}).click();
      assert.ok(await chat.evaluate(n=>n===document.activeElement));
      await dictionary.click();
      const panel=page.getByRole('dialog',{name:'Словарь урока'});
      await panel.waitFor({state:'visible'});
      assert.equal(await panel.locator('h2').count(),0);
      assert.equal(await dictionary.locator('#wordCountSidebar').count(),1);
      await page.getByRole('button',{name:'Закрыть словарь',exact:true}).click();
      await panel.waitFor({state:'hidden'});
    });
    await scenario('pharma-ai-evidence-c1-20261118.html',{hold:'/rest/v1/gostudy_classroom_rooms',mobile:true,reducedMotion:'reduce'},async(page,release)=>{
      await checkSpinner(page,{fontSize:'32px',reduced:true});
      release();
      await settled(page);
      await page.locator('#lessonPages').waitFor({state:'visible'});
    });
    await scenario('pharma-ai-evidence-c1-20261118.html',{hold:'/rest/v1/gostudy_classroom_rooms',deny:true},async(page,release)=>{
      await checkSpinner(page);
      release();
      await settled(page);
      await page.getByText('Для этого аккаунта нет доступа к комнате.',{exact:false}).first().waitFor({state:'visible'});
      await page.getByRole('link',{name:'Повторить загрузку'}).waitFor({state:'visible'});
      assert.equal(await page.locator('#lessonPages').isVisible(),false,'denied exercises remain hidden');
    });
    await scenario('pharma-ai-evidence-c1-20261118.html',{hold:'/rest/v1/gostudy_classroom_rooms',never:true},async page=>{
      await checkSpinner(page);
      await page.clock.fastForward(12500);
      await settled(page);
      await page.getByRole('link',{name:/Попробовать снова|Повторить загрузку/}).waitFor({state:'visible'});
    });
    await scenario('business-ai-finance-b2-03.html',{hold:'/rest/v1/gostudy_private_lessons'},async(page,release)=>{
      await checkSpinner(page);
      assert.equal(await page.locator('#lessonPages').count(),0,'private content not rendered before payload');
      release();
      await settled(page);
      await page.getByText('Private lesson fixture',{exact:true}).first().waitFor({state:'visible'});
    });
    await scenario('business-ai-finance-b2-03.html',{authorized:false},async page=>{
      await page.locator('#gostudyAccessForm').waitFor({state:'visible'});
      assert.equal(await spinner(page).count(),0);
      assert.equal(await page.locator('#lessonPages').count(),0);
    });
    await scenario('business-ai-finance-b2-02-homework.html',{},async page=>{
      assert.equal(await spinner(page).count(),0);
    });
  }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
