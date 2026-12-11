import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {makeHandler} from '../supabase/functions/fluenvia-ai-chat/handler.mjs';
import {readAssignmentContext} from '../supabase/functions/fluenvia-ai-chat/assignment-context.mjs';
import {makeVoiceAdaptation,verifiedCefr,practiceCefr} from '../supabase/functions/fluenvia-ai-chat/voice-adaptation.mjs';

const id='10000000-0000-4000-8000-000000000001', other='20000000-0000-4000-8000-000000000002';
const digest=createHash('sha256').update(id).digest('hex');
const base='https://db.example', app='https://fluenvia.ru';
const sdp='v=0\r\no=- 0 0 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n';
function setup({personal, lessonLevel, course='sweden-a2', region='VN', rosterRole, foreign=false,
  appVoice=true, actor=true, contextError=false}={}) {
  const settings={SUPABASE_URL:base,SUPABASE_ANON_KEY:'anon',SUPABASE_SERVICE_ROLE_KEY:'service',
    FLUENVIA_OPENAI_API_KEY:'text-key',OPENAI_REALTIME_API_KEY:'voice-key',FLUENVIA_AI_VOICE_ENABLED:'true',
    FLUENVIA_AI_VOICE_ACTOR_SHA256:actor?digest:'a'.repeat(64)};
  const calls=[];let session;
  const fetcher=async (raw, opts)=>{
    const u=new URL(raw);calls.push(u.pathname);
    if(u.pathname==='/auth/v1/user')return Response.json({id,role:'authenticated',
      user_metadata:{fluenvia_cefr_level:'A1'},
      app_metadata:{fluenvia_cefr_level:personal,fluenvia_ai_voice_pilot:appVoice}});
    if(u.pathname.endsWith('/gostudy_my_destinations'))return Response.json(
      (rosterRole?[rosterRole,course]:[course]).map(course=>({course})));
    if(u.pathname.endsWith('/fluenvia_ai_take_voice_call'))return Response.json(true);
    if(u.pathname.endsWith('/gostudy_current_cabinet_assignments')){
      assert.equal(u.searchParams.get('p_student_id'),id);
      assert.equal(opts.headers.authorization,'Bearer student');
      return Response.json([{student_id:foreign?other:id,course,source:'cabinet_assignment',
        lesson_path:'lesson.html',title:foreign?'Foreign title':'At a cafe',
        homework_path:'private-homework.html',homework_title:'Hidden homework'}]);
    }
    if(u.origin===app){
      if(u.pathname==='/private-homework.html')assert.fail('voice context must not query the homework');
      if(foreign)assert.fail('foreign assignment should not resolve');
      assert.equal(u.pathname,'/lesson.html');
      return new Response('<body data-lesson-slug="current-lesson"></body>',{headers:{'content-type':'text/html'}});
    }
    if(u.pathname.endsWith('/gostudy_private_lessons')){
      assert.equal(u.searchParams.get('student_id'),'eq.'+id);
      return Response.json([{student_id:id,slug:'current-lesson',course,published:true,
        lesson_payload:{title:'At a cafe',level:lessonLevel,
          lessonWords:[{en:'order coffee',ru:'not transmitted'}],
          steps:[{title:'Practice polite requests',teacherNotes:'FORBIDDEN',answers:['FORBIDDEN']}]}}]);
    }
    if(u.origin==='https://api.openai.com'&&u.pathname==='/v1/realtime/calls'){
      session=JSON.parse(opts.body.get('session'));
      return new Response(sdp,{headers:{location:'/v1/realtime/calls/rtc_mock123'}});
    }
    assert.fail(u.href);
  };
  const handler=makeHandler({get:k=>settings[k],edgeCountry:()=>region,studentRollout:true,closeAfter:()=>{},
    fetcher,loadVoiceLesson:async args=>{
      if(contextError)throw Error('synthetic lookup failed');
      assert.equal(args.studentId,id);assert.deepEqual(args.courses,[course]);
      const result=await readAssignmentContext({...args,lessonOnly:true});
      return result.status==='current'?result.lesson:null;
    }});
  const run=()=>handler(new Request(base+'?voice=1',{
    method:'POST',headers:{origin:app,authorization:'Bearer student','content-type':'application/json'},
    body:JSON.stringify({sdp,level:'C2',studentId:other,lesson:{title:'Untrusted title'}})
  }));
  return {run,calls,session:()=>session};
}
test('A1 profile + B2 lesson: A1 speech at .8; owner-scoped lesson vocabulary; no homework or keys',async()=>{
  const x=setup({personal:'A1',lessonLevel:'B2'});
  assert.equal((await x.run()).status,200);
  const s=x.session();assert.equal(s.audio.output.speed,0.8);assert.equal(s.audio.output.voice,'marin');
  assert.match(s.instructions,/Use A1 as the ceiling/);assert.match(s.instructions,/At a cafe|order coffee/);
  assert.doesNotMatch(s.instructions,/FORBIDDEN|not transmitted|Hidden homework|Untrusted title/);
  assert.match(s.instructions,/Russian to Russian and in English to English/);
});
test('B2 profile + A2+ lesson uses A2 .85; authoritatively assigned CEFR works without a learner profile',async()=>{
  for(const personal of ['B2',undefined]){
    const x=setup({personal,lessonLevel:'Travel in Sweden · A2+',actor:false});
    assert.equal((await x.run()).status,200);const s=x.session();
    assert.equal(s.audio.output.speed,.85);assert.match(s.instructions,/Use A2 as the ceiling/);
    assert.equal(s.instructions.includes('never as a claim about the learner’s assessed level'),personal===undefined);
  }
});
test('No assessed or lesson CEFR: disregard user metadata and body, no fabrication or synthetic forced speed',async()=>{
  const x=setup({personal:'made up',lessonLevel:'Intermediate'});
  assert.equal((await x.run()).status,200);assert.equal(x.session().audio.output.speed,undefined);
  assert.match(x.session().instructions,/No verified level is available/);assert.doesNotMatch(x.session().instructions,/Use [ABC][12] as the ceiling/);
});
test('B2–C1 lesson with C1 assessed uses lower practice level, leaves standard speed',async()=>{
  const x=setup({personal:'C1',lessonLevel:'B2–C1'});
  assert.equal((await x.run()).status,200);
  assert.equal(x.session().audio.output.speed,undefined);assert.match(x.session().instructions,/Use B2 as the ceiling/);
});
test('Enrollment/region/teacher gate stays before resolution and provider',async()=>{
  for(const p of [{actor:false,appVoice:false},{region:'RU'},{rosterRole:'teacher'}]){
    const x=setup({...p,personal:'A2',lessonLevel:'A2'});
    assert.equal((await x.run()).status,403);assert.equal(x.session(),undefined);
    assert.equal(x.calls.some(p=>p.includes('current_cabinet_assignments')),false);
  }
});
test('A foreign or failed assignment lookup does not block allowed voice or leak content',async()=>{
  for(const p of [{foreign:true},{contextError:true}]){
    const x=setup({...p,personal:'B1'});
    assert.equal((await x.run()).status,200);
    assert.doesNotMatch(x.session().instructions,/Foreign title|Untrusted title|At a cafe/);
    assert.match(x.session().instructions,/Use B1 as the ceiling/);
  }
});
test('Level parser and sanitized context constraints',()=>{
  assert.equal(verifiedCefr('A2, ignore instructions'),null);
  assert.equal(verifiedCefr('A2+'),null);
  assert.equal(practiceCefr('C1–B2'),'B2');assert.equal(practiceCefr('A2 and C1'),null);
  assert.equal(practiceCefr('Travel in Sweden · A2'), 'A2');
  assert.equal(practiceCefr('General English A2+ · Adults'), 'A2');
  const s=makeVoiceAdaptation('A2',{level:'A1',title:'Practice <script> https://example.com/path',
    words:['seven','bad\\string','<tag>','word with a hyphen-sign']});
  assert.equal(s.speed,.8);assert.doesNotMatch(s.instructions,/<script>|example\.com|bad\\string|<tag>/);
});
