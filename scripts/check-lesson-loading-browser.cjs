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
  async function scenario(routePath,{hold='',deny=false,mobile=false,width,height,authorized=true,reducedMotion='no-preference',never=false}={},run){
    const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:width||1280,height:height||800},hasTouch:mobile||width===820,reducedMotion});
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
      const tabs=page.getByRole('tablist',{name:'Панель урока'});
      const chat=tabs.getByRole('tab',{name:'Chat'});
      const dictionary=tabs.getByRole('tab',{name:'Words'});
      const sections=tabs.getByRole('tab',{name:'Sections'});
      assert.equal(await tabs.getByRole('tab').count(),3);
      assert.equal(await sections.getAttribute('aria-selected'),'false');
      assert.equal(await page.locator('.fluenvia-class-slot').isVisible(),false,'All tools start collapsed');
      await chat.click();
      assert.equal(await chat.getAttribute('aria-selected'),'true');
      await chat.click();
      assert.equal(await page.locator('.fluenvia-class-slot').isVisible(),false,'Second Chat click closes panel');
      await chat.click();
      assert.equal(await page.locator('#classroomChatPanel h2').count(),0);
      assert.deepEqual(await chat.evaluate(el=>[getComputedStyle(el).backgroundColor,getComputedStyle(el,'::after').height]),['rgba(0, 0, 0, 0)','2px'],'Active tab has an underline without a filled background');
      const message=page.getByRole('textbox',{name:'Сообщение'});
      assert.equal(await message.evaluate(el=>el===document.activeElement),false,'Opening chat must not auto-focus its field');
      await message.click();
      assert.equal(await message.evaluate(el=>getComputedStyle(el).outlineStyle),'none');
      await dictionary.click();
      const panel=page.getByRole('tabpanel',{name:'Words'});
      await panel.waitFor({state:'visible'});
      assert.equal(await panel.locator('h2').count(),0);
      assert.equal(await page.locator('#wordCountSidebar').isVisible(),false);
      const word=page.locator('#dictionarySource');
      assert.equal(await word.evaluate(el=>el===document.activeElement),false,'Opening dictionary must not auto-focus the word field');
      for(const field of [word,page.locator('#dictionaryTranslation')]){
        const appearance=()=>field.evaluate(el=>{
          const s=getComputedStyle(el);return [s.outlineStyle,s.borderColor,s.boxShadow];
        });
        const base=await appearance();
        await field.click();
        assert.deepEqual(await appearance(),base,'No dictionary focus border or inset ring on click');
      }
      await page.keyboard.press('Escape');
      await panel.waitFor({state:'hidden'});
      assert.equal(await sections.getAttribute('aria-selected'),'false');
      await sections.press('ArrowRight');
      assert.equal(await chat.getAttribute('aria-selected'),'true');
      assert.ok(await chat.evaluate(el=>el===document.activeElement && el.matches(':focus-visible')));
      await chat.press('End');
      await panel.waitFor();
      await dictionary.click();
      assert.equal(await panel.isVisible(),false,'Second Dictionary click closes panel');
      await sections.click();
      assert.equal(await page.locator('#lessonSections button:visible').count(),7);
      await page.getByRole('button',{name:'Свернуть панель'}).click();
      assert.equal(await page.locator('.fluenvia-class-slot').isVisible(),false,'Close button collapses the active panel');
    });
    for(const width of [1280,820]) await scenario('business-ai-finance-b2-02.html',{width},async page=>{
      const divider=page.getByRole('separator',{name:'Ширина видео и заданий'});
      await divider.waitFor({state:'visible'});
      const geometry=()=>page.evaluate(()=>{
        const box=name=>document.querySelector(name).getBoundingClientRect();
        const left=box('#lessonVideo'), right=box('.lesson'), video=box('#lessonVideo .video-preview');
        return {left:left.width,right:right.width,leftEnd:left.right,rightStart:right.left,video:video.width,frameHeight:video.height};
      });
      const before=await geometry();
      const grip=await divider.boundingBox();
      if(width===1280){
        await page.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2);
        await page.mouse.down();
        await page.mouse.move(grip.x+grip.width/2+150,grip.y+grip.height/2,{steps:8});
        await page.mouse.up();
      }else{
        // Chromium surface: real touch rather than a synthetic dispatched PointerEvent.
        const cdp=await page.context().newCDPSession(page).catch(()=>null);
        if(cdp){
          const xy={x:Math.round(grip.x+grip.width/2),y:Math.round(grip.y+grip.height/2)};
          await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[xy]});
          await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:xy.x+100,y:xy.y}]});
          await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        }else await divider.press('End');
      }
      const wider=await geometry();
      assert.ok(wider.left>before.left+60 && wider.video>before.video+60);
      assert.ok(wider.frameHeight>before.frameHeight);
      await divider.press('End');
      assert.equal(await divider.getAttribute('aria-valuenow'),'50');
      const max=await geometry();
      assert.ok(max.right>=350 && max.leftEnd<max.rightStart,'task and video have reserved, independent space at max');
      await divider.press('Home');
      assert.equal(await divider.getAttribute('aria-valuenow'),'30');
      await divider.press('ArrowRight');
      assert.equal(await divider.getAttribute('aria-valuenow'),'32');
    });
    await scenario('business-ai-finance-b2-02.html',{mobile:true},async page=>{
      await page.locator('#lessonVideo').waitFor({state:'visible'});
      assert.equal(await page.locator('#lessonDivider').isVisible(),false);
      const bounds=await page.evaluate(()=>{
        const side=document.querySelector('#lessonVideo').getBoundingClientRect();
        const task=document.querySelector('.lesson').getBoundingClientRect();
        return {sideBottom:side.bottom,taskTop:task.top,scrollWidth:document.documentElement.scrollWidth,width:innerWidth};
      });
      assert.ok(bounds.sideBottom<=bounds.taskTop && bounds.scrollWidth<=bounds.width);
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
