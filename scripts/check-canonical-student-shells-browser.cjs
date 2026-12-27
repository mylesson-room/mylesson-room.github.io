/* Verify every opted-in cabinet consumes authenticated assignment metadata.
 * Synthetic network only; never use real login credentials or write live data.
 */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const playwright=require('playwright');
const browserName=process.env.GOSTUDY_BROWSER||'chromium';
const root=process.cwd();
const mapping={
 'art-b1':'art-b1','sweden':'sweden-a2','travel-a2':'travel-a2','english-placement':'english-placement','ielts-reading':'ielts-reading',
 'business-ai':'business-ai','country-house':'country-house','finance-b1':'finance-b1','first-sales':'first-sales',
 'general-english-b1':'general-english-b1','general-english-b1-stories':'general-english-b1-stories','pharma':'pharma-c1',
 'sports-b2':'sports-b2','tiktok-a2':'tiktok-a2','engineering-c1':'engineering-c1','feed-b2':'feed-b2','general-english-b2':'general-english-b2'
};
const targets={'general-english-b1':'regina-travel-b1-02.html','art-b1':'art-b1-06.html','sweden-a2':'sweden-a2-03.html','travel-a2':'travel-a2-the-photo-in-the-book.html','english-placement':'my-trip-to-vietnam-a2.html','ielts-reading':'ielts-reading-04.html'};
const teacher='10000000-0000-4000-8000-000000000001';
const room='10000000-0000-4000-8000-000000000002';
const syntheticStudent='10000000-0000-4000-8000-000000000003';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const file=path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
  try{res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}
  catch{res.writeHead(404).end();}
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await playwright[browserName].launch(browserName==='chromium'?{executablePath:process.env.GOSTUDY_CHROME||undefined,headless:true,args:['--no-sandbox']}:{headless:true});
 try{
  for(const [file,course] of Object.entries(mapping).filter(([file])=>!process.argv[2]||file===process.argv[2])){
   const html=fs.readFileSync('student-'+file+'.html','utf8');
   const settings=JSON.parse(html.match(/<script[^>]*id="cabinet-settings"[^>]*>([\s\S]*?)<\/script>/)[1]);
   assert.ok(html.includes('data-fluenvia-clean-cabinet'));
   const student=html.match(/data-vocabulary-owner="([^"]+)"/)?.[1]||html.match(/"studentId":"([^"]+)"/)?.[1]||syntheticStudent;
   const ctx=await browser.newContext({viewport:{width:390,height:844}});
   let reads=0,authorized=false;
   let denied=false, releaseLesson;
   const initialRow={student_id:student,course,source:'cabinet_assignment',lesson_path:targets[course]||settings.lesson,title:'Central fixture: '+settings.title,
     homework_path:settings.homework||null,homework_title:settings.homework?(settings.homeworkTitle||settings.title):null,
     label:settings.schedule||'Открыть урок',aria_label:settings.lessonLabel||'Открыть урок '+settings.course,duration:settings.duration?String(settings.duration):null};
   await ctx.addInitScript(({student})=>{
    const session={user:{id:student,email:'student@example.test'},access_token:'synthetic-assignment-session',refresh_token:'synthetic',expires_at:Date.now()+3600000};
    localStorage.setItem('gostudy-student-session-v1',JSON.stringify(session));
    sessionStorage.setItem('gostudy-cloud-session-v1',JSON.stringify(session));
    localStorage.setItem('central-assignment-preserved','unchanged');
   },{student});
   await ctx.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.origin===base){
     if(releaseLesson && url.pathname==='/'+initialRow.lesson_path) await releaseLesson.promise;
     return route.continue();
    }
    if(!url.hostname.endsWith('.supabase.co'))return route.abort();
    const respond=(data,status=200)=>route.fulfill({status,json:data});
    assert.equal(req.headers().authorization,'Bearer synthetic-assignment-session');
    if(url.pathname==='/functions/v1/fluenvia-ai-chat'){
     if(req.method()==='GET')return respond({enabled:true});
     assert.equal(req.method(),'POST');
     assert.deepEqual(req.postDataJSON().messages,[{role:'user',content:'Hello, let’s practise.'}]);
     return respond({reply:'Glad to practise with you.'});
    }
    if(url.pathname==='/auth/v1/user'){authorized=true;return respond({id:student,email:'student@example.test'});}
    if(url.pathname.endsWith('/gostudy_my_destinations')){authorized=true;return respond([{course}]);}
    if(url.pathname.endsWith('/gostudy_classroom_rooms')){
     authorized=true;return respond([{id:room,teacher_id:teacher,student_id:student,student_label:settings.student,course}]);
    }
    if(url.pathname.endsWith('/rpc/gostudy_assignment_overrides')) {
     reads++;
     return respond(course==='english-placement'?[]:[initialRow]);
    }
    if(url.pathname.endsWith('/rpc/gostudy_current_cabinet_assignments')){
     assert.ok(authorized,course+': assignment read before access check');
     assert.equal(req.method(),'GET');assert.equal(url.searchParams.get('p_student_id'),student);
     reads++;
     if(denied)return respond([],403);
     if(course==='travel-a2') return respond([{student_id:student,course,lesson_path:'travel-a2-change-of-plan.html',source:'travel_plan_room'},initialRow]);
     return respond([initialRow]);
    }
    if(course==='ielts-reading' && url.pathname.endsWith('/gostudy_private_lessons'))return respond([{lesson_payload:{
      title:'Synthetic IELTS QA',mission:'Compare evidence.',reading:'<p>Bright lamps guide birds after midnight.</p>',
      summary:'The change happened after (9).',questions:[['1','features','Which paragraph?','A','Paragraph A.'],['5','claims','All lamps removed.','NO','They changed.'],['9','completion','Things change after ___.','midnight','After midnight.']],words:[['glare','блики']]
    }}]);
    if(url.pathname.endsWith('/gostudy_private_lessons'))return respond([{
     student_id:student,teacher_id:teacher,lesson_payload:{title:'Synthetic Engineering lesson',cabinet:'student-engineering-c1.html',course,
     key:'synthetic-engineering-lesson',wordsKey:'synthetic-engineering-words',answerNamespace:'fixture:',steps:[
      {id:'fixture-start',title:'Start',type:'note',instruction:'Synthetic exercise'},
      {id:'fixture-writing',title:'Writing',type:'write',instruction:'Synthetic writing task'}
     ]}
    }]);
    return respond([]);
   });
   const page=await ctx.newPage();
   const navigations=[];
   page.on('framenavigated',frame=>{if(frame===page.mainFrame())navigations.push(new URL(frame.url()).pathname);});
   const mounted=phase=>page.waitForFunction(([phase,source])=>{
     const route=window.FluenviaStudentRoutes;
     return route?.phase===phase && (!source || route.source===source);
   },[phase,phase==='cabinet'?'/student-'+file+'.html':null]);
   try{
    await page.goto(base+'/cabinet/',{waitUntil:'commit'});
    await mounted('cabinet');
    await page.locator('.lesson-card-link[href="/cabinet/lesson/"]').waitFor({timeout:19000});
    assert.equal(await page.evaluate(()=>window.FluenviaAssignmentView.read().lesson),initialRow.lesson_path,course);
    assert.equal(await page.locator('body > iframe').count(),0);
    assert.equal(new URL(page.url()).pathname,'/cabinet/');
    assert.ok(reads>0);
    const href = await page.evaluate(()=>document.querySelector('.homework-link')?.getAttribute('href') || null);
    if(href) assert.equal(href,'/cabinet/homework/',course);
    console.log('PASS cabinet',course,navigations);
    assert.ok(navigations.every(p=>p==='/cabinet/'));
    if(process.env.CABINETS_ONLY)continue;
    await page.locator('.lesson-card-link').press('Enter');
    await mounted('lesson');
    await page.locator('#lessonPages .page.active').waitFor({timeout:12000});
    assert.equal(new URL(page.url()).pathname,'/cabinet/lesson/');
    assert.ok(navigations.every(p=>['/cabinet/','/cabinet/lesson/'].includes(p)),navigations.join(','));
    assert.equal(await page.locator('body > iframe').count(),0);
    if (course==='art-b1') {
      let resolve;
      releaseLesson={promise:new Promise(done=>{resolve=done;})};
      try{
        await page.reload({waitUntil:'commit'});
        const gate=page.locator('#fluenviaStudentAssignmentGate');
        await gate.getByText('Getting ready…',{exact:true}).waitFor();
        assert.deepEqual(await gate.evaluate(el=>{
          const track=el.querySelector('.lesson-loading-track'), brand=el.querySelector('.lesson-loading-brand');
          const bar=getComputedStyle(track,'::before');
          return [getComputedStyle(track).width,brand, getComputedStyle(el.querySelector('.lesson-loading-title')).fontFamily,bar.backgroundColor,bar.animationName,el.querySelector('a')];
        }),['90px',null,'Arial, sans-serif','rgb(37, 72, 189)','fluenvia-entry-sweep',null]);

        await page.locator('.lesson-card-link').waitFor({state:'attached'});
        assert.equal(await gate.locator(':is(.cards,.vocabulary-home)').count(),0,
          'the loading screen must never adopt the hidden cabinet cards');
        assert.equal(await page.evaluate(()=>getComputedStyle(document.body).opacity),'0');
        assert.equal(await page.locator('body').getAttribute('inert'),'');
        assert.deepEqual(await gate.evaluate(el=>{
          const r=el.getBoundingClientRect();
          return [r.x,r.y,r.width,r.height,innerWidth,innerHeight];
        }).then(([x,y,w,h,vw,vh])=>[x,y,w===vw,h===vh]),[0,0,true,true]);
      }finally{resolve();releaseLesson=null;}
    } else await page.reload({waitUntil:'commit'});
    await mounted('lesson');
    await page.locator('#lessonPages .page.active').waitFor({timeout:12000});
    assert.equal(new URL(page.url()).pathname,'/cabinet/lesson/');
    assert.equal(await page.locator('#fluenviaStudentAssignmentGate').count(),0);
    assert.equal(await page.locator('body').getAttribute('inert'),null);
    if(initialRow.homework_path && process.env.CHECK_HOMEWORK){
      await page.goto(base+'/cabinet/homework/',{waitUntil:'commit'});
      await mounted('homework');
      assert.equal(new URL(page.url()).pathname,'/cabinet/homework/');
    }
    console.log('PASS canonical lesson',course,navigations);
    if(course==='business-ai'){
      denied=true;
      await page.goto(base+'/cabinet/lesson/',{waitUntil:'commit'});
      await page.locator('#fluenviaStudentAssignmentGate').getByText('Не удалось загрузить назначение.').waitFor();
      assert.equal(await page.locator('#lessonPages').count(),0,'No fallback to a stale assignment');
      assert.equal(new URL(page.url()).pathname,'/cabinet/lesson/');
      denied=false;
      await page.getByRole('link',{name:'Повторить загрузку'}).click();
      await mounted('lesson');
      await page.locator('#lessonPages .page.active').waitFor();
    }
   }catch(e){console.log('FAILED',course,page.url(),await page.locator('body').innerText().then(s=>s.slice(0,520)).catch(()=>''));throw e;}finally{await ctx.close();}
  }

  const signedOut=await browser.newContext();
  try{
    const course='business-ai', student=syntheticStudent;
    await signedOut.route('**/*',async route=>{
      const req=route.request(),url=new URL(req.url()),routePath=url.pathname;
      if(url.origin===base)return route.continue();
      if(!url.hostname.endsWith('.supabase.co'))return route.abort();
      const respond=(json,status=200)=>route.fulfill({status,json});
      if(routePath==='/auth/v1/token') {
        assert.equal(url.searchParams.get('grant_type'),'password');
        return respond({user:{id:student,email:'learner@example.test'},access_token:'test-session',refresh_token:'synth-refresh',expires_in:3600});
      }
      assert.equal(req.headers().authorization,'Bearer test-session');
      if(routePath.endsWith('/gostudy_my_destinations'))return respond([{course},{course:'engineering-c1'}]);
      if(routePath.endsWith('/gostudy_classroom_rooms'))return respond([{id:room,teacher_id:teacher,student_id:student,course}]);
      if(routePath.endsWith('/gostudy_current_cabinet_assignments'))return respond([{student_id:student,course,source:'cabinet_assignment',lesson_path:'business-ai-b2c1-03.html',title:'Synthetic assignment for resume',homework_path:null,homework_title:null}]);
      return respond([]);
    });
    const page=await signedOut.newPage(), navigations=[];
    page.on('framenavigated',frame=>{if(frame===page.mainFrame())navigations.push(new URL(frame.url()).pathname);});
    await page.goto(base+'/cabinet/lesson/',{waitUntil:'commit'});
    const login=page.locator('#unified-login');
    await login.waitFor();
    assert.equal(new URL(page.url()).pathname,'/login/');
    assert.equal(await page.locator('#lessonPages').count(),0);
    await login.locator('[name=email]').fill('learner@example.test');
    await login.locator('[name=password]').fill('fixture password');
    await login.locator('button').click();
    await page.locator('#unified-destinations button').filter({hasText:'Business AI'}).click();
    await page.locator('#lessonPages .page.active').waitFor();
    assert.equal(new URL(page.url()).pathname,'/cabinet/lesson/');
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('fluenvia-student-clean-resume-v1')),null);
    assert.deepEqual(navigations,['/cabinet/lesson/','/login/','/cabinet/lesson/']);
    await page.goto(base+'/cabinet/homework/',{waitUntil:'commit'});
    await page.getByText('Домашнее задание пока не назначено.',{exact:true}).waitFor();
    assert.equal(new URL(page.url()).pathname,'/cabinet/homework/');
    console.log('PASS guest canonical login, authorized multi-course selection, once-only resume, and no homework');
  }finally{await signedOut.close();}

  for (const legacy of [false,true]) {
    const withoutCourse=await browser.newContext({viewport:legacy?{width:1366,height:900}:{width:360,height:800}});
    try {
      let enrolled=false, pendingPrivateReads=0;
      const displayName=legacy?'<b>Лариса</b>':'Лариса';
      await withoutCourse.route('**/*',route=>{
        const req=route.request(),url=new URL(req.url());
        if(url.origin===base)return route.continue();
        if(!url.hostname.endsWith('.supabase.co'))return route.abort();
        const user={id:syntheticStudent,email:'unassigned@example.test',app_metadata:{gostudy_without_course:true},user_metadata:{display_name:displayName}};
        if(url.pathname==='/auth/v1/token') return route.fulfill({json:{
          user, access_token:'no-course-fixture',refresh_token:'fixture-refresh',expires_in:3600
        }});
        assert.equal(req.headers().authorization,'Bearer no-course-fixture');
        if(url.pathname.endsWith('/gostudy_my_destinations'))return route.fulfill({json:enrolled?[{course:'travel-a2'}]:[]});
        if(!enrolled) pendingPrivateReads++;
        if(url.pathname==='/auth/v1/user')return route.fulfill({json:user});
        if(url.pathname.endsWith('/gostudy_classroom_rooms'))return route.fulfill({json:[{id:room,student_id:syntheticStudent,teacher_id:teacher,course:'travel-a2',lesson_path:'travel-a2-change-of-plan.html'}]});
        if(url.pathname.endsWith('/gostudy_current_cabinet_assignments'))return route.fulfill({json:[{student_id:syntheticStudent,course:'travel-a2',source:'cabinet_assignment',lesson_path:'travel-a2-change-of-plan.html',title:'Assigned fixture',homework_path:null,homework_title:null}]});
        return route.fulfill({json:[]});
      });
      const page=await withoutCourse.newPage(),paths=[];
      page.on('framenavigated',frame=>{if(frame===page.mainFrame())paths.push(new URL(frame.url()).pathname);});
      const initial=legacy?'/login.html':'/login/';
      await page.goto(base+initial+'?next=https://untrusted.example.test/',{waitUntil:'commit'});
      const form=page.locator('#unified-login'), cabinet=page.locator('#unassigned-cabinet');
      async function signIn() {
        await form.locator('[name=email]').fill('unassigned@example.test');
        await form.locator('[name=password]').fill('synthetic-password');
        await form.locator('button').click();
        await cabinet.waitFor({state:'visible'});
      }
      await form.waitFor({state:'visible'});
      assert.equal(await cabinet.isVisible(),false);
      await signIn();
      assert.deepEqual(paths,[initial,'/cabinet/'],'untrusted return query never controls navigation');
      assert.equal(await cabinet.locator('h1').textContent(),`Привет, ${displayName}!`);
      assert.equal(await cabinet.locator('h1 b').count(),0,'display name renders as text, not markup');
      assert.equal(await cabinet.locator('h2').count(),2);
      assert.equal(await cabinet.locator('a').count(),0,'no lesson or homework links before enrollment');
      assert.equal(await form.isVisible(),false);
      assert.equal(await page.locator('.login-visual').isVisible(),false);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      await page.reload({waitUntil:'commit'});
      await cabinet.waitFor({state:'visible'});
      assert.equal(pendingPrivateReads,0,'only course discovery before enrollment');
      if (legacy) {
        await cabinet.getByRole('button',{name:'Выйти'}).click();
        await form.waitFor({state:'visible'});
        assert.equal(await cabinet.isVisible(),false);
        assert.equal(new URL(page.url()).pathname,'/login/');
      } else {
        enrolled=true;
        await page.reload({waitUntil:'commit'});
        await page.waitForFunction(()=>window.FluenviaStudentRoutes?.source==='/student-travel-a2.html');
        assert.equal(new URL(page.url()).pathname,'/cabinet/');
        assert.equal(await cabinet.count(),0,'assigned course opens the ordinary cabinet');
      }
      console.log('PASS unassigned student cabinet: '+(legacy?'legacy login and sign out':'mobile canonical login and enrollment'));
    }finally{await withoutCourse.close();}
  }
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
