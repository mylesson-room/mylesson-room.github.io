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
