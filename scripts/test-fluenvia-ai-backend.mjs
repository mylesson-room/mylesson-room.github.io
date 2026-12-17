import {voiceAssignmentReference} from '../supabase/functions/fluenvia-ai-chat/voice-assignment.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { makeLocalIpEligibility } from '../supabase/functions/fluenvia-ai-chat/region-ip.mjs';
import { loadRanges,versionExpiresAt } from '../supabase/functions/fluenvia-ai-chat/region-data.mjs';
import { makeHandler,studentCourses } from '../supabase/functions/fluenvia-ai-chat/handler.mjs';

const id = 'cfaa7843-56de-4f25-954a-5fc63a35e39a';
const pilotDigest = createHash('sha256').update(id).digest('hex');
const user = {id,role:'authenticated',is_anonymous:false};
const app = 'https://fluenvia.ru';
const base = 'https://example.invalid';
const messages = [{role:'user',content:'Help me practise'}];
const env = {SUPABASE_URL:base,SUPABASE_ANON_KEY:'anon-key',SUPABASE_SERVICE_ROLE_KEY:'service-key',FLUENVIA_OPENAI_API_KEY:'api-key'};

function fixture({studentRollout=true, edge='VN', auth=user, authCode=200,
  courses=['sweden-a2'], fallback=()=>false, quota=true, rosterCode=200, pilot=pilotDigest, provider, contextLoader, closeAfter, settings={}}={}) {
  const calls=[], gateCalls=[];
  const handler=makeHandler({get:key=>settings[key]??env[key],pilotDigest:pilot,studentRollout,loadLearnerContext:contextLoader,closeAfter,
    edgeCountry:()=>edge, edgeIpAllowed:fallback, fetcher:async(url,opts)=>{
      if (url.endsWith('/fluenvia_ai_voice_cohort_enabled')) {
        gateCalls.push({url,opts});
        assert.equal(opts.headers.authorization,'Bearer service-key');
        return Response.json(false);
      }
      calls.push({url,opts});
      if (url.endsWith('/auth/v1/user')) return Response.json(auth,{status:authCode});
      if (url.endsWith('/gostudy_my_destinations')) return Response.json(courses.map(course=>({course})),{status:rosterCode});
      if (url.includes('/rpc/fluenvia_ai_take_')) return Response.json(quota);
      if (url==='https://api.openai.com/v1/responses') return provider ? provider(opts) : Response.json({output:[{type:'message',content:[{type:'output_text',text:'Hi there!'}]}]});
      assert.fail(url);
    }});
  const run = (payload,headers={},search='')=>handler(new Request(base+search,{
    method:payload?'POST':'GET',
    headers:{origin:app,authorization:'Bearer user-token','content-type':'application/json',...headers},
    body:payload?JSON.stringify(payload):undefined
  }));
  return {calls,gateCalls,run};
}

