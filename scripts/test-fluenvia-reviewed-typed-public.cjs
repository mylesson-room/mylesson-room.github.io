
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const window={};vm.runInNewContext(fs.readFileSync('assets/fluenvia-reviewed-private.js','utf8'),{window});
let totalPages=0,totalControls=0;
for(const [name,panels,count] of [["barcelona-appeal-b2-04",8,21],["business-ai-b2c1-03",9,21],["general-english-b1-01",5,17],["art-b1-03",7,18],["sweden-a2-03",10,37],["sweden-a2-02-michael",8,18]]){
 const source=fs.readFileSync(name+'.html','utf8');
 const lesson=[...source.matchAll(/<script\b(?=[^>]*type="application\/json")[^>]*>([\s\S]*?)<\/script>/gi)]
   .flatMap(m=>{try{const e=JSON.parse(m[1]);return e.steps?[e]:[]}catch{return[];}})[0];
 assert.ok(lesson,name);
 const m=window.FluenviaReviewedPrivate.resolve(name,lesson);
 assert.equal(m?.length,panels,name);
 if(name==='business-ai-b2c1-03') {
  const extra=lesson.steps[8];
  assert.equal(extra.id,'business-ai-b2c1-03-v3-8-ai-safety');
  const keys=[...extra.html.matchAll(/data-exercise-field="([^"]+)"/g)].map(x=>x[1]);
  assert.equal(new Set(keys).size,20);
  for(let i=1;i<=10;i++) {
   assert.equal(keys.filter(k=>k==='vlad-ai-safety-09-meaning-'+i).length,3);
   assert.equal(keys.filter(k=>k==='vlad-ai-safety-09-gap-'+i).length,1);
  }
 }
 assert.equal(m.reduce((n,x)=>n+x.rows.length,0),count,name);
 totalPages+=panels;totalControls+=count;
}
assert.equal(totalPages,47);assert.equal(totalControls,132);
console.log('Six original inline JSON workbooks verified: '+totalPages+' panels and '+totalControls+' saved/graded controls.');
