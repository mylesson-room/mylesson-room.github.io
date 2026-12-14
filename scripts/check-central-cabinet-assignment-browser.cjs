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
 'sports-b2':'sports-b2',
 'general-english-b1-stories':'general-english-b1-stories',
 'general-english-b1':'general-english-b1',
 'business-ai':'business-ai',
 'country-house':'country-house',
 'tiktok-a2':'tiktok-a2',
 'finance-b1':'finance-b1',
 'feed-b2':'feed-b2',
 'first-sales':'first-sales',
 'pharma':'pharma-c1',
 'engineering-c1':'engineering-c1',
 'general-english-a1':'general-english-a1',
 'ielts-reading':'ielts-reading',
 'general-english-b2':'general-english-b2'
};
const teacher='10000000-0000-4000-8000-000000000001';
const room='10000000-0000-4000-8000-000000000002';
const syntheticStudent='10000000-0000-4000-8000-000000000003';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const file=path.resolve(root,'.'+pathname);
  if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
  try{res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}
  catch{res.writeHead(404).end();}
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.GOSTUDY_CHROME||undefined,headless:true,args:['--no-sandbox']});
 try{
  for(const [file,course] of Object.entries(mapping)){
   const html=fs.readFileSync('student-'+file+'.html','utf8');
   const settings=JSON.parse(html.match(/<script[^>]*id="cabinet-settings"[^>]*>([\s\S]*?)<\/script>/)[1]);
   assert.ok(html.includes('data-central-assignment-course="'+course+'"'));
   const student=html.match(/data-vocabulary-owner="([^"]+)"/)?.[1]||syntheticStudent;
   const ctx=await browser.newContext({viewport:{width:390,height:844}});
   let reads=0,authorized=false;
   let allowFirstRead;
   const firstRead=new Promise(resolve=>{allowFirstRead=resolve;});
   const initialRow={student_id:student,course,source:'cabinet_assignment',lesson_path:settings.lesson,title:'Central fixture: '+settings.title,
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
    if(url.pathname==='/auth/v1/user'){authorized=true;return respond({id:student,email:'student@example.test'});}
    if(url.pathname.endsWith('/gostudy_my_destinations')){authorized=true;return respond([{course}]);}
    if(url.pathname.endsWith('/gostudy_classroom_rooms')){
     authorized=true;return respond([{id:room,teacher_id:teacher,student_id:student,student_label:settings.student,course}]);
    }
    if(url.pathname.endsWith('/rpc/gostudy_current_cabinet_assignments')){
     assert.ok(authorized,course+': assignment read before access check');
     assert.equal(req.method(),'GET');assert.equal(url.searchParams.get('p_student_id'),student);
     reads++;
     await firstRead;
     return respond([initialRow]);
    }
    return respond([]);
   });
   const page=await ctx.newPage();
   try{
    await page.goto(base+'/student-'+file+'.html',{waitUntil:'domcontentloaded'});
    const loader=page.locator(':is(#fluenviaCabinetReadiness,#fluenviaEntryLoading):visible');
    await loader.waitFor({state:'visible'});
    assert.equal(await page.locator('.lesson-card-link').isVisible(),false,course+': fallback visible during read');
    assert.match(await loader.innerText(),/Getting ready/);
    allowFirstRead();
    await loader.waitFor({state:'hidden'});
    await page.waitForFunction(()=>document.body.dataset.assignmentSource==='cabinet_assignment',null,{timeout:16000});
    assert.ok(reads>0,course+': no authenticated read');
    const shown=await page.evaluate(()=>window.FluenviaAssignmentView.read());
    assert.equal(shown.lesson,initialRow.lesson_path,course);
    assert.equal(shown.title,initialRow.title,course);
    assert.equal(shown.homework,initialRow.homework_path,course);
    assert.equal(shown.homeworkTitle,initialRow.homework_title||'',course);
    assert.equal(await page.evaluate(()=>localStorage.getItem('central-assignment-preserved')),'unchanged');
    const speechEnabled=html.includes('data-fluenvia-speech-practice');
    if(speechEnabled) await page.locator('#practiceModes [data-mode="speech"]').waitFor({state:'attached'});
    else assert.equal(await page.locator('#practiceModes [data-mode="speech"]').count(),0,course+': no unapproved speech practice');
    assert.equal(await page.locator('#practiceModes button').count(),speechEnabled?5:4,course+': matching practice modes');
    assert.equal(await page.locator('header .nav').isVisible(),false,course+': duplicate navigation hidden');
    assert.equal(await page.locator('#practiceCard').getAttribute('aria-controls'),'words');
    await page.locator('.student-account-menu__trigger').click();
    const wallet=page.locator('#student-account-panel').getByRole('img',{name:'Кошелёк',exact:true});
    assert.equal(await wallet.locator('svg').count(),1);
    assert.equal(await wallet.innerText(),'');
    await page.keyboard.press('Escape');
    assert.equal(await wallet.isVisible(),false);

    if (['general-english-b1','feed-b2','first-sales','pharma','ielts-reading'].includes(file)) {
      const layout=await page.evaluate(()=>{
        const homework=document.querySelector('#assignment');
        const enter=document.querySelector('.michael-enter');
        return {
          homeworkPosition:getComputedStyle(homework).position,
          homeworkTag:homework.tagName,
          homeworkDisabled:homework.getAttribute('aria-disabled'),
          enterBottom:enter.getBoundingClientRect().bottom,
          viewportHeight:innerHeight,
          visibleServiceBar:[...document.querySelectorAll('.gostudy-cloud-bar')].some(el=>el.getClientRects().length>0)
        };
      });
      assert.equal(layout.homeworkPosition,'absolute',course+': old homework block displaced the lesson card');
      assert.equal(layout.homeworkTag,'DIV',course+': missing homework must not be a link');
      assert.equal(layout.homeworkDisabled,'true',course+': missing homework is not identified as unavailable');
      assert.ok(layout.enterBottom<=layout.viewportHeight,course+': classroom CTA below the first mobile screen');
      assert.equal(layout.visibleServiceBar,false,course+': legacy synchronization UI leaked into cabinet');
    }
    if (['general-english-b1','business-ai','feed-b2','first-sales','pharma','ielts-reading'].includes(file)) {
      await page.waitForFunction(expected=>document.querySelector('.lesson-card-link')?.dataset.coverLesson===expected,settings.lesson);
      const coverLoads=await page.locator('.lesson-card-link').evaluate(lesson=>{
        const property=lesson.style.getPropertyValue('--fluenvia-lesson-cover');
        if(!property.startsWith('url('))return false;
        const image=new Image();
        return new Promise(resolve=>{
          image.onload=()=>resolve(image.naturalWidth>0);
          image.onerror=()=>resolve(false);
          image.src=JSON.parse(property.slice(4,-1));
        });
      });
      assert.equal(coverLoads,true,course+': lesson cover did not load');
    }
    if(file==='finance-b1'){
     const result=await page.evaluate(async row=>{
      const reader=window.FluenviaAssignmentReader,view=window.FluenviaAssignmentView;
      const before=JSON.stringify(view.read());
      const response=async data=>({ok:true,data});
      const absent=await reader.refreshFixed(()=>response([]),row.student_id,row.course);
      const dynamic=await reader.refreshFixed(()=>response([{...row,source:'finance_selection',homework_path:null,homework_title:null}]),row.student_id,row.course);
      let bad=false;try{await reader.refreshFixed(()=>response([{...row,lesson_path:'https://example.invalid/x.html'}]),row.student_id,row.course);}catch{bad=true;}
      let denied=false;try{await reader.refreshFixed(async()=>({ok:false,status:403,data:[]}),row.student_id,row.course);}catch{denied=true;}
      return {absent,dynamic,bad,denied,unchanged:before===JSON.stringify(view.read())};
     },initialRow);
     assert.deepEqual(result,{absent:false,dynamic:false,bad:true,denied:true,unchanged:true});
    }
    console.log('PASS '+course+' central assignment and homework');
   }finally{allowFirstRead();await ctx.close();}
  }
  console.log('PASS: all '+Object.keys(mapping).length+' central assignment readers; existing auth first; independent homework; invalid, missing and denied responses preserve assignment.');
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