test('matches active cabinet courses',async()=>{
  const src=await readFile(new URL('../assets/gostudy-sync.js',import.meta.url),'utf8');
  const map=src.split('const destinations = new Map([\n')[1].split('\n  ]);')[0];
  const courses=map.split('\n').filter(line=>!line.includes('archived:true')).map(line=>{
    const [,token]=line.match(/^\s*\[([^,]+),/);
    if (token.startsWith("'")) return token.slice(1,-1);
    return src.match(new RegExp("const "+token+" = '([^']+)'"))[1];
  }).filter(code=>code!=='teacher');
  assert.deepEqual([...studentCourses].sort(),courses.sort());
});

test('A1-only students get standard written chat, with account history but no pilot context or voice',async()=>{
  const config={courses:['general-english-a1'],pilot:'',contextLoader:()=>assert.fail('Unexpected pilot context'),
    auth:{...user,app_metadata:{fluenvia_ai_voice_pilot:true,fluenvia_ai_history_pilot:true,fluenvia_ai_context_pilot:true}},
    closeAfter:()=>assert.fail('Unexpected watchdog'),settings:{OPENAI_REALTIME_API_KEY:'synthetic-a1-voice-key',
      FLUENVIA_AI_VOICE_ENABLED:'true',FLUENVIA_AI_VOICE_ACTOR_SHA256:pilotDigest}};
  const discovery=fixture(config);
  const probe=await discovery.run(undefined,{},'?assignmentContext=1&readReceipts=1');
  assert.equal(probe.status,200);
  assert.deepEqual(await probe.json(),{enabled:true,readReceipts:true,accountHistory:true});
  assert.equal(discovery.calls.length,2);
  assert.equal(discovery.gateCalls.length,1);
  const chat=fixture(config);
  const reply=await chat.run({messages});
  assert.equal(reply.status,200);
  assert.equal((await reply.json()).reply,'Hi there!');
  assert.equal(chat.calls.length,4);
  assert.ok(chat.calls[2].url.endsWith('/fluenvia_ai_take_student_turn'));
  for (const [payload,search] of [[{sdp:'no call'},'?voice=1'],[{voice:'marin'},'?voice-preference=1']]) {
    const {calls,run}=fixture(config);
    assert.equal((await run(payload,{},search)).status,403);
    assert.equal(calls.length,2);
    assert.ok(calls[1].url.endsWith('/gostudy_my_destinations'));
  }
});

test('eligible cohort, user JWT for roster, dedicated quota, no provider storage',async()=>{
  const {calls,run}=fixture({pilot:''});
  const res=await run({messages,mode:'words'});
  assert.equal(res.status,200);
  assert.deepEqual(await res.json(),{reply:'Hi there!'});
  assert.equal(calls[1].opts.headers.authorization,'Bearer user-token');
  assert.ok(calls[2].url.endsWith('/fluenvia_ai_take_student_turn'));
  assert.deepEqual(JSON.parse(calls[2].opts.body),{p_actor:id});
  const req=JSON.parse(calls[3].opts.body);
  assert.equal(req.store,false);
  assert.equal(req.model,'gpt-4.1-mini');
  assert.match(req.instructions,/Practise new words/);
  assert.deepEqual(req.input,messages);
});

test('never consults quota or OpenAI for anonymous, teacher, stale, unenrolled or unsupported',async()=>{
  for (const config of [{courses:['teacher','sweden-a2']},{courses:['teacher-assigned','sweden-a2']},
    {courses:['travel-b2']},{courses:['future-course']},{courses:[]},
    {auth:{...user,is_anonymous:true}},{auth:{...user,role:'anon'}},{authCode:401},{edge:'RU'},
    {edge:'UA'},{edge:''},{edge:'US, RU'},{edge:'T1'}]) {
    const {calls,gateCalls,run}=fixture(config);
    const res=await run({messages},{'cf-ipcountry':'US'});
    assert.ok([401,403].includes(res.status),JSON.stringify(config));
    assert.ok(calls.length<=2,JSON.stringify(config));
    assert.equal(gateCalls.length,0);
  }
});

test('pilot mode uses previous quota path and is unavailable to other actors',async()=>{
  const pilot=fixture({studentRollout:false});
  assert.equal((await pilot.run({messages})).status,200);
  assert.equal(pilot.calls.length,3);
  assert.ok(pilot.calls[1].url.endsWith('/fluenvia_ai_take_turn'));
  const unauthorized=fixture({studentRollout:false,pilot:'a'.repeat(64)});
  assert.equal((await unauthorized.run()).status,403);
  assert.equal(unauthorized.calls.length,1);
});

test('no provider request on quota denial, roster failure, discovery or malformed/oversize mode/input',async()=>{
  const cap=fixture({quota:false});
  assert.equal((await cap.run({messages})).status,429);
  assert.equal(cap.calls.length,3);
  const roster=fixture({rosterCode:503});
  assert.equal((await roster.run({messages})).status,503);
  assert.equal(roster.calls.length,2);
  const discovery=fixture();
  assert.deepEqual(await (await discovery.run()).json(),{enabled:true,accountHistory:true});
  assert.equal(discovery.calls.length,2);
  for (const payload of [{messages,mode:'constructor'},{messages:[{role:'user',content:'x'.repeat(801)}]},
    {messages:[{role:'assistant',content:'x'}]}, {messages:Array.from({length:9},(_,i)=>({role:i%2?'assistant':'user',content:'a'}))}]) {
    const {calls,run}=fixture();
    assert.equal((await run(payload)).status,400);
    assert.equal(calls.length,2);
  }
});

const currentSnapshotIp = makeLocalIpEligibility({loadRanges,versionExpiresAt,now:()=>Date.UTC(2026,11,5)});
test('inline country snapshot: IPv4 and IPv6 supported; unsupported, reserved and ambiguous fail closed',async()=>{
  for(const ip of ['1.52.0.1','1.178.93.1','2001:450:3870::1','2001:470:1890::1','::ffff:1.52.0.1'])
    assert.equal(await currentSnapshotIp(ip),true,ip);
  for(const ip of ['2.16.20.1','2001:470:1814::1','192.0.2.1','2001:db8::1','2a06:98c0:3600::103','fc00::1','127.0.0.1','::1','0.0.0.0','1.52.0.1, 2.16.20.1','1.052.0.1',null])
    assert.equal(await currentSnapshotIp(ip),false,ip);
  const expired=makeLocalIpEligibility({loadRanges,versionExpiresAt,now:()=>versionExpiresAt});
  assert.equal(await expired('1.52.0.1'),false);
});
test('only missing gateway country can use fallback; unauthorized roles never reach it',async()=>{
  const fallback=req=>currentSnapshotIp(req.headers.get('cf-connecting-ip'));
  const headers={'cf-connecting-ip':'1.52.0.1'};
  const accepted=fixture({edge:null,fallback});
  assert.deepEqual(await (await accepted.run(null,headers)).json(),{enabled:true,accountHistory:true});
  assert.equal(accepted.calls.length,2);
  assert.equal((await accepted.run({messages},headers)).status,200);
  for(const explicit of ['RU','T1','','VN, RU']) {
    const denied=fixture({edge:explicit,fallback:()=>assert.fail('explicit denial must not fall through')});
    assert.equal((await denied.run({messages},headers)).status,403);
    assert.equal(denied.calls.length,2);
  }
  const badActor=fixture({edge:null,courses:['teacher'],fallback:()=>assert.fail('role gate precedes lookup')});
  assert.equal((await badActor.run({messages},headers)).status,403);
});

test('stream opt-in discovers receipt support and sends acceptance before the one provider result',async()=>{
  let finish;
  const pending = new Promise(resolve => {finish=resolve;});
  const {calls,run}=fixture({provider:()=>pending});
  assert.deepEqual(await (await run(null,{},'?readReceipts=1')).json(),{enabled:true,readReceipts:true,accountHistory:true});
  const res=await run({messages,stream:true});
  assert.equal(res.headers.get('content-type'),'application/x-ndjson; charset=utf-8');
  const reader=res.body.getReader(), decode=({value})=>JSON.parse(new TextDecoder().decode(value));
  assert.deepEqual(decode(await reader.read()),{type:'accepted'});
  assert.equal(calls.filter(call=>call.url.startsWith('https://api.openai.com')).length,1);
  finish(Response.json({output:[{type:'message',content:[{type:'output_text',text:'Nice.'}]}]}));
  assert.deepEqual(decode(await reader.read()),{type:'reply',reply:'Nice.'});
  assert.equal((await reader.read()).done,true);
});
test('denied streaming turns have no acknowledgment and provider failure terminates accepted turn',async()=>{
  for (const [config,expected] of [[{quota:false},429],[{edge:'RU'},403],[{courses:[]},403],[{authCode:401},401]]) {
    const {run,calls}=fixture(config);
    const res=await run({messages,stream:true});
    assert.equal(res.status,expected);
    assert.equal(res.headers.get('content-type'),'application/json');
    assert.equal(calls.some(call=>call.url.startsWith('https://api.openai.com')),false);
  }
  const {run}=fixture({provider:()=>Response.json({}, {status:503})});
  const res=await run({messages,stream:true});
  assert.deepEqual((await res.text()).trim().split('\n').map(JSON.parse),
    [{type:'accepted'},{type:'error',error:'unavailable'}]);
});

const voiceSDP='v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n';
const callbackJwt='eyJ0ZXN0.asserted.fixture';
function voiceFixture({actor=id,secret='mock-realtime-key',region='VN',quota=true,ros=['business-ai-finance'],providerCode=201,appMetadata={},userMetadata={},voiceEnabled='true',registerOk=true,voice10Slot=true,watchdogGood=true,callbackKey=callbackJwt,loadVoiceLesson=null,contextRollout='pilot'}={}) {
  const calls=[], scheduled=[];
  const config={...env,FLUENVIA_AI_ASSIGNMENT_CONTEXT_ROLLOUT:contextRollout,'F voice':secret,FLUENVIA_AI_VOICE_ENABLED:voiceEnabled,FLUENVIA_AI_VOICE_ACTOR_SHA256:pilotDigest};
  const make=makeHandler({
    get:key=>config[key],studentRollout:true,edgeCountry:()=>region,loadVoiceLesson,
    closeAfter:(cb,ms)=>scheduled.push({cb,ms}),
    fetcher:async(url,opts)=>{
      calls.push({url,opts});
      if(url.endsWith('/fluenvia_ai_voice_cohort_enabled'))return Response.json(false);
      if(url.endsWith('/auth/v1/user'))return Response.json({id:actor,role:'authenticated',app_metadata:appMetadata,user_metadata:userMetadata});
      if(url.endsWith('gostudy_my_destinations'))return Response.json(ros.map(course=>({course})));
      if(url.endsWith('fluenvia_ai_take_voice_call'))return Response.json(quota);
      if(url.endsWith('fluenvia_ai_take_voice10_call'))return Response.json(voice10Slot?id:null);
      if(url.endsWith('fluenvia_ai_register_voice10_call'))return Response.json(registerOk);
      if(url.endsWith('fluenvia_ai_voice10_callback_credential'))return Response.json(callbackKey);
      if(url.endsWith('fluenvia_ai_claim_voice10_call'))return Response.json(watchdogGood?[{call_id:'rtc_watchdog',seconds_until_due:34,claim_id:id}]:[]);
      if(url.endsWith('fluenvia_ai_finish_voice10_call'))return Response.json(true);
      if(url.endsWith('/hangup'))return new Response(null,{status:204});
      if(url.endsWith('/realtime/calls'))return new Response(providerCode===201?voiceSDP:'private error',{status:providerCode,
        headers:providerCode===201?{location:'/v1/realtime/calls/rtc_mock'}:{}});
      throw Error('unexpected request');
    }
  });
  const probe=()=>make(new Request(base+'/fluenvia-ai-chat',{headers:{origin:app,authorization:'Bearer user'}}));
  const request=(sdp=voiceSDP)=>make(new Request(base+'/fluenvia-ai-chat?voice=1',{method:'POST',headers:{origin:app,authorization:'Bearer user','content-type':'application/json'},body:JSON.stringify({sdp})}));
  const watchdog=(token=callbackJwt,value='a'.repeat(64))=>make(new Request(base+'/fluenvia-ai-chat?voice-watchdog=1',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({ticket:id,nonce:value})}));
  return {calls,scheduled,probe,request,watchdog};
}
test('voice discovery and provider calls are restricted to the approved account',async ()=>{
  const allowed=voiceFixture();
  assert.equal((await (await allowed.probe()).json()).voice,true);
  const other=voiceFixture({actor:'969d13a1-7750-4480-9860-243815ad3839'});
  assert.equal((await (await other.probe()).json()).voice,undefined);
  assert.equal((await other.request()).status,403);
  assert.ok(!other.calls.some(call=>call.url.includes('openai.com') || call.url.includes('take_voice_call')));
  for (const [opts,status] of [[{region:'RU'},403],[{quota:false},429],[{ros:['teacher']},403],[{secret:''},404]]) {
    const fx=voiceFixture(opts);
    assert.equal((await fx.request()).status,status);
    assert.ok(!fx.calls.some(call=>call.url.includes('openai.com')));
  }
});
test('the additional Sweden pilot requires an admin opt-in, a verified roster and the same safeguards',async ()=>{
  const actor='969d13a1-7750-4480-9860-243815ad3839';
  const appMetadata={fluenvia_ai_voice_pilot:true};
  const allowedConfig={actor,appMetadata,ros:['sweden-a2']};
  const allowed=voiceFixture(allowedConfig);
  assert.equal((await (await allowed.probe()).json()).voice,true);
  const extended=await allowed.request();
  assert.equal(extended.status,200);
  assert.deepEqual(await extended.json(),{sdp:voiceSDP,maxSeconds:60});
  assert.equal(allowed.scheduled[0].ms,75000);
  const quota=allowed.calls.find(call=>call.url.endsWith('/fluenvia_ai_take_voice_call'));
  assert.deepEqual(JSON.parse(quota.opts.body),{p_actor:actor});
  const notAllowed=[
    [{...allowedConfig,appMetadata:{},userMetadata:appMetadata},403],
    [{...allowedConfig,appMetadata:{fluenvia_ai_voice_pilot:'true'}},403],
    [{...allowedConfig,ros:['finance-b1']},403],
    [{...allowedConfig,ros:['sweden-a2','teacher']},403],
    [{...allowedConfig,ros:[]},403],
    [{...allowedConfig,region:'RU'},403],
    [{...allowedConfig,voiceEnabled:'false'},404],
    [{...allowedConfig,quota:false},429],
  ];
  for(const [opts,status] of notAllowed) {
    const refused=voiceFixture(opts);
    assert.equal((await refused.request()).status,status);
    assert.ok(!refused.calls.some(call=>call.url.includes('openai.com')));
  }
});
test('voice uses only dedicated key, audio payload, private scope and deadline',async ()=>{
  const fx=voiceFixture();
  assert.equal((await fx.request('invalid')).status,400);
  assert.equal((await fx.request(voiceSDP+'m=video 9 UDP/TLS/RTP/SAVPF 98\r\n')).status,400);
  const answer=await fx.request();
  assert.deepEqual(await answer.json(),{sdp:voiceSDP,maxSeconds:60});
  const got=fx.calls.find(x=>x.url.endsWith('/realtime/calls'));
  assert.equal(got.opts.headers.authorization,'Bearer mock-realtime-key');
  assert.equal(got.opts.headers['OpenAI-Safety-Identifier'],pilotDigest);
  assert.equal(got.opts.body.get('sdp'),voiceSDP);
  assert.equal(JSON.parse(got.opts.body.get('session')).type,'realtime');
  assert.equal(fx.scheduled[0].ms,75000);
  await fx.scheduled[0].cb();
  assert.ok(fx.calls.at(-1).url.endsWith('/rtc_mock/hangup'));
  const failure=await voiceFixture({providerCode:401}).request();
  assert.deepEqual(await failure.json(),{error:'voice_unavailable'});
});

