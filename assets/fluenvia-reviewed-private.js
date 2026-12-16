/* Reviewed against published lesson shapes, without embedding private material.
   Tuple: step ID, panel mechanism, expected type, expected registered controls,
   authored HTML mode ("append", "block", or none), row mechanisms.
   Null row kind has no saved/graded input; native notes keep their existing kind. */
(() => {
 const sequence=(n,id)=>Array(n).fill(id);
 const approved={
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
    !expected.every(([id,,kind,n,html],i)=>{
     const step=actual[i];
     const total=step?.type==='write'?1:Array.isArray(step?.items)?step.items.length:0;
     const mode=step?.html?(step.sharedExerciseAfterHtml===true?'append':'block'):null;
     return step?.id===id && (step.type??null)===kind && total===n && mode===html;
    })) return null;
  return Object.freeze(expected.map(([,mechanism,,,html,rows])=>
   Object.freeze({mechanism,html,rows:Object.freeze([...rows]),locale:slug==='general-english-a1-01'?'retain-a1':null})));
 }
 window.FluenviaReviewedPrivate = Object.freeze({resolve, has: slug=>Object.hasOwn(approved,slug)});
})();
