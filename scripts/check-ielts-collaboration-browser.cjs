'use strict';
// Isolated browser accounts and synthetic network. Hosted DB permissions are tested separately in a rolled-back transaction.
const {openChat, openSections, closeDictionary} = require('./lesson-ui-test-helpers.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const student='6af5764c-487a-448f-a21e-8744dc5a2322',teacher='acf2f6a1-f38b-45ef-836d-6cc9a9a5a832',room='0973bfd3-5594-4237-983e-42fb6eb632e3';
const fixture={title:'Synthetic IELTS QA',mission:'Compare evidence.',reading:'<p>Bright lamps guide birds after midnight.</p>',summary:'The change happened after (9).',questions:[['1','features','Which paragraph?','A','Paragraph A.'],['5','claims','All lamps were removed.','NO','They were changed.'],['9','completion','The change happened after ___.','midnight','After midnight.']],words:[['glare','блики']]};
const server=http.createServer(async(req,res)=>{const p=path.resolve('.'+new URL(req.url,'http://local').pathname);if(!p.startsWith(process.cwd()+path.sep))return res.writeHead(403).end();try{const data=await fs.readFile(p);res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':p.endsWith('.svg')?'image/svg+xml':'text/html');res.end(data);}catch{res.writeHead(404).end();}});
const wait=async(fn,label)=>{for(let n=0;n<150;n++){if(await fn())return;await new Promise(r=>setTimeout(r,100));}throw Error('Timed out: '+label);};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.GOSTUDY_CHROME||undefined,headless:true,args:['--no-sandbox']});
 try{for(const mobile of [false,true]){
  const events=[],words=new Map(),progress=new Map(),translations=[],errors=[];let seq=0, teacherPollingUnavailable=false;
  async function context(id){
   const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:1000},isMobile:mobile,hasTouch:mobile});
   await ctx.addInitScript(({id,student})=>{const session=JSON.stringify({user:{id},access_token:'qa-'+id,expires_at:Date.now()+3600000});sessionStorage.setItem('gostudy-cloud-session-v1',session);localStorage.setItem(id===student?'gostudy-student-session-v1':'gostudy-teacher-session-v1',session);},{id,student});
   await ctx.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url()),p=u.pathname;
    if(u.origin===base)return route.continue();
    if(u.hostname==='translate.googleapis.com'){const q=u.searchParams.get('q');translations.push(q);return route.fulfill({json:[[[q==='lamps'?'лампы':q==='birds'?'птицы':'полезное слово',q,null,null]]]});}
    if(!u.hostname.endsWith('.supabase.co'))return route.abort();
    const headers={'access-control-allow-origin':base,'access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
    const json=(data,status=200)=>route.fulfill({status,json:data,headers});
    assert.equal(req.headers().authorization,'Bearer qa-'+id);
    if(p==='/auth/v1/user')return json({id});
    if(p.endsWith('/gostudy_private_lessons'))return json([{lesson_payload:fixture}]);
    if(p.endsWith('/gostudy_classroom_rooms'))return json([{id:room,student_id:student,teacher_id:teacher}]);
    if(p.endsWith('/gostudy_classroom_events')){
     if(id===teacher&&teacherPollingUnavailable)return json({message:'Temporary room connection failure'},503);
     return json(events.filter(e=>e.seq>Number((u.searchParams.get('seq')||'gt.0').slice(3))));
    }
    if(p.endsWith('/gostudy_finance_word_progress')){
     assert.equal(id,student);
     assert.equal(u.searchParams.get('student_id'),'eq.'+student);
     return json([{word_key:'lamps',successful_count:1,studied_at:'2026-01-01T00:00:00Z'}]);
    }
    if(p.endsWith('/rpc/gostudy_classroom_send')){
     const b=req.postDataJSON();assert.equal(b.p_room,room);
     if(b.p_kind==='word'&&b.p_payload.en==='rejected-word')return json(false);
     events.push({seq:++seq,actor:id,kind:b.p_kind,payload:b.p_payload});
     if(b.p_kind==='word'){const w=b.p_payload;words.set(w.en.toLowerCase(),{word_key:w.en.toLowerCase(),english:w.en,russian:w.ru});}
     return json(true);
    }
    if(p.endsWith('/gostudy_vocabulary_items')){
     if(req.method()==='POST'){assert.equal(id,student,'Teacher never bypasses owner-only vocabulary RLS');for(const w of req.postDataJSON())words.set(w.word_key,w);return route.fulfill({status:204,headers});}
     return json([...words.values()]);
    }
    if(p.endsWith('/gostudy_progress')){
     if(req.method()==='POST'){const b=req.postDataJSON();assert.equal(b.user_id,id,'Do not overwrite another user progress');progress.set(id,b);return route.fulfill({status:204,headers});}
     return json(progress.has(id)?[progress.get(id)]:[]);
    }
    if(p.includes('gostudy_finance_room'))throw Error('Wrong room lookup');
    return json([]);
   });
   return ctx;
  }
  const tc=await context(teacher),sc=await context(student);
  try{
   const tp=await tc.newPage(),sp=await sc.newPage();for(const p of [tp,sp])p.on('pageerror',e=>errors.push(e.message));
   await tp.goto(base+'/ielts-reading-04.html?classStudent='+student);await sp.goto(base+'/ielts-reading-04.html');
   for(const p of [tp,sp])await wait(()=>p.locator('#finance-live-status').textContent().then(text=>text==='Онлайн · общая комната'),'room connected');
   await wait(()=>Promise.resolve(events.some(e=>e.actor===student&&e.payload.action==='presence')),'student presence');
   for(const p of [tp,sp]){
    assert.equal(await p.locator('.header-right > #gostudyAccessSignout').isVisible(),false,'Remove duplicate exit action from shared lesson header');
    assert.equal(await p.locator('.lesson-home-link').isVisible(),true,'Keep return to the appropriate cabinet');
   }
   await sp.locator('#reading-hypothesis').fill('Preserve my existing answer');
   await tp.locator('#openLessonDictionary').click();await tp.locator('#dictionaryAddForm').waitFor();
   await tp.locator('#dictionarySource').fill('rejected-word');
   await tp.locator('#dictionaryTranslation').fill('не сохранится');
   await tp.locator('#dictionaryAddForm button[type=submit]').click();
   await tp.getByText(/Слово не сохранено/).waitFor();
   assert.equal(await tp.locator('#dictionarySource').inputValue(),'rejected-word');
   assert.equal(await tp.locator('#finance-toast').isVisible(),false);
   await tp.locator('#dictionarySource').fill('signal');await tp.locator('#dictionaryTranslation').fill('сигнал');
   await tp.locator('#dictionaryAddForm').locator('button[type=submit]').click();
   await wait(()=>Promise.resolve(words.has('signal')),'teacher cloud word');
   await sp.locator('#finance-toast').getByText('signal',{exact:true}).waitFor();
   await tp.locator('#myWords').getByText('signal',{exact:true}).waitFor();
   await closeDictionary(tp);
   await tp.locator('#next').click();await tp.locator('#lessonPages .page').nth(1).waitFor({state:'visible'});
   assert.ok(await sp.locator('#reading-hypothesis').isVisible(),'Teacher browsing alone does not move the learner');
   await tp.locator('#openClassroomChat').click();
   const status=tp.locator('#finance-live-status');
   assert.equal(await status.textContent(),'Онлайн · общая комната');
   assert.equal(await status.isVisible(),false,'The routine online label is not displayed in chat');
   // Exercise polling itself: a DOM-only error can be replaced before a frame renders.
   teacherPollingUnavailable=true;
   await status.waitFor({state:'visible',timeout:8000});
   assert.equal(await status.textContent(),'Связь с уроком прервалась.');
   teacherPollingUnavailable=false;
   await status.waitFor({state:'hidden',timeout:8000});
   assert.equal(await status.textContent(),'Онлайн · общая комната');
   const move=tp.locator('.pager #moveStudent');
   await move.waitFor({state:'visible'});
   assert.equal(await tp.locator('#lessonVideo #moveStudent').count(),0,'Move is no longer in the video sidebar');
   assert.equal(await sp.locator('#moveStudent').isVisible(),false,'Only the teacher may move the student');
   await move.scrollIntoViewIfNeeded();
   const [back,transfer,next]=await Promise.all(['#back','#moveStudent','#next'].map(id=>tp.locator(id).boundingBox()));
   assert.ok(back.x+back.width<=transfer.x && transfer.x+transfer.width<=next.x,
     'Move action fits between Back and Continue on desktop and phone');
   await move.click();await sp.locator('#lessonPages .page').nth(1).waitFor({state:'visible'});
   await tp.locator('#moveStudent').waitFor({state:'hidden'});
   await sp.locator('#back').click();await sp.locator('#reading-hypothesis').waitFor({state:'visible'});
   assert.equal(await sp.locator('#reading-hypothesis').inputValue(),'Preserve my existing answer');
   assert.ok(await tp.locator('#lessonPages .page').nth(1).isVisible(),'Learner browsing does not move teacher');
   await tp.locator('#moveStudent').waitFor({state:'visible'});
   // Select actual reading text; the shared Michael popup must translate the selection itself.
   await tp.locator('.gostudy-ielts-passage p').click();
   await tp.locator('.gostudy-ielts-passage p').evaluate(node=>{const text=node.firstChild,at=text.textContent.indexOf('lamps'),range=document.createRange();range.setStart(text,at);range.setEnd(text,at+5);const s=getSelection();s.removeAllRanges();s.addRange(range);node.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));});
   await wait(()=>tp.locator('#selectionTarget').inputValue().then(v=>v==='лампы'),'Google selection translation');
   assert.ok(translations.includes('lamps'),'Google receives the exact selected word');
   assert.ok(!translations.some(q=>q.includes('Bright lamps')),'No old sentence-difference translation');
   await tp.locator('#selectionSave').click();await sp.locator('#finance-toast').getByText('lamps',{exact:true}).waitFor();
   await wait(()=>Promise.resolve(words.has('lamps')),'selected word persists');
   assert.equal(await tp.locator('#selectionSave').textContent(),'✓');
   await tp.keyboard.press('Escape');
   // A second device has no classroom event history/local vocabulary and must still get cloud words in the cabinet.
   await sp.locator('#openLessonDictionary').click();
   await sp.locator('#dictionarySource').fill('birdsong');
   await sp.locator('#dictionaryTranslation').fill('пение птиц');
   await sp.locator('#dictionaryAddForm button[type=submit]').click();
   await sp.locator('#myWords').getByText('birdsong',{exact:true}).waitFor();
   const fresh=await context(student);
   try{
    const fp=await fresh.newPage();
    await fp.goto(base+'/student-ielts-reading.html');
    await fp.locator('#practiceCard').click();
    const dict=fp.locator('#wordsList');
    await dict.getByText('signal',{exact:true}).waitFor();
    await dict.getByText('birdsong',{exact:true}).waitFor();
    assert.equal(await dict.getByText('lamps',{exact:true}).count(),0);
    await fp.locator('[data-word-tab=learned]').click();
    await dict.getByText('lamps',{exact:true}).waitFor();
    assert.equal(await dict.locator('li').count(),1);
    await fp.locator('#practiceFromWords').click();
    await fp.locator('[data-practice-select]').click();
    assert.deepEqual(await dict.locator('[data-practice-key]').evaluateAll(items=>items.map(x=>x.dataset.practiceKey)),['lamps']);
    await dict.locator('[data-practice-key=lamps]').check();
    await fp.locator('#practiceFromWords').click();
    await fp.locator('#practiceDialog[open]').waitFor();
    assert.match(await fp.locator('#practiceProgress').innerText(),/1\D+1/);
    await fp.keyboard.press('Escape');
    await fp.locator('#practiceCard').click();
    await fp.locator('[data-word-tab=learned]').click();
    await fp.locator('#practiceFromWords').click();
    await fp.locator('[data-practice-all]').click();
    await fp.locator('#practiceDialog[open]').waitFor();
    assert.match(await fp.locator('#practiceProgress').innerText(),/1\D+1/);
    await fp.keyboard.press('Escape');
    await fp.locator('#practiceCard').click();
    await fp.locator('#practiceFromWords').click();
    await fp.locator('[data-practice-select]').click();
    assert.deepEqual((await dict.locator('[data-practice-key]').evaluateAll(items=>items.map(x=>x.dataset.practiceKey))).sort(),['birdsong','signal']);
   }finally{await fresh.close();}
   for(const p of [tp,sp])assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No horizontal overflow');
   assert.deepEqual(errors,[]);console.log('DARIA COLLABORATION PASS '+(mobile?'mobile':'desktop')+': teacher manual/selection words, Google exact selection, cloud on new device, toast, presence/move and preserved learner answers');
  }finally{await tc.close();await sc.close();}
 }}finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
