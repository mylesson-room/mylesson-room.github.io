/* Run after update-shared-assets.py, against actual publishable entry files. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const {active,videoPanelRollout}=require('./fluenvia-rollout-source-lock.json');
const sig=path=>crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex').slice(0,12);
const stamp=path=>path+'?v='+sig(path);
const read=path=>fs.readFileSync(path,'utf8');
const files=fs.readdirSync('.').filter(path=>path.endsWith('.html'));
const cabinets=files.filter(path=>path.startsWith('student-')&&read(path).includes('id="cabinet-settings"'));
assert.ok(cabinets.length>0);
const shells=new Set([...active,...videoPanelRollout.legacyCurrent,'business-ai-finance-b2-04.html']);
const video='assets/gostudy-jaas-video.js';
const composer=['assets/gostudy-classroom-composer.js','assets/gostudy-classroom-composer.css'];
for(const file of shells) for(const path of composer)
 assert.equal(read(file).split(stamp(path)).length,2,file+': should have exactly one '+path);
for(const file of files.filter(file=>file.startsWith('student-')||file.includes('homework'))) for(const path of composer)
 assert.ok(!read(file).includes(path),file+': classroom composer does not belong in cabinets or homework');
const current=['assets/fluenvia-ai-pilot.js','assets/fluenvia-ai-pilot.css'];
for(const file of cabinets) {
 const html=read(file);
 if(file==='student-general-english-a1.html'){
  for(const path of current)assert.ok(!html.includes(path),file+': lesson-only rollout must not load the AI assets');
  assert.ok(!html.includes('data-fluenvia-ai-pilot'),file+': AI pilot must remain off');
 }else for(const path of current) assert.ok(html.includes(stamp(path)),file+': stale or absent shared chat asset');
 const sync='assets/gostudy-sync.js';
 if(html.includes(sync))assert.ok(html.includes(stamp(sync)),file+': stale sync adapter');
}
const vocabulary='assets/gostudy-v1-vocabulary.js';
assert.ok(read('assets/gostudy-sync.js').includes(stamp(vocabulary)),'protected vocabulary loader is stale');
const sync=stamp('assets/gostudy-sync.js');
for(const file of cabinets){
  const html=read(file);
  assert.ok(html.includes(stamp(vocabulary)) ||
    (html.includes(sync) && /data-unified-(?:b1|course)-cabinet/.test(html)),
    file+': must use the same student dictionary and practice engine');
}
for(const file of shells){
 const html=read(file);
 assert.ok(html.includes(stamp('assets/fluenvia-classroom.css')),file+': stale shared video presentation');
 assert.ok(html.includes(stamp(video)),file+': stale or absent video adapter');
}
let dynamic=0;
for(const file of files) {
 const html=read(file);
 const loaders=['assets/gostudy-finance-private-lesson.js','assets/fluenvia-michael-light-loader.js','assets/gostudy-b1-stories-video.js'];
 if(loaders.some(loader=>html.includes(loader))&&!html.includes('data-homework-only')) {
  assert.ok(html.includes('data-jaas-video-script="'+stamp(video)+'"'),file+': stale dynamic adapter');
  dynamic++;
 }
}
assert.ok(dynamic>0);
console.log('Verified exact shared bundles:',cabinets.length,'cabinet routes,',shells.size,'video layouts and',dynamic,'dynamic adapters.');