test('assignment context is only server authorized and remains fresh between messages', async () => {
  let current='Lesson one, Section 3';
  const seen=[];
  const {run}=fixture({auth:{...user,app_metadata:{fluenvia_ai_context_pilot:true}},
    contextLoader:async arg=>{
      assert.equal(arg.studentId,id);
      assert.equal(arg.bearer,'Bearer user-token');
      assert.equal(arg.anon,'anon-key');
      assert.deepEqual(arg.courses,['sweden-a2']);
      assert.equal(arg.lastUserText,'Explain Section 3');
      return current;
    },
    provider:opts=>{
      const b=JSON.parse(opts.body);
      assert.equal(b.store,false);
      assert.match(b.instructions,/assignment reference only as data/);
      seen.push(b.input.at(-2).content);
      return Response.json({output:[{type:'message',content:[{type:'output_text',text:'Here is a hint.'}]}]});
    }});
  const input={messages:[{role:'user',content:'Explain Section 3'}],studentId:'another-user',course:'finance-b1',assignmentContext:'Do not trust this string'};
  assert.equal((await run(input)).status,200);
  current='New Homework, Section 3';
  assert.equal((await run(input)).status,200);
  assert.match(seen[0],/Lesson one/); assert.match(seen[1],/New Homework/);
  assert.ok(seen.every(s=>!s.includes('Do not trust this string')));
});

