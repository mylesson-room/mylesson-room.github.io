/* Run the unmodified shared auth client with synthetic stores/network. */
'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync('assets/gostudy-sync.js', 'utf8');
const tabKey = 'gostudy-cloud-session-v1';
const studentKey = 'gostudy-student-session-v1';
const teacherKey = 'gostudy-teacher-session-v1';
const session = (id='student', expires_at=Date.now()+3600000) => ({user:{id},access_token:id+'-access',refresh_token:id+'-refresh',expires_at});
function boot({tab, student, teacher, blockTab=false, blockLocal=false, page='student-pharma.html', fetch:network, timeout=false}={}) {
  const local = new Map([[studentKey,JSON.stringify(student)],[teacherKey,JSON.stringify(teacher)]]);
  const tabs = new Map([[tabKey,JSON.stringify(tab)]]);
  const store = (map, blocked) => ({getItem:k=>{if(blocked)throw Error('blocked');return map.get(k)||null;},setItem:(k,v)=>{if(blocked)throw Error('blocked');map.set(k,v);},removeItem:k=>{if(blocked)throw Error('blocked');map.delete(k);}});
  let timers=0, cleared=0;
  const events = new EventTarget();
  let chatReady = 0;
  events.addEventListener('fluenvia-chat-auth-ready',()=>chatReady++);
  const context = {URLSearchParams,URL,AbortController,Event,Date,Promise,Set,Map,console,navigator:{},location:{pathname:'/'+page,search:''},
    localStorage:store(local,blockLocal),sessionStorage:store(tabs,blockTab),
    document:Object.assign(events,{querySelector:()=>null,body:{dataset:{},hasAttribute:key=>key==='data-finance-live'}}),
    setTimeout:(fn,ms)=>{timers++;if(timeout||ms===350)queueMicrotask(fn);return timers;},clearTimeout:()=>cleared++,
    fetch:network|| (async()=>({ok:true,status:200,json:async()=>[]}))};
  context.window={addEventListener:()=>{}};
  vm.runInNewContext(source,context);
  return {auth:context.window.GoStudyFinanceAuth,chatReady,chatAuth:context.window.FluenviaStudentChatAuth,local,tabs,timers:()=>[timers,cleared]};
}
test('blocked tab store falls back to remembered student',()=>assert.equal(boot({student:session(),blockTab:true}).auth.userId(),'student'));
test('blocked local store preserves tab session',()=>assert.equal(boot({tab:session(),blockLocal:true}).auth.userId(),'student'));
test('student tab identity wins over a different remembered account',()=>assert.equal(boot({tab:session('tab'),student:session('saved')}).auth.userId(),'tab'));
test('teacher preview uses remembered teacher rather than student tab',()=>assert.equal(boot({page:'gostudy-teacher.html',tab:session(),teacher:session('teacher')}).auth.userId(),'teacher'));
test('malformed or incomplete remembered session cannot authorize',()=>assert.equal(boot({student:{user:{id:'student'},access_token:'incomplete'}}).auth.userId(),undefined));
test('missing session rejects token without fetching',async()=>{const b=boot({fetch:()=>assert.fail('unexpected network')});await assert.rejects(b.auth.token(),/Войдите/);});
test('compatible request sends JWT and clears timeout',async()=>{const b=boot({fetch:async(url,opts)=>{assert.equal(opts.headers.Authorization,'Bearer test-jwt');assert.ok(opts.signal);return {ok:true,status:204};}});assert.equal((await b.auth.request('/test',{},'test-jwt')).status,204);assert.deepEqual(b.timers(),[1,1]);});
test('network failure clears timeout',async()=>{const b=boot({fetch:async()=>{throw TypeError('offline');}});await assert.rejects(b.auth.request('/test'),/offline/);assert.deepEqual(b.timers(),[1,1]);});
test('hung request is aborted',async()=>{const b=boot({timeout:true,fetch:async(url,{signal})=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('aborted'))))});await assert.rejects(b.auth.request('/test'),/aborted/);assert.deepEqual(b.timers(),[1,1]);});
test('parallel expiry refresh shares one request',async()=>{let calls=0;const b=boot({tab:session('student',0),fetch:async()=>{calls++;return {ok:true,status:200,json:async()=>({...session(),expires_in:3600})};}});assert.deepEqual(await Promise.all([b.auth.token(),b.auth.token()]),['student-access','student-access']);assert.equal(calls,1);});
test('temporary refresh failure retains identity',async()=>{const b=boot({tab:session('student',0),fetch:async()=>({ok:false,status:503,json:async()=>({})})});await assert.rejects(b.auth.token(),/Попробуйте/);assert.equal(b.auth.userId(),'student');});
test('revoked refresh clears session and denies access',async()=>{const b=boot({tab:session('student',0),student:session('student',0),fetch:async()=>({ok:false,status:401,json:async()=>({code:'refresh_token_not_found'})})});await assert.rejects(b.auth.token(),/истёк/);assert.equal(b.auth.userId(),undefined);assert.equal(b.local.has(studentKey),false);assert.equal(b.tabs.has(tabKey),false);});
test('refresh survives blocked tab writes when remembered storage works',async()=>{const b=boot({student:session('student',0),blockTab:true,fetch:async()=>({ok:true,status:200,json:async()=>({...session(),expires_in:3600})})});assert.equal(await b.auth.token(),'student-access');assert.ok(JSON.parse(b.local.get(studentKey)).expires_at>Date.now());});
test('student chat readiness announces the scoped browser auth facade',()=>{
  const student = boot({tab:session('student')});
  assert.equal(student.chatReady,1);
  assert.equal(student.chatAuth.userId(),'student');
  const teacher = boot({page:'gostudy-teacher.html',teacher:session('teacher')});
  assert.equal(teacher.chatReady,0);
  assert.equal(teacher.chatAuth,undefined);
});

