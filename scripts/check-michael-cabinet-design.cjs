/* Visual regression contract; synthetic read-only network, no production user credentials. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path'),cp=require('node:child_process');
const {chromium}=require('playwright');
const OUTPUT=path.join(require('node:os').tmpdir(),'fluenvia-michael-qa');
const ROOT=process.cwd(),STUDENT='e4f31916-6d4c-49c8-9b80-0e2a233fc6c6',TEACHER='acf2f6a1-f38b-45ef-836d-6cc9a9a5a832';
const server=http.createServer((req,res)=>{
 const file=path.resolve(ROOT,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));
 if(!file.startsWith(ROOT+path.sep)){res.writeHead(403).end();return;}
 try{const data=fs.readFileSync(file);const type={'.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.svg':'image/svg+xml','.png':'image/png'}[path.extname(file)]||'text/html';res.setHeader('Content-Type',type);res.end(data);}catch{res.writeHead(404).end();}
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=process.env.DESIGN_BASE||'http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.GOSTUDY_CHROME||undefined,headless:true,args:['--no-sandbox']});
 const errors=[];let selected='business-ai-finance-b2-02.html', holdAssignment=null;
 const financeAssignment={source:'cabinet_assignment',course:'finance-b1',student_id:STUDENT,
  lesson_path:'finance-b1-exchange-rate.html',title:'The Payment That Changed Without Changing',
  homework_path:'finance-b1-ai-20261118-homework-02.html',homework_title:'Two Alerts, One Real Risk'};
 let financeRoomConfirmed=false;
 try{
  fs.mkdirSync(OUTPUT,{recursive:true});
  const ctx=await browser.newContext();
  await ctx.addInitScript(({STUDENT})=>{
   const s={access_token:STUDENT,refresh_token:'synthetic',expires_at:Date.now()+3600000,user:{id:STUDENT,email:'student@example.test'}};
   localStorage.setItem('gostudy-student-session-v1',JSON.stringify(s));sessionStorage.setItem('gostudy-cloud-session-v1',JSON.stringify(s));
   localStorage.setItem('qa-preserve','unchanged');
  },{STUDENT});
  await ctx.route('**/*.supabase.co/**',async route=>{
   const req=route.request(),url=new URL(req.url());
   assert.equal(req.method(),'GET','Cabinet navigation must not write user data');
   let data=[];
   if(url.pathname==='/auth/v1/user')data={id:STUDENT};
   if(url.pathname.endsWith('/gostudy_finance_room'))data=[{student_id:STUDENT,teacher_id:TEACHER,student_label:'Михаил'}];
   if(url.pathname.endsWith('/gostudy_classroom_rooms')&&url.searchParams.get('course')==='eq.finance-b1'){
    assert.equal(url.searchParams.get('student_id'),'eq.'+STUDENT);
    financeRoomConfirmed=true;
    data=[{id:'10000000-0000-4000-8000-000000000002',student_id:STUDENT,teacher_id:TEACHER}];
   }
   if(url.pathname.endsWith('/rpc/gostudy_current_cabinet_assignments')){
    assert.equal(url.searchParams.get('p_student_id'),STUDENT);
    assert.ok(financeRoomConfirmed,'Finance assignment is requested only after room access');
    data=[financeAssignment];
   }
   if(url.pathname.endsWith('/rpc/gostudy_assignment_overrides')){
    assert.equal(url.searchParams.get('p_student_id'),STUDENT);
    if(holdAssignment) await holdAssignment;
    data=[{student_id:STUDENT,course:'business-ai-finance',lesson_path:selected,source:'finance_selection'}];
   }
   if(url.pathname==='/functions/v1/fluenvia-ai-chat'){assert.equal(route.request().method(),'GET');data={enabled:true};}
   await route.fulfill({status:200,json:data});
  });
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
  for(const [width,height] of [[1671,1000],[1536,866],[1440,900],[1440,810],[1366,768],[1280,720],[1280,640],[1024,768],[900,844],[768,844],[600,844],[390,844],[360,844],[320,844]]){
   await page.setViewportSize({width,height});
   await page.goto(base+'/student-business-ai-finance.html');
   await page.locator('.lesson-card-link h2').getByText('Can AI predict a financial crisis before it happens?',{exact:true}).waitFor();
   await page.evaluate(()=>document.fonts.ready);
   const aiCard=page.getByRole('button',{name:'Чат с ИИ',exact:true});
   const tab=aiCard.locator('.fluenvia-ai-card-tab');
   await tab.waitFor();
   assert.equal(await tab.count(),1);
   assert.equal(await tab.innerText(),'работает с ВПН');
   const [aiBounds,tabBounds]=await Promise.all([aiCard.boundingBox(),tab.boundingBox()]);
   assert.ok(tabBounds.y<aiBounds.y && tabBounds.y+tabBounds.height>=aiBounds.y-2,'Tab attaches to card at '+width);
   assert.ok(tabBounds.x>=aiBounds.x && tabBounds.x+tabBounds.width<=aiBounds.x+aiBounds.width,'Tab fits card at '+width);
   const header=await page.locator('header.top').boundingBox();
   assert.equal(await page.locator('.lesson-card-link > small').innerText(),'Текущий урок');
   assert.equal(header.height,54,'Cabinet header matches classroom height at '+width);
   assert.equal(header.width,width,'Cabinet header fills the viewport at '+width);
   assert.equal(await page.locator('.brand a > span').evaluate(el=>getComputedStyle(el).fontSize),width<=800?'20px':'23px','Shared wordmark size at '+width);
   assert.ok((await page.locator('.student-account-menu__trigger').boundingBox()).height>=44,'Profile stays easy to tap');
   assert.equal(await page.locator('.hello .michael-welcome').count(),0,'Redundant welcome eyebrow is removed');
   assert.equal(await page.locator('.hello .michael-subtitle').innerText(),'Ready for your next English lesson?');
   assert.ok(await page.locator('body').evaluate(el=>el.classList.contains('fluenvia-cabinet-v2')&&el.classList.contains('michael-approved')));
   await page.waitForFunction(()=>document.querySelector('.lesson-card-link').dataset.coverLesson==='business-ai-finance-b2-02.html');
   assert.ok((await page.locator('.lesson-card-link').evaluate(el=>getComputedStyle(el).backgroundImage)).includes('fluenvia-michael-finance.jpg'));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'viewport overflow at '+width);
   await page.locator('.vocab-feature--ai .fluenvia-ai-robot-art').waitFor();
   const geometry=await page.evaluate(()=>{
    const r=s=>{const b=document.querySelector(s).getBoundingClientRect();return {x:b.x,y:b.y,right:b.right,bottom:b.bottom,width:b.width,height:b.height};};
    return {title:r('.lesson-card-link h2'),note:r('.lesson-date'),enter:r('.michael-enter'),hw:r('.homework-link'),cards:r('.cards'),ai:r('.vocab-feature--ai'),art:r('.vocab-feature--ai .fluenvia-ai-robot-art')};
   });
   assert.ok(geometry.note.bottom+10<=geometry.enter.y,'lesson copy overlaps CTA at '+width);
   assert.ok(geometry.hw.bottom<=geometry.cards.bottom,'homework within card at '+width);
   assert.ok(geometry.art.bottom<=geometry.ai.bottom+1,'Robot artwork within card at '+width);
   if(width>=1200){
    assert.ok(Math.max(geometry.cards.bottom,geometry.ai.bottom)<=height-16,`Dashboard fits laptop viewport ${width}x${height}`);
    const top=await page.locator('.top').boundingBox();
    assert.ok(top.height<=80,'Single-row desktop header at '+width);
    assert.ok(geometry.enter.height>=44&&geometry.hw.height>=44,'CTA target size at '+width);
   }
   const chat=page.getByRole('button',{name:'Чат с ИИ',exact:true});
   await chat.click();
   await page.getByRole('dialog',{name:'Чат с ИИ'}).getByText(/потренировать новые слова/).waitFor();
   await page.getByRole('dialog',{name:'Чат с ИИ'}).getByRole('button',{name:'Закрыть'}).click();
   assert.equal(await page.locator('.account .round,.account .balance').count(),0);
   assert.equal(await page.locator('.michael-enter').innerText(),'Войти в класс');
   assert.equal(await page.locator('.michael-enter').evaluate(el=>getComputedStyle(el).borderRadius),'999px','Capsule shape for class entry');
   assert.equal(await page.locator('.homework-link').evaluate(el=>getComputedStyle(el).borderRadius),'999px','Homework action matches the class-entry silhouette');
   assert.ok(!(await page.locator('main').innerText()).includes('45 мин'));
   assert.equal(await page.locator('header .nav').isVisible(),false,'No duplicate header navigation');
   await page.locator('#practiceCard').click();await page.locator('#words[open]').waitFor();
   const dictionary=page.locator('#words[open]');
   const learning=dictionary.getByRole('button',{name:/^На изучении \d+$/});
   const learned=dictionary.getByRole('button',{name:/^Изучено \d+$/});
   assert.equal(await dictionary.getByRole('button',{name:'Архив',exact:true}).count(),1,'Archive has no word count');
   await learned.click();
   assert.equal(await learned.getAttribute('aria-pressed'),'true');
   assert.equal(await learning.getAttribute('aria-pressed'),'false');
   assert.deepEqual(await learned.evaluate(el=>[getComputedStyle(el).backgroundColor,getComputedStyle(el,'::after').height]),['rgba(0, 0, 0, 0)','2px'],'No fill; only the active vocabulary view has an underline');
   await learning.click();
   assert.equal(await learning.getAttribute('aria-pressed'),'true');
   assert.equal(await dictionary.getByText(/Слова, добавленные во время занятий/).count(),0,'No duplicated lesson source line');
   assert.equal(await dictionary.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(252, 251, 252)','Dictionary uses the cabinet paper color');
   const train=dictionary.getByRole('button',{name:'Тренировать',exact:true});
   const lightTone=el=>{
    const style=getComputedStyle(el);
    return [style.backgroundImage,style.backgroundColor,style.borderTopColor,style.color];
   };
   const select=page.locator('#fluenvia-vocab-choice [data-practice-select]');
   const confirm=page.locator('#fluenvia-vocab-choice [data-practice-all]');
   assert.deepEqual(await train.evaluate(lightTone),['none','rgb(255, 255, 255)','rgb(229, 228, 234)','rgb(12, 19, 35)'],'Train is white with the approved neutral border and text');
   assert.deepEqual(await confirm.evaluate(lightTone),await select.evaluate(lightTone),'Yes has the same treatment as Select');
   assert.deepEqual(await train.evaluate(lightTone),await select.evaluate(lightTone),'Train uses the same neutral palette as Select');
   assert.ok(await train.evaluate(el=>Math.abs(el.getBoundingClientRect().width-el.parentElement.getBoundingClientRect().width)<1),'Train fills the vocabulary footer');
   assert.deepEqual(await train.evaluate(el=>[
    getComputedStyle(el).borderRadius,
    getComputedStyle(el,'::before').borderRadius,
    getComputedStyle(el,'::before').backgroundImage.startsWith('url(')
   ]),['999px','50%',true],'Train retains the approved capsule and circular Play icon');
   await page.locator('#words form[method=dialog] button').click();
   const practice=page.locator('#practiceCard');
   assert.equal(await practice.evaluate(el=>getComputedStyle(el).outlineStyle),'none','No outline after pointer closes vocabulary');
   if(width===1280){
    await page.keyboard.press('Tab');
    await practice.focus();
    assert.equal(await practice.evaluate(el=>getComputedStyle(el).outlineColor),'rgb(86, 97, 120)','Subtle keyboard focus remains visible');
   }
   await page.locator('.student-account-menu__trigger').click();
   assert.ok(await page.locator('#student-account-panel').isVisible());
   const profile=page.locator('.student-account-menu__trigger');
   assert.equal(await profile.evaluate(el=>getComputedStyle(el).outlineStyle),'none','No heavy focus ring on profile click');
   assert.equal(await profile.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(242, 240, 244)','Quiet profile styling when open');
   const menu=page.locator('#student-account-panel');
   assert.equal(await menu.locator('.student-account-menu__lessons').innerText(),'3 урока');
   assert.equal(await menu.locator('.student-account-menu__lessons svg').count(),1);
   assert.equal(await menu.getByRole('button',{name:'Выйти',exact:true}).count(),1);
   assert.equal(await page.locator('a[href="michael-travel-animation-lab.html"]').count(),0);
   await page.keyboard.press('Escape');
   assert.equal(await page.locator('#student-account-panel').isVisible(),false);
   assert.equal(await page.evaluate(()=>localStorage.getItem('qa-preserve')),'unchanged');
   await page.locator('.hello').click();
   await page.locator('.nav').evaluate(el=>el.scrollLeft=0);
   if([1671,1440,390,320].includes(width))await page.screenshot({path:path.join(OUTPUT,'cabinet-'+width+'x'+height+'.png'),fullPage:true});
  }
  // Change the mocked server selection while the same dashboard remains open.
  await page.setViewportSize({width:1280,height:720});
  selected='business-ai-finance-b2-03.html';
  await page.locator('.lesson-card-link h2').getByText('AI has flagged the payment. What would you do?',{exact:true}).waitFor({timeout:15000});
  await page.waitForFunction(()=>document.querySelector('.lesson-card-link').dataset.coverLesson==='business-ai-finance-b2-03.html');
  assert.ok((await page.locator('.lesson-card-link').evaluate(el=>getComputedStyle(el).backgroundImage)).includes('finance-b1-02-cover.jpg'));
  assert.equal(await page.locator('.lesson-card-link').getAttribute('href'),selected);
  assert.equal(await page.locator('.homework-link').getAttribute('href'),'business-ai-finance-b2-03-homework.html');
  let releaseAssignment;
  holdAssignment = new Promise(resolve=>{releaseAssignment=resolve;});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#cabinet-loading-title').getByText('Getting ready…',{exact:true}).waitFor();
  assert.equal(await page.locator('.lesson-card-link').isVisible(),false,'Never flash the template title or open its route while pending');
  assert.equal(await page.locator('.classroom-access').isVisible(),false,'No second opening/retry strip during normal refresh');
  holdAssignment=null;releaseAssignment();
  await page.locator('#cabinet-loading-screen').waitFor({state:'hidden'});
  await page.locator('.lesson-card-link h2').getByText('AI has flagged the payment. What would you do?',{exact:true}).waitFor();
  await page.waitForFunction(()=>document.querySelector('.lesson-card-link').dataset.coverLesson==='business-ai-finance-b2-03.html');
  selected='business-ai-finance-b2-02-new.html';
  await page.waitForFunction(()=>document.querySelector('.lesson-card-link').dataset.coverLesson==='business-ai-finance-b2-02-new.html',{},{timeout:15000});
  assert.ok((await page.locator('.lesson-card-link').evaluate(el=>getComputedStyle(el).backgroundImage)).includes('fluenvia-michael-finance.jpg'));
  // Generic reader: course and student identity filtering, missing selection,
  // ambiguous rows and backend failures. This test never changes assignments.
  const readerContract=await page.evaluate(async()=>{
    const read=window.FluenviaAssignmentReader.read;
    const student='fixture-student',course='travel-a2',item={student_id:student,course,lesson_path:'travel-a2-change-of-plan.html'};
    let requested='';
    const ok=data=>async path=>{requested=path;return {ok:true,data};};
    const row=await read(ok([{...item,student_id:'different-student'},{...item,course:'different-course'},item]),student,course);
    const missing=await read(ok([]),student,course);
    let duplicateRejected=false,networkRejected=false;
    try{await read(ok([item,item]),student,course);}catch{duplicateRejected=true;}
    try{await read(async()=>({ok:false,status:403,data:[]}),student,course);}catch{networkRejected=true;}
    return {lesson:row.lesson_path,missing,duplicateRejected,networkRejected,query:requested};
  });
  assert.deepEqual(readerContract,{lesson:'travel-a2-change-of-plan.html',missing:null,duplicateRejected:true,networkRejected:true,query:'/rest/v1/rpc/gostudy_assignment_overrides?p_student_id=fixture-student'});
  // Unknown path and external URLs must not reuse the old cover.
  for(const href of ['unregistered-lesson.html','https://example.invalid/business-ai-finance-b2-02.html']){
   await page.locator('.lesson-card-link').evaluate((el,href)=>el.setAttribute('href',href),href);
   await page.waitForFunction(()=>!document.querySelector('.lesson-card-link').dataset.coverLesson);
   assert.ok(!(await page.locator('.lesson-card-link').evaluate(el=>getComputedStyle(el).backgroundImage)).includes('url('));
  }
  // The shared v2 design must also render for a cabinet outside the original pilot.
  await page.goto(base+'/student-finance-b1.html');
  await page.locator('main').waitFor();
  await page.waitForFunction(()=>document.body.dataset.assignmentSource==='cabinet_assignment');
  assert.equal(await page.locator('.lesson-card-link h2').textContent(),financeAssignment.title);
  assert.equal(await page.locator('body.fluenvia-cabinet-v2').count(),1);
  assert.equal(await page.locator('body.michael-approved').count(),0);
  assert.equal(await page.locator('header .nav').isVisible(),false);
  await page.locator('.student-account-menu__trigger').click();
  const otherMenu=page.locator('#student-account-panel');
  const otherWallet=otherMenu.getByRole('img',{name:'Кошелёк',exact:true});
  assert.equal(await otherWallet.locator('svg').count(),1);
  assert.equal(await otherWallet.innerText(),'','Counterless wallet shows no number, dash or placeholder');
  assert.equal(await otherMenu.getByRole('button',{name:'Выйти',exact:true}).count(),1);
  await page.keyboard.press('Escape');
  assert.equal(await otherMenu.isVisible(),false);
  assert.equal(await page.locator('link[href*="fluenvia-michael-cabinet"]').count(),1);
  assert.equal(await page.locator('.lesson-card-link .michael-enter').textContent(),'Войти в класс');
  // Lesson and homework updates must still work in the shared design.
  // Apply test-only patches synchronously, then restore the original assignment.
  const contract=await page.evaluate(()=>{
   const view=window.FluenviaAssignmentView;
   const before=view.read();
   let events=0;
   const onChange=()=>events++;
   document.addEventListener('fluenvia-assignment-change',onChange);
   const changed=view.apply({lesson:'test-assignment.html?view=1#start',title:'Test lesson'});
   const unchangedHomework=changed.homework===before.homework&&changed.homeworkTitle===before.homeworkTitle;
   const cleared=view.apply({homework:null});
   const disabled=document.querySelector('#assignment').getAttribute('aria-disabled')==='true';
   const added=view.apply({homework:'test-homework.html',homeworkTitle:'Independent homework'});
   const snapshot=view.read();
   let invalidRejected=false;
   try{view.apply({lesson:'other.html',homework:'https://example.invalid/homework.html'});}catch{invalidRejected=true;}
   const invalidAtomic=JSON.stringify(snapshot)===JSON.stringify(view.read());
   view.apply({lesson:before.lesson,title:before.title,label:before.label,homework:before.homework,homeworkTitle:before.homeworkTitle});
   document.removeEventListener('fluenvia-assignment-change',onChange);
   return {unchangedHomework,cleared:cleared.homework,disabled,added:added.homework,addedTitle:added.homeworkTitle,invalidRejected,invalidAtomic,events,restored:JSON.stringify(before)===JSON.stringify(view.read())};
  });
  assert.deepEqual(contract,{unchangedHomework:true,cleared:null,disabled:true,added:'test-homework.html',addedTitle:'Independent homework',invalidRejected:true,invalidAtomic:true,events:4,restored:true});
  await page.reload();await page.locator('main').waitFor();
  const mainWithoutReviewedUi=()=>page.locator('main').evaluate(el=>{
   const copy=el.cloneNode(true);
   copy.querySelector('#practiceCard').removeAttribute('aria-controls');
   copy.querySelector('.michael-welcome')?.remove();
   return copy.innerHTML;
  });
  assert.equal(await page.locator('#practiceCard').getAttribute('aria-controls'),'words');
  const current=await mainWithoutReviewedUi();
  if(!process.env.DESIGN_BASE){
   const before=cp.execFileSync('git',['show','HEAD:assets/gostudy-v1-cabinet.js'],{encoding:'utf8'});
   await page.route('**/assets/gostudy-v1-cabinet.js*',route=>route.fulfill({contentType:'text/javascript',body:before}));
   await page.reload();await page.locator('main').waitFor();
   assert.equal(await mainWithoutReviewedUi(),current,'Other student dashboard unchanged outside the approved welcome and vocabulary changes');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: 14 viewport sizes including compact laptops, copy/CTA geometry, real assignment links, word dialogs, training shortcut, profile, active chat UI with mocked access, no data writes, other student unchanged. Screenshots in system temporary directory');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
