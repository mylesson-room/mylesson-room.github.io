'use strict';
// Real UI with synthetic session and deliberately blocked assignment lookup.
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const root=process.cwd();
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
 if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
 try{res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}
 catch{res.writeHead(404).end();}
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.GOSTUDY_CHROME||undefined,headless:true,args:['--no-sandbox']});
 const syntheticStudent='10000000-0000-4000-8000-000000000003',teacher='10000000-0000-4000-8000-000000000001';
 try{
  for(const [file,course,assigned,title] of [
   ['travel-a2','travel-a2','travel-a2-the-photo-in-the-book.html','The Photo in the Book'],
   ['sweden','sweden-a2','sweden-a2-03.html','A Day Trip from Stockholm'],
   ['art-b1','art-b1','art-b1-04.html','The Story Behind the Mosaic'],
   ['english-placement','english-placement','alla-apartment-a2-02.html','How to Book an Apartment'],
   ['business-ai-finance','business-ai-finance','business-ai-finance-b2-04.html','The €60 Refund'],
  ]){
   const student=file==='art-b1' ? JSON.parse(fs.readFileSync('student-art-b1.html','utf8').match(/id="lesson-assignment-settings">([^<]+)/)[1])[0].studentId : syntheticStudent;
   for(const width of [390,1366]){
    const ctx=await browser.newContext({viewport:{width,height:900}});
    await ctx.addInitScript(student=>{
     const s={user:{id:student},access_token:'synthetic-readiness',refresh_token:'not-a-real-token',expires_at:Date.now()+3600000};
     sessionStorage.setItem('gostudy-cloud-session-v1',JSON.stringify(s));
    },student);
    let pending, mode;
    function start(next){mode=next;pending=Promise.withResolvers();}
    await ctx.route('**/*',async route=>{
     const u=new URL(route.request().url());
     if(u.origin===base)return route.continue();
     if(!u.hostname.endsWith('.supabase.co'))return route.abort();
     if(u.pathname==='/auth/v1/user')return route.fulfill({json:{id:student}});
     if(u.pathname.endsWith('/gostudy_classroom_rooms')||u.pathname.endsWith('/gostudy_finance_room')){
      return route.fulfill({json:[{student_id:student,teacher_id:teacher,course,lesson_path:'travel-a2-change-of-plan.html'}]});
     }
     if(u.pathname.endsWith('/gostudy_current_cabinet_assignments')||u.pathname.endsWith('/gostudy_assignment_overrides')){
      await pending.promise;
      if(mode==='failure')return route.fulfill({status:503,json:{}});
      return route.fulfill({json:[{student_id:student,course,source:'cabinet_assignment',lesson_path:assigned,title,homework_path:null,homework_title:null}]});
     }
     return route.fulfill({json:[]});
    });
    const page=await ctx.newPage();
    const screens=page.locator('#fluenviaCabinetReadiness,#fluenviaEntryLoading,#cabinet-loading-screen');
    const screen=page.locator(':is(#fluenviaCabinetReadiness,#fluenviaEntryLoading,#cabinet-loading-screen):visible');
    const card=page.locator('.lesson-card-link');
    try{
     start('ok');
     await page.goto(base+'/student-'+file+'.html',{waitUntil:'domcontentloaded'});
     for(const reload of [false,true]){
      if(reload){start('ok');await page.reload({waitUntil:'domcontentloaded'});}
      await screen.waitFor({state:'visible'});
      assert.match(await screen.innerText(),/Getting ready/);
      const look=await screen.evaluate(el=>{
       const heading=el.querySelector('.lesson-loading-title'),track=el.querySelector('.lesson-loading-track');
       const bar=getComputedStyle(track,'::before');
       const font=getComputedStyle(heading);
       return [font.fontSize,font.fontWeight,getComputedStyle(track).width,bar.backgroundColor,bar.animationName];
      });
      assert.deepEqual(look,[width<600?'32px':'40px','400','90px','rgb(37, 72, 189)','fluenvia-entry-sweep']);

      assert.equal(await card.isVisible(),false);
      assert.equal(await page.locator('#assignment').isVisible(),false);
      pending.resolve();
      await screen.waitFor({state:'hidden'});
      assert.ok(await screens.count()>0);
      await card.waitFor({state:'visible'});
      assert.equal(await card.locator('h2').innerText(),title);
     }
     if(file==='sweden'||file==='travel-a2'){
      start('failure');
      await page.reload({waitUntil:'domcontentloaded'});
      await screen.waitFor({state:'visible'});
      pending.resolve();
      await screen.getByRole('link',{name:'Повторить загрузку'}).waitFor();
      assert.equal(await card.isVisible(),false);
     }
     console.log('PASS',file,width,'reload and hidden fallback');
    } finally{pending?.resolve();await ctx.close();}
   }
  }
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
