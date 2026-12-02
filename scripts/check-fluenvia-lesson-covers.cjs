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
