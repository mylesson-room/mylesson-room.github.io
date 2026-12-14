/* The provisioning tests are isolated; no network, platform account, or secrets. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('supabase/functions/gostudy-add-student/index.ts','utf8');
const html = fs.readFileSync('gostudy-teacher.html','utf8');
const sync = fs.readFileSync('assets/gostudy-sync.js','utf8');
const script = new vm.Script(source);
const send = async (patch={},mode={}) => {
  const calls = [];
  let handler;
  script.runInNewContext({
    Deno:{serve(fn){handler=fn},env:{get:key=>({
      SUPABASE_URL:'https://backend.example.test',
      SUPABASE_ANON_KEY:'fixture-anon',
      SUPABASE_SERVICE_ROLE_KEY:'fixture-service',
    })[key]}},
    Response,AbortSignal,TextEncoder,
    fetch:async (url,options)=>{
      const body=JSON.parse(options.body ?? 'null');
      calls.push([new URL(url).pathname,body]);
      if (url.endsWith('/auth/v1/user')) return Response.json({id:'teacher-fixture'});
      if (url.endsWith('/gostudy_my_destinations')) return Response.json([{course:mode.role||'teacher'}]);
      if (url.endsWith('/gostudy_provision_student')) return Response.json(body.p_enroll||mode.existing?'student-fixture':null);
      if (url.endsWith('/auth/v1/admin/users')) return Response.json({id:'student-fixture'});
      if (url.endsWith('/auth/v1/admin/users/student-fixture')) return Response.json({app_metadata:{gostudy_without_course:true}});
      throw Error('Unexpected fixture URL');
    },
  });
  const body={email:'learner@example.test',password:'test-strong-password',
    displayName:'  Лариса  ',course:null,...patch};
  const response=await handler(new Request('https://fluenvia.ru/functions/v1/gostudy-add-student',{
    method:'POST',headers:{authorization:'Bearer fixture',origin:mode.origin||'https://fluenvia.ru'},body:JSON.stringify(body),
  }));
  return {response,calls,create:calls.find(([path])=>path==='/auth/v1/admin/users')?.[1]};
};
(async()=>{
  assert.match(html,/id="teacher-new-name" name="displayName" type="text" maxlength="80"/);
  assert.ok(html.indexOf('id="teacher-new-name"') < html.indexOf('id="teacher-new-email"'));
  assert.match(sync,/readDirectory\('gostudy_teacher_student_directory'\)/);
  assert.match(sync,/displayName:canProvision \? studentNames\.get\(row\.id\) : undefined/);
  const named=await send();
  assert.equal(named.response.status,200);
  assert.equal(named.create.user_metadata.display_name,'Лариса');
  assert.equal(named.create.app_metadata.gostudy_without_course,true);
  const assigned=await send({course:'sports_b2'},{origin:'https://www.fluenvia.ru'});
  assert.equal(assigned.response.status,200);
  assert.equal(assigned.response.headers.get('Access-Control-Allow-Origin'),'https://www.fluenvia.ru');
  assert.equal(assigned.create.user_metadata.display_name,'Лариса');
  assert.ok(assigned.calls.some(([path,body])=>path.endsWith('gostudy_provision_student') && body.p_enroll));
  assert.equal((await send({displayName:undefined})).create.user_metadata,undefined);
  assert.equal((await send({},{existing:true})).create,undefined);
  assert.equal((await send({displayName:'a\u202eb'})).response.status,400);
  assert.equal((await send({},{role:'teacher-assigned'})).response.status,403);
  assert.equal((await send({},{origin:'https://other.example.test'})).response.status,403);
  console.log('PASS student name field and isolated provisioning: both flows, legacy input, existing account unchanged, teacher authorization and CORS.');
})().catch(error=>{console.error(error);process.exitCode=1;});
