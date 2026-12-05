import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { makeHandler,studentCourses } from '../supabase/functions/fluenvia-ai-chat/handler.mjs';

const id = 'cfaa7843-56de-4f25-954a-5fc63a35e39a';
const pilotDigest = createHash('sha256').update(id).digest('hex');
const user = {id,role:'authenticated',is_anonymous:false};
const app = 'https://fluenvia.ru';
const base = 'https://example.invalid';
const messages = [{role:'user',content:'Help me practise'}];
const env = {SUPABASE_URL:base,SUPABASE_ANON_KEY:'anon-key',SUPABASE_SERVICE_ROLE_KEY:'service-key',FLUENVIA_OPENAI_API_KEY:'api-key'};

function fixture({studentRollout=true, edge='VN', auth=user, authCode=200,
  courses=['sweden-a2'], quota=true, rosterCode=200, pilot=pilotDigest}={}) {
  const calls=[];
  const handler=makeHandler({get:key=>env[key],pilotDigest:pilot,studentRollout,
    edgeCountry:()=>edge, fetcher:async(url,opts)=>{
      calls.push({url,opts});
      if (url.endsWith('/auth/v1/user')) return Response.json(auth,{status:authCode});
      if (url.endsWith('/gostudy_my_destinations')) return Response.json(courses.map(course=>({course})),{status:rosterCode});
      if (url.includes('/rpc/fluenvia_ai_take_')) return Response.json(quota);
      if (url==='https://api.openai.com/v1/responses') return Response.json({output:[{type:'message',content:[{type:'output_text',text:'Hi there!'}]}]});
      assert.fail(url);
    }});
  const run = (payload,headers={})=>handler(new Request(base,{
    method:payload?'POST':'GET',
    headers:{origin:app,authorization:'Bearer user-token','content-type':'application/json',...headers},
    body:payload?JSON.stringify(payload):undefined
  }));
  return {calls,run};
}

test('matches current cabinet source including resolved course constants and archive filter',async()=>{
  const src=await readFile(new URL('../assets/gostudy-sync.js',import.meta.url),'utf8');
  const map=src.split('const destinations = new Map([\n')[1].split('\n  ]);')[0];
  const courses=map.split('\n').filter(line=>!line.includes('archived:true')).map(line=>{
    const [,token]=line.match(/^\s*\[([^,]+),/);
    if (token.startsWith("'")) return token.slice(1,-1);
    return src.match(new RegExp("const "+token+" = '([^']+)'"))[1];
  }).filter(code=>code!=='teacher');
  assert.deepEqual([...studentCourses].sort(),courses.sort());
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
    const {calls,run}=fixture(config);
    const res=await run({messages},{'cf-ipcountry':'US'});
    assert.ok([401,403].includes(res.status),JSON.stringify(config));
    assert.ok(calls.length<=2,JSON.stringify(config));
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
  assert.deepEqual(await (await discovery.run()).json(),{enabled:true});
  assert.equal(discovery.calls.length,2);
  for (const payload of [{messages,mode:'constructor'},{messages:[{role:'user',content:'x'.repeat(801)}]},
    {messages:[{role:'assistant',content:'x'}]}, {messages:Array.from({length:9},(_,i)=>({role:i%2?'assistant':'user',content:'a'}))}]) {
    const {calls,run}=fixture();
    assert.equal((await run(payload)).status,400);
    assert.equal(calls.length,2);
  }
});
