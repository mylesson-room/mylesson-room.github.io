/* Reviewed against published lesson shapes, without embedding private material.
   Tuple: step ID, panel mechanism, expected type, expected registered controls,
   authored HTML mode ("append", "block", or none), row mechanisms.
   Null row kind has no saved/graded input; native notes keep their existing kind. */
(() => {
 const sequence=(n,id)=>Array(n).fill(id);
 // Native hybrids have no single PDF mechanism. Preserve authored DOM.
 const artFinance={"art-b1-08":[["art-b1-08-1",38,null,0,"append",[],[0,0]],["art-b1-08-2",13,"choice",1,"append",[22],[0,0]],["art-b1-08-3",3,"choice",5,"append",[5,6,6,6,6],[0,0]],["art-b1-08-4",null,"choice",5,"append",[22,22,22,22,22],[0,0]],["art-b1-08-5",41,null,0,"append",[],[0,0]]],"art-conservation-b1-05":[["art5-start",null,null,0,"block",[],[1,0]],["art5-words",null,null,0,"block",[],[22,0]],["art5-reading",null,null,0,"block",[],[6,0]],["art5-grammar",null,null,0,"block",[],[10,0]],["art5-listening",30,null,0,"block",[],[13,0]],["art5-speaking",null,null,0,"block",[],[2,0]]],"art-mosaic-story-b1-04":[["art4-start",null,null,0,"block",[],[1,0]],["art4-words",14,"match",6,null,[14,14,14,14,14,14],[0,0]],["art4-read",6,null,0,"block",[],[12,0]],["art4-language",22,"gap",4,null,[22,22,22,22],[0,0]],["art4-labels",null,null,0,"block",[],[1,0]],["art4-speaking",42,null,0,"block",[],[1,0]],["art4-wrap",45,null,0,"block",[],[1,0]]],"art-public-mural-b1-06":[["art6-look",2,null,0,"block",[],[0,0]],["art6-words",null,null,0,"block",[],[18,0]],["art6-read",6,null,0,"block",[],[12,0]],["art6-language",22,null,0,"block",[],[7,0]],["art6-debate",41,null,0,"block",[],[0,0]],["art6-wrap",41,null,0,"block",[],[0,0]],["art6-wall-at-the-bus-stop",null,null,0,"block",[],[16,0]]],"art-seurat-b1-07":[["art7-warm",38,null,0,"block",[],[0,0]],["art7-vocab",13,null,0,"block",[],[0,0]],["art7-read",null,null,0,"block",[],[9,0]],["art7-language",22,null,0,"block",[],[6,0]],["art7-compare",38,null,0,"block",[],[0,0]],["art7-speak",null,null,0,"block",[],[1,0]]],"finance-b1-business-models":[["bm-receipts",4,null,0,null,[],[0,0]],["bm-words",13,null,0,null,[],[0,0]],["bm-read",null,null,0,"block",[],[0,8]],["bm-listen",30,"choice",4,null,[30,30,30,30],[0,0]],["bm-listen-cinema",null,null,4,"block",[],[1,4]],["bm-transfer",22,"gap",5,null,[22,22,22,22,22],[0,0]],["bm-exit",45,"write",1,null,[45],[0,0]],["bm-extra-bike-shop-reading-dec16",1,null,0,"append",[],[0,0]]],"finance-payment-review-b2":[["f3-warmup",null,null,0,"block",[],[1,0]],["f3-words",14,"match",8,null,[14,14,14,14,14,14,14,14],[0,0]],["f3-reading",6,null,0,"block",[],[12,0]],["f3-language",22,"gap",4,null,[22,22,22,22],[0,0]],["f3-decision",null,null,0,"block",[],[1,0]],["f3-roleplay",42,null,0,"block",[],[1,0]],["f3-exit",null,"write",1,"block",[],[1,0]]],"finance-train-refund-b2":[["refund-hook",41,null,0,"block",[],[0,0]],["refund-words",null,null,0,"block",[],[6,0]],["refund-reading",6,null,0,"block",[],[9,0]],["refund-language",null,null,0,"block",[],[6,0]],["refund-simulation",null,null,0,"block",[],[9,0]],["refund-negotiation",42,null,0,"block",[],[1,0]],["refund-wrap",45,null,0,"block",[],[1,0]]]};
 const approved={
  ...artFinance,
  'general-english-b1-stories-02':[
   ['customs-start',4,null,0,null,[]],
   ['customs-photo-match-v2',37,'match',3,null,sequence(3,37)],
   ['customs-evidence',7,'choice',5,null,sequence(5,7)],
   ['customs-listen',30,'choice',5,null,[29,30,30,30,30]],
   ['customs-transfer',22,'gap',5,null,sequence(5,22)],
   ['customs-last',45,'write',1,null,[45]],
   ['b1-customs-extra-reading-v1',1,'choice',13,'append',[...sequence(7,7),...sequence(6,12)]],
  ],
  'general-english-b1-stories-03':[
   ['general-english-b1-stories-03-1',2,null,0,'append',[]],
   ['general-english-b1-stories-03-2',13,'choice',3,'append',sequence(3,22)],
   ['general-english-b1-stories-03-3',5,'choice',1,'append',[5]],
   ['general-english-b1-stories-03-4',7,'choice',4,'append',sequence(4,7)],
   ['general-english-b1-stories-03-5',21,'choice',3,'append',sequence(3,22)],
   ['general-english-b1-stories-03-6',41,null,0,'append',[]],
  ],
  'travel-a2-culture-shock':[
   ['travel-a2-culture-shock-1',2,null,0,'block',[]],
   ['travel-a2-culture-shock-2',13,'choice',3,'append',sequence(3,22)],
   ['travel-a2-culture-shock-3',1,'choice',4,'append',[5,6,6,6]],
   ['travel-a2-culture-shock-4',21,'choice',3,'append',sequence(3,22)],
   ['travel-a2-culture-shock-5',1,'choice',3,'append',sequence(3,6)],
   ['travel-a2-culture-shock-6',41,null,0,'block',[]],
  ],
  'general-english-a1-01':[
   ['a1-1a-warmup',2,null,0,null,[]],
   ['a1-1a-countries',32,null,0,null,[]],
   ['a1-1a-dialogues',30,'choice',3,null,sequence(3,30)],
   ['a1-1a-grammar',21,'choice',4,null,sequence(4,22)],
   ['a1-1a-negatives',7,'choice',3,null,sequence(3,7)],
   ['a1-1a-profiles',42,null,0,null,[]],
   ['a1-1a-speaking',42,'write',1,null,[45]],
   ['a1-1a-extra',27,'write',1,null,[27]],
  ],
 };
 function resolve(slug, lesson) {
  if(!Object.hasOwn(approved,slug))return null;
  const expected=approved[slug], actual=lesson?.steps;
  // Fail conservatively with the original layout on shape drift. No generic inference.
  if(!Array.isArray(actual)||expected.length!==actual.length||
    !expected.every(([id,,kind,n,html,,nested],i)=>{
     const step=actual[i];
     const total=step?.type==='write'?1:Array.isArray(step?.items)?step.items.length:0;
     const mode=step?.html?(step.sharedExerciseAfterHtml===true?'append':'block'):null;
     if(nested){
      const raw=step?.html||'';
      const matches=name=>[...raw.matchAll(new RegExp('\\s'+name+'\\s*=', 'gi'))].length;
      if(matches('data-exercise-field')!==nested[0]||matches('data-gap')!==nested[1])return false;
     }
     return step?.id===id && (step.type??null)===kind && total===n && mode===html;
    })) return null;
  return Object.freeze(expected.map(([,mechanism,,,html,rows])=>
   Object.freeze({mechanism,html,variant:mechanism===null?'native-hybrid':null,rows:Object.freeze([...rows]),locale:slug==='general-english-a1-01'?'retain-a1':null})));
 }
 window.FluenviaReviewedPrivate = Object.freeze({resolve, has: slug=>Object.hasOwn(approved,slug)});
})();