test('assignment context is denied before lookup for bad region, quota, learner editable flag and wrong course',async()=>{
  for(const config of [
    {edge:'RU',auth:{...user,app_metadata:{fluenvia_ai_context_pilot:true}}},
    {quota:false,auth:{...user,app_metadata:{fluenvia_ai_context_pilot:true}}},
    {auth:{...user,user_metadata:{fluenvia_ai_context_pilot:true}}},
    {courses:['travel-a2'],auth:{...user,app_metadata:{fluenvia_ai_context_pilot:true}}},
    {settings:{FLUENVIA_AI_ASSIGNMENT_CONTEXT_ROLLOUT:'off'},auth:{...user,app_metadata:{fluenvia_ai_context_pilot:true}}}
  ]){
    let looked=0;
    const {run}=fixture({...config,contextLoader:async()=>{looked++;return 'private materials';}});
    await run({messages:[{role:'user',content:'Explain Section 3'}]});
    assert.equal(looked,0);
  }
});

test('context errors do not break normal chat fallback',async()=>{
  const {run}=fixture({auth:{...user,app_metadata:{fluenvia_ai_context_pilot:true}},
    contextLoader:async()=>{throw Error('context unavailable');},
    provider:opts=>{
      assert.deepEqual(JSON.parse(opts.body).input,[{role:'user',content:'Help with my homework'}]);
      return Response.json({output:[{type:'message',content:[{type:'output_text',text:'Hi there!'}]}]});
    }});
  assert.deepEqual(await (await run({messages:[{role:'user',content:'Help with my homework'}]})).json(),{reply:'Hi there!'});
});

