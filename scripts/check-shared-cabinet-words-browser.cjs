/* Real lesson and cabinet paths; synthetic authorized contexts, no live backend. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'..');
const student='10000000-0000-4000-8000-000000000001';
const teacher='10000000-0000-4000-8000-000000000002';
const other='10000000-0000-4000-8000-000000000003';
const words=['arrange','suggest','available','confirm','reschedule'].map(en=>({en,ru:'пример '+en}));
const mime={'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp'};
const server=http.createServer(async(req,res)=>{
  const file=path.resolve(root,'.'+new URL(req.url,'http://test').pathname);
  if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
  try{res.setHeader('content-type',mime[path.extname(file)]||'text/html; charset=utf-8');res.end(await fs.readFile(file));}
  catch{res.writeHead(404).end();}
});
async function scenario(browser,base,course,withTeacher) {
  const stories=course==='general-english-b1-stories';
  const cabinet='/student-'+course+'.html', lesson=course+'-01.html';
  const settings=JSON.parse((await fs.readFile(path.join(root,cabinet),'utf8')).split('id="cabinet-settings">')[1].split('</script>')[0]);
  const rooms=[[student,'synthetic-room-1'],[other,'synthetic-room-2']].map(([student_id,id])=>({id,student_id,teacher_id:teacher,student_label:'Test learner',course,lesson_path:settings.lesson}));
  const events = new Map(rooms.map(({id})=>[id,[]]));
  const errors=[];
  let studentWordReads=0,teacherWrites=0,seq=0;
  async function open(actor,viewport={width:390,height:844}) {
    const context=await browser.newContext({viewport,isMobile:viewport.width===390,hasTouch:viewport.width===390});
    await context.addInitScript(({id,teacher,student,course,stories})=>{
      const auth={access_token:id,refresh_token:'test',expires_at:Date.now()+3600000,user:{id,email:'fixture@example.test'}};
      localStorage.setItem(id===teacher?'gostudy-teacher-session-v1':'gostudy-student-session-v1',JSON.stringify(auth));
      sessionStorage.setItem('gostudy-cloud-session-v1',JSON.stringify(auth));
      if(stories&&id===student) {
        localStorage.setItem('gostudy-cloud:'+id+':gostudy-vocabulary-'+course+'-v1',JSON.stringify({revision:1,dirty:false,value:JSON.stringify({removed:['arrange']})}));
      }
      // Freeze cabinet background polling. Newly submitted words must be pulled
      // by clicking training, not by luck/timing the regular background tick.
      const interval=window.setInterval;
      window.setInterval=(fn,ms,...args)=>[4000,20000].includes(ms)?1:interval(fn,ms,...args);
    },{id:actor,teacher,student,course,stories});
    await context.route('**/*',async route=>{
      const req=route.request(),u=new URL(req.url()),p=u.pathname,s=u.searchParams;
      if(u.origin===base)return route.continue();
      if(!u.hostname.endsWith('.supabase.co'))return route.abort();
      const send=(data,status=200)=>route.fulfill({status,json:data});
      assert.equal(req.headers().authorization,'Bearer '+actor);
      if(p.endsWith('/auth/v1/user'))return send({id:actor,email:'fixture@example.test'});
      if(p.endsWith('/gostudy_my_destinations'))return send([{course}]);
      if(p.endsWith('/gostudy_current_cabinet_assignments')){
        assert.equal(s.get('p_student_id'),actor);
        return send([{student_id:actor,course,source:'cabinet_assignment',lesson_path:settings.lesson,title:settings.title,homework_path:null,homework_title:null}]);
      }
      if(p.endsWith('/gostudy_classroom_rooms')){
        const relevant=rooms.filter(r=>(actor===teacher||r.student_id===actor)&&s.get('student_id')==='eq.'+r.student_id&&s.get('course')==='eq.'+r.course);
        if(actor!==teacher && req.frame().url().includes(cabinet) && s.get('select')==='id,teacher_id,student_id,student_label')assert.ok(!s.has('lesson_path'),'a cabinet word request must not bind a course room to an assignment URL');
        return send(relevant);
      }
      if(p.endsWith('/gostudy_classroom_events')){
        const id=s.get('room_id')?.slice(3);
        if(!rooms.some(r=>r.id===id&&(actor===teacher||r.student_id===actor)))return send([],403);
        if(actor===student)studentWordReads++;
        const kind=s.get('kind');
        if(actor!==teacher && req.frame().url().includes(cabinet))assert.equal(kind,'in.(word,word_mastered)','cabinet must not fetch chat or answers');
        return send(events.get(id).filter(e=>e.seq>Number(s.get('seq')?.slice(3)||0)&&(!kind||e.kind==='word'||e.kind==='word_mastered')));
      }
      if(p.endsWith('/gostudy_classroom_send')){
        const ev=req.postDataJSON();
        assert.ok(actor===teacher||actor===student);assert.equal(ev.p_room,rooms[0].id);
        if(ev.p_kind==='word'&&ev.p_payload.en==='rejected-fixture'){
          return send(false);
        }
        if(ev.p_kind==='word'&&actor===teacher)teacherWrites++;
        events.get(ev.p_room).push({actor,seq:++seq,kind:ev.p_kind,payload:ev.p_payload});
        return send(true);
      }
      if(p.endsWith('/gostudy_assignment_overrides'))return send([]);
      if(p.endsWith('/gostudy_travel_a2_my_words'))return send(actor===student ? [{en:'arrange',ru:'legacy duplicate'},{en:'window',ru:'окно'}] : []);
      if(p.endsWith('/course_workbook_read')||p.endsWith('/gostudy_tiktok_a2_my_words'))return send([]);
      return send([]);
    });
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    return [context,page];
  }
  const [learnerContext,learner]=await open(student),[otherContext,another]=await open(other);
  let teacherContext;
  try{
    await learner.goto(base+cabinet,{waitUntil:'domcontentloaded'});
    await learner.locator('#practiceCard').waitFor();
    await learner.waitForFunction(()=>window.FinanceLive?.connected(),null,{timeout:6500});
    assert.equal(await learner.locator('#cabinet-status:visible').count(),0,'cabinet must not display the catalogCourse error');
    // Put a chat event in the same room; only vocabulary can enter training.
    events.get(rooms[0].id).push({actor:teacher,seq:++seq,kind:'chat',payload:{en:'not a word',ru:'not a translation'}});
    const before=studentWordReads;
    if(withTeacher) {
      let teacherPage;
      [teacherContext,teacherPage]=await open(teacher,{width:1366,height:900});
      await teacherPage.goto(base+'/'+lesson+'?classStudent='+student,{waitUntil:'domcontentloaded'});
      await teacherPage.waitForFunction(()=>window.FinanceLive?.teacher(),null,{timeout:6500});
      if(stories){
        const pupilLesson=await learnerContext.newPage();
        await pupilLesson.goto(base+'/'+lesson,{waitUntil:'domcontentloaded'});
        await pupilLesson.waitForFunction(()=>window.FinanceLive?.connected(),null,{timeout:6500});
        await pupilLesson.locator('#openLessonDictionary').click();
        await pupilLesson.locator('#dictionarySource').fill('student-fixture');
        await pupilLesson.locator('#dictionaryTranslation').fill('слово ученика');
        await pupilLesson.locator('#dictionaryAddForm button[type=submit]').click();
        await pupilLesson.locator('#myWords').getByText('student-fixture',{exact:true}).waitFor();
        await pupilLesson.close();
      }
      await teacherPage.locator('#openLessonDictionary').click();
      if(stories){
        await teacherPage.locator('#dictionarySource').fill('rejected-fixture');
        await teacherPage.locator('#dictionaryTranslation').fill('сбой записи');
        await teacherPage.locator('#dictionaryAddForm button[type=submit]').click();
        await teacherPage.locator('#dictionaryAddForm button[type=submit]').waitFor({state:'visible'});
        await teacherPage.waitForFunction(()=>!document.querySelector('#dictionaryAddForm button[type=submit]').disabled);
        assert.equal(await teacherPage.locator('#dictionarySource').inputValue(),'rejected-fixture','failed write must not clear the input');
        assert.match(await teacherPage.locator('#wordSaveError').innerText(),/Слово не сохранено/);
        assert.equal(await teacherPage.locator('#finance-toast').isVisible(),false,'failed write must not confirm success');
      }
      for(const {en,ru} of words){
        await teacherPage.locator('#dictionarySource').fill(en);
        await teacherPage.locator('#dictionaryTranslation').fill(ru);
        await teacherPage.locator('#dictionaryAddForm button[type=submit]').click();
        await teacherPage.waitForFunction(()=>document.querySelector('#dictionarySource').value==='');
      }
      await teacherPage.waitForFunction(expected=>window.FinanceLive?.words().length===expected,stories?6:5,{timeout:6500});
      assert.equal(teacherWrites,5);
    } else {
      events.get(rooms[0].id).push(...words.map(payload=>({actor:teacher,seq:++seq,kind:'word',payload})));
    }
    await learner.locator('#practiceCard').click();
    const wordItems=learner.locator('#wordsList li');
    await wordItems.first().waitFor({timeout:5000});
    assert.equal(await wordItems.count(),course==='travel-a2'||stories?6:5);
    assert.equal(await learner.locator('#words .gostudy-teacher-words').count(),0,'a student cabinet must not mount a second teacher list');
    assert.equal(await wordItems.filter({hasText:'legacy duplicate'}).count(),0,'current room translation wins over a legacy duplicate');
    assert.ok(studentWordReads>before,'training click must read fresh words without waiting for polling');
    await learner.locator('#practiceFromWords').click();
    await learner.locator('[data-practice-all]').click();
    await learner.locator('#practiceDialog[open] #practiceQuestion').waitFor();
    assert.match(await learner.locator('#practiceDialog .practice-progress').innerText(),course==='travel-a2'||stories?/1\D+6/:/1\D+5/);

    // Even a supplied classroom query parameter cannot target another student.
    await another.goto(base+cabinet+'?classStudent='+student,{waitUntil:'domcontentloaded'});
    await another.locator('#practiceCard').click();
    await another.locator('#words[open]').waitFor();
    assert.equal(await another.locator('#wordsList li').count(),0);
    assert.deepEqual(errors,[]);
    console.log(course+': five fresh words in training; another student sees none');
  }finally{
    await Promise.all([learnerContext.close(),otherContext.close(),teacherContext?.close()]);
  }
}
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.GOSTUDY_CHROME||undefined,args:['--no-sandbox']});
  try {
    for(const course of ['general-english-b1','general-english-b1-stories','tiktok-a2','travel-a2'])
      await scenario(browser,base,course,course==='general-english-b1'||course==='general-english-b1-stories');
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
