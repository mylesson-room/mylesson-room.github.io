/* New Michael assignment/private lesson contract. Synthetic network; no production credentials or writes. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const playwright=require('playwright');
const STUDENT='e4f31916-6d4c-49c8-9b80-0e2a233fc6c6',TEACHER='acf2f6a1-f38b-45ef-836d-6cc9a9a5a832',OUTSIDER='3bc8903b-29c0-474d-9d09-c89f896510bc';
const OLD='business-ai-finance-b2-02.html',NEXT='business-ai-finance-b2-03.html',LIGHT='business-ai-finance-b2-02-new.html';
const fixture={title:'Payment review fixture',hero:'Payment review fixture',cabinet:'student-business-ai-finance.html',key:'finance3-fixture',wordsKey:'gostudy-business-ai-shared-v1',course:null,answerNamespace:'finance3:',lessonWords:[{en:'verification',ru:'проверка'}],steps:[
 {id:'review',title:'Review evidence',minutes:25,html:'<svg role="img" aria-label="Payment evidence" viewBox="0 0 300 80"><rect width="300" height="80" fill="#234"/></svg><label>Recommendation<textarea data-exercise-field="f3-note"></textarea></label><button type="button" data-lesson-word="0">Save verification</button>'},
 {id:'check',title:'Check the facts',minutes:25,type:'choice',items:[['Does an alert prove fraud?',['Yes','No'],1]]}
]};
const homeFixture={...fixture,key:'finance3hw-fixture',answerNamespace:'finance3hw:'};
let selected=OLD,seq=0,events=[];
async function fixtureApi(req,res,url) {
  // An actual same-origin HTTP response avoids Playwright/WebKit dispatch
  // races when an authenticated page is replaced during polling.
  let raw='';
  if(req.method==='POST'||req.method==='PATCH'){for await(const chunk of req) raw+=chunk;}
   url.pathname=url.pathname.slice('/__synthetic_api'.length);
   const actor=(req.headers.authorization||'').replace('Bearer ','');
   const json=(body,status=200)=>res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'}).end(JSON.stringify(body));
   if(url.pathname.endsWith('/functions/v1/gostudy-jaas-token')){
    assert.equal(actor,STUDENT);
    return json({appId:'vpaas-magic-cookie-synthetic',room:'gostudy-finance-'+STUDENT.replaceAll('-',''),jwt:'synthetic-video-jwt'});
   }
   if(url.pathname==='/auth/v1/user')return json(actor?{id:actor,email:'fixture@example.test'}:{},actor?200:401);
   if(url.pathname.endsWith('/gostudy_finance_room'))return json([TEACHER,STUDENT].includes(actor)?[{student_id:STUDENT,teacher_id:TEACHER}]:[]);
   if(url.pathname.endsWith('/rpc/gostudy_my_destinations'))return json(actor===STUDENT?[{course:'business-ai-finance'}]:actor===TEACHER?[{course:'teacher'}]:[]);
   if(url.pathname.endsWith('/rpc/gostudy_assignment_overrides')){
    assert.equal(req.method,'GET');assert.equal(url.searchParams.get('p_student_id'),STUDENT);
    return json([TEACHER,STUDENT].includes(actor)?[{student_id:STUDENT,course:'business-ai-finance',lesson_path:selected,source:'finance_selection'}]:[]);
   }
   if(url.pathname.endsWith('/rpc/gostudy_set_current_lesson')){
    if(actor!==TEACHER)return json([],403);
    assert.equal(req.method,'POST');
    const body=JSON.parse(raw);assert.equal(body.p_student_id,STUDENT);assert.equal(body.p_course,'business-ai-finance');
    assert.ok([OLD,NEXT,LIGHT].includes(body.p_lesson_path));selected=body.p_lesson_path;
    return json([{student_id:STUDENT,lesson_path:selected}]);
   }
   if(url.pathname.endsWith('/gostudy_finance_lesson_selection')){
    if(![TEACHER,STUDENT].includes(actor))return json([]);
    if(req.method==='PATCH'){
     if(actor!==TEACHER)return json([],403);
     const body=JSON.parse(raw);assert.ok([OLD,NEXT,LIGHT].includes(body.lesson_path));selected=body.lesson_path;
    }
    return json([{student_id:STUDENT,teacher_id:TEACHER,lesson_path:selected}]);
   }
   if(url.pathname.endsWith('/gostudy_private_lessons')){
    if(![TEACHER,STUDENT].includes(actor))return json([]);
    return json([{student_id:STUDENT,teacher_id:TEACHER,lesson_payload:url.searchParams.get('slug')?.includes('homework')?homeFixture:fixture}]);
   }
   if(url.pathname.endsWith('/gostudy_finance_events')){
    if(req.method==='POST'){const body=JSON.parse(raw);events.push({...body,actor,seq:++seq,created_at:new Date().toISOString()});return json(null,201);}
    const cursor=Number((url.searchParams.get('seq')||'gt.0').slice(3));return json(events.filter(e=>e.seq>cursor).slice(0,500));
   }
   if(url.pathname.endsWith('/gostudy_teacher_student_emails'))return json([{id:STUDENT,email:'student@example.test'}]);
   if(url.pathname.includes('/rpc/'))return json([]);
   return json([]);
}
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://local');
 if(url.pathname.startsWith('/__synthetic_jaas/') && url.pathname.endsWith('/external_api.js')) {
  res.writeHead(200,{'content-type':'application/javascript','cache-control':'no-store'});
  return res.end(`window.JitsiMeetExternalAPI=class{constructor(_host,opts){this.iframe=document.createElement('iframe');opts.parentNode.append(this.iframe);window.syntheticRoom=opts.roomName}addEventListener(){}executeCommand(){}dispose(){this.iframe.remove()}};`);
 }
 if(url.pathname.startsWith('/__synthetic_api/')) {
  fixtureApi(req,res,url).catch(error=>{console.error(error);process.exitCode=1;res.writeHead(500).end();});
  return;
 }
 let rel=decodeURIComponent(url.pathname).replace(/^\//,'')||'index.html';
 if(rel.endsWith('/')) rel+='index.html';
 const file=path.resolve(rel);
 if(!file.startsWith(process.cwd()+path.sep)){res.writeHead(403).end();return;}
 try {
  const textual=file.endsWith('.js') || file.endsWith('.html');
  let data=fs.readFileSync(file);
  // Serve only the synthetic API on loopback. WebKit may cancel cross-origin
  // polling on document replacement and report a CORS failure after teardown.
  // Other WebKit suites verify real cross-origin auth behavior separately.
  if(textual) data=data.toString().replaceAll('https://kawfqlohguwvmmplvrny.supabase.co',
    'http://127.0.0.1:'+server.address().port+'/__synthetic_api').replaceAll('https://8x8.vc/',
    'http://127.0.0.1:'+server.address().port+'/__synthetic_jaas/');
  res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.svg')?'image/svg+xml':'text/html');
  res.end(data);
 }catch{res.writeHead(404).end();}
});
const waitFor=async(fn,label,timeout=15000)=>{const end=Date.now()+timeout;while(Date.now()<end){if(await fn())return;await new Promise(r=>setTimeout(r,100));}throw Error('Timed out: '+label);};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const engine=process.env.GOSTUDY_BROWSER||'chromium';
 const browser=await playwright[engine].launch({headless:true,...(engine==='chromium'?{executablePath:process.env.GOSTUDY_CHROME||undefined,args:['--no-sandbox']}:{})});
 const errors=[];
 async function context(user,mobile=false){
  const ctx=await browser.newContext(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:1000}});
  await ctx.addInitScript(({user,TEACHER})=>{
   if(user){const session={access_token:user,refresh_token:'synthetic',expires_at:Date.now()+3600000,user:{id:user,email:user===TEACHER?'teacher@example.test':'student@example.test'}};
    localStorage.setItem(user===TEACHER?'gostudy-teacher-session-v1':'gostudy-student-session-v1',JSON.stringify(session));
    sessionStorage.setItem('gostudy-cloud-session-v1',JSON.stringify(session));
    if(user===TEACHER){const other={...session,access_token:'e4f31916-6d4c-49c8-9b80-0e2a233fc6c6',user:{id:'e4f31916-6d4c-49c8-9b80-0e2a233fc6c6'}};localStorage.setItem('gostudy-student-session-v1',JSON.stringify(other));sessionStorage.setItem('gostudy-cloud-session-v1',JSON.stringify(other));}}
   // This case tests navigation, not the event stream or vocabulary server.
   // Resolve the empty initial room replay and read-only practice progress
   // in the fixture document so replacing an intermediate cabinet does not
   // cancel those synthetic fetches in WebKit. Auth, membership, assignment,
   // lesson payload, video token and any writes still use real loopback HTTP.
   const nativeFetch=window.fetch.bind(window);
   window.fetch=(input,init)=>{
    const url=new URL(input instanceof Request?input.url:input,location.href);
    const method=(init?.method||(input instanceof Request?input.method:'GET')).toUpperCase();
    if(url.origin===location.origin && method==='GET' &&
     ['/__synthetic_api/rest/v1/gostudy_finance_events','/__synthetic_api/rest/v1/gostudy_finance_word_progress'].includes(url.pathname)){
     return Promise.resolve(new Response('[]',{headers:{'content-type':'application/json'}}));
    }
    return nativeFetch(input,init);
   };
   localStorage.setItem('qa-preserve','keep existing data');
  },{user,TEACHER});
  // Block externally hosted resources only. Loopback documents and API
  // replies must go straight to the fixture without browser interception.
  await ctx.route('https://**/*', route=>route.abort());
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(`${page.url()}: ${e.message}`));
  return {ctx,page};
 }

 try {
  const clean='/cabinet/lesson/';
  // The clean entry may replace two documents before history is updated.
  // Assert the eventual URL, not a load event on an intermediate document.
  const atClean=page=>waitFor(()=>new URL(page.url()).pathname===clean,'permanent lesson URL');
  const assertLesson=async (page,key=null)=>{
    // The initial redirect document already has the clean URL, but is not a lesson.
    await page.locator('#lessonPages .page.active').waitFor({state:'visible'});
    await atClean(page);
    assert.equal(new URL(page.url()).pathname,clean);
    assert.equal(await page.locator('.jaas-frame').count(),0,'No video autoconnect');
    const state=await page.evaluate(()=>({key:GoStudyLesson.key,base:document.baseURI}));
    if(key) assert.equal(state.key,key);
    assert.equal(new URL(state.base).pathname,'/');
    return state.key;
  };
  const desktop=await context(STUDENT);
  await desktop.page.goto(base+'/student-business-ai-finance.html');
  // Avoid tearing down authorized fixture reads while WebKit is still loading the cabinet.
  await desktop.page.waitForFunction(()=>window.FinanceLive?.connected());
  await desktop.page.waitForLoadState('networkidle');
  await desktop.page.locator('.lesson-card-link').click();
  const first=await assertLesson(desktop.page);
  assert.equal(await desktop.page.locator('.jaas-person-student').count(),1);
  assert.equal(await desktop.page.locator('.jaas-person-student').isVisible(),false,'no mini-tile before joining');
  await desktop.page.getByRole('button',{name:'Connect',exact:true}).click();
  await desktop.page.waitForFunction(()=>window.syntheticRoom?.startsWith('vpaas-magic-cookie-synthetic/gostudy-finance-'));
  assert.equal(new URL(desktop.page.url()).pathname,clean);
  await desktop.page.reload({waitUntil:'commit'});
  await assertLesson(desktop.page,first);
  selected=NEXT;
  await desktop.page.reload({waitUntil:'commit'});
  await assertLesson(desktop.page,'finance3-fixture');
  assert.notEqual(first,'finance3-fixture','Reload resolves the newly assigned lesson');
  const mobile=await context(STUDENT,true);
  await mobile.page.goto(base+clean,{waitUntil:'commit'});
  await assertLesson(mobile.page,'finance3-fixture');
  await mobile.page.locator('#next').click();
  await mobile.page.locator('#page-1').waitFor();
  assert.equal(new URL(mobile.page.url()).pathname,clean);
  const legacy=await context(STUDENT);
  await legacy.page.goto(base+'/'+OLD);
  await legacy.page.locator('#lessonPages .page.active').waitFor();
  assert.equal(new URL(legacy.page.url()).pathname,'/'+OLD,'Old links remain canonical without an entry intent');
  const loggedOut=await context(null);
  await loggedOut.page.goto(base+clean,{waitUntil:'commit'});
  await loggedOut.page.waitForURL(url=>url.pathname==='/login.html');
  await loggedOut.page.locator('#unified-login').waitFor();
  assert.equal(await loggedOut.page.locator('#lessonPages').count(),0);
  const teacher=await context(TEACHER);
  await teacher.page.goto(base+'/'+OLD+'?classStudent='+STUDENT);
  await teacher.page.locator('#lessonPages .page.active').waitFor();
  await teacher.page.getByRole('button',{name:'Connect',exact:true}).waitFor();
  assert.equal(await teacher.page.locator('.jaas-person-student').isVisible(),false,'teacher preview also hides the mini-tile');
  assert.equal(new URL(teacher.page.url()).searchParams.get('classStudent'),STUDENT);
  assert.deepEqual(errors,[]);
  console.log('Clean lesson pilot: authenticated cabinet click, fresh direct link, mobile navigation, reload/current reassignment, legacy links, sign-in wall and teacher role PASS.');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
