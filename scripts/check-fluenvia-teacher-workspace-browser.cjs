/* Exercise the real shared teacher entry with two synthetic roles and no live backend. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const server = http.createServer((req,res) => {
  const pathname = new URL(req.url,'http://localhost').pathname;
  const file = path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
  if (!file.startsWith(root+path.sep)) return res.writeHead(403).end();
  try {
    const body = fs.readFileSync(file);
    res.writeHead(200,{'Content-Type':types[path.extname(file)] || 'application/octet-stream'}).end(body);
  } catch {
    res.writeHead(404).end();
  }
});

(async () => {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const base = 'http://127.0.0.1:'+server.address().port;
  const teacherId = '10000000-0000-4000-8000-000000000001';
  const namedId = '10000000-0000-4000-8000-000000000002';
  const noEmailId = '10000000-0000-4000-8000-000000000003';
  const unassignedId = '10000000-0000-4000-8000-000000000004';
  const financeId = '10000000-0000-4000-8000-000000000006';
  const legacyId = '10000000-0000-4000-8000-000000000007';
  const assignedId = '10000000-0000-4000-8000-000000000005';
  const browser = await chromium.launch({executablePath:process.env.GOSTUDY_CHROME || undefined});
  try {
    for(const assigned of [false,true]) {
      for(const width of [1280,350]) {
        const ctx = await browser.newContext({viewport:{width,height:850}});
        try {
          const errors = [];
          const page = await ctx.newPage();
          page.on('pageerror',error=>errors.push(error.message));
          const called = new Set();
          await ctx.route('**/*',route=>{
            const req=route.request(),url=new URL(req.url());
            if(url.origin===base)return route.continue();
            if(!url.hostname.endsWith('.supabase.co'))return route.abort();
            const headers={
              'access-control-allow-origin':base,
              'access-control-allow-methods':'GET, POST, OPTIONS',
              'access-control-allow-headers':req.headers()['access-control-request-headers'] || 'authorization, apikey, content-type'
            };
            if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
            const name=url.pathname.split('/').at(-1);
            called.add(name);
            let json=[];
            if(name==='token')json={user:{id:teacherId,email:'teacher@example.test'},access_token:'mock-teacher',refresh_token:'mock-refresh',expires_in:3600};
            else if(name==='gostudy_my_destinations')json=[{course:assigned?'teacher-assigned':'teacher'}];
            else if(name==='gostudy_classroom_rooms'&&url.searchParams.get('course')===('eq.english-placement')){
              json=[{student_id:assignedId,student_label:'Алла (тест)'}];
            }else if(name==='gostudy_classroom_rooms'&&url.searchParams.get('course')==='eq.general-english-b2'){
              json=[
                {student_id:namedId,student_label:'Ученик Имя'},
                {student_id:noEmailId,student_label:'Имя без адреса'},
                ...Array.from({length:12},(_,i)=>({student_id:'10000000-0000-4000-8001-'+String(i+1).padStart(12,'0'),student_label:'Тестовый ученик '+(i+1)}))
              ];
            }else if(name==='gostudy_finance_room')json=[{student_id:financeId}];
            else if(name==='gostudy_legacy_teacher_view' && req.postDataJSON()?.p_course==='ielts_reading')json=[
              {id:legacyId,label:'Legacy (test)',email:'obsolete@example.test'}
            ];
            else if(name==='gostudy_teacher_student_emails')json=[
              {id:namedId,email:'very-long-student-address@example.test'},
              {id:financeId,email:'finance-login@example.test'},
              {id:assignedId,email:'placement-login@example.test'},
              {id:legacyId,email:'new-login@example.test'}
            ];
            else if(name==='gostudy_students_without_course')json=[{id:unassignedId,email:'no-name@example.test'}];
            return route.fulfill({status:200,headers,json});
          });

          const target = process.env.FLUENVIA_CANONICAL_TEST === '1' ? '/teacher/students/' : '/gostudy-teacher.html';
          await page.goto(base+target);
          await page.locator('#teacher-email').fill('teacher@example.test');
          await page.locator('#teacher-password').fill('fictional-password');
          await page.locator('#teacher-login button').click();
          const rows=page.locator('#teacher-student-list .teacher-student-row');
          await page.waitForFunction(expected=>document.querySelectorAll('#teacher-student-list .teacher-student-row').length===expected,assigned?1:18);
          if(width<760)await page.locator('#teacher-mobile-picker').click();
          await rows.first().waitFor({state:'visible'});
          assert.equal(await page.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(248, 247, 249)');
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,'no page overflow');
          assert.equal(await page.locator('#teacher-add-student').isVisible(),!assigned);
          if(assigned) {
            assert.equal(await rows.first().locator('.teacher-student-identity').innerText(),'Алла (тест)');
            assert.equal(called.has('gostudy_teacher_student_emails'),false,'assigned teacher keeps current permissions');
            assert.equal(called.has('gostudy_students_without_course'),false,'assigned teacher does not see owner-only students');
          } else {
            const identity=rows.filter({hasText:'Ученик Имя'}).locator('.teacher-student-identity');
            assert.equal(await identity.locator('strong').innerText(),'Ученик Имя');
            assert.equal(await identity.locator('small').innerText(),'very-long-student-address@example.test');
            assert.equal(await identity.evaluate(el=>el.querySelector('small').getBoundingClientRect().top>=el.querySelector('strong').getBoundingClientRect().bottom),true,'email below name');
            assert.equal(await rows.filter({hasText:'Имя без адреса'}).locator('.teacher-student-identity').innerText(),'Имя без адреса');
            assert.equal(await rows.filter({hasText:'Михаил'}).locator('.teacher-student-email').innerText(),'finance-login@example.test');
            assert.equal(await rows.filter({hasText:'Алла (тест)'}).locator('.teacher-student-email').innerText(),'placement-login@example.test');
            assert.equal(await rows.filter({hasText:'Legacy (test)'}).locator('.teacher-student-email').innerText(),'new-login@example.test');
            assert.equal(await page.getByText('obsolete@example.test').count(),0,'historical roster email is never shown as current login');
            assert.equal(await rows.last().locator('.teacher-student-identity strong').innerText(),'Ученик');
            assert.equal(await rows.last().locator('.teacher-student-email').innerText(),'no-name@example.test');
            assert.equal(await rows.last().locator('.teacher-student-no-course').innerText(),'Без курса');
            if(width>760){
              const list=page.getByRole('region',{name:'Список учеников'});
              assert.ok(await list.evaluate(el=>el.scrollHeight>el.clientHeight),'The roster is longer than its visible scroll area');
              const search=page.locator('#teacher-student-search');
              await list.hover();
              const searchBox=await search.boundingBox();
              await page.mouse.wheel(0,1200);
              await page.waitForFunction(()=>document.querySelector('#teacher-student-list').scrollTop>0);
              assert.equal((await search.boundingBox()).y,searchBox.y,'Only the roster scrolls, not its search controls');
            } else {
              const sheet=page.locator('#teacher-roster-sheet');
              assert.ok(await sheet.evaluate(el=>el.scrollHeight>el.clientHeight),'The mobile picker also scrolls');
            }
            await rows.last().scrollIntoViewIfNeeded();
            await page.locator('#teacher-student-search').fill('very-long-student');
            assert.equal(await rows.count(),1,'email search still works');
          }
          assert.equal(await rows.first().locator('.teacher-enter-class').isVisible(),true,'class link preserved');
          await rows.first().locator('.teacher-student-profile').click();
          if(width<760)assert.equal(await page.locator('#teacher-roster-sheet').isVisible(),false);
          await page.locator('#teacher-homework-tab').click();
          assert.equal(await page.locator('#teacher-homework-panel').isVisible(),true);
          await page.locator('#teacher-words-tab').click();
          assert.equal(await page.locator('#teacher-words-panel').isVisible(),true);
          assert.equal(new URL(page.url()).pathname,target,'teacher route remains stable after sign-in');
          assert.deepEqual(errors,[]);
          console.log('PASS '+(assigned?'assigned teacher':'primary teacher')+' at '+width+'px');
        }finally{await ctx.close();}
      }
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
