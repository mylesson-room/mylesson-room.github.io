'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
  try{
    const uri=new URL(req.url,'http://localhost').pathname;
    const file=path.resolve(root,'.'+uri);
    if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
    const body=readFileSync(file);
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'}).end(body);
  }catch{res.writeHead(404).end();}
});
const student='01000000-0000-4000-8000-000000000001',teacher='01000000-0000-4000-8000-000000000002';
const deferred=()=>{let go;const wait=new Promise(r=>{go=r;});return {wait,go};};
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  const engine=process.env.GOSTUDY_BROWSER||'chromium';
  const browser=await (engine==='webkit'?webkit:chromium).launch(engine==='chromium'&&process.env.GOSTUDY_CHROME?{executablePath:process.env.GOSTUDY_CHROME}:{});
  try{
    for(const [file,mode,width,blockReadinessCss] of [
      ['general-english-b1-01-homework.html','student',1280],
      ['general-english-b1-01-homework.html','student',390],
      ['general-english-b1-01-homework.html','student',390,true],
      ['general-english-b1-01-homework.html','denied',390],
      ['general-english-b1-01-homework.html','offline',1280],
      ['general-english-b1-01-homework.html','guest',1280],
      ['student-english-placement.html','student',1280],
      ['student-english-placement.html','denied',390],
      ['gostudy-account.html','guest',1280],
      ['login.html','guest',390],
      ['login.html','chooser',1280],
      ['student-general-english-b1.html','student',1280],
      ['student-general-english-b1.html','student',390,true],
    ]){
      const page=await browser.newPage({viewport:{width,height:810}});
      const api=deferred(),payload=deferred(),script=deferred();
      const errors=[];page.on('pageerror',error=>errors.push(error.message));
      if(mode!=='guest')await page.addInitScript(id=>sessionStorage.setItem('gostudy-cloud-session-v1',JSON.stringify({
        user:{id,email:'test@example.invalid'},access_token:'fixture-only',expires_at:Date.now()+3600000
      })),student);
      await page.route('**/*',async route=>{
        const req=route.request(),url=new URL(req.url());
        if(url.origin===base){
          if(blockReadinessCss && url.pathname.endsWith('/gostudy-entry-loading.css'))return route.abort();
          if(url.pathname.endsWith(['gostudy-account.html','login.html','student-general-english-b1.html'].includes(file)?'/gostudy-sync.js':'/gostudy-private-access.js'))await script.wait;
          return route.continue();
        }
        if(!url.hostname.endsWith('.supabase.co'))return route.abort();
        const headers={'access-control-allow-origin':base,'access-control-allow-methods':'GET, OPTIONS',
          'access-control-allow-headers':req.headers()['access-control-request-headers']||'authorization, apikey, content-type'};
        if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
        const respond=(json,status=200)=>route.fulfill({status,headers,json});
        if(url.pathname==='/auth/v1/user'){
          await api.wait;
          return mode==='offline'?route.abort('internetdisconnected'):respond({id:student});
        }
        if(url.pathname.endsWith('/gostudy_classroom_rooms'))return respond(mode==='student'?[{id:student,student_id:student,teacher_id:teacher}]:[]);
        if(url.pathname.endsWith('/gostudy_private_lessons')){
          assert.equal(mode,'student');
          await payload.wait;
          return respond([{student_id:student,teacher_id:teacher,lesson_payload:{
            title:'Homework entry fixture',key:'synthetic-entry',cabinet:'student-general-english-b1.html',
            steps:[{id:'entry-test-step',title:'First exercise',type:'write',instruction:'Write a sentence.'}]
          }}]);
        }
        if(url.pathname.endsWith('/gostudy_my_destinations')){
          await api.wait;
          return respond(mode==='chooser'?[{course:'general-english-b1'},{course:'engineering-c1'}]:[{course:'general-english-b1'}]);
        }
        return respond([]);
      });
      try {
        const shared=!['general-english-b1-01-homework.html','student-english-placement.html'].includes(file);
        const formSelector=file==='gostudy-account.html'?'#cloud-login':file==='login.html'?'#unified-login':'#gostudyAccessForm';
        await page.goto(base+'/'+file,{waitUntil:'commit'});
        const screen=page.locator('#fluenviaEntryLoading');
        // Account's head script blocks parsing; delay only API on pages where
        // the gate is parsed before the legacy auth script.
        if(shared)script.go();
        await screen.waitFor({state:shared?'attached':'visible'});
        const form=page.locator(formSelector);
        if(!shared){
          assert.equal(await form.isVisible(),false,'login must not flash before the auth script runs');
          assert.equal(await screen.locator('.lesson-loading-title').innerText(),'Getting ready…');
          assert.ok(await screen.locator('.lesson-loading-track').isVisible());
          script.go();
          if(mode!=='guest'){
            await page.waitForFunction(()=>Boolean(window.GoStudyPrivateAccess));
            assert.equal(await form.isVisible(),false,'login hidden while session is verified');
            assert.equal(await screen.isVisible(),true);
          }
        }
        if(mode==='chooser')assert.equal(await screen.isVisible(),true);
        if(blockReadinessCss) {
          assert.equal(await screen.evaluate(el=>getComputedStyle(el).position),'fixed','readiness must not depend on an external stylesheet');
          assert.equal(await screen.locator('.lesson-loading-track').isVisible(),true);
          assert.equal(await page.locator('.classroom-access:visible').count(),0);
        }
        api.go();
        if(mode==='student'&&file.includes('homework')){
          await page.waitForFunction(()=>document.body.classList.contains('gostudy-authorized'));
          assert.equal(await screen.isVisible(),true,'same screen remains while exercises are fetched');
          assert.equal(await form.isVisible(),false);
          payload.go();
          await page.locator('#lessonPages .page.active textarea').waitFor();
        }
        if(mode==='student'&&!file.includes('homework')){
          await page.locator('.lesson-card-link').waitFor();
        }
        await screen.waitFor({state:'hidden'});
        if(mode==='chooser') {
          assert.equal(await form.isVisible(),false);
          await page.locator('#unified-destinations button').nth(1).waitFor();
        } else if(mode==='offline'){
          assert.equal(await form.isVisible(),false,'A temporary verification outage must not request credentials');
          await page.getByText('Сервис доступа временно недоступен.',{exact:false}).waitFor();
          await page.getByRole('link',{name:'Попробовать снова'}).waitFor();
          assert.ok(await page.evaluate(()=>!!sessionStorage.getItem('gostudy-cloud-session-v1')),
            'Recoverable offline entry retains the existing session');
        } else if(mode!=='student')await form.waitFor();
        else assert.equal(await form.isVisible(),false);
        assert.deepEqual(errors,[]);
        console.log('PASS',engine,file,mode,width,blockReadinessCss?'without readiness stylesheet':'');
      }finally{script.go();api.go();payload.go();await page.close();}
    }

    // The public landing has one booking path, with no contact-form submission.
    for(const width of [1280,390]){
      const page=await browser.newPage({viewport:{width,height:810},hasTouch:width===390,isMobile:width===390,reducedMotion:'reduce'});
      try{
        const sent=[];
        await page.route('**/*',route=>{
          const u=new URL(route.request().url());
          if(u.origin===base)return route.continue();
          if(['wa.me','t.me'].includes(u.hostname)){sent.push(u);return route.fulfill({body:'fixture only'});}
          return route.abort();
        });
        await page.goto(base+'/index.html?landing=1');
        const headline=page.locator('#winter-hero h1');
        assert.equal(await headline.getAttribute('aria-label'),'С нами заговорит даже ваш кот.');
        assert.equal(await headline.locator('em').innerText(),'даже ваш кот.');
        assert.equal(await headline.locator('#winter-t').textContent(),'С');
        await headline.locator('#winter-t .stationary-santa').waitFor();
        await page.evaluate(()=>document.fonts.ready);
        const layout=await headline.evaluate(el=>({height:el.getBoundingClientRect().height,lineHeight:parseFloat(getComputedStyle(el).lineHeight),font:getComputedStyle(el).fontFamily,weight:getComputedStyle(el).fontWeight,color:getComputedStyle(el).color,second:getComputedStyle(el.querySelector('em')).color}));
        assert.ok(layout.height<=layout.lineHeight*2.25,'headline should fit two lines');
        assert.ok(layout.font.includes('Literata'));
        assert.equal(layout.weight,'540');
        assert.equal(layout.color,'rgb(43, 67, 152)');
        assert.equal(layout.second,'rgb(23, 36, 66)');
        assert.equal(await page.locator('#trial-booking-form').count(),0);
        assert.equal(await page.locator('#trial-cta-frost').count(),0);
        assert.equal(await page.locator('script[src*="trial-cta-fx"]').count(),0);
        const d=page.locator('#trial-messenger-dialog');
        const hero=page.locator('#hero-trial-cta');
        await hero.click();
        assert.ok(await d.isVisible());
        assert.equal((await d.locator('h2').innerText()).replace(/\s+/g,' '),'Пробный урок со скидкой 50%');
        assert.equal(await d.locator('.trial-messenger-actions').evaluate(el=>getComputedStyle(el).flexDirection),width===390?'column':'row');
        assert.equal(await d.evaluate(el=>el.scrollWidth>el.clientWidth),false);
        const text='Здравствуйте, хочу пробный урок со скидкой, меня зовут … :)';
        for(const [selector,origin,path] of [['.trial-wa','https://wa.me','/79880612385'],['.trial-tg','https://t.me','/D1Khl']]){
          const url=new URL(await d.locator(selector).getAttribute('href'));
          assert.equal(url.origin,origin);assert.equal(url.pathname,path);assert.equal(url.searchParams.get('text'),text);
        }
        await d.locator('.trial-close').click();
        await d.waitFor({state:'hidden'});
        assert.ok(await hero.evaluate(el=>document.activeElement===el));
        const footer=page.locator('#book-trial-cta');
        await footer.click();assert.ok(await d.isVisible());
        await page.keyboard.press('Escape');await d.waitFor({state:'hidden'});
        assert.ok(await footer.evaluate(el=>document.activeElement===el));
        for(const selector of ['.trial-wa','.trial-tg']){
          await hero.click();
          await Promise.all([page.waitForURL(/https:\/\/(wa\.me|t\.me)\//),d.locator(selector).click()]);
          assert.equal(sent.at(-1).searchParams.get('text'),text);
          await page.goto(base+'/index.html?landing=1');
        }
        assert.deepEqual(sent.map(u=>u.hostname),['wa.me','t.me']);
        console.log('PASS',engine,'landing messenger booking',width);
      }finally{await page.close();}
    }
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;server.close();});
