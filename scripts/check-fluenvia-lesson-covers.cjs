'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const source=fs.readFileSync('assets/fluenvia-lesson-covers.js','utf8');
const pairs=[...source.matchAll(/'([a-z0-9-]+[.]html)'\s*:\s*'([^']+)'/g)];
assert.ok(pairs.length>=11,'Verified cover registry is incomplete');
assert.equal(new Set(pairs.map(m=>m[1])).size,pairs.length,'Duplicate lesson paths');
for(const [,lesson,asset] of pairs){
 assert.ok(fs.existsSync(lesson),'Missing lesson route '+lesson);
 assert.match(asset,/^assets\/[a-zA-Z0-9_./-]+[.](jpg|jpeg|png|webp|svg)$/);
 assert.ok(fs.statSync(asset).size>0,'Missing cover '+asset);
}
let href=pairs[0][1],render,css='';
const card={getAttribute:()=>href,style:{setProperty:(name,value)=>{assert.equal(name,'--fluenvia-lesson-cover');css=value;},removeProperty:()=>{css='';}},dataset:{}};
const origin='https://fluenvia.example';
vm.runInNewContext(source,{URL,location:{origin},document:{baseURI:origin+'/student-example.html',querySelector:()=>card},MutationObserver:class{constructor(fn){render=fn;}observe(target,options){assert.equal(target,card);assert.equal(options.attributeFilter[0],'href');}}});
for(const [,lesson,asset] of pairs){
 href=lesson+'?v=2#start';render();
 assert.equal(card.dataset.coverLesson,lesson);
 assert.ok(css.includes(asset));
}
for(const invalid of ['unregistered.html','https://example.invalid/'+pairs[0][1]]){
 href=invalid;render();assert.equal(css,'');assert.equal(card.dataset.coverLesson,undefined);
}
console.log('PASS: '+pairs.length+' local lesson cover routes, switching, query/hash normalization and safe fallback.');


// Count actual active cabinet routes, not the number of entries in the registry:
// one student's selectable lesson variants must never inflate student coverage.
// These are the 13 centrally stored cabinets and five existing special adapters.
// Legacy routes are intentionally excluded.
const activeCabinets=[
 'art-b1','business-ai-finance','business-ai','country-house',
 'engineering-c1','english-placement','feed-b2','finance-b1','first-sales',
 'general-english-b1-stories','general-english-b1','general-english-b2',
 'ielts-reading','pharma','sports-b2','sweden','tiktok-a2','travel-a2'
];
assert.equal(new Set(activeCabinets).size,18);
const registered=new Set(pairs.map(m=>m[1]));
const pending=[];
for(const route of activeCabinets){
 const html=fs.readFileSync('student-'+route+'.html','utf8');
 const config=html.match(/<script[^>]*id="cabinet-settings"[^>]*>([\s\S]*?)<\/script>/);
 assert.ok(config,'Missing cabinet settings: '+route);
 const settings=JSON.parse(config[1]);
 assert.match(settings.lesson,/^[a-z0-9-]+[.]html$/);
 assert.ok(fs.existsSync(settings.lesson),'Missing current fallback lesson: '+route);
 if(!registered.has(settings.lesson))pending.push(settings.lesson);
}
console.log('Cover coverage (repository fallback assignments): '+(activeCabinets.length-pending.length)+'/'+activeCabinets.length);
if(pending.length)console.warn('Pending local thematic covers: '+pending.join(', '));
// A missing cover is a safe presentation fallback, not a reason to block
// lesson/homework publication. Actual authenticated assignments can differ
// from repository fallbacks; verify those separately before visual rollout.
