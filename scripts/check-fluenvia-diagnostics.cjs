const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync('assets/gostudy-temporary-diagnostics.js','utf8');
const navigator = { userAgent:'Mozilla/5.0 (iPhone) Version/18.3 Mobile/1 Safari/604.1', onLine:true };
const calls = [];
const window = {};
vm.runInNewContext(src, {window, navigator, fetch:(url, request) => {
  calls.push({url, request});
  return Promise.reject(Error('mock network'));
}});
const send = window.FluenviaDiagnostics.report;
send('lesson','timeout',12410);
send('lesson','timeout',12410);
send('lesson','secret@example.test',1200);
send('login','network',NaN);
navigator.onLine=false;
send('login','network',1500);
navigator.onLine=true;
navigator.userAgent='Mozilla/5.0 AppleWebKit/537.36 Chrome/150.0.0.0 Safari/537.36';
send('video','V4',52000);
assert.equal(calls.length,2);
for (const {url,request} of calls) {
  assert.match(url,/^https:\/\/[a-z]+\.supabase\.co\/rest\/v1\/rpc\/fluenvia_report_technical_failure$/);
  assert.equal(request.credentials,'omit');
  assert.equal(request.referrerPolicy,'no-referrer');
  assert.equal(request.headers.Authorization,undefined);
}
assert.deepEqual(calls.map(({request}) => JSON.parse(request.body)),[
  {p_stage:'lesson',p_code:'timeout',p_browser:'safari',p_wait:12},
  {p_stage:'video',p_code:'V4',p_browser:'chrome',p_wait:45},
]);
console.log('PASS four allowed diagnostics fields, no credentials or referrer, dedupe, offline and delivery failure handling');
