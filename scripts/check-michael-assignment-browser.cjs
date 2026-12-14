/* New Michael assignment/private lesson contract. Synthetic network; no production credentials or writes. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const STUDENT='e4f31916-6d4c-49c8-9b80-0e2a233fc6c6',TEACHER='acf2f6a1-f38b-45ef-836d-6cc9a9a5a832',OUTSIDER='3bc8903b-29c0-474d-9d09-c89f896510bc';
const OLD='business-ai-finance-b2-02.html',NEXT='business-ai-finance-b2-03.html',LIGHT='business-ai-finance-b2-02-new.html',REFUND='business-ai-finance-b2-04.html';
const fixture={title:'Payment review fixture',hero:'Payment review fixture',cabinet:'student-business-ai-finance.html',key:'finance3-fixture',wordsKey:'gostudy-business-ai-shared-v1',course:null,answerNamespace:'finance3:',lessonWords:[{en:'verification',ru:'проверка'}],steps:[
 {id:'review',title:'Review evidence',minutes:25,html:'<svg role="img" aria-label="Payment evidence" viewBox="0 0 300 80"><rect width="300" height="80" fill="#234"/></svg><label>Recommendation<textarea data-exercise-field="f3-note"></textarea></label><button type="button" data-lesson-word="0">Save verification</button>'},
 {id:'check',title:'Check the facts',minutes:25,type:'choice',items:[['Does an alert prove fraud?',['Yes','No'],1]]}
]};
const homeFixture={...fixture,key:'finance3hw-fixture',answerNamespace:'finance3hw:'};
const refundFixture=process.env.FLUENVIA_REFUND_FIXTURE
 ? JSON.parse(fs.readFileSync(process.env.FLUENVIA_REFUND_FIXTURE,'utf8'))
 : {...fixture,title:'The €60 Refund',hero:'The €60 Refund',key:'gostudy-finance-refund-b2-v1',answerNamespace:'finance4:',
  steps:Array.from({length:7},(_,i)=>({id:'fixture-refund-'+i,title:'Stage '+(i+1),type:'write',minutes:i===0?8:7}))};

let selected=OLD,seq=0,events=[],holdRefund;
const server=http.createServer((req,res)=>{
 let rel=decodeURIComponent(new URL(req.url,'http://local').pathname).replace(/^\//,'')||'index.html';
 if(rel.endsWith('/'))rel+='index.html';
 const file=path.resolve(rel);
 if(!file.startsWith(process.cwd()+path.sep)){res.writeHead(403).end();return;}
 try{const data=fs.readFileSync(file);res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.svg')?'image/svg+xml':file.endsWith('.webp')?'image/webp':'text/html');res.end(data);}catch{res.writeHead(404).end();}
});
const waitFor=async(fn,label,timeout=15000)=>{const end=Date.now()+timeout;while(Date.now()<end){if(await fn())return;await new Promise(r=>setTimeout(r,100));}throw Error('Timed out: '+label);};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.GOSTUDY_CHROME||undefined,headless:true,args:['--no-sandbox']});
 const errors=[];
 async function context(user,mobile=false){
  const ctx=await browser.newContext(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:1000}});
  await ctx.addInitScript(({user,TEACHER})=>{
   if(user){const session={access_token:user,refresh_token:'synthetic',expires_at:Date.now()+3600000,user:{id:user,email:user===TEACHER?'teacher@example.test':'student@example.test'}};
    localStorage.setItem(user===TEACHER?'gostudy-teacher-session-v1':'gostudy-student-session-v1',JSON.stringify(session));
    sessionStorage.setItem('gostudy-cloud-session-v1',JSON.stringify(session));
    if(user===TEACHER){const other={...session,access_token:'e4f31916-6d4c-49c8-9b80-0e2a233fc6c6',user:{id:'e4f31916-6d4c-49c8-9b80-0e2a233fc6c6'}};localStorage.setItem('gostudy-student-session-v1',JSON.stringify(other));sessionStorage.setItem('gostudy-cloud-session-v1',JSON.stringify(other));}}
   localStorage.setItem('qa-preserve','keep existing data');
  },{user,TEACHER});
  await ctx.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.origin===base){
    if(holdRefund && url.pathname==='/'+REFUND) await holdRefund;
    return route.continue();
   }
   if(!url.hostname.endsWith('.supabase.co'))return route.abort();
   const req=route.request(),actor=(req.headers().authorization||'').replace('Bearer ','');
   const json=(body,status=200)=>route.fulfill({status,json:body});
   if(url.pathname==='/auth/v1/user')return json(actor?{id:actor,email:'fixture@example.test'}:{},actor?200:401);
   if(url.pathname.endsWith('/rpc/gostudy_my_destinations'))return json(actor===STUDENT?[{course:'business-ai-finance'}]:actor===TEACHER?[{course:'teacher'}]:[]);
   if(url.pathname.endsWith('/gostudy_finance_room'))return json([TEACHER,STUDENT].includes(actor)?[{student_id:STUDENT,teacher_id:TEACHER}]:[]);
   if(url.pathname.endsWith('/rpc/gostudy_assignment_overrides')){
    assert.equal(req.method(),'GET');assert.equal(url.searchParams.get('p_student_id'),STUDENT);
    return json([TEACHER,STUDENT].includes(actor)?[{student_id:STUDENT,course:'business-ai-finance',lesson_path:selected,source:'finance_selection'}]:[]);
   }
   if(url.pathname.endsWith('/rpc/gostudy_set_current_lesson')){
    if(actor!==TEACHER)return json([],403);
    assert.equal(req.method(),'POST');
    const body=req.postDataJSON();assert.equal(body.p_student_id,STUDENT);assert.equal(body.p_course,'business-ai-finance');
    assert.ok([OLD,NEXT,LIGHT,REFUND].includes(body.p_lesson_path));selected=body.p_lesson_path;
    return json([{student_id:STUDENT,lesson_path:selected}]);
   }
   if(url.pathname.endsWith('/gostudy_finance_lesson_selection')){
    if(![TEACHER,STUDENT].includes(actor))return json([]);
    if(req.method()==='PATCH'){
     if(actor!==TEACHER)return json([],403);
     const body=req.postDataJSON();assert.ok([OLD,NEXT,LIGHT,REFUND].includes(body.lesson_path));selected=body.lesson_path;
    }
    return json([{student_id:STUDENT,teacher_id:TEACHER,lesson_path:selected}]);
   }
   if(url.pathname.endsWith('/gostudy_private_lessons')){
    if(![TEACHER,STUDENT].includes(actor))return json([]);
    const slug=url.searchParams.get('slug');
    assert.equal(url.searchParams.get('published'),'eq.true');
    return json([{student_id:STUDENT,teacher_id:TEACHER,lesson_payload:slug==='eq.finance-train-refund-b2'?refundFixture:slug?.includes('homework')?homeFixture:fixture}]);
   }
   if(url.pathname.endsWith('/gostudy_finance_events')){
    if(req.method()==='POST'){const body=req.postDataJSON();events.push({...body,actor,seq:++seq,created_at:new Date().toISOString()});return json(null,201);}
    const cursor=Number((url.searchParams.get('seq')||'gt.0').slice(3));return json(events.filter(e=>e.seq>cursor).slice(0,500));
   }
   if(url.pathname.endsWith('/gostudy_teacher_student_directory'))return json([{id:STUDENT,email:'student@example.test',without_course:false}]);
   if(url.pathname.includes('/rpc/'))return json([]);
   return json([]);
  });
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
  return {ctx,page};
 }
 try{
  const teacher=await context(TEACHER),student=await context(STUDENT);
  await student.page.goto(base+'/student-business-ai-finance.html');
  await waitFor(()=>student.page.locator('.lesson-card-link').getAttribute('href').then(v=>v===OLD),'old lesson unchanged');
  await teacher.page.goto(base+'/gostudy-teacher.html');
  const form=teacher.page.locator('#michael-lesson-assignment form');
  await form.waitFor();
  const michaelRow=teacher.page.locator('#teacher-student-list .teacher-student-row').filter({hasText:'Михаил'});
  await michaelRow.locator('.teacher-student-profile').click();
  await teacher.page.locator('#teacher-classroom #michael-lesson-assignment').waitFor();
  const courseList=teacher.page.locator('#teacher-classroom-lessons');
  assert.equal(await courseList.locator('a[href^="'+OLD+'?"]').count(),1);
  assert.equal(await courseList.locator('a[href^="'+LIGHT+'?"]').count(),1);
  assert.equal(await courseList.locator('a[href^="'+NEXT+'?"]').count(),1);
  assert.equal(selected,OLD,'Opening Michael card must not change current lesson');
  await form.locator('select').selectOption(NEXT);
  assert.equal(selected,OLD,'Selecting without clicking must not assign');
  assert.ok((await form.locator('[data-preview]').getAttribute('href')).startsWith(NEXT+'?classStudent='));
  await form.getByRole('button',{name:'Назначить Михаилу'}).click();
  await form.getByRole('status').getByText(/Назначено/).waitFor();
  await waitFor(()=>student.page.locator('.lesson-card-link').getAttribute('href').then(v=>v===NEXT),'student home auto update');
  assert.equal(await student.page.locator('.homework-link').getAttribute('href'),'business-ai-finance-b2-03-homework.html');
  await teacher.page.reload();await teacher.page.locator('#michael-next-lesson').waitFor();
  await waitFor(()=>teacher.page.locator('#michael-next-lesson').inputValue().then(v=>v===NEXT),'assignment survives reload');
  assert.equal(await student.page.evaluate(()=>localStorage.getItem('qa-preserve')),'keep existing data');

  await teacher.page.goto(base+'/'+NEXT+'?classStudent='+STUDENT);
  await student.page.goto(base+'/'+NEXT);
  await teacher.page.locator('#page-0 textarea').waitFor();await student.page.locator('#page-0 textarea').waitFor();
  await waitFor(()=>teacher.page.locator('#finance-live-status').textContent().then(t=>t.includes('Онлайн')),'teacher connected');
  await waitFor(()=>student.page.locator('#finance-live-status').textContent().then(t=>t.includes('Онлайн')),'student connected');
  await teacher.page.evaluate(()=>document.dispatchEvent(new Event('keyup')));
  assert.equal(await teacher.page.locator('.jaas-connect').count(),1,'shared video control exists');
  await student.page.locator('#page-0 textarea').fill('Verify the account before release.');
  await waitFor(()=>teacher.page.locator('#page-0 textarea').inputValue().then(v=>v==='Verify the account before release.'),'student answer visible to teacher');
  await teacher.page.locator('#page-0 textarea').fill('Check the known contact number.');
  await waitFor(()=>events.some(event => event.actor === TEACHER &&
    event.payload?.value === 'Check the known contact number.'),'teacher edit sent to the room');
  assert.equal(await student.page.locator('#page-0 textarea').inputValue(),'Verify the account before release.',
    'Remote edits must not rewrite a focused answer field');
  await student.page.locator('#page-0 textarea').blur();
  await waitFor(()=>student.page.locator('#page-0 textarea').inputValue().then(v=>v==='Check the known contact number.'),'teacher answer visible when student leaves the field');
  await student.page.reload();await student.page.locator('#page-0 textarea').waitFor();
  await waitFor(()=>student.page.locator('#page-0 textarea').inputValue().then(v=>v==='Check the known contact number.'),'answer restored after reload');
  await teacher.page.locator('#next').click();
  await waitFor(()=>teacher.page.locator('#moveStudent').isVisible(),'move student available');
  assert.ok(await student.page.locator('#page-0').isVisible(),'teacher navigation alone must not move student');
  await teacher.page.locator('#moveStudent').click();
  await waitFor(()=>student.page.locator('#page-1').isVisible(),'explicit move synchronises page');
  await student.page.locator('#page-1 input[value="1"]').check();
  await waitFor(()=>teacher.page.locator('#page-1 input[value="1"]').isChecked(),'choice synchronised');
  await teacher.page.locator('#back').click();
  await teacher.page.getByRole('button',{name:'Save verification',exact:true}).click();
  await student.page.locator('#openLessonDictionary').click();
  await waitFor(()=>student.page.locator('#myWords').textContent().then(t=>t.includes('verification')),'shared word visible');
  await student.page.locator('#lessonDictionary form[method=dialog] button').click();
  await teacher.page.locator('.lesson-chat-toggle').click();
  await student.page.locator('.lesson-chat-toggle').click();
  await teacher.page.locator('#finance-chat-form textarea').fill('Please check the supplier.');
  await teacher.page.locator('#finance-chat-form button').click();
  await waitFor(()=>student.page.locator('#finance-messages').textContent().then(t=>t.includes('Please check the supplier.')),'shared chat');
  // A legacy page event must not navigate a scoped lesson.
  events.push({id:'legacy-page',seq:++seq,actor:TEACHER,kind:'page',payload:{action:'move',page:0}});
  await new Promise(r=>setTimeout(r,1300));assert.ok(await student.page.locator('#page-1').isVisible(),'legacy navigation cannot cross lesson scope');
  const mobile=await context(STUDENT,true);
  await mobile.page.goto(base+'/'+NEXT);
  await mobile.page.locator('#lessonPages').waitFor();
  assert.ok(await mobile.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile viewport has no horizontal overflow');
  await mobile.page.goto(base+'/business-ai-finance-b2-03-homework.html');
  await mobile.page.locator('#lessonPages').waitFor();
  assert.equal(await mobile.page.locator('#lessonVideo').isVisible(),false,'homework has no video area');
  const stranger=await context(OUTSIDER);
  await stranger.page.goto(base+'/'+NEXT);
  await stranger.page.locator('#gostudyAccessGate').waitFor();
  assert.equal(await stranger.page.locator('#lessonPages').count(),0,'outsider receives no lesson UI');
  const anon=await context(null);
  await anon.page.goto(base+'/'+NEXT);await anon.page.locator('#gostudyAccessGate').waitFor();
  assert.equal(await anon.page.locator('#lessonPages').count(),0,'anonymous receives no lesson UI');
  // NEW must be a view of the canonical workbook, not a second set of data or controls.
  const lightTeacher=await context(TEACHER),lightStudent=await context(STUDENT);
  await lightTeacher.page.goto(base+'/gostudy-teacher.html');
  const lightForm=lightTeacher.page.locator('#michael-lesson-assignment form');
  await lightForm.waitFor();
  await lightForm.locator('select').selectOption(LIGHT);
  await lightForm.getByRole('button',{name:'Назначить Михаилу'}).click();
  await lightForm.getByRole('status').getByText(/Назначено/).waitFor();
  assert.equal(selected,LIGHT);
  await lightStudent.page.goto(base+'/student-business-ai-finance.html');
  await waitFor(()=>lightStudent.page.locator('.lesson-card-link').getAttribute('href').then(v=>v===LIGHT),'NEW student assignment');
  assert.equal(await lightStudent.page.locator('.homework-link').getAttribute('href'),'business-ai-finance-b2-02-homework.html');
  await lightTeacher.page.goto(base+'/'+LIGHT+'?classStudent='+STUDENT);
  await lightStudent.page.goto(base+'/'+LIGHT);
  for(const page of [lightTeacher.page,lightStudent.page]){
    await waitFor(()=>page.locator('#finance-live-status').textContent().then(t=>t.includes('Онлайн')).catch(()=>false),'NEW room connected');
    await page.locator('.pager #lessonSections button').first().waitFor();
    assert.equal(await page.locator('#lessonPages .page').count(),7);
    assert.equal(await page.locator('#lessonSections button').count(),7);
    assert.equal(await page.locator('.jaas-connect').count(),1);
    assert.equal(await page.evaluate(()=>GoStudyLesson.key),'gostudy-business-ai-finance-b2-02-v1');
    assert.equal(await page.evaluate(()=>GoStudyLesson.wordsKey),'gostudy-business-ai-shared-v1');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    await page.locator('#lessonSections button').nth(2).click();
    await page.locator('#page-2').waitFor();
  }
  await lightStudent.page.locator('#page-2 input[name="read0"][value="0"]').check();
  await waitFor(()=>lightTeacher.page.locator('#page-2 input[name="read0"][value="0"]').isChecked(),'NEW answer sync');
  await lightTeacher.page.locator('#openLessonDictionary').click();
  await lightTeacher.page.locator('#lessonDictionary').waitFor();
  await lightTeacher.page.locator('#lessonDictionary form[method=dialog] button').click();
  const lightMobile=await context(STUDENT,true);
  await lightMobile.page.goto(base+'/'+LIGHT);
  await waitFor(()=>lightMobile.page.locator('#finance-live-status').textContent().then(t=>t.includes('Онлайн')).catch(()=>false),'NEW mobile connected');
  assert.ok(await lightMobile.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'NEW mobile viewport has no horizontal overflow');
  console.log('Michael Light Edition: assigned NEW, canonical seven sections, preserved keys, desktop navigation, two-role answer sync, dictionary, video control and mobile width PASS.');

  // New paid-ticket case: both dashboards agree; old homework/progress remain.
  await teacher.page.goto(base+'/gostudy-teacher.html');
  await teacher.page.locator('#michael-lesson-assignment form').waitFor();
  await teacher.page.locator('#teacher-student-list .teacher-student-row').filter({hasText:'Михаил'}).locator('.teacher-student-profile').click();
  const refundForm=teacher.page.locator('#teacher-classroom #michael-lesson-assignment form');
  await refundForm.locator('select').selectOption(REFUND);
  await refundForm.getByRole('button',{name:'Назначить Михаилу'}).click();
  await refundForm.getByRole('status').getByText(/Назначено/).waitFor();
  assert.equal(selected,REFUND);
  await teacher.page.locator('#teacher-current-lesson h3').getByText('The €60 Refund',{exact:true}).waitFor();
  assert.equal(await refundForm.locator('[data-enter-current]').getAttribute('href'),REFUND+'?classStudent='+STUDENT);
  for(const {page} of [student,mobile]){
    await page.goto(base+'/student-business-ai-finance.html');
    await page.locator('.lesson-card-link h2').getByText('The €60 Refund',{exact:true}).waitFor();
    await page.waitForFunction(()=>document.querySelector('.lesson-card-link').dataset.coverLesson==='business-ai-finance-b2-04.html');
    const card=page.locator('.lesson-card-link');
    assert.equal(await card.getAttribute('href'),REFUND);
    assert.equal(await page.locator('.homework-link').getAttribute('href'),'business-ai-finance-b2-02-homework.html');
    const cover=await card.evaluate(async el=>{
      const url=getComputedStyle(el).backgroundImage.match(/url\(["']?([^"')]+)/g)?.at(-1)?.replace(/^url\(["']?/,'');
      if(!url)return null;
      const image=new Image();image.src=url;await image.decode();return image.naturalWidth===1280 && url.includes('fluenvia-train-refund-cover.webp');
    });
    assert.equal(cover,true);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    await card.click();
    await page.locator('#lessonPages .page.active').waitFor();
    await page.waitForURL(base+'/cabinet/lesson/');
    assert.equal(await page.locator('#lessonPages>.page').count(),7);
    let resume;
    holdRefund = new Promise(resolve=>{resume=resolve;});
    try{
      await page.reload({waitUntil:'commit'});
      const gate=page.locator('#fluenviaStudentAssignmentGate');
      await gate.getByText('Getting ready…',{exact:true}).waitFor();
      await page.locator('.michael-dashboard').waitFor({state:'attached'});
      assert.equal(await gate.locator(':is(.cards,.vocabulary-home,.michael-dashboard)').count(),0,'Michael’s intermediate cabinet must stay out of the loader');
      assert.equal(await page.evaluate(()=>document.querySelector('.michael-dashboard').closest('main').id),'main');
      assert.deepEqual(await page.evaluate(() => {
        const element=document.getElementById('fluenviaStudentAssignmentGate');
        return [element.tagName, document.body.inert, getComputedStyle(document.body).opacity, element.offsetWidth===innerWidth];
      }), ['DIV',true,'0',true]);
    }finally{resume();holdRefund=undefined;}
    await page.locator('#lessonPages>.page.active').waitFor();
    assert.equal(await page.locator('#fluenviaStudentAssignmentGate').count(),0);
  }
  await teacher.page.locator('[data-enter-current]').click();
  await teacher.page.locator('#lessonPages .page.active').waitFor();
  await waitFor(()=>teacher.page.evaluate(()=>window.FinanceLive?.teacher()===true),'new refund teacher connected');
  assert.equal(await teacher.page.locator('#lessonPages>.page').count(),7);
  assert.equal(await student.page.evaluate(()=>GoStudyLesson.key),'gostudy-finance-refund-b2-v1');
  await stranger.page.goto(base+'/'+REFUND);
  await stranger.page.locator('#gostudyAccessGate').waitFor();
  assert.equal(await stranger.page.locator('#lessonPages').count(),0,'outsider receives no refund lesson');
  console.log('Michael refund: both dashboards, existing homework, exact cover, permanent student link, seven stages, teacher role and outsider gate PASS.');
  assert.deepEqual(errors,[],'no page exceptions');
  console.log('Michael: assignment, uncommitted choice, preview, auto update, reload, two-role answers, explicit page movement, vocabulary, chat, scope isolation, mobile, homework, outsider and anonymous gates passed.');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
