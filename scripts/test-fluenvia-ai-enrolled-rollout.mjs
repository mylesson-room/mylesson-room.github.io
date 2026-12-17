import test from 'node:test';
import assert from 'node:assert/strict';
import { makeVoiceAdaptation,cefrGuidance } from '../supabase/functions/fluenvia-ai-chat/voice-adaptation.mjs';
import { makeHandler } from '../supabase/functions/fluenvia-ai-chat/handler.mjs';

const id='cfaa7843-56de-4f25-954a-5fc63a35e39a';
const url='https://example.test/functions/v1/fluenvia-ai-chat';
const env={SUPABASE_URL:'https://example.test',SUPABASE_ANON_KEY:'test',SUPABASE_SERVICE_ROLE_KEY:'test',
  FLUENVIA_OPENAI_API_KEY:'test',OPENAI_REALTIME_API_KEY:'test',FLUENVIA_AI_VOICE_ENABLED:'true',
  FLUENVIA_AI_VOICE_ROLLOUT:'all',FLUENVIA_AI_ASSIGNMENT_CONTEXT_ROLLOUT:'all'};
test('known or assigned practice paces are explicit and simpler requests do not change level',()=>{
  for(const [level,speed,word] of [['A1',.8,'high-frequency'],['A2',.85,'everyday'],['B1',.93,'moderate'],['B2',1,'authentic'],['C1',1,'nuanced']]){
    const x=makeVoiceAdaptation(level,{});
    assert.equal(x.speed,speed);
    assert.ok(x.instructions.includes(word));
    assert.match(x.instructions,/do not persist/i);
    assert.ok(cefrGuidance(level).includes(word));
  }
  const unknown=makeVoiceAdaptation('x',{level:'Travel · A2'});
  assert.equal(unknown.speed,.85);
  assert.match(unknown.instructions,/never as a claim/);
});
test('cohort rollout follows server-owned roster, pilot rollback, and region gates',async()=>{
 for(const [course,rollout,country,expected] of [
  ['general-english-a1','all','VN',true],['art-b1','all','VN',true],['art-b1','pilot','VN',false],
  ['travel-b2','all','VN',null],['teacher','all','VN',null],['art-b1','all','RU',null]
 ]){
  const handler=makeHandler({studentRollout:true,get:k=>k==='FLUENVIA_AI_VOICE_ROLLOUT'?rollout:env[k],
    edgeCountry:()=>country,closeAfter:()=>{},fetcher:async(path,options)=>{
      if(path.endsWith('/auth/v1/user'))return Response.json({id,role:'authenticated'});
      if(path.endsWith('/gostudy_my_destinations')){
        assert.equal(options.headers.authorization,'Bearer test-token');
        return Response.json([{course}]);
      }
      if(path.endsWith('/fluenvia_ai_voice_cohort_enabled'))return Response.json(true);
      if(path.endsWith('/fluenvia_ai_voice_preference'))return Response.json('marin');
      assert.fail(path);
    }});
  const res=await handler(new Request(url,{headers:{authorization:'Bearer test-token'}}));
  if(expected===null)assert.equal(res.status,403);
  else {
    assert.equal(res.status,200);
    const props=await res.json();
    assert.equal(Boolean(props.voice),expected);
    assert.equal(Boolean(props.phoneCallUi),expected);
    assert.equal(props.accountHistory,true);
  }
 }
});

test('both provider requests receive only the verified learner assignment and never client metadata',async()=>{
 let voiceOptions,textOptions;
 const sdp='v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n';
 const verify=options=>{
  assert.equal(options.studentId,id);
  assert.equal(options.bearer,'Bearer test-token');
  assert.deepEqual(options.courses,['art-b1']);
 };
 const handler=makeHandler({studentRollout:true,get:k=>env[k],edgeCountry:()=> 'VN',closeAfter:()=>{},
  loadLearnerContext:async opts=>{verify(opts);return {level:'B1',reference:'verified lesson and homework'};},
  loadVoiceLesson:async opts=>{
   verify(opts);assert.equal(opts.includeMaterials,true);
   return {level:'B1',reference:{lesson:{title:'Own lesson'},homework:{title:'Own homework'}}};
  },
  fetcher:async(path,options)=>{
   if(path.endsWith('/auth/v1/user'))return Response.json({id,role:'authenticated',
    app_metadata:{fluenvia_cefr_level:'unknown'},user_metadata:{fluenvia_cefr_level:'C2'}});
   if(path.endsWith('/gostudy_my_destinations'))return Response.json([{course:'art-b1'}]);
   if(path.endsWith('/fluenvia_ai_voice10_callback_credential'))return Response.json('eyJfake.fake.fake');
   if(path.endsWith('/fluenvia_ai_take_cohort_voice10_call')){
    assert.deepEqual(JSON.parse(options.body),{p_actor:id});return Response.json(id);
   }
   if(path.endsWith('/fluenvia_ai_voice_cohort_enabled'))return Response.json(true);
      if(path.endsWith('/fluenvia_ai_voice_preference'))return Response.json('marin');
   if(path.endsWith('/fluenvia_ai_register_cohort_voice10_call'))return Response.json(true);
   if(path.endsWith('/fluenvia_ai_take_student_turn'))return Response.json(true);
   if(path.endsWith('/realtime/calls')){
    voiceOptions=JSON.parse(options.body.get('session'));
    return new Response(sdp,{headers:{location:'/v1/realtime/calls/rtc_fake'}});
   }
   if(path.endsWith('/responses')){
    textOptions=JSON.parse(options.body);
    return Response.json({output:[{type:'message',content:[{type:'output_text',text:'Read your task.'}]}]});
   }
   assert.fail(path);
 }});
 const post=(suffix,body)=>handler(new Request(url+suffix,{method:'POST',headers:{authorization:'Bearer test-token','content-type':'application/json'},body:JSON.stringify(body)}));
 assert.equal((await post('',{messages:[{role:'user',content:'Help me with my homework'}],studentId:'other',level:'C2'})).status,200);
 assert.match(textOptions.instructions,/B1 practice pace/);
 assert.doesNotMatch(textOptions.instructions,/C2/);
 assert.match(JSON.stringify(textOptions.input),/verified lesson and homework/);
 assert.equal(textOptions.store,false);
 const res=await post('?voice=1',{sdp,studentId:'other',level:'C2'});
 assert.equal(res.status,200);
 assert.equal((await res.json()).maxSeconds,600);
 assert.equal(voiceOptions.audio.output.speed,.93);
 assert.match(voiceOptions.instructions,/Own homework/);
 assert.doesNotMatch(voiceOptions.instructions,/C2/);
});
