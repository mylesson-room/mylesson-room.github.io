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

const mixedFixtures={"art-b1-08":[["art-b1-08-1",null,0,"append",0,0,false],["art-b1-08-2","choice",1,"append",0,0,false],["art-b1-08-3","choice",5,"append",0,0,false],["art-b1-08-4","choice",5,"append",0,0,true],["art-b1-08-5",null,0,"append",0,0,false]],"art-conservation-b1-05":[["art5-start",null,0,"block",1,0,true],["art5-words",null,0,"block",22,0,true],["art5-reading",null,0,"block",6,0,true],["art5-grammar",null,0,"block",10,0,true],["art5-listening",null,0,"block",13,0,false],["art5-speaking",null,0,"block",2,0,true]],"art-mosaic-story-b1-04":[["art4-start",null,0,"block",1,0,true],["art4-words","match",6,null,0,0,false],["art4-read",null,0,"block",12,0,false],["art4-language","gap",4,null,0,0,false],["art4-labels",null,0,"block",1,0,true],["art4-speaking",null,0,"block",1,0,false],["art4-wrap",null,0,"block",1,0,false]],"art-public-mural-b1-06":[["art6-look",null,0,"block",0,0,false],["art6-words",null,0,"block",18,0,true],["art6-read",null,0,"block",12,0,false],["art6-language",null,0,"block",7,0,false],["art6-debate",null,0,"block",0,0,false],["art6-wrap",null,0,"block",0,0,false],["art6-wall-at-the-bus-stop",null,0,"block",16,0,true]],"art-seurat-b1-07":[["art7-warm",null,0,"block",0,0,false],["art7-vocab",null,0,"block",0,0,false],["art7-read",null,0,"block",9,0,true],["art7-language",null,0,"block",6,0,false],["art7-compare",null,0,"block",0,0,false],["art7-speak",null,0,"block",1,0,true]],"finance-b1-business-models":[["bm-receipts",null,0,null,0,0,false],["bm-words",null,0,null,0,0,false],["bm-read",null,0,"block",0,8,true],["bm-listen","choice",4,null,0,0,false],["bm-listen-cinema",null,4,"block",1,4,true],["bm-transfer","gap",5,null,0,0,false],["bm-exit","write",1,null,0,0,false],["bm-extra-bike-shop-reading-dec16",null,0,"append",0,0,false]],"finance-payment-review-b2":[["f3-warmup",null,0,"block",1,0,true],["f3-words","match",8,null,0,0,false],["f3-reading",null,0,"block",12,0,false],["f3-language","gap",4,null,0,0,false],["f3-decision",null,0,"block",1,0,true],["f3-roleplay",null,0,"block",1,0,false],["f3-exit","write",1,"block",1,0,true]],"finance-train-refund-b2":[["refund-hook",null,0,"block",0,0,false],["refund-words",null,0,"block",6,0,true],["refund-reading",null,0,"block",9,0,false],["refund-language",null,0,"block",6,0,true],["refund-simulation",null,0,"block",9,0,true],["refund-negotiation",null,0,"block",1,0,false],["refund-wrap",null,0,"block",1,0,false]]};
let mixedPanels=0,mixedFields=0;
for (const [slug, spec] of Object.entries(mixedFixtures)) {
 const d={steps:spec.map(([id,type,n,mode,fields,gaps],page)=>({id,type,title:'Sample '+page,instruction:'Existing instruction',
  ...(mode?{html:'<article>'+Array.from({length:fields},(_,j)=>'<input data-exercise-field="fixture-'+page+'-'+j+'" data-expected="fixture">').join('')+Array.from({length:gaps},(_,j)=>'<select data-gap="g-'+j+'"></select>').join('')+'<p data-teacher-only hidden>Fixture notes</p></article>',sharedExerciseAfterHtml: mode==='append'}:{}),
  ...(n&&type!=='write'?{items:Array.from({length:n},(_,j)=>['Prompt ___',['one','two'],j%2])}:{})}))};
 const modern=render(slug,d,true), legacy=render(slug,d,false);
 const tokens=h=>h.match(/(?:data-exercise-field|data-expected|data-gap)=(?:"[^"]*"|'[^']*')/g)||[];
 assert.deepEqual(tokens(modern.html),tokens(legacy.html),slug);
 assert.deepEqual([...modern.result.fields.entries()].map(([k,v])=>[k,v.expected]),[...legacy.result.fields.entries()].map(([k,v])=>[k,v.expected]),slug);
 for(const p of d.steps.filter(s=>s.html)) {
   assert.ok(modern.html.includes(p.html));assert.ok(legacy.html.includes(p.html));
 }
 assert.equal((modern.html.match(/data-reviewed-private/g)||[]).length,spec.length);
 assert.equal((modern.html.match(/data-reviewed-variant="native-hybrid"/g)||[]).length,spec.filter(s=>s[6]).length);
 assert.doesNotMatch(render(slug,d,true,['data-homework-only']).html,/data-reviewed-private/);
 const drift=structuredClone(d);
 drift.steps.find(s=>s.html).html+='<input data-exercise-field="added-after-review">';
 assert.equal(render(slug,drift,true).map.resolve(slug,drift),null);
 mixedPanels+=spec.length;mixedFields+=spec.reduce((sum,s)=>sum+s[4]+s[5],0);
}
assert.equal(mixedPanels,53);assert.equal(mixedFields,200);
console.log('Art/Finance reviewed bridge: 8 exact shapes; 53 panels and 200 authored field/select nodes preserved.');

// The original five Art panels and the optional exact supplement use the same audited renderer.
{
 const base={steps:mixedFixtures['art-b1-08'].map(([id,type,n,mode],page)=>({
   id,type,title:'Sample '+page,instruction:'Existing instruction',
   ...(mode?{html:'<article>Fixture</article>',sharedExerciseAfterHtml:mode==='append'}:{}),
   ...(n&&type!=='write'?{items:Array.from({length:n},(_,j)=>['Prompt ___',['one','two'],j%2])}:{})
 }))};
 const extra={id:'art-b1-08-6-room',title:'Supplement',instruction:'Read and discuss.',sharedExerciseAfterHtml:true,
   html:Array.from({length:8},(_,j)=>'<input data-exercise-field="extra-'+j+'" data-expected="word">').join('')+
   Array.from({length:8},(_,j)=>'<select id="extra-select-'+j+'" data-gap="1"></select>').join('')};
 const before=render('art-b1-08',base,true);
 const extended={steps:[...base.steps,extra]};
 const after=render('art-b1-08',extended,true);
 assert.equal(after.map.resolve('art-b1-08',extended).length,6);
 assert.equal(JSON.stringify(after.map.resolve('art-b1-08',extended).slice(0,5)),JSON.stringify(before.map.resolve('art-b1-08',base)));
 assert.equal(before.html,after.html.slice(0,after.html.indexOf('<section id="page-5"')));
 const bad=structuredClone(extended);bad.steps[5].id='unknown';assert.equal(after.map.resolve('art-b1-08',bad),null);
 console.log('Art optional reading: original five panels identical and exact sixth supplement accepted.');
}

 // Travel reading: preserve existing six approved panels and accept only the exact holiday supplement.
{
 const slug='travel-a2-culture-shock',base=build(slug);
 const extra={id:'travel-a2-culture-shock-7-holidays',title:'Holiday reading',instruction:'Read and answer.',sharedExerciseAfterHtml:true,
   html:Array.from({length:8},(_,j)=>'<input data-exercise-field="holiday-gap-'+j+'" data-expected="word">').join('')+
   Array.from({length:16},(_,j)=>'<select id="holiday-select-'+j+'" data-gap="1"></select>').join('')};
 const before=render(slug,base,true);
 const extended={steps:[...base.steps,extra]};
 const after=render(slug,extended,true);
 assert.equal(after.map.resolve(slug,extended).length,7);
 assert.equal(JSON.stringify(after.map.resolve(slug,extended).slice(0,6)),JSON.stringify(before.map.resolve(slug,base)));
 assert.equal(before.html,after.html.slice(0,after.html.indexOf('<section id="page-6"')));
 assert.equal((extra.html.match(/data-exercise-field=/g)||[]).length,8);
 assert.equal((extra.html.match(/data-gap=/g)||[]).length,16);
 const bad=structuredClone(extended);bad.steps[6].id='unknown';assert.equal(after.map.resolve(slug,bad),null);
 const wrongCount=structuredClone(extended);wrongCount.steps[6].html+='<input data-exercise-field="unknown">';assert.equal(after.map.resolve(slug,wrongCount),null);
 console.log('Travel optional reading: original six panels identical and exact seventh accepted.');
}