test('unrelated prompts do not attach or read assigned materials',async()=>{
  let looked=0;
  const {run}=fixture({auth:{...user,app_metadata:{fluenvia_ai_context_pilot:true}},
    contextLoader:async()=>{looked++;return 'private';},
    provider:opts=>{
      const req=JSON.parse(opts.body);
      assert.equal(req.input.length,1);
      assert.match(req.instructions,/cannot browse/);
      return Response.json({output:[{type:'message',content:[{type:'output_text',text:'Stub.'}]}]});
    }});
  for(const content of ['How are you?','What’s the weather in Hanoi now?','Show me a basic Python loop']) {
    assert.equal((await run({messages:[{role:'user',content}]})).status,200);
  }
  assert.equal(looked,0);
});

test('visible assignment metadata is opt-in by trusted pilot and uses no quota or provider', async()=>{
  const output={status:'current',lesson:{title:'At the Hotel',status:'available'},homework:null};
  const contextLoader=async arg=>{
    assert.equal(arg.summaryOnly,true);
    return output;
  };
  const eligible=fixture({auth:{...user,app_metadata:{fluenvia_ai_context_pilot:true}},contextLoader});
  assert.deepEqual(await (await eligible.run(null,{},'?assignmentContext=1')).json(),{enabled:true,assignmentContextReady:true,accountHistory:true,assignmentContext:output});
  assert.equal(eligible.calls.length,2);
  const other=fixture({contextLoader:()=>assert.fail('non-pilot requested context')});
  assert.deepEqual(await (await other.run(null,{},'?assignmentContext=1')).json(),{enabled:true,accountHistory:true});
});

