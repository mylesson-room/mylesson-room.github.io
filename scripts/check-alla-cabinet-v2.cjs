'use strict';
// Synthetic read-only browser checks of Alla's existing private cabinet.
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const root=process.cwd(),student='11111111-1111-4111-8111-111111111111',teacher='22222222-2222-4222-8222-222222222222';
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));
 if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
 try{res.setHeader('Content-Type',{'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp'}[path.extname(file)]||'text/html');res.end(fs.readFileSync(file));}
 catch{res.writeHead(404).end();}
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.GOSTUDY_CHROME||undefined,headless:true,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[1440,900],[1280,720],[390,844],[320,844]]){
   const ctx=await browser.newContext({viewport:{width,height}});
   let permitted=false,selected='alla-apartment-a2-02.html';
   await ctx.addInitScript(({student})=>{
    const s=JSON.stringify({user:{id:student},access_token:'synthetic',refresh_token:'synthetic',expires_at:Date.now()+3600000});
    localStorage.setItem('gostudy-student-session-v1',s);sessionStorage.setItem('gostudy-cloud-session-v1',s);
    localStorage.setItem('alla-qa-preserve','unchanged');
   },{student});
   await ctx.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url());
    if(u.origin===base)return route.continue();
    if(!u.hostname.endsWith('.supabase.co'))return route.abort();
    if(req.method()!=='GET'&&req.method()!=='OPTIONS')return route.fulfill({status:403,json:[]});
    let data=[];
    if(u.pathname==='/auth/v1/user')data={id:student};
    if(u.pathname.endsWith('/gostudy_classroom_rooms')&&permitted)data=[{student_id:student,teacher_id:teacher,student_label:'Алла',course:'vietnam-a2',lesson_path:'my-trip-to-vietnam-a2.html'}];
    if(u.pathname.endsWith('/gostudy_finance_room')&&permitted)data=[{student_id:student,teacher_id:teacher,student_label:'Алла'}];
    if(u.pathname.endsWith('/rpc/gostudy_assignment_overrides')&&permitted)data=[{student_id:student,course:'english-placement',lesson_path:selected}];
    return route.fulfill({status:200,json:data});
   });
   const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   try{
    await page.goto(base+'/student-english-placement.html');
    assert.equal(await page.evaluate(()=>window.GoStudyPrivateAccess.ready),false);
    assert.equal(await page.locator('main').isVisible(),false,'unauthorized dashboard');
    assert.equal(await page.locator('#gostudyAccessGate').isVisible(),true);
    permitted=true;
    await page.reload();
    await page.locator('body.gostudy-authorized.fluenvia-cabinet-v2 main').waitFor({state:'visible'});
    assert.equal(await page.locator('body.michael-approved').count(),0);
    assert.equal(await page.locator('.brand a').innerText(),'Fluenvia');
    await page.waitForFunction(()=>document.querySelector('.lesson-card-link').getAttribute('href')==='alla-apartment-a2-02.html');
    await page.waitForFunction(()=>document.querySelector('.lesson-card-link').dataset.coverLesson==='alla-apartment-a2-02.html');
    const cover=await page.locator('.lesson-card-link').evaluate(el=>getComputedStyle(el).backgroundImage);
    assert.ok(cover.includes('fluenvia-apartment-cover.jpg'));
    assert.equal(await page.evaluate(async()=>{const img=new Image();img.src='assets/fluenvia-apartment-cover.jpg';await img.decode();return img.naturalWidth>=700;}),true);
    assert.equal(await page.locator('#assignment').getAttribute('href'),'my-trip-to-vietnam-a2-homework.html');
    assert.equal(await page.locator('.vocab-feature--ai').isDisabled(),true);
    assert.equal(await page.locator('#gostudyAccessSignout').isVisible(),true);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);
    await page.locator('#openWords').click();await page.locator('#words[open]').waitFor();
    await page.locator('#words form[method=dialog] button').click();
    await page.locator('#practiceCard').click();await page.locator('#words[open]').waitFor();
    await page.locator('#words form[method=dialog] button').click();
    selected='my-trip-to-vietnam-a2.html';await page.reload();
    await page.waitForFunction(()=>document.querySelector('.lesson-card-link').getAttribute('href')==='my-trip-to-vietnam-a2.html');
    await page.waitForFunction(()=>!document.querySelector('.lesson-card-link').dataset.coverLesson);
    assert.equal(await page.locator('#assignment').getAttribute('href'),'my-trip-to-vietnam-a2-homework.html','lesson switch must preserve independent homework');
    assert.equal(await page.evaluate(()=>localStorage.getItem('alla-qa-preserve')),'unchanged');
    assert.deepEqual(errors,[]);
    console.log('PASS Alla cabinet '+width+'x'+height);
   }finally{await ctx.close();}
  }
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
