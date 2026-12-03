'use strict';
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto');
const {active,blobs}=require('./fluenvia-rollout-source-lock.json');
const blob=s=>{const b=Buffer.from(s);return crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const exact = process.argv.includes('--check-original');
assert.equal(new Set(active).size,18);
for(const [route,sha] of Object.entries(blobs)){
 const html=fs.readFileSync(route,'utf8');
 if(!active.includes(route)||route==='business-ai-finance-b2-02.html'){
   if(exact) assert.equal(blob(html),sha,route+' historical lesson/homework or Michael reference unchanged');
   continue;
 }
 assert.equal(html.split('data-fluenvia-classroom="shared"').length,2,route+' explicitly opts in once');
 assert.equal(html.split('assets/fluenvia-classroom.css?v=shared-lesson-1').length,2,route+' shared styling');
 assert.equal(html.split('assets/fluenvia-classroom.js?v=shared-lesson-1').length,2,route+' shared tool controls');
 assert.ok(!/data-homework-only|data-vietnam-homework/.test(html.match(/<body[^>]*>/)[0]),route+' is not standalone homework');
 const before=html.replace(' data-fluenvia-classroom="shared"','')
   .replace(' data-classroom-presentation-script="assets/fluenvia-classroom.js?v=shared-lesson-1"','')
   .replace('<link rel="stylesheet" href="assets/fluenvia-classroom.css?v=shared-lesson-1">\n','')
   .replace('<script src="assets/fluenvia-classroom.js?v=shared-lesson-1"></script>\n','');
 if(exact) assert.ok(blob(before)===sha || blob(before.replace(' data-jaas-mobile-panel',''))===sha,route+' lesson content, storage keys, auth and script sequence unchanged');
}
console.log('All 18 rollout lesson routes accounted for.'+(exact?' Source verified: 17 opt-ins only; homework and Michael unchanged.':''));