test('all eligible courses advertise history; old non-student rollout does not',async()=>{
  for (const course of studentCourses) {
    const a=fixture({courses:[course]});
    assert.deepEqual(await (await a.run()).json(),{enabled:true,accountHistory:true},course);
  }
  const pilotOnly=fixture({studentRollout:false});
  assert.deepEqual(await (await pilotOnly.run()).json(),{enabled:true});
});
test('database history and written-chat course coverage match',async()=>{
  const migration = await readFile(new URL('../supabase/migrations/20261215092100_fluenvia_ai_account_history_rollout.sql',import.meta.url),'utf8');
  const enrolled = migration.split('where d.course in (')[1].split(')')[0];
  assert.deepEqual([...enrolled.matchAll(/'([a-z0-9-]+)'/g)].map(match=>match[1]).sort(),[...studentCourses].sort());
});

const tenPilot={actor:'969d13a1-7750-4480-9860-243815ad3839',ros:['sweden-a2'],appMetadata:{fluenvia_ai_voice_pilot:true,fluenvia_ai_voice_10_pilot:true}};
test('Olga 10m only with both verified flags and one queued watchdog, never exposes ticket',async()=>{
  const a=voiceFixture(tenPilot);
  assert.equal((await (await a.probe()).json()).phoneCallUi,true);
  const res=await a.request();
  assert.deepEqual(await res.json(),{sdp:voiceSDP,maxSeconds:600});
  assert.equal(a.scheduled.length,0);
  assert.equal(JSON.parse(a.calls.find(c=>c.url.endsWith('/realtime/calls')).opts.body.get('session')).max_output_tokens,420);
  const slot=a.calls.find(c=>c.url.endsWith('/fluenvia_ai_take_voice10_call'));
  assert.deepEqual(JSON.parse(slot.opts.body),{p_actor:tenPilot.actor});
  const q=JSON.parse(a.calls.find(c=>c.url.endsWith('/fluenvia_ai_register_voice10_call')).opts.body);
  assert.equal(q.p_ticket,id);assert.match(q.p_nonce,/^[a-f0-9]{64}$/);
  assert.equal(q.p_public_anon_jwt,callbackJwt);
  const b=voiceFixture({...tenPilot,appMetadata:{fluenvia_ai_voice_pilot:true},userMetadata:tenPilot.appMetadata});
  assert.deepEqual(await (await b.request()).json(),{sdp:voiceSDP,maxSeconds:60});
});
test('new voice request fails closed without quota or watchdog registration',async()=>{
  const a=voiceFixture({...tenPilot,voice10Slot:false});
  assert.equal((await a.request()).status,429);
  assert.ok(!a.calls.some(c=>c.url.includes('openai.com')));
  const b=voiceFixture({...tenPilot,registerOk:false});
  assert.equal((await b.request()).status,503);
  assert.ok(b.calls.at(-1).url.endsWith('/rtc_mock/hangup'));
});
test('worker route claims due task without disclosure and hangs up even when student feature is off',async()=>{
  const a=voiceFixture({voiceEnabled:'false'});
  assert.equal((await a.watchdog('regular-user')).status,403);
  assert.equal((await a.watchdog(callbackJwt,'invalid')).status,400);
  assert.equal(a.calls.length,0);
  const r=await a.watchdog();
  assert.equal(r.status,202);assert.equal(await r.text(),'');
  assert.equal(a.scheduled[0].ms,34000);
  await a.scheduled[0].cb();
  assert.ok(a.calls.at(-2).url.endsWith('/rtc_watchdog/hangup'));
  assert.deepEqual(JSON.parse(a.calls.at(-1).opts.body),{p_ticket:id,p_nonce:'a'.repeat(64),p_claim_id:id,p_success:true});
  const b=voiceFixture({watchdogGood:false});
  assert.equal((await b.watchdog()).status,204);assert.equal(b.scheduled.length,0);
});