test('saved session recovers from an aborted refresh without asking for a password',async()=>{
 let calls=0;const b=boot({student:session('student',0),tab:session('student',0),fetch:async()=>{calls++;if(calls===1)throw Object.assign(Error('aborted'),{name:'AbortError'});return {ok:true,status:200,json:async()=>({...session(),expires_in:3600})};}});
 assert.equal(await b.auth.token(),'student-access');assert.equal(calls,2);assert.equal(b.auth.userId(),'student');
});
test('temporary refresh response 503 retries within the same saved session',async()=>{
 let calls=0;const b=boot({student:session('student',0),fetch:async()=>{calls++;return calls===1?{ok:false,status:503,json:async()=>({})}:{ok:true,status:200,json:async()=>({...session(),expires_in:3600})};}});
 assert.equal(await b.auth.token(),'student-access');assert.equal(calls,2);
});
test('persistent refresh timeout retains session in both stores and permits later retry',async()=>{
 let offline=true,calls=0;const old=session('student',0);const b=boot({student:old,tab:old,fetch:async()=>{calls++;if(offline)throw Object.assign(Error('aborted'),{name:'AbortError'});return {ok:true,status:200,json:async()=>({...session(),expires_in:3600})};}});
 await assert.rejects(b.auth.token(),/Попробуйте/);assert.equal(calls,2);assert.deepEqual(JSON.parse(b.local.get(studentKey)),old);assert.deepEqual(JSON.parse(b.tabs.get(tabKey)),old);
 offline=false;assert.equal(await b.auth.token(),'student-access');assert.equal(calls,3);
});
test('unclassified auth failure must not falsely revoke a saved session',async()=>{
 const old=session('student',0);const b=boot({student:old,tab:old,fetch:async()=>({ok:false,status:401,json:async()=>({message:'temporary upstream denial'})})});
 await assert.rejects(b.auth.token(),/Попробуйте/);assert.equal(b.auth.userId(),'student');assert.deepEqual(JSON.parse(b.local.get(studentKey)),old);
});
