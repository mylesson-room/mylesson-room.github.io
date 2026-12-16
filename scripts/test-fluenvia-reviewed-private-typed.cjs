const assert = require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const manifest = fs.readFileSync('assets/fluenvia-reviewed-private.js','utf8');
const renderer = fs.readFileSync('assets/gostudy-v1-exercises.js','utf8');
const fixture={"general-english-b1-notice-nobody-read":[["general-english-b1-notice-nobody-read-1",38,null,0,"block",[]],["general-english-b1-notice-nobody-read-2",13,"choice",6,"append",[14,14,14,14,14,14]],["general-english-b1-notice-nobody-read-3",1,"choice",7,"append",[5,7,7,7,7,7,7]],["general-english-b1-notice-nobody-read-4",21,"choice",4,"append",[22,22,22,22]],["general-english-b1-notice-nobody-read-5",1,"choice",3,"append",["sequence-choice",6,6]],["general-english-b1-notice-nobody-read-6",41,null,0,"block",[]]],"engineering-c1-01":[["eng1-intro",41,null,0,"block",[]],["eng1-words",13,null,0,"block",[],{"eng1-word0":"confidence-rating","eng1-word1":"confidence-rating","eng1-word2":"confidence-rating","eng1-word3":"confidence-rating","eng1-word4":"confidence-rating","eng1-word5":"confidence-rating","eng1-word6":"confidence-rating","eng1-word7":"confidence-rating"}],["eng1-reading",1,null,0,"block",[],{"eng1-read1":10,"eng1-read2":10,"eng1-gap1":23,"eng1-gap2":23,"eng1-gap3":23}],["eng1-video",33,null,0,"block",[],{"eng1-before":41,"eng1-watch1":34,"eng1-watch2":34,"eng1-video1":34,"eng1-video2":34,"eng1-video3":34,"eng1-video4":34}]],"emilia-how-trends-take-off-b2":[["trend-warm",2,null,0,null,[]],["trend-words",13,null,0,null,[]],["trend-read",1,null,4,"block",[],{"emitrend-read-1":6,"emitrend-read-2":6,"emitrend-read-3":6,"emitrend-read-4":6}],["trend-listen",30,"choice",4,null,[29,30,30,30]],["trend-use",22,"gap",6,null,[22,22,22,22,22,22]],["trend-speak",41,"write",1,null,[45]]],"english-placement":[["listening-1",30,"choice",3,null,[30,30,30]],["listening-2",30,"choice",3,null,[30,30,30]],["listening-3",30,"choice",3,null,[30,30,30]],["listening-4",30,"choice",3,null,[30,30,30]],["listening-5",30,"choice",3,null,[30,30,30]],["grammar",22,"choice",20,null,[22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22]],["vocabulary",22,"choice",15,null,[22,22,22,22,22,22,22,22,22,22,22,22,22,22,22]],["reading-notice",1,"choice",3,null,[6,6,6]],["reading-guide",1,"choice",3,null,[6,6,6]],["reading-feature",1,"choice",4,null,[6,6,6,6]],["speaking-description",43,"write",1,null,[45]],["speaking-opinion",43,"write",1,null,[45]],["writing-email",45,"write",1,null,[45]],["writing-opinion",46,"write",1,null,[46]],["marking",47,null,0,null,[]]],"victoria-holiday-destination-b2":[["holiday-home-b2-1",2,null,0,"block",[]],["holiday-home-b2-2",14,"match",6,null,[14,14,14,14,14,14]],["holiday-home-b2-3",33,null,0,"block",[]],["holiday-home-b2-4",21,"choice",3,null,[22,22,22]],["holiday-home-b2-5",41,null,0,null,[]],["holiday-home-b2-6",41,null,0,null,[]],["holiday-home-b2-7",41,null,0,null,[]]],"irina-hotel-a2-06":[["hotel-warmup",2,null,0,null,[]],["hotel-vocabulary",13,"gap",8,null,[22,22,22,22,22,22,22,22]],["hotel-reading",7,"choice",6,null,[7,7,7,7,7,7]],["hotel-requests",21,"choice",5,null,[22,22,22,22,22]],["hotel-listen-dialogue",30,"choice",5,null,[30,30,30,30,30]],["hotel-speaking",42,"write",1,null,[45]],["hotel-final",45,"write",1,null,[45]]],"irina-hotel-a2-07":[["irina07-start",2,null,0,null,[]],["irina07-words",13,"choice",2,null,[22,22]],["irina07-reading",1,"choice",5,null,[5,6,6,6,6]],["irina07-requests",22,"gap",4,null,[22,22,22,22]],["irina07-practice",6,"choice",3,null,[6,6,6]],["irina07-speaking",42,null,0,null,[]]],"pharma-c1-ai-accountability":[["pharma-c1-ai-clinic-1",41,null,0,"append",[]],["pharma-c1-ai-clinic-2",13,"choice",3,"append",[22,22,22]],["pharma-c1-ai-clinic-3",36,"choice",3,"append",[34,34,34]],["pharma-c1-ai-clinic-3b",34,"choice",3,"append",[34,34,34]],["pharma-c1-ai-clinic-4",27,"write",1,"append",[27]],["pharma-c1-ai-clinic-5",41,null,0,"append",[]],["pharma-c1-ai-clinic-6",1,null,0,"append",[]]],"regina-travel-b1-02":[["regina-travel-b1-02-1",2,null,0,"append",[]],["regina-travel-b1-02-2",13,"choice",3,"append",[22,22,22]],["regina-travel-b1-02-reading-v2",1,"choice",3,"append",[6,6,6]],["regina-travel-b1-02-dialogue-v2",12,"choice",3,"append",[12,12,12]],["regina-travel-b1-02-5",22,"choice",3,"append",[22,22,22]],["regina-travel-b1-02-6",41,null,0,"append",[]]]};
function render(slug,lesson,useMap){
 const marks=[];
 const root={innerHTML:'',querySelectorAll:()=>[],
  children:lesson.steps.map(step=>({querySelectorAll(selector){
   if(!step.html)return [];
   const id=selector.match(/data-exercise-field="([^"]+)"/)?.[1];
   if(!id || !step.html.includes('data-exercise-field="'+id+'"'))return [];
   const row={setAttribute:(attr,val)=>marks.push([attr,id,val])}; return [{closest:()=>row}];
  }}))};
 const document={body:{hasAttribute:()=>false,getAttribute:k=>k==='data-lesson-slug'?slug:null},
  addEventListener(){},getElementById:()=>root};
 const window={GoStudyOptionPicker:{markup:()=>'<details></details>'}};
 const env={document,window};
 if(useMap)vm.runInNewContext(manifest,env);
 vm.runInNewContext(renderer,env);
 const runtime=window.GoStudyExercises.render(lesson,String);
 return {runtime,marks,html:root.innerHTML,bridge:window.FluenviaReviewedPrivate};
}
let totalPanels=0,totalStandard=0,totalCustom=0;
for(const [slug,rows] of Object.entries(fixture)){
 const lesson={steps:rows.map(([id,,type,n,mode,,custom])=>{
  const item={id,type,title:'Synthetic title',instruction:'Synthetic student instructions'};
  if(n&&type!=='write')item.items=Array.from({length:n},(_,i)=>['Mock prompt ___',['a','b'],i%2]);
  if(mode){item.sharedExerciseAfterHtml=mode==='append';
   item.html='<article data-unchanged="true">Synthetic educational material</article>'+
     Object.keys(custom||{}).map(k=>'<input type="text" data-exercise-field="'+k+'">').join('');
  }
  return item;
 })};
 const before=structuredClone(lesson), legacy=render(slug,lesson,false), next=render(slug,lesson,true);
 assert.deepEqual(lesson,before,slug);
 assert.equal((next.html.match(/data-reviewed-private/g)||[]).length,rows.length,slug);
 assert.deepEqual([...next.runtime.fields.keys()],[...legacy.runtime.fields.keys()],slug);
 assert.deepEqual([...next.runtime.fields].map(([k,v])=>[k,v.expected]),[...legacy.runtime.fields].map(([k,v])=>[k,v.expected]),slug);
 const expected=new Map(rows.flatMap(x=>Object.entries(x[6]||{}).map(([k,v])=>[k,String(v)])));
 assert.deepEqual([...new Map(next.marks.map(([,id,kind])=>[id,kind]))],[...expected],slug);
 assert.equal((next.html.match(/data-reviewed-row="/g)||[]).length,rows.reduce((n,x)=>n+x[5].length,0),slug);
 for(const step of lesson.steps.filter(x=>x.html))assert.ok(next.html.includes(step.html),slug);
 const stale=structuredClone(lesson), editable=stale.steps.find(s=>s.html?.includes('data-exercise-field='));
 if(editable){editable.html='changed control IDs';assert.equal(next.bridge.resolve(slug,stale),null);}
 totalPanels+=rows.length;totalStandard+=rows.reduce((n,x)=>n+x[5].length,0);totalCustom+=expected.size;
}
assert.deepEqual([totalPanels,totalStandard,totalCustom],[64,166,24]);
console.log('9 production-shape fixtures: 64 panels, 166 standard answer controls, 24 exact authored logical IDs; private source unchanged.');

const translateSlug='regina-travel-b1-02';
const translationLesson={steps:fixture[translateSlug].map(([id,,type,n,mode])=>({id,type,
  title:'Fixture',instruction:'Fixture text',html:'<p>Первый текст.</p><p>Второй текст.</p>',
  sharedExerciseAfterHtml:mode==='append',...(type?{items:Array.from({length:n},()=>['Mock',['A','B'],0])}:{})}))};
translationLesson.steps[0].reviewed02TextTranslations=[
 {source:'Первый текст.',english:'First text.'},{source:'Второй текст.',english:'Second text.'}
];
function fakeTreeTest(second) {
  const nodes=[{nodeValue:'Первый текст.'},{nodeValue:second}];
  const safe={closest:s=>s.startsWith('p,li')?true:null};
  nodes.forEach(n=>n.parentElement=safe);
  const children=translationLesson.steps.map((_,i)=>({nodes:i?[]:nodes}));
  const pages={children,innerHTML:'',querySelectorAll:()=>[]};
  const document={body:{hasAttribute:()=>false,getAttribute:k=>k==='data-lesson-slug'?translateSlug:null},
    getElementById:()=>pages,addEventListener(){},createTreeWalker(panel){let index=0;return{nextNode:()=>panel.nodes[index++]}}};
  const window={GoStudyOptionPicker:{markup:()=>'<details></details>'}},env={document,window};
  vm.runInNewContext(manifest,env);vm.runInNewContext(renderer,env);
  window.GoStudyExercises.render(translationLesson,String);
  return nodes.map(n=>n.nodeValue);
}
assert.deepEqual(fakeTreeTest('Второй текст.'),['First text.','Second text.']);
assert.deepEqual(fakeTreeTest('Changed text.'),['Первый текст.','Changed text.']);
console.log('Authored HTML text overlay changes only exact learner text nodes, atomically; drift leaves originals unchanged.');
