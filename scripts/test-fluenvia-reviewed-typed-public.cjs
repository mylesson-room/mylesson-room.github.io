
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const window={};vm.runInNewContext(fs.readFileSync('assets/fluenvia-reviewed-private.js','utf8'),{window});
let totalPages=0,totalControls=0;
for(const [name,panels,count] of [["barcelona-appeal-b2-04",8,21],["business-ai-b2c1-03",8,21],["general-english-b1-01",5,17],["art-b1-03",7,18],["sweden-a2-03",10,37],["sweden-a2-02-michael",8,18]]){
 const source=fs.readFileSync(name+'.html','utf8');
 const lesson=[...source.matchAll(/<script\b(?=[^>]*type="application\/json")[^>]*>([\s\S]*?)<\/script>/gi)]
   .flatMap(m=>{try{const e=JSON.parse(m[1]);return e.steps?[e]:[]}catch{return[];}})[0];
 assert.ok(lesson,name);
 const m=window.FluenviaReviewedPrivate.resolve(name,lesson);
 assert.equal(m?.length,panels,name);
 assert.equal(m.reduce((n,x)=>n+x.rows.length,0),count,name);
 totalPages+=panels;totalControls+=count;
}
assert.equal(totalPages,46);assert.equal(totalControls,132);
console.log('Six original inline JSON workbooks verified: '+totalPages+' panels and '+totalControls+' saved/graded controls.');