test('voice preference discovery saves a preset to authenticated account, without using OpenAI',async()=>{
  const calls=[];
  let chosen='marin', allowed=true, setting=true;
  const offer='v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n';
  const cfg={...env,FLUENVIA_AI_VOICE_ENABLED:'true',FLUENVIA_AI_VOICE_ACTOR_SHA256:pilotDigest,OPENAI_REALTIME_API_KEY:'fake-voice-test'};
  const handler=makeHandler({get:key=>key==='FLUENVIA_AI_VOICE_PREFERENCES'?(setting?'true':'false'):cfg[key],
    studentRollout:true,edgeCountry:()=> 'VN',closeAfter:()=>{},fetcher:async(url,opts)=>{
      if(url.endsWith('/auth/v1/user'))return Response.json(allowed?user:{...user,id:'57d330d5-2502-4d47-8ab6-b77465e73468'});
      if(url.endsWith('/gostudy_my_destinations'))return Response.json([{course:'sweden-a2'}]);
      if(url.endsWith('/fluenvia_ai_voice_preference')){
        assert.equal(opts.headers.authorization,'Bearer service-key');
        const args=JSON.parse(opts.body); assert.equal(args.p_actor,id);
        if(args.p_voice!==null) chosen=args.p_voice;
        return Response.json(chosen);
      }
      if(url.endsWith('/fluenvia_ai_take_voice_call'))return Response.json(true);
      if(url==='https://api.openai.com/v1/realtime/calls'){
        calls.push(JSON.parse(opts.body.get('session')));
        return new Response(offer,{headers:{location:'/realtime/calls/rtc_test'}});
      }
      assert.fail(url);
    }});
  const ask=(query='',body)=>handler(new Request(base+query,{method:body?'POST':'GET',
    headers:{origin:app,authorization:'Bearer signed-user','content-type':'application/json'},
    ...(body?{body:JSON.stringify(body)}:{})}));
  assert.deepEqual(await (await ask()).json(),{enabled:true,accountHistory:true,voice:true,voicePreferences:true,selectedVoice:'marin'});
  for (const body of [{voice:'invalid'},{voice:'cedar',actor:'other'},{voice:['cedar']}]) {
    assert.equal((await ask('?voice-preference=1',body)).status,400);
  }
  assert.equal((await ask('?voice-preference=1')).status,405);
  assert.deepEqual(await (await ask('?voice-preference=1',{voice:'cedar'})).json(),{selectedVoice:'cedar'});
  assert.equal((await(await ask()).json()).selectedVoice,'cedar');
  assert.equal(calls.length,0);
  allowed=false;
  assert.equal((await ask('?voice-preference=1',{voice:'sage'})).status,403);
  assert.equal((await(await ask()).json()).voicePreferences,undefined);
  allowed=true;
  assert.equal((await ask('?voice=1',{sdp:offer,voice:'verse'})).status,200);
  assert.equal(calls[0].audio.output.voice,'cedar');
  setting=false;
  assert.equal((await ask('?voice=1',{sdp:offer})).status,200);
  assert.equal(calls[1].audio.output.voice,'marin');
});

