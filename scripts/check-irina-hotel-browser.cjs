/* Synthetic member sessions and persistent in-memory classroom transport only.
   GOSTUDY_HOTEL_PAYLOAD optionally checks the private draft locally; never commit it. */
'use strict';
const {openChat, openSections, closeDictionary} = require('./lesson-ui-test-helpers.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const student='10000000-0000-4000-8000-000000000003',teacher='10000000-0000-4000-8000-000000000001',other='10000000-0000-4000-8000-000000000009',room='10000000-0000-4000-8000-000000000002';
const slug='irina-hotel-a2-06',routePath=slug+'.html';
const payload=process.env.GOSTUDY_HOTEL_PAYLOAD?JSON.parse(fs.readFileSync(process.env.GOSTUDY_HOTEL_PAYLOAD,'utf8')):{
 title:'Hotel synthetic fixture',cabinet:'student-country-house.html',key:'gostudy-irina-hotel-a2-06-v1',wordsKey:'gostudy-vocabulary-country-house-v1',answerNamespace:'gostudy-irina-hotel-a2-06-v1:',course:'country-house',preserve:'cloud',cover:'assets/irina-hotel-stay-cover.svg',lessonWords:[{en:'synthetic word',ru:'тестовое слово'}],
 steps:Array.from({length:7},(_,i)=>({id:'fixture-'+i,title:'Fixture '+i,instruction:'Synthetic test',...(i===1?{type:'gap',vocabularyActions:true,items:[['Choose ___.',['one','two','three'],1]]}:i===2||i===3||i===4?{type:'choice',items:[['Choose an option',['one','two','three'],1]]}:i>=5?{type:'write'}:{})}))};
const root=process.cwd(),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+new URL(req.url,'http://local').pathname);if(!file.startsWith(root+path.sep))return res.writeHead(403).end();try{res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}});
const events=[];let videoTokens=0;
const jitsi=`window.JitsiMeetExternalAPI=class{constructor(d,o){window.__videoStarts=(window.__videoStarts||0)+1;this.e={};this.frame=document.createElement('iframe');this.frame.src='about:blank';o.parentNode.append(this.frame);setTimeout(()=>this.e.videoConferenceJoined?.(),20)}addEventListener(n,h){this.e[n]=h}executeCommand(){}dispose(){this.frame.remove()}}`;
async function context(browser,base,id,mobile=false){
 const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile});
 if(id)await ctx.addInitScript(({id})=>{sessionStorage.setItem('gostudy-cloud-session-v1',JSON.stringify({user:{id},access_token:id,expires_at:Date.now()+3600000}));localStorage.setItem('unrelated-preserved','untouched');},{id});
 await ctx.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());if(u.origin===base||u.protocol==='data:')return r.continue();
  if(u.hostname==='8x8.vc')return u.pathname.endsWith('external_api.js')?r.fulfill({contentType:'text/javascript',body:jitsi}):r.abort();
  if(!u.hostname.endsWith('.supabase.co'))return r.abort();
  const respond=(data,status=200)=>r.fulfill({status,json:data});const uid=req.headers().authorization?.replace('Bearer ','');
  if(u.pathname==='/auth/v1/user'){
   if([student,teacher].includes(uid))await new Promise(resolve=>setTimeout(resolve,650));
   return uid?respond({id:uid}):respond({},401);
  }
  if(u.pathname.endsWith('/gostudy_classroom_rooms'))return respond([student,teacher].includes(uid)?[{id:room,student_id:student,teacher_id:teacher,student_label:'Fixture learner',course:'country-house',lesson_path:'country-house-a2-04.html'}]:[]);
  if(u.pathname.endsWith('/gostudy_private_lessons'))return respond([student,teacher].includes(uid)?[{student_id:student,teacher_id:teacher,lesson_payload:payload}]:[]);
  if(u.pathname.endsWith('/gostudy_classroom_events'))return respond(events.filter(e=>e.seq>Number(u.searchParams.get('seq')?.slice(3)||0)));
  if(u.pathname.endsWith('/gostudy_classroom_send')){const b=req.postDataJSON();assert.equal(b.p_room,room);assert.ok([student,teacher].includes(uid));events.push({seq:events.length+1,actor:uid,kind:b.p_kind,payload:b.p_payload});return respond(true);}
  if(u.pathname.endsWith('/gostudy-jaas-classroom-token')){const b=req.postDataJSON();assert.equal(b.course,'country-house');assert.equal(b.lessonPath,'country-house-a2-04.html');assert.equal(b.studentId,uid===teacher?student:null);videoTokens++;return respond({appId:'vpaas-magic-cookie-fixture',room:'gostudy-classroom-country-house-'+student.replaceAll('-',''),jwt:'synthetic-video'});}
  if(u.origin==='https://kawfqlohguwvmmplvrny.supabase.co'&&u.pathname==='/functions/v1/fluenvia-ai-chat'&&req.method()==='GET'&&uid===student)
   return respond({error:'forbidden'},403);
  throw Error('Unexpected external request: '+u.pathname);
 });return ctx;
}
const nav=async(p,n)=>{await openSections(p);await p.locator('#lessonSections button').nth(n).click();await p.locator('#page-'+n+'.active').waitFor();};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.GOSTUDY_CHROME||undefined,headless:true});
 try{
  for(const id of [null,other]){const c=await context(browser,base,id);const p=await c.newPage();await p.goto(base+'/'+routePath);await p.locator('#gostudyAccessGate').waitFor({state:'visible'});assert.equal(await p.locator('#lesson-data').count(),0);assert.equal(await p.locator('#lessonPages').count(),0);await c.close();}
  for(const mobile of [false,true]){
   const sc=await context(browser,base,student,mobile),tc=await context(browser,base,teacher,mobile);const sp=await sc.newPage(),tp=await tc.newPage(),errors=[];
   for(const p of [sp,tp])p.on('pageerror',e=>errors.push(e.message));
   await Promise.all([sp.goto(base+'/'+routePath),tp.goto(base+'/'+routePath+'?classStudent='+student)]);
   for(const page of [sp,tp]){
    await page.locator('#gostudyLessonLoad').getByText('Getting ready…',{exact:true}).waitFor();
    assert.equal(await page.locator('#gostudyAccessGate').isVisible(),false,'Existing users must not see a login flash');
    assert.equal(await page.locator('#lessonPages').isVisible(),false,'Content stays gated until ready');
   }
   for(const p of [sp,tp]){await p.locator('#lessonPages .page.active').waitFor();await p.waitForFunction(()=>window.FinanceLive?.connected());assert.equal(await p.locator('#lessonPages .page').count(),7);assert.equal(await p.locator('#selectionTranslate').count(),1);assert.equal(await p.locator('.jaas-connect').count(),1);}
   for(const p of [sp,tp])assert.equal(await p.locator('.fluenvia-ai-lesson-entry:visible').count(),0,'No tutor launcher without API entitlement');
   assert.match(await tp.locator('.lesson-home-link').getAttribute('href'),/gostudy-teacher/);
   for(const page of [sp,tp]){
    assert.equal(await page.locator('.classroom-access').isVisible(),false,'No legacy opening/retry strip on successful entry');
    assert.equal(await page.locator('#gostudyLessonLoad').count(),0);
   }
   for(const p of [sp,tp]){
    assert.equal(await p.locator('.fluenvia-class-slot').isVisible(),false,'No tool open until the learner or teacher chooses it');
    assert.equal(await p.locator('.jaas-connect').getAttribute('aria-label'),'Connect');
    assert.equal(await p.locator('.jaas-frame').count(),0,'No automatic video join');
   }
   await nav(sp,1);await nav(tp,1);
   const first=payload.steps[1],field=first.id+':0',correct=first.items[0][2],wrong=(correct+1)%first.items[0][1].length;
   for(const option of [wrong,correct]){await sp.locator('[data-exercise-field="'+field+'"] summary').click();await sp.locator('[data-exercise-field="'+field+'"] [data-choice="'+option+'"]').click();}
   await tp.waitForFunction(({field,correct})=>document.querySelector('[data-exercise-field="'+field+'"] [data-choice="'+correct+'"]').getAttribute('aria-pressed')==='true',{field,correct});
   assert.match(await sp.locator('#page-1 [data-grade]').first().textContent(),/Correct/);
   await sp.locator('[data-lesson-word="0"]').click();await sp.locator('#openLessonDictionary').click();await sp.locator('#myWords').getByText(payload.lessonWords[0].en,{exact:true}).waitFor();await closeDictionary(sp);
   for(let page=1;page<=4;page++){
    await nav(sp,page);
    for(let slot=0;slot<payload.steps[page].items.length;slot++){
     const key=payload.steps[page].id+':'+slot,answer=payload.steps[page].items[slot][2];
     const control=sp.locator('[data-exercise-field="'+key+'"]');
     if(payload.steps[page].type==='gap'||payload.steps[page].type==='match'){await control.locator('summary').click();await control.locator('[data-choice="'+answer+'"]').click();}
     else await sp.locator('input[data-exercise-field="'+key+'"][value="'+answer+'"]').check();
    }
    assert.ok((await sp.locator('#page-'+page+' [data-grade]').allTextContents()).every(x=>x==='✓ Correct'));
   }
   await nav(sp,5);await nav(tp,5);const note='Synthetic saved note '+mobile;
   await sp.locator('#page-5 textarea').fill(note);await tp.waitForFunction(note=>document.querySelector('#page-5 textarea').value===note,note);
   await sp.reload();await sp.locator('#lessonPages .page.active').waitFor();await nav(sp,5);await sp.waitForFunction(note=>document.querySelector('#page-5 textarea').value===note,note);
   await sp.locator('.jaas-connect').click();await sp.locator('.jaas-frame iframe').waitFor({state:'attached'});await sp.evaluate(()=>window.__savedFrame=document.querySelector('.jaas-frame iframe'));await nav(sp,6);assert.equal(await sp.evaluate(()=>window.__savedFrame===document.querySelector('.jaas-frame iframe')),true);assert.equal(await sp.evaluate(()=>window.__videoStarts),1);await sp.locator('.jaas-leave').click();
   if(process.env.GOSTUDY_HOTEL_PAYLOAD){await nav(sp,4);const audio=sp.locator('audio');await audio.evaluate(a=>a.play());await sp.waitForFunction(()=>document.querySelector('audio').currentTime>0);assert.ok(await audio.evaluate(a=>a.duration)>40);await nav(sp,6);assert.equal(await audio.evaluate(a=>a.paused),true);}
   for(const p of [sp,tp]){assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow');assert.equal(await p.evaluate(()=>localStorage.getItem('unrelated-preserved')),'untouched');}
   const artifacts=path.join(require('node:os').tmpdir(),'fluenvia-irina-hotel');
   fs.mkdirSync(artifacts,{recursive:true});await sp.screenshot({path:path.join(artifacts,(mobile?'mobile':'desktop')+'.png'),fullPage:true});
   assert.deepEqual(errors,[]);await sc.close();await tc.close();console.log('PASS '+(mobile?'mobile':'desktop')+': student/teacher, grading, dictionary, answer sync, reload, persistent video, layout');
  }
  assert.equal(videoTokens,2);assert.ok(events.filter(e=>e.kind==='answer').every(e=>e.payload.key.startsWith(payload.answerNamespace)),'isolated answer namespace');
  console.log('PASS anonymous and unrelated account denied; original room and homework untouched');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
