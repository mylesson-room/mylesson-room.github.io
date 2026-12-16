/* Reviewed against published lesson shapes, without embedding private material.
   Tuple: step ID, panel mechanism, expected type, expected registered controls,
   authored HTML mode ("append", "block", or none), row mechanisms.
   Null row kind has no saved/graded input; native notes keep their existing kind. */
(() => {
 const sequence=(n,id)=>Array(n).fill(id);
 // Authored Art/Finance hybrids keep their individual DOM controls.
 const artFinance={"art-b1-08":[["art-b1-08-1",38,null,0,"append",[],[0,0]],["art-b1-08-2",13,"choice",1,"append",[22],[0,0]],["art-b1-08-3",3,"choice",5,"append",[5,6,6,6,6],[0,0]],["art-b1-08-4",null,"choice",5,"append",[22,22,22,22,22],[0,0]],["art-b1-08-5",41,null,0,"append",[],[0,0]]],"art-conservation-b1-05":[["art5-start",null,null,0,"block",[],[1,0]],["art5-words",null,null,0,"block",[],[22,0]],["art5-reading",null,null,0,"block",[],[6,0]],["art5-grammar",null,null,0,"block",[],[10,0]],["art5-listening",30,null,0,"block",[],[13,0]],["art5-speaking",null,null,0,"block",[],[2,0]]],"art-mosaic-story-b1-04":[["art4-start",null,null,0,"block",[],[1,0]],["art4-words",14,"match",6,null,[14,14,14,14,14,14],[0,0]],["art4-read",6,null,0,"block",[],[12,0]],["art4-language",22,"gap",4,null,[22,22,22,22],[0,0]],["art4-labels",null,null,0,"block",[],[1,0]],["art4-speaking",42,null,0,"block",[],[1,0]],["art4-wrap",45,null,0,"block",[],[1,0]]],"art-public-mural-b1-06":[["art6-look",2,null,0,"block",[],[0,0]],["art6-words",null,null,0,"block",[],[18,0]],["art6-read",6,null,0,"block",[],[12,0]],["art6-language",22,null,0,"block",[],[7,0]],["art6-debate",41,null,0,"block",[],[0,0]],["art6-wrap",41,null,0,"block",[],[0,0]],["art6-wall-at-the-bus-stop",null,null,0,"block",[],[16,0]]],"art-seurat-b1-07":[["art7-warm",38,null,0,"block",[],[0,0]],["art7-vocab",13,null,0,"block",[],[0,0]],["art7-read",null,null,0,"block",[],[9,0]],["art7-language",22,null,0,"block",[],[6,0]],["art7-compare",38,null,0,"block",[],[0,0]],["art7-speak",null,null,0,"block",[],[1,0]]],"finance-b1-business-models":[["bm-receipts",4,null,0,null,[],[0,0]],["bm-words",13,null,0,null,[],[0,0]],["bm-read",null,null,0,"block",[],[0,8]],["bm-listen",30,"choice",4,null,[30,30,30,30],[0,0]],["bm-listen-cinema",null,null,4,"block",[],[1,4]],["bm-transfer",22,"gap",5,null,[22,22,22,22,22],[0,0]],["bm-exit",45,"write",1,null,[45],[0,0]],["bm-extra-bike-shop-reading-dec16",1,null,0,"append",[],[0,0]]],"finance-payment-review-b2":[["f3-warmup",null,null,0,"block",[],[1,0]],["f3-words",14,"match",8,null,[14,14,14,14,14,14,14,14],[0,0]],["f3-reading",6,null,0,"block",[],[12,0]],["f3-language",22,"gap",4,null,[22,22,22,22],[0,0]],["f3-decision",null,null,0,"block",[],[1,0]],["f3-roleplay",42,null,0,"block",[],[1,0]],["f3-exit",null,"write",1,"block",[],[1,0]]],"finance-train-refund-b2":[["refund-hook",41,null,0,"block",[],[0,0]],["refund-words",null,null,0,"block",[],[6,0]],["refund-reading",6,null,0,"block",[],[9,0]],["refund-language",null,null,0,"block",[],[6,0]],["refund-simulation",null,null,0,"block",[],[9,0]],["refund-negotiation",42,null,0,"block",[],[1,0]],["refund-wrap",45,null,0,"block",[],[1,0]]]};
 const approved={
  ...artFinance,
  "barcelona-appeal-b2-04":[
   ["academy-04-opener",41,null,0,null,[]],
   ["academy-04-lexis",14,"match",8,null,[14,14,14,14,14,14,14,14]],
   ["academy-04-real-world",6,"choice",5,null,[6,6,6,6,6]],
   ["academy-04-ajax",41,"choice",2,null,[6,6]],
   ["academy-04-ghana",41,"choice",2,null,[6,6]],
   ["academy-04-benfica",41,"write",1,null,[45]],
   ["academy-04-athletic",22,"gap",3,null,[22,22,22]],
   ["academy-04-final",41,null,0,null,[]],
  ],
  "business-ai-b2c1-03":[
   ["business-ai-b2c1-03-v3-0",41,null,0,null,[]],
   ["business-ai-b2c1-03-v3-1",14,"match",8,null,[14,14,14,14,14,14,14,14]],
   ["business-ai-b2c1-03-v3-2",1,"choice",3,null,[6,6,6]],
   ["business-ai-b2c1-03-v3-3",27,"write",1,null,[27]],
   ["business-ai-b2c1-03-v3-4",22,"gap",5,null,[22,22,22,22,22]],
   ["business-ai-b2c1-03-v3-5",40,"choice",3,null,[40,40,40]],
   ["business-ai-b2c1-03-v3-6",41,null,0,null,[]],
   ["business-ai-b2c1-03-v3-7",45,"write",1,null,[45]],
  ],
  "general-english-b1-01":[
   ["original-0",2,null,0,null,[]],
   ["alex-weekend-listen",30,"choice",4,null,[29,30,30,30]],
   ["weekend-language",42,"match",4,null,[14,14,14,14]],
   ["weekend-decision",42,"write",1,null,[45]],
   ["reading-two-blue-clocks",1,"choice",8,null,[5,6,6,6,6,6,6,6]],
  ],
  "art-b1-03":[
   ["art-b1-03-0",41,null,0,null,[]],
   ["art-b1-03-1",14,"match",6,null,[14,14,14,14,14,14]],
   ["art-b1-03-2",1,"choice",4,null,[6,6,6,6]],
   ["art-b1-03-3",22,"gap",5,null,[22,22,22,22,22]],
   ["art-b1-03-4",40,"choice",2,null,[40,40]],
   ["art-b1-03-5",42,null,0,null,[]],
   ["art-b1-03-6",45,"write",1,null,[45]],
  ],
  "sweden-a2-03":[
   ["sweden-03-0",41,null,0,null,[]],
   ["sweden-03-1",14,"match",6,null,[14,14,14,14,14,14]],
   ["sweden-03-2",6,"choice",4,null,[6,6,6,6]],
   ["sweden-03-3",22,"gap",4,null,[22,22,22,22]],
   ["sweden-03-4",45,"write",1,null,[45]],
   ["sweden-03-5",42,null,0,null,[]],
   ["sweden-03-6",45,"write",1,null,[45]],
   ["sweden-03-grammar-choose",22,"choice",10,null,[22,22,22,22,22,22,22,22,22,22]],
   ["sweden-03-grammar-edit",26,"write",1,null,[26]],
   ["sweden-03-grammar-story",1,"gap",10,null,[22,22,22,22,22,22,22,22,22,22]],
  ],
  "sweden-a2-02-michael":[
   ["sweden-02-v1-0",41,null,0,null,[]],
   ["sweden-02-v1-1",14,"match",6,null,[14,14,14,14,14,14]],
   ["sweden-02-v1-2",6,"choice",3,null,[6,6,6]],
   ["sweden-02-v1-3",22,"gap",4,null,[22,22,22,22]],
   ["sweden-02-v1-4",30,"choice",4,null,[29,30,30,30]],
   ["sweden-02-v1-5",42,null,0,null,[]],
   ["sweden-02-v1-6",45,"write",1,null,[45]],
   ["sweden-02-v1-7",41,null,0,null,[]],
  ],
  "engineering-c1-01":[
   ["eng1-intro",41,null,0,"block",[]],
   ["eng1-words",13,null,0,"block",[],{"eng1-word0":"confidence-rating","eng1-word1":"confidence-rating","eng1-word2":"confidence-rating","eng1-word3":"confidence-rating","eng1-word4":"confidence-rating","eng1-word5":"confidence-rating","eng1-word6":"confidence-rating","eng1-word7":"confidence-rating"}],
   ["eng1-reading",1,null,0,"block",[],{"eng1-read1":10,"eng1-read2":10,"eng1-gap1":23,"eng1-gap2":23,"eng1-gap3":23}],
   ["eng1-video",33,null,0,"block",[],{"eng1-before":41,"eng1-watch1":34,"eng1-watch2":34,"eng1-video1":34,"eng1-video2":34,"eng1-video3":34,"eng1-video4":34}],
  ],
  "emilia-how-trends-take-off-b2":[
   ["trend-warm",2,null,0,null,[]],
   ["trend-words",13,null,0,null,[]],
   ["trend-read",1,null,4,"block",[],{"emitrend-read-1":6,"emitrend-read-2":6,"emitrend-read-3":6,"emitrend-read-4":6}],
   ["trend-listen",30,"choice",4,null,[29,30,30,30]],
   ["trend-use",22,"gap",6,null,[22,22,22,22,22,22]],
   ["trend-speak",41,"write",1,null,[45]],
  ],
  "english-placement":[
   ["listening-1",30,"choice",3,null,[30,30,30]],
   ["listening-2",30,"choice",3,null,[30,30,30]],
   ["listening-3",30,"choice",3,null,[30,30,30]],
   ["listening-4",30,"choice",3,null,[30,30,30]],
   ["listening-5",30,"choice",3,null,[30,30,30]],
   ["grammar",22,"choice",20,null,[22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22,22]],
   ["vocabulary",22,"choice",15,null,[22,22,22,22,22,22,22,22,22,22,22,22,22,22,22]],
   ["reading-notice",1,"choice",3,null,[6,6,6]],
   ["reading-guide",1,"choice",3,null,[6,6,6]],
   ["reading-feature",1,"choice",4,null,[6,6,6,6]],
   ["speaking-description",43,"write",1,null,[45]],
   ["speaking-opinion",43,"write",1,null,[45]],
   ["writing-email",45,"write",1,null,[45]],
   ["writing-opinion",46,"write",1,null,[46]],
   ["marking",47,null,0,null,[]],
  ],
  "victoria-holiday-destination-b2":[
   ["holiday-home-b2-1",2,null,0,"block",[]],
   ["holiday-home-b2-2",14,"match",6,null,[14,14,14,14,14,14]],
   ["holiday-home-b2-3",33,null,0,"block",[]],
   ["holiday-home-b2-4",21,"choice",3,null,[22,22,22]],
   ["holiday-home-b2-5",41,null,0,null,[]],
   ["holiday-home-b2-6",41,null,0,null,[]],
   ["holiday-home-b2-7",41,null,0,null,[]],
  ],
  "irina-hotel-a2-06":[
   ["hotel-warmup",2,null,0,null,[]],
   ["hotel-vocabulary",13,"gap",8,null,[22,22,22,22,22,22,22,22]],
   ["hotel-reading",7,"choice",6,null,[7,7,7,7,7,7]],
   ["hotel-requests",21,"choice",5,null,[22,22,22,22,22]],
   ["hotel-listen-dialogue",30,"choice",5,null,[30,30,30,30,30]],
   ["hotel-speaking",42,"write",1,null,[45]],
   ["hotel-final",45,"write",1,null,[45]],
  ],
  "irina-hotel-a2-07":[
   ["irina07-start",2,null,0,null,[]],
   ["irina07-words",13,"choice",2,null,[22,22]],
   ["irina07-reading",1,"choice",5,null,[5,6,6,6,6]],
   ["irina07-requests",22,"gap",4,null,[22,22,22,22]],
   ["irina07-practice",6,"choice",3,null,[6,6,6]],
   ["irina07-speaking",42,null,0,null,[]],
  ],
  "pharma-c1-ai-accountability":[
   ["pharma-c1-ai-clinic-1",41,null,0,"append",[]],
   ["pharma-c1-ai-clinic-2",13,"choice",3,"append",[22,22,22]],
   ["pharma-c1-ai-clinic-3",36,"choice",3,"append",[34,34,34]],
   ["pharma-c1-ai-clinic-3b",34,"choice",3,"append",[34,34,34]],
   ["pharma-c1-ai-clinic-4",27,"write",1,"append",[27]],
   ["pharma-c1-ai-clinic-5",41,null,0,"append",[]],
   ["pharma-c1-ai-clinic-6",1,null,0,"append",[]],
  ],
  "regina-travel-b1-02":[
   ["regina-travel-b1-02-1",2,null,0,"append",[]],
   ["regina-travel-b1-02-2",13,"choice",3,"append",[22,22,22]],
   ["regina-travel-b1-02-reading-v2",1,"choice",3,"append",[6,6,6]],
   ["regina-travel-b1-02-dialogue-v2",12,"choice",3,"append",[12,12,12]],
   ["regina-travel-b1-02-5",22,"choice",3,"append",[22,22,22]],
   ["regina-travel-b1-02-6",41,null,0,"append",[]],
  ],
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
    !expected.every(([id,,kind,n,html,,custom],i)=>{
     const step=actual[i];
     const total=step?.type==='write'?1:Array.isArray(step?.items)?step.items.length:0;
     const mode=step?.html?(step.sharedExerciseAfterHtml===true?'append':'block'):null;
     if(Array.isArray(custom)){
      const raw=step?.html||'';
      const count=name=>[...raw.matchAll(new RegExp('\\s'+name+'\\s*=', 'gi'))].length;
      if(count('data-exercise-field')!==custom[0]||count('data-gap')!==custom[1])return false;
     }
     return step?.id===id && (step.type??null)===kind && total===n && mode===html &&
       (!custom || Array.isArray(custom) || Object.keys(custom).every(id=>new RegExp('(?:data-exercise-field|data-answer|id|name)=["\\x27]'+id+'["\\x27]').test(step.html)));
    })) return null;
  return Object.freeze(expected.map(([,mechanism,,,html,rows,custom])=>
   Object.freeze({mechanism,html,variant:mechanism===null?'native-hybrid':null,rows:Object.freeze([...rows]),custom:Object.freeze(Array.isArray(custom)?{}:{...custom}),locale:slug==='general-english-a1-01'?'retain-a1':null})));
 }
 window.FluenviaReviewedPrivate = Object.freeze({resolve, has: slug=>Object.hasOwn(approved,slug)});
})();