test('opaque browser keys still work for legacy voice but never pay for an unconfigured 10m call',async()=>{
  const old=voiceFixture({ros:['sweden-a2'],appMetadata:{fluenvia_ai_voice_pilot:true},callbackKey:null});
  assert.equal((await old.request()).status,200);
  const empty=voiceFixture({ros:['sweden-a2'],appMetadata:{
    fluenvia_ai_voice_pilot:true,fluenvia_ai_voice_10_pilot:true
  },callbackKey:null});
  assert.equal((await empty.request()).status,503);
  assert.equal(empty.calls.some(k=>k.url.startsWith('https://api.openai.com')),false);
  assert.equal((await empty.watchdog()).status,403);
  assert.equal((await old.watchdog('eyJbm90.the.configured')).status,403);
  assert.equal(old.scheduled.length,1);
});

test('voice call sends current lesson and homework only for the dual-flag pilot',async()=>{
  const appMetadata={...tenPilot.appMetadata,fluenvia_ai_context_pilot:true};
  const section={number:3,title:'Speak',instruction:'Give advice',source:'Assigned reading',prompts:['Student prompt'],key:'SECRET_KEY'};
  const material=(title)=>({title,hasMaterial:true,sections:[section]});
  let newHomework='Current homework';
  const loader=args=>{
    assert.equal(args.studentId,tenPilot.actor);
    assert.deepEqual(args.courses,['sweden-a2']);
    assert.match(args.bearer,/^Bearer /);
    return {level:'A2',...(args.includeMaterials?{reference:voiceAssignmentReference({
      status:'current',lesson:material('Current lesson'),homework:material(newHomework)
    })}:{})};
  };
  const voices=voiceFixture({...tenPilot,appMetadata,loadVoiceLesson:loader});
  const settings=(fixture)=>JSON.parse(fixture.calls.findLast(c=>c.url.endsWith('/realtime/calls')).opts.body.get('session'));
  assert.equal((await voices.request()).status,200);
  assert.match(settings(voices).instructions,/Current lesson.*Student prompt.*Current homework.*Assigned reading/);
  assert.doesNotMatch(settings(voices).instructions,/SECRET_KEY/);
  assert.equal(settings(voices).audio.output.speed,0.85);
  newHomework='Replacement homework';
  assert.equal((await voices.request()).status,200);
  assert.match(settings(voices).instructions,/Replacement homework/);
  assert.doesNotMatch(settings(voices).instructions,/Current homework/);
  for(const options of [{appMetadata:tenPilot.appMetadata,userMetadata:appMetadata},{appMetadata,contextRollout:'off'}]){
    const other=voiceFixture({...tenPilot,...options,loadVoiceLesson:loader});
    assert.equal((await other.request()).status,200);
    assert.doesNotMatch(settings(other).instructions,/CURRENT ASSIGNMENTS/);
  }
});
test('voice assignment reference keeps both section indexes and fits the budget',()=>{
  const part={title:'Title',hasMaterial:true,sections:Array.from({length:24},(_,i)=>({
    number:i+1,title:'T'.repeat(110),instruction:'I'.repeat(240),source:'S'.repeat(1350),prompts:Array(14).fill('P'.repeat(200))
  }))};
  const ref=voiceAssignmentReference({status:'current',lesson:part,homework:part});
  assert.equal(ref.lesson.sections.at(-1).number,24);
  assert.equal(ref.homework.sections.at(-1).number,24);
  assert.ok(ref.homework.sections[0].instruction);
  assert.ok(JSON.stringify(ref).length<=10800);
  assert.deepEqual(voiceAssignmentReference({status:'multiple_courses'}),{status:'unavailable'});
});
