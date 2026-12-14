/* Test the existing shared homework workbook + opt-in chrome, not a mock UI.
   Gate is opened only by a local fixture on request; network is blocked. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://local');
  const file = path.resolve(root, '.' + url.pathname);
  if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
  try {
    let data = fs.readFileSync(file);
    const ext = path.extname(file);
    const type = { '.js':'text/javascript', '.css':'text/css', '.html':'text/html; charset=utf-8', '.svg':'image/svg+xml', '.webp':'image/webp' }[ext];
    if (ext === '.html' && url.searchParams.has('fixture')) {
      data = data.toString();
      if (!data.includes('data-fluenvia-homework')) data = data.replace('<body ', '<body data-fluenvia-homework ').replace('</head>', '<link rel="stylesheet" href="assets/fluenvia-homework.css"><script defer src="assets/fluenvia-homework.js"></script></head>');
    }
    res.writeHead(200, { 'Content-Type':type || 'application/octet-stream' }).end(data);
  } catch { res.writeHead(404).end(); }
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({executablePath:process.env.GOSTUDY_CHROME || undefined, args:['--no-sandbox']});
  try {
    for (const width of [1280, 320, 390]) {
      const page = await browser.newPage({ viewport:{width,height:800}, hasTouch:width<500 });
      await page.route('**/*', r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
      await page.goto(base+'/tiktok-a2-homework.html?fixture');
      const header = page.locator('header.fluenvia-homework-top');
      await header.waitFor({state:'attached'});
      assert.equal(await header.isVisible(), false, 'classroom gate still holds for unauthorized users');
      assert.equal(await page.locator('#lessonPages').isVisible(), false);
      await page.evaluate(() => document.body.classList.add('classroom-authorized'));
      await header.waitFor();
      const brand = header.locator('.fluenvia-homework-brand-group');
      assert.equal(await brand.locator('.lesson-brand').innerText(),'Fluenvia');
      assert.match(await brand.locator('img').getAttribute('src'),/fluenvia-brand-mark\.svg/);
      assert.ok((await brand.boundingBox()).x < (await header.getByRole('link',{name:'Домой'}).boundingBox()).x);
      const controls = page.locator('.fluenvia-homework-tabs button');
      assert.deepEqual(await controls.allTextContents().then(x=>x.map(y=>y.trim())), ['Разделы','Словарь']);
      assert.equal(await page.locator('#lessonVideo').isVisible(),false);
      assert.equal(await page.locator('.finance-chat').isVisible(),false);
      assert.equal(await page.locator('#lessonDivider').isVisible(),false);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      const sections = page.getByRole('button',{name:'Разделы',exact:true});
      assert.equal(await sections.getAttribute('aria-expanded'),'false','sections initially closed');
      assert.equal(await page.getByRole('button',{name:'Словарь',exact:true}).getAttribute('aria-expanded'),'false','dictionary initially closed');
      await sections.click();
      const navigation = page.getByRole('navigation',{name:'Разделы домашнего задания'});
      await navigation.waitFor();
      const panel = await navigation.boundingBox();
      assert.ok(panel.x>=0 && panel.x+panel.width<=width, 'popup stays onscreen');
      const parent = await header.boundingBox();
      assert.ok(panel.y>parent.y+parent.height, JSON.stringify(panel));
      if(width>800) assert.ok(panel.x<(await page.locator('.lesson').boundingBox()).x);
      const rows=navigation.getByRole('button');
      assert.ok(await rows.count()>1, 'uses existing assignments');
      await rows.nth(1).click();
      assert.equal(await page.locator('#page-1').isVisible(),true,'native workbook advances');
      assert.equal(await page.locator('#page-0').isVisible(),false);
      if(width<800) assert.equal(await sections.getAttribute('aria-expanded'),'false');
      if(await sections.getAttribute('aria-expanded')==='false') await sections.click();
      assert.equal(await rows.nth(1).getAttribute('aria-current'),'step');
      await rows.nth(1).focus();
      await page.keyboard.press('Escape');
      assert.equal(await sections.evaluate(el=>el===document.activeElement),true);
      assert.equal(await navigation.isVisible(),false);
      const exercise = page.locator('#page-1 input[type="text"], #page-1 textarea').first();
      await exercise.fill('is going to rain');
      await exercise.blur();
      await sections.click();
      await rows.nth(0).click();
      if(await sections.getAttribute('aria-expanded')==='false') await sections.click();
      await rows.nth(1).click();
      assert.equal(await exercise.inputValue(), 'is going to rain', 'answer survives section switching');
      if(width<500){
        const back=page.locator('.pager #back'), next=page.locator('.pager #next');
        const reset=page.locator('#page-1 .finance-reset');
        for(const target of [back,next,reset]){
          const box=await target.boundingBox();
          assert.ok(box.width>=44 && box.height>=44, width+'px homework tap target: '+JSON.stringify(box));
          assert.ok(box.x>=0 && box.x+box.width<=width,'target stays in the viewport horizontally');
        }
        const pager=await back.locator('..').boundingBox();
        const backBox=await back.boundingBox();
        assert.ok(backBox.y>=pager.y && backBox.y+backBox.height<=pager.y+pager.height,
          'mobile Back is not clipped by the fixed toolbar');
        assert.ok((await page.locator('.footer').boundingBox()).height>=pager.height,
          'the bottom scroll reserve is at least as tall as the toolbar');
        await back.tap({position:{x:12,y:3}});
        await page.locator('#page-0.active').waitFor();
        await next.tap({position:{x:14,y:3}});
        await exercise.waitFor();
        assert.equal(await exercise.inputValue(),'is going to rain','navigation taps preserve the answer');
        await reset.tap({position:{x:4,y:22}});
        assert.equal(await exercise.inputValue(),'','reset still clears only through the existing control');
      }

      await page.getByRole('button',{name:'Словарь',exact:true}).click();
      await page.locator('#lessonDictionary[open]').waitFor();
      assert.equal(await navigation.isVisible(),false,'one panel open at a time');
      await page.getByRole('button',{name:'Словарь',exact:true}).click();
      assert.equal(await page.locator('#lessonDictionary').isVisible(),false,'clicking again collapses dictionary');
      await page.getByRole('button',{name:'Словарь',exact:true}).click();
      await page.getByRole('button',{name:'Свернуть панель'}).click();
      assert.equal(await page.locator('#lessonDictionary').isVisible(),false);
      assert.match(await header.getByRole('link',{name:'Домой'}).getAttribute('href'),/student-tiktok-a2/);
      if(process.env.FLUENVIA_HOMEWORK_SCREENSHOTS) await page.screenshot({path:'/tmp/fluenvia-homework-'+width+'.png'});
      await page.close();
      console.log('PASS shared homework toolbar, section switching and auth gate at '+width+'px');
    }
    for (const width of [1280, 320]) {
      const page=await browser.newPage({viewport:{width,height:800},hasTouch:width<500});
      await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
      await page.goto(base+'/business-ai-finance-b2-02-homework.html');
      const header=page.locator('header.fluenvia-homework-top');
      await header.waitFor();
      assert.equal(await header.locator('.lesson-brand').innerText(),'Fluenvia');
      assert.equal(await header.locator('.fluenvia-homework-course').textContent(),'AI in Finance · B2');
      const home=header.getByRole('link',{name:'Домой'});
      assert.equal(await home.getAttribute('href'),'student-business-ai-finance.html');
      assert.ok((await header.locator('.lesson-brand').boundingBox()).x<(await home.boundingBox()).x);
      assert.ok((await header.boundingBox()).height<=56);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      assert.equal(await page.locator('#lessonVideo,.finance-chat').count(),0);
      assert.equal(await page.locator('#homework-root').innerHTML(),'','unauthenticated homework content is not shown');
      await page.close();
    }
    console.log('PASS Michael homework: compact Fluenvia header and no private exercises without access');
    const student='10000000-0000-4000-8000-000000000001';
    const teacher='10000000-0000-4000-8000-000000000002';
    const outsider='10000000-0000-4000-8000-000000000003';
    for (const width of [1280,390]) {
      const page=await browser.newPage({viewport:{width,height:844},hasTouch:width<500,isMobile:width<500});
      await page.addInitScript(id => sessionStorage.setItem('gostudy-cloud-session-v1',JSON.stringify({
        user:{id},access_token:id,expires_at:Date.now()+3600000
      })),student);
      let wordReads=0;
      let releasePublished;
      const heldPublication=new Promise(resolve=>{releasePublished=resolve;});
      await page.route('**/*',async route=>{
        const request=route.request(),url=new URL(request.url());
        if(url.origin===base || url.protocol==='data:') return route.continue();
        if(!url.hostname.endsWith('.supabase.co')) return route.abort();
        const headers={'access-control-allow-origin':base,'access-control-allow-methods':'GET, POST, OPTIONS',
          'access-control-allow-headers':request.headers()['access-control-request-headers']||'authorization, apikey, content-type'};
        if(request.method()==='OPTIONS')return route.fulfill({status:204,headers});
        const resource=url.pathname.split('/').at(-1);
        let json=[];
        if(resource==='user') json={id:student};
        if(resource==='gostudy_finance_room') json=[{student_id:student,teacher_id:teacher}];
        if(resource==='gostudy_homework_published'){
          await heldPublication;
          json=[{exercise_ids:['finance2-warmup-trust','finance2-vocab-01']}];
        }
        if(resource==='gostudy_finance_events'){
          assert.equal(request.method(),'GET');
          assert.equal(url.searchParams.get('kind'),'eq.word');
          wordReads++;
          json=[{seq:1,payload:{en:'forecast',ru:'прогноз'}},{seq:2,payload:{en:'obsolete',ru:'устаревший'}},{seq:3,payload:{en:'obsolete',ru:'устаревший',removed:true}}];
        }
        return route.fulfill({status:200,headers,json});
      });
      await page.goto(base+'/business-ai-finance-b2-02-homework.html',{waitUntil:'domcontentloaded'});
      const loader=page.locator('#fluenviaEntryLoading');
      try {
        await loader.getByText('Getting ready…',{exact:true}).waitFor();
        assert.equal(await loader.locator('.lesson-loading-track').evaluate(el=>getComputedStyle(el,'::before').animationName),'fluenvia-entry-sweep');
        assert.equal(await page.locator('#homework-status').isVisible(),false);
      } finally {releasePublished();}
      await loader.waitFor({state:'hidden'});

      const sections=page.getByRole('button',{name:'Разделы',exact:true});
      const dictionary=page.getByRole('button',{name:'Словарь',exact:true});
      await sections.waitFor();
      assert.equal(await sections.getAttribute('aria-expanded'),'false');
      assert.equal(await dictionary.getAttribute('aria-expanded'),'false');
      assert.equal(wordReads,0);
      await sections.click();
      assert.equal(await page.getByRole('navigation',{name:'Разделы домашнего задания'}).getByRole('button').count(),2);
      await dictionary.click();
      await page.locator('#fluenviaHomeworkWords').getByText('forecast',{exact:true}).waitFor();
      assert.equal(await page.getByText('obsolete',{exact:true}).count(),0);
      assert.equal(await sections.getAttribute('aria-expanded'),'false');
      await dictionary.click();
      assert.equal(await page.locator('#fluenviaHomeworkWords').isVisible(),false);
      assert.equal(wordReads,1);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      await page.close();
    }
    console.log('PASS published Finance homework toggle, sections and actual read-only dictionary UI');
    const routePath='/engineering-c1-01-homework.html';
    const cabinet='student-engineering-c1.html';
    const payload={
      title:'Synthetic engineering homework', cabinet, course:'engineering-c1',
      key:'synthetic-engineering-homework', wordsKey:'synthetic-engineering-words',
      answerNamespace:'fixture-hw:',
      steps:[
        {id:'fixture-start',title:'Start',type:'note',instruction:'Synthetic exercise'},
        {id:'fixture-writing',title:'Writing',type:'write',instruction:'Synthetic writing task'}
      ]
    };
    for (const uid of [null,outsider,student,teacher]) {
      const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
      const errors=[]; page.on('pageerror',err=>errors.push(err.message));
      if(uid) await page.addInitScript(id=>{
        sessionStorage.setItem('gostudy-cloud-session-v1',JSON.stringify({
          user:{id},access_token:id,expires_at:Date.now()+3600000
        }));
      },uid);
      let materialReads=0;
      const member=uid===student||uid===teacher;
      await page.route('**/*',route=>{
        const request=route.request(), url=new URL(request.url());
        if(url.origin===base || url.protocol==='data:') return route.continue();
        assert.ok(!url.hostname.endsWith('8x8.vc'),'homework never loads video');
        if(!url.hostname.endsWith('.supabase.co')) return route.abort();
        const headers={'access-control-allow-origin':base,'access-control-allow-methods':'GET, POST, OPTIONS',
          'access-control-allow-headers':request.headers()['access-control-request-headers'] || 'authorization, apikey, content-type'};
        if(request.method()==='OPTIONS') return route.fulfill({status:204,headers});
        const json=(json,status=200)=>route.fulfill({status,json,headers});
        if(url.pathname==='/auth/v1/user') return uid?json({id:uid}):json({},401);
        if(url.pathname.endsWith('/gostudy_classroom_rooms')) return json(member?[{student_id:student,teacher_id:teacher}]:[]);
        if(url.pathname.endsWith('/gostudy_private_lessons')){
          materialReads++;
          return json(member?[{student_id:student,teacher_id:teacher,lesson_payload:payload}]:[]);
        }
        return json([]);
      });
      await page.goto(base+routePath+(uid===teacher?'?classStudent='+student:''));
      if(!member){
        await page.locator('#gostudyAccessGate').waitFor();
        await page.evaluate(()=>window.GoStudyPrivateAccess.ready);
        assert.equal(await page.locator('#lesson-data').count(),0);
        assert.equal(await page.locator('header.fluenvia-homework-top').count(),0);
        assert.equal(materialReads,0);
      } else {
        const header=page.locator('header.fluenvia-homework-top');
        await header.waitFor();
        await page.locator('#lessonPages .page.active').waitFor();
        const sections=page.getByRole('button',{name:'Разделы',exact:true});
        await sections.click();
        await page.locator('#lessonSections').getByRole('button',{name:'Writing'}).click();
        assert.equal(await page.locator('#page-1').isVisible(),true);
        await page.getByRole('button',{name:'Словарь',exact:true}).click();
        await page.locator('#lessonDictionary[open]').waitFor();
        assert.equal(await header.getByRole('link',{name:'Домой'}).getAttribute('href'),uid===teacher?'gostudy-teacher.html':cabinet);
        assert.equal(await page.locator('#lessonVideo').isVisible(),false);
        assert.equal(await page.locator('.finance-chat').isVisible(),false);
        assert.equal(materialReads,1);
      }
      assert.deepEqual(errors,[]);
      await page.close();
    }
    console.log('PASS private Engineering homework: student/teacher, native controls, anonymous and unrelated deny');

    // Exercise the actual deployed private wrappers with synthetic backend
    // responses. A visible Playwright locator alone misses clipped content.
    const privateHomeworks = fs.readdirSync(root).filter(name => {
      if (!name.endsWith('.html') || !name.includes('homework')) return false;
      const html = fs.readFileSync(path.join(root,name),'utf8');
      return html.includes('data-fluenvia-homework') && html.includes('data-lesson-slug=');
    });
    assert.ok(privateHomeworks.includes('art-b1-06-homework.html'));
    assert.ok(privateHomeworks.includes('general-english-b1-01-homework.html'));
    assert.ok(privateHomeworks.includes('general-english-a1-01-to-be-homework.html'));
    for (const file of privateHomeworks) {
      const singlePage = file === 'general-english-a1-01-to-be-homework.html';
      const html = fs.readFileSync(path.join(root,file),'utf8');
      const config = JSON.parse(html.match(/id="private-access-config">([^<]+)/)[1]);
      // No real credentials: the exact statically accepted IDs are used only
      // inside this fixture; all backend traffic is intercepted and synthetic.
      const uid = config.allowedUserIds?.[0] || student;
      const owner = config.allowedUserIds?.[1] || teacher;
      const cabinet = file.startsWith('art-') ? 'student-art-b1.html' : 'student-general-english-b1.html';
      const slug = html.match(/data-lesson-slug="([^"]+)"/)[1];
      const widths=file==='general-english-b1-01-homework.html'?[1280,320,390]:[1280,390];
      for(const width of widths) {
        const page=await browser.newPage({viewport:{width,height:810},hasTouch:width<500});
        await page.addInitScript(id=>sessionStorage.setItem('gostudy-cloud-session-v1',JSON.stringify({
          user:{id},access_token:'fixture-only',expires_at:Date.now()+3600000
        })),uid);
        await page.route('**/*',r=>{
          const req=r.request(),url=new URL(req.url());
          if(url.origin===base||url.protocol==='data:') return r.continue();
          assert.ok(!url.hostname.endsWith('8x8.vc'),'homework must not load video');
          if(!url.hostname.endsWith('.supabase.co')) return r.abort();
          const headers={'access-control-allow-origin':base,'access-control-allow-methods':'GET, POST, OPTIONS',
            'access-control-allow-headers':req.headers()['access-control-request-headers']||'authorization, apikey, content-type'};
          if(req.method()==='OPTIONS') return r.fulfill({status:204,headers});
          let json=[];
          if(url.pathname==='/auth/v1/user') json={id:uid};
          if(url.pathname.endsWith('/gostudy_classroom_rooms')||url.pathname.endsWith('/gostudy_finance_room'))
            json=[{id:'20000000-0000-4000-8000-000000000001',student_id:uid,teacher_id:owner}];
          if(url.pathname.endsWith('/gostudy_private_lessons')){
            assert.equal(url.searchParams.get('slug'),'eq.'+slug);
            assert.equal(url.searchParams.get('published'),'eq.true');
            json=[{student_id:uid,teacher_id:owner,lesson_payload:{...payload,cabinet,
              title:'Homework layout fixture',key:'layout-fixture',steps:[
                {id:'layout-one',type:'write',title:'First exercise',instruction:'Write one sentence.'},
                {id:'layout-two',type:'write',title:'Second exercise',instruction:'Write another sentence.'},
                ...(singlePage ? [{id:'layout-three',type:'gap',title:'Pick a word',items:[['I ___ here.',['am','is','are'],0]]}] : [])
              ]}}];
          }
          return r.fulfill({status:200,headers,json});
        });
        try {
          await page.goto(base+'/'+file);
          const tabs=page.locator('.fluenvia-homework-tabs');
          const first=page.locator('#page-0.active textarea').first();
          await first.waitFor({timeout:8000});
          await tabs.waitFor();
          const [tabBox,wordBox,lessonBox,exerciseBox]=await Promise.all([
            tabs.boundingBox(),tabs.getByRole('button',{name:'Словарь'}).boundingBox(),
            page.locator('.layout>.lesson').boundingBox(),first.boundingBox()
          ]);
          assert.ok(exerciseBox.y>=0 && exerciseBox.y+exerciseBox.height<=810,
            file+' first exercise must actually be onscreen when opening: '+JSON.stringify(exerciseBox));
          assert.ok(wordBox.x+wordBox.width-tabBox.x<245,file+' controls are grouped at the left');
          if(singlePage){
            assert.equal(await page.locator('.pager:visible').count(),0);
            assert.equal(await page.locator('#lessonPages .page:visible').count(),3);
            assert.equal(await page.locator('#page-0 h2').textContent(),'Задание 1. First exercise');
            assert.equal(await page.locator('#page-2 summary').textContent(),'Выбрать');
          }
          if(width<500){
            const touchTargets = singlePage ? ['#page-0 .finance-reset'] : ['.pager #next','#page-0 .finance-reset'];
            for(const selector of touchTargets){
              const target=await page.locator(selector).boundingBox();
              assert.ok(target?.width>=44 && target?.height>=44,
                file+' '+width+'px '+selector+' touch area: '+JSON.stringify(target));
            }
          }

          if(width>800) {
            assert.ok(tabBox.x+tabBox.width<lessonBox.x,file+' tabs and tasks occupy separate columns');
            assert.ok(lessonBox.y<=tabBox.y+24,file+' homework aligns with the top of the sidebar');
          } else assert.ok(tabBox.y+tabBox.height<=lessonBox.y,file+' mobile uses compact left-aligned tabs before tasks');
          await first.fill('My answer survives switching.');
          const sections=tabs.getByRole('button',{name:'Разделы'});
          await sections.click();
          await page.locator('#lessonSections').getByRole('button',{name:'Second exercise'}).click();
          await page.locator('#page-1.active textarea').first().waitFor();
          if(singlePage){
            await page.waitForFunction(()=>document.activeElement?.id==='homework-task-1');
            assert.equal(await page.locator('#page-0 textarea').first().isVisible(),true);
          }
          if(await sections.getAttribute('aria-expanded')==='false')await sections.click();
          await page.locator('#lessonSections').getByRole('button',{name:'First exercise'}).click();
          assert.equal(await first.inputValue(),'My answer survives switching.');
          assert.equal(await page.locator('#lessonVideo,.finance-chat').filter({visible:true}).count(),0);
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        } finally {await page.close();}
      }
      console.log('PASS actual private homework wrapper with first exercise onscreen at desktop and mobile: '+file);
    }

  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>server.close());
