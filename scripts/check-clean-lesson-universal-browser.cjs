/* Verify every opted-in cabinet consumes authenticated assignment metadata.
 * Synthetic network only; never use real login credentials or write live data.
 */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
const root=process.cwd();
const mapping={
 'art-b1':'art-b1','sweden':'sweden-a2','travel-a2':'travel-a2','english-placement':'english-placement','ielts-reading':'ielts-reading',
 'business-ai':'business-ai','country-house':'country-house','finance-b1':'finance-b1','first-sales':'first-sales',
 'general-english-b1':'general-english-b1','general-english-b1-stories':'general-english-b1-stories','pharma':'pharma-c1',
 'sports-b2':'sports-b2','tiktok-a2':'tiktok-a2','engineering-c1':'engineering-c1','feed-b2':'feed-b2','general-english-b2':'general-english-b2'
};
const targets={'art-b1':'art-b1-06.html','sweden-a2':'sweden-a2-03.html','travel-a2':'travel-a2-the-photo-in-the-book.html','english-placement':'my-trip-to-vietnam-a2.html','ielts-reading':'ielts-reading-04.html'};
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
 const browser=await chromium.launch({executablePath:process.env.GOSTUDY_CHROME||undefined,headless:true,args:['--no-sandbox']});
 try{
  for(const [file,course] of Object.entries(mapping).filter(([file])=>!process.argv[2]||file===process.argv[2])){
   const html=fs.readFileSync('student-'+file+'.html','utf8');
   const settings=JSON.parse(html.match(/<script[^>]*id="cabinet-settings"[^>]*>([\s\S]*?)<\/script>/)[1]);
   assert.ok(html.includes('data-fluenvia-clean-cabinet'));
   const student=html.match(/data-vocabulary-owner="([^"]+)"/)?.[1]||html.match(/"studentId":"([^"]+)"/)?.[1]||syntheticStudent;
   const ctx=await browser.newContext({viewport:{width:390,height:844}});
   let reads=0,authorized=false;
   let multiCourse=false;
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
    if(url.origin===base)return route.continue();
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
    if(url.pathname.endsWith('/gostudy_my_destinations')){authorized=true;return respond(multiCourse?[{course:'business-ai'},{course:'engineering-c1'}]:[{course}]);}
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
   try{
    await page.goto(base+'/student-'+file+'.html',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(target=>document.querySelector('.lesson-card-link')?.getAttribute('href')===target,initialRow.lesson_path,{timeout:16000});
    await page.waitForTimeout(700);

    assert.ok(reads>0,course+': no authenticated read');
    const shown=await page.evaluate(()=>window.FluenviaAssignmentView.read());
    assert.equal(shown.lesson,initialRow.lesson_path,course);
    const ai=page.getByRole('button',{name:'Чат с ИИ',exact:true});
    const tab=ai.locator('.fluenvia-ai-card-tab');
    await tab.waitFor({timeout:8000});
    assert.equal(await tab.count(),1,course);
    assert.equal(await tab.innerText(),'работает с ВПН',course);
    const [cardBox,tabBox]=await Promise.all([ai.boundingBox(),tab.boundingBox()]);
    assert.ok(tabBox.y<cardBox.y && tabBox.y+tabBox.height>=cardBox.y-2,course+': tab touches top edge');
    assert.ok(tabBox.x>=cardBox.x && tabBox.x+tabBox.width<=cardBox.x+cardBox.width,course+': tab fits mobile card');
    await ai.click({timeout:8000});
    const drawer=page.getByRole('dialog',{name:'Чат с ИИ'});
    await drawer.getByText(/потренировать новые слова/).waitFor();
    await drawer.getByRole('textbox',{name:'Сообщение'}).fill('Hello, let’s practise.');
    await drawer.getByRole('button',{name:'Отправить'}).click();
    await drawer.getByText('Glad to practise with you.',{exact:true}).waitFor();
    await drawer.getByRole('button',{name:'Закрыть'}).click();
    console.log('PASS active private AI UI for '+course);


    await page.locator('.lesson-card-link').click();
    await page.locator('#lessonPages .page.active').waitFor({timeout:12000});
    await page.waitForFunction(()=>location.pathname==='/cabinet/lesson/',null,{timeout:5000});
    assert.equal(await page.locator('.jaas-frame').count(),0);
    assert.equal(new URL(await page.evaluate(()=>document.baseURI)).pathname,'/');
    await page.goto(base+'/cabinet/lesson/',{waitUntil:'commit'});
    await page.locator('#lessonPages .page.active').waitFor({timeout:14000});
    await page.waitForFunction(()=>location.pathname==='/cabinet/lesson/',null,{timeout:4000});
    console.log('PASS direct and cabinet '+course+' to exact clean path with visible lesson and no video');
    if(course==='business-ai'){
      multiCourse=true;
      await page.evaluate(()=>localStorage.removeItem('fluenvia-student-route-course-v1:'+
        JSON.parse(localStorage.getItem('gostudy-student-session-v1')).user.id));
      await page.goto(base+'/cabinet/lesson/',{waitUntil:'commit'});
      const destinations=page.locator('#unified-destinations button');
      await destinations.last().waitFor();
      assert.equal(await destinations.count(),2);
      assert.equal(new URL(page.url()).pathname,'/cabinet/lesson/','Must not guess the course or expose legacy path');
      await destinations.filter({hasText:'Business AI'}).click();
      await page.locator('#lessonPages .page.active').waitFor();
      await page.waitForFunction(()=>location.pathname==='/cabinet/lesson/',null,{timeout:5000});
    }

   }catch(e){console.log('FAILED',course,page.url(),await page.locator('body').innerText().then(s=>s.slice(0,520)).catch(()=>''));throw e;}finally{await ctx.close();}
  }

  const signedOut=await browser.newContext();
  try{
    const page=await signedOut.newPage();
    await page.goto(base+'/cabinet/lesson/',{waitUntil:'commit'});
    await page.locator('#unified-login').waitFor();
    assert.equal(new URL(page.url()).pathname,'/login/');
    assert.equal(await page.locator('#lessonPages').count(),0);
  }finally{await signedOut.close();}
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
