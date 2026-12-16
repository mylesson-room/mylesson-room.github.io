const assert = require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const map = fs.readFileSync('assets/fluenvia-reviewed-private.js','utf8');
const renderer = fs.readFileSync('assets/gostudy-v1-exercises.js','utf8');
const shape={"general-english-a1-01":[["a1-1a-warmup",null,0,null],["a1-1a-countries",null,0,null],["a1-1a-dialogues","choice",3,null],["a1-1a-grammar","choice",4,null],["a1-1a-negatives","choice",3,null],["a1-1a-profiles",null,0,null],["a1-1a-speaking","write",1,null],["a1-1a-extra","write",1,null]],"general-english-b1-stories-02":[["customs-start",null,0,null],["customs-photo-match-v2","match",3,null],["customs-evidence","choice",5,null],["customs-listen","choice",5,null],["customs-transfer","gap",5,null],["customs-last","write",1,null],["b1-customs-extra-reading-v1","choice",13,"append"]],"general-english-b1-stories-03":[["general-english-b1-stories-03-1",null,0,"append"],["general-english-b1-stories-03-2","choice",3,"append"],["general-english-b1-stories-03-3","choice",1,"append"],["general-english-b1-stories-03-4","choice",4,"append"],["general-english-b1-stories-03-5","choice",3,"append"],["general-english-b1-stories-03-6",null,0,"append"]],"travel-a2-culture-shock":[["travel-a2-culture-shock-1",null,0,"block"],["travel-a2-culture-shock-2","choice",3,"append"],["travel-a2-culture-shock-3","choice",4,"append"],["travel-a2-culture-shock-4","choice",3,"append"],["travel-a2-culture-shock-5","choice",3,"append"],["travel-a2-culture-shock-6",null,0,"block"]]};
function build(slug) {
 return {steps:shape[slug].map(([id,type,n,mode],index)=>({
   id,title:'Sample '+index,type,instruction:'Тестовая инструкция',
   ...(mode?{html:'<article class="article"><img src="data:image/webp;base64,fixture123" alt="Fixture"><p>Private fixture text</p></article>',sharedExerciseAfterHtml:mode==='append'}:{}),
   ...(type && type!=='write'?{items:Array.from({length:n},(_,i)=>['Prompt '+i+' ___',['one','two'],i%2])}:{}),
 }))};
}
function render(slug,lesson,enable,flags=[]) {
 const pages={innerHTML:'',querySelectorAll:()=>[]};
 const window={GoStudyOptionPicker:{markup:()=>'<details class="definition-picker"></details>'}};
 const body={hasAttribute:x=>flags.includes(x),getAttribute:k=>k==='data-lesson-slug'?slug:
  k==='data-page-scope'&&slug==='general-english-a1-01'?'general-a1-1a':null};
 const document={body,getElementById:()=>pages,addEventListener(){}};
 const env={document,window};if(enable)vm.runInNewContext(map,env);
 vm.runInNewContext(renderer,env);
 const result=window.GoStudyExercises.render(lesson,String);
 return {html:pages.innerHTML,result,map:window.FluenviaReviewedPrivate};
}
let totalPanels=0,totalRows=0;
for(const slug of Object.keys(shape)) {
 const d=build(slug), prev=structuredClone(d);
 d.steps[0].reviewed02Translation={source:d.steps[0].instruction,english:'Read the task and answer it.'};
 const a=render(slug,d,true), b=render(slug,prev,false);
 assert.deepEqual([...a.result.fields.entries()].map(([k,v])=>[k,v.expected]),[...b.result.fields.entries()].map(([k,v])=>[k,v.expected]),slug);
 assert.equal((a.html.match(/data-reviewed-private/g)||[]).length,d.steps.length,slug);
 const expected=d.steps.reduce((t,x)=>t+(x.type==='write'?1:x.items?.length??0),0);
 assert.equal((a.html.match(/data-reviewed-row="\d+"/g)||[]).length,expected,slug);
 totalPanels+=d.steps.length;totalRows+=expected;
 const fragment='<article class="article"><img src="data:image/webp;base64,fixture123" alt="Fixture"><p>Private fixture text</p></article>';
 assert.equal(a.html.split(fragment).length,b.html.split(fragment).length,slug);
 assert.equal(d.steps[0].instruction,prev.steps[0].instruction,slug);
 if(slug==='general-english-a1-01')assert.doesNotMatch(a.html,/Read the task and answer it/);
 else assert.match(a.html,/lang="en">Read the task and answer it/);
 let stale=structuredClone(d);stale.steps[0].reviewed02Translation.source='Old instruction';
 assert.doesNotMatch(render(slug,stale,true).html,/Read the task and answer it/);
 const drift=structuredClone(d);drift.steps[0].id+='-edited';
 assert.equal(render(slug,drift,true).map.resolve(slug,drift),null);
 assert.doesNotMatch(render(slug,drift,true).html,/data-reviewed-private/);
 assert.doesNotMatch(render(slug,d,true,['data-homework-only']).html,/data-reviewed-private/);
}
assert.equal(totalPanels,27);assert.equal(totalRows,68);
console.log('Private reviewed bridge: 4 exact lesson shapes, 27 panels / 68 stable controls. HTML, numbers, language exceptions and fail-closed shape/translation verified.');
