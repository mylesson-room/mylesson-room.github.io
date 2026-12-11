import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readAssignmentContext,selectAssignmentContext,assignmentContextMessage,loadPublicAssignmentDocument}
  from '../supabase/functions/fluenvia-ai-chat/assignment-context.mjs';

const student='12345678-1234-1234-1234-123456789012';
const other='87654321-4321-4321-4321-210987654321';
const role='country-house';
const row={student_id:student,course:role,source:'cabinet_assignment',lesson_path:'hotel.html',
  title:'A Hotel Stay',homework_path:'homework.html',homework_title:'A Quieter Room'};
const doc=(title)=>({title, steps:['First','Second','Third'].map((t,i)=>({title:t,
  source:['Passage '+t,'Answer key: SECRET_INLINE'],
  items:[['Ask politely for a towel',['SECRET_OPTION'],0]],
  teacherNotes:'SECRET_TEACHER',html:'SECRET_HTML',audio:{transcript:'SECRET_TRANSCRIPT'},
  answers:['SECRET_ANSWER'],instruction:'Read the text.'}))});
const html = payload => '<body><script type="application/json" id="lesson-data">'+JSON.stringify(payload)+'</script></body>';
function make(opts={}) {
  const calls=[];
  const state={row,...opts};
  const fetcher=async (raw,options)=>{
    const u=new URL(raw);calls.push({u,options});
    if(u.origin==='https://fluenvia.ru'){
      assert.equal(options.redirect,'error');
      assert.equal(new Headers(options.headers).has('authorization'),false);
      assert.equal(new Headers(options.headers).has('apikey'),false);
      const s=state.html?.[u.pathname]??html(doc(u.pathname));
      return new Response(s,{headers:{'content-type':'text/html; charset=utf-8'}});
    }
    assert.equal(u.origin,'https://db.example');
    assert.equal(options.headers.authorization,'Bearer student');
    assert.equal(options.headers.apikey,'anon');
    if(u.pathname.includes('/rpc/')){
      assert.equal(u.searchParams.get('p_student_id'),student);
      return Response.json(state.rows??[state.row]);
    }
    if(u.pathname.endsWith('/gostudy_homework_published')) return Response.json(state.published??[]);
    assert.equal(u.pathname,'/rest/v1/gostudy_private_lessons');
    assert.equal(u.searchParams.get('student_id'),'eq.'+student);
    assert.equal(u.searchParams.get('published'),'eq.true');
    return Response.json(state.privateRows??[]);
  };
  const get=(over={})=>readAssignmentContext({base:'https://db.example',anon:'anon',bearer:'Bearer student',
    studentId:student,courses:[role],fetcher,...over});
  return {get,calls,state};
}
test('homework section in Russian, including standalone Cyrillic ДЗ, exposes learner-facing data only',async()=>{
  const context=await make().get();
  const result=selectAssignmentContext(context,'поясни раздел №3 из ДЗ');
  assert.equal(result.status,'section');assert.equal(result.kind,'homework');
  assert.equal(result.section.title,'Third');
  const encoded=assignmentContextMessage(context,'section 3 of my homework');
  assert.match(encoded,/Passage Third/);
  assert.match(encoded,/Ask politely for a towel/);
  assert.doesNotMatch(encoded,/SECRET|teacherNotes|answers|authorization|student_id/);
});
test('lesson scope and page number select lesson not homework',async()=>{
  const ctx=await make().get();
  assert.equal(selectAssignmentContext(ctx,'Explain lesson page #3').kind,'lesson');
  assert.equal(selectAssignmentContext(ctx,'Что на странице 2 урока?').section.number,2);
});
test('ambiguous section does not disclose either section, including mixed explicit scope',async()=>{
  const ctx=await make().get();
  for(const prompt of ['explain Section 3','explain section 3 in the lesson or homework']){
    const s=selectAssignmentContext(ctx,prompt);
    assert.deepEqual(s,{status:'ambiguous_section',number:3});
    assert.doesNotMatch(assignmentContextMessage(ctx,prompt),/Passage/);
  }
});
test('missing section and absent homework are explicit, not invented',async()=>{
  const ctx=await make().get();
  assert.equal(selectAssignmentContext(ctx,'Where is homework section 9?').status,'missing_section');
  const empty=await make({row:{...row,homework_path:null,homework_title:null}}).get();
  assert.equal(selectAssignmentContext(empty,'What is the homework?').status,'not_assigned');
});
test('fresh canonical assignment read after teacher changes lesson, no cache or old material',async()=>{
  const {get,state,calls}=make();
  const old=await get();assert.equal(old.lesson.title,'A Hotel Stay');
  state.row={...row,title:'Rail travel',lesson_path:'rail.html',homework_path:null};
  const now=await get();assert.equal(now.lesson.title,'Rail travel');
  assert.equal(calls.filter(c=>c.u.pathname.includes('/rpc/')).length,2);
  assert.equal(calls.at(-1).u.pathname,'/rail.html');
});
test('foreign row, caller not a valid student, ambiguous course or duplicate rows fail closed',async()=>{
  const bad=make({rows:[{...row,student_id:other}]});
  assert.equal((await bad.get()).status,'unavailable');assert.equal(bad.calls.length,1);
  const duplicate=make({rows:[row,row]});
  assert.equal((await duplicate.get()).status,'unavailable');assert.equal(duplicate.calls.length,1);
  const multiple=make();
  assert.equal((await multiple.get({courses:[role,'sweden-a2']})).status,'multiple_courses');
  assert.equal((await multiple.get({studentId:'teacher'})).status,'unavailable');
  assert.equal((await multiple.get({courses:['teacher',role]})).status,'unavailable');
  assert.equal((await multiple.get({courses:['teacher-assigned']})).status,'unavailable');
  assert.equal(multiple.calls.length,0);
});
test('canonical fixed row supersedes legacy; validates normalized public URLs and only uses JWT for RPC',async()=>{
  const x=make({rows:[{...row,source:'travel_plan_room',lesson_path:'other.html'},row]});
  assert.equal((await x.get()).lesson.title,row.title);
  assert.equal(x.calls.length,3);
  for(const path of ['https://other.example/a.html','../foo.html','album.html?x=1','/album.html']){
    const fake=make({row:{...row,lesson_path:path}});
    assert.equal((await fake.get()).status,'unavailable');assert.equal(fake.calls.length,1);
  }
  assert.equal(await loadPublicAssignmentDocument('https://evil.example/page.html',{fetcher:()=>assert.fail('must not fetch')}),'');
});
test('room-scoped private alias loads only same student, same course, same published slug',async()=>{
  const x=make({html:{'/hotel.html':'<body data-lesson-slug="hotel-private-v2"></body>'},privateRows:[
    {slug:'hotel-private-v2',published:true,student_id:student,course:role,lesson_payload:doc('Private')}
  ]});
  assert.equal((await x.get()).lesson.hasMaterial,true);
  assert.equal(x.calls.at(-1).u.searchParams.get('course'),'eq.country-house');
  assert.equal(x.calls.at(-1).u.searchParams.get('slug'),'eq.hotel-private-v2');
  for(const changed of [{course:'travel-a2'},{student_id:other},{published:false},{slug:'other-slug'}]){
    const i=make({html:x.state.html,privateRows:[{...x.state.privateRows[0],...changed}]});
    assert.equal((await i.get()).lesson.hasMaterial,false);
  }
});
test('weather date, small talk and coding do not accidentally become section selections',async()=>{
  const ctx=await make().get();
  for(const prompt of ['Какая погода будет 3 июня?','Привет, как дела?','Как написать цикл на JavaScript из 3 строк?']){
    assert.equal(selectAssignmentContext(ctx,prompt).status,'summary');
    assert.doesNotMatch(assignmentContextMessage(ctx,prompt),/Passage/);
  }
});
test('legacy Finance resolver uses actual finance homework publication only, in workbook order',async()=>{
  const finance='business-ai-finance';
  const cfg={title:'Finance',labels:[{label:'Warm-up'}],warmupQuestions:['What is the problem?'],
    reading:[['Why did they delay?',['SECRET'],0]],exerciseIds:{warmup:['warm-1'],reading:['read-1']}};
  const x=make({rows:[],html:{'/business-ai-finance-b2-02.html':html(cfg)},
    published:[{student_id:student,lesson_path:'business-ai-finance-b2-02.html',exercise_ids:['read-1','warm-1'],published_at:'2026-12-10'}]});
  const ctx=await x.get({courses:[finance]});
  assert.equal(ctx.lesson.sections[0].title,'Warm-up');
  assert.deepEqual(ctx.homework.sections.map(v=>v.title),['Why did they delay?','What is the problem?']);
  x.state.published=[];assert.equal((await x.get({courses:[finance]})).homework.hasMaterial,false);
});
