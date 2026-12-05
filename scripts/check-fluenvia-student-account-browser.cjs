/* Browser checks for student logout using fake credentials and intercepted backend requests. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'..');
const student = '10000000-0000-4000-8000-000000000002';
const teacher = '10000000-0000-4000-8000-000000000003';
const room = '10000000-0000-4000-8000-000000000004';
const sessionKey = 'gostudy-cloud-session-v1';
const studentKey = 'gostudy-student-session-v1';
const teacherKey = 'gostudy-teacher-session-v1';
const progressKey = 'gostudy-cloud:'+student+':fixture';
const server = http.createServer((req,res)=>{
 const file = path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
 if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
 try {
  res.writeHead(200,{'Content-Type':{'.js':'text/javascript','.css':'text/css','.html':'text/html'}[path.extname(file)]||'application/octet-stream'}).end(fs.readFileSync(file));
 } catch {res.writeHead(404).end();}
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base = 'http://127.0.0.1:'+server.address().port;
 const browser = await chromium.launch({executablePath:process.env.GOSTUDY_CHROME||undefined,ignoreDefaultArgs:['--disable-back-forward-cache']});
 try {
  const paths=['student-business-ai-finance.html','student-engineering-c1.html','student-general-english-b1.html'];
  for(const cabinet of paths) {
   for(const width of [1280,350]) {
    const phone=width===350;
    const ctx=await browser.newContext({viewport:{width,height:850},hasTouch:phone,isMobile:phone});
    try{
     const errors=[];
     let backendAvailable=true;
     ctx.on('page',p=>p.on('pageerror',error=>errors.push(error.message)));
     await ctx.addInitScript(({student,teacher,studentKey,teacherKey,sessionKey,progressKey})=>{
      if (window.top !== window || location.protocol !== 'http:') return;
      const auth=id=>({access_token:id,refresh_token:'synthetic-refresh',expires_at:Date.now()+3600000,user:{id,email:'fixture@example.test'}});
      if(!localStorage.getItem('account-fixture-seeded')){
       localStorage.setItem('account-fixture-seeded','1');
       localStorage.setItem(studentKey,JSON.stringify(auth(student)));
       localStorage.setItem(teacherKey,JSON.stringify(auth(teacher)));
       localStorage.setItem(progressKey,'preserve-local-work');
      }
      if(!sessionStorage.getItem('account-fixture-tab')&&localStorage.getItem(studentKey)){
       sessionStorage.setItem('account-fixture-tab','1');
       sessionStorage.setItem(sessionKey,localStorage.getItem(studentKey));
      }
     },{student,teacher,studentKey,teacherKey,sessionKey,progressKey});
     await ctx.route('**/*',route=>{
      const req=route.request(), url=new URL(req.url());
      if(url.origin===base)return route.continue();
      if(!url.hostname.endsWith('.supabase.co'))return route.abort();
      const headers={
       'access-control-allow-origin':base,
       'access-control-allow-methods':'GET, POST, OPTIONS',
       'access-control-allow-headers':req.headers()['access-control-request-headers']||'authorization, apikey, content-type'
      };
      if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
      if(!backendAvailable)return route.fulfill({status:503,headers,json:{message:'fixture backend unavailable'}});
      const pathname=url.pathname;
      const name=pathname.split('/').at(-1);
      let json=[];
      if(name==='user') json={id:student,email:'fixture@example.test'};
      else if(name==='gostudy_finance_room'||name==='gostudy_classroom_rooms')json=[{id:room,student_id:student,teacher_id:teacher,student_label:'Ученик'}];
      else if(name==='gostudy_my_destinations')json=[{course:'general-english-b1'}];
      else if(name==='gostudy_assignment_overrides')json=[{student_id:student,course:'business-ai-finance',lesson_path:'business-ai-finance-b2-02.html',source:'finance_selection'}];
      return route.fulfill({status:200,headers,json});
     });
     const page=await ctx.newPage();
     const mirror=await ctx.newPage();
     await Promise.all([page.goto(base+'/'+cabinet+'?previous=1'),mirror.goto(base+'/'+cabinet)]);
     await page.locator('.student-account-menu__trigger').waitFor();
     await page.goto(base+'/'+cabinet);
     const trigger=page.locator('.student-account-menu__trigger');
     await Promise.all([trigger.waitFor(),mirror.locator('.student-account-menu__trigger').waitFor()]);
     assert.equal(await trigger.locator('.profile-chevron').count(),1);
     const panel=page.locator('#student-account-panel');
     assert.equal(await panel.isVisible(),false);
     if(phone){
      await trigger.tap();
      assert.equal(await panel.isVisible(),true);
      await page.touchscreen.tap(5, 120);
     }else{
      await trigger.focus();
      await page.keyboard.press('Enter');
      assert.equal(await panel.isVisible(),true);
      await page.keyboard.press('Tab');
      assert.equal(await panel.getByRole('button',{name:'Выйти'}).evaluate(el=>el===document.activeElement),true);
      await page.keyboard.press('Escape');
      assert.equal(await trigger.evaluate(el=>el===document.activeElement),true);
     }
     assert.equal(await panel.isVisible(),false);
     await trigger.click();
     const wallet=panel.locator('.student-account-menu__lessons');
     if(cabinet===paths[0]){
      assert.equal((await wallet.innerText()).trim(),'3 урока');
      assert.equal(await wallet.locator('svg').count(),1);
     }else{
      assert.equal(await wallet.locator('svg').count(),1,'Other students retain the wallet icon');
      assert.equal((await wallet.innerText()).trim(),'','Other students do not show a numeric balance');
      assert.equal(await panel.innerText(),'Выйти');
     }
     const box = await panel.boundingBox();
     assert.ok(box.x>=0&&box.x+box.width<=width+1,'dropdown stays inside the viewport');
     assert.equal(await page.locator('a[href="michael-travel-animation-lab.html"]').count(),0);
     if(cabinet===paths[0])assert.equal(await page.locator('.lesson-card-link').getAttribute('href'),'business-ai-finance-b2-02.html');
     if(phone)backendAvailable=false; // Local sign-out must not wait on the auth backend.
     await Promise.all([page.waitForURL('**/login.html?entry=student-signout'),panel.getByRole('button',{name:'Выйти'}).click()]);
     await page.locator('#unified-login').waitFor();
     assert.deepEqual(await page.evaluate(({studentKey,teacherKey,sessionKey,progressKey})=>[
      localStorage.getItem(studentKey), sessionStorage.getItem(sessionKey),
      !!localStorage.getItem(teacherKey), localStorage.getItem(progressKey)
     ],{studentKey,teacherKey,sessionKey,progressKey}),[null,null,true,'preserve-local-work']);
     await mirror.waitForURL('**/login.html?entry=student-signout');
     assert.equal(await mirror.evaluate(key=>sessionStorage.getItem(key),sessionKey),null);
     // Back may re-run the earlier page or restore a frozen history entry.
     await page.goBack();
     await page.waitForURL('**/login.html?entry=student-signout');
     await page.locator('#unified-login').waitFor();
     assert.equal(await page.evaluate(key=>sessionStorage.getItem(key),sessionKey),null);
     assert.deepEqual(errors,[]);
     console.log('PASS '+cabinet+' at '+width+'px');
    }finally{await ctx.close();}
   }
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
