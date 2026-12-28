/* Reviewed against published lesson shapes, without embedding private material.
   Tuple: step ID, panel mechanism, expected type, expected registered controls,
   authored HTML mode ("append", "block", or none), row mechanisms.
   Null row kind has no saved/graded input; native notes keep their existing kind. */
(() => {
 const sequence=(n,id)=>Array(n).fill(id);
 // Authored Art/Finance hybrids keep their individual DOM controls.
 const artFinance={"art-b1-08":[["art-b1-08-1",38,null,0,"append",[],[0,0]],["art-b1-08-2",13,"choice",1,"append",[22],[0,0]],["art-b1-08-3",3,"choice",5,"append",[5,6,6,6,6],[0,0]],["art-b1-08-4",null,"choice",5,"append",[22,22,22,22,22],[0,0]],["art-b1-08-5",41,null,0,"append",[],[0,0]]],"art-conservation-b1-05":[["art5-start",null,null,0,"block",[],[1,0]],["art5-words",null,null,0,"block",[],[22,0]],["art5-reading",null,null,0,"block",[],[6,0]],["art5-grammar",null,null,0,"block",[],[10,0]],["art5-listening",30,null,0,"block",[],[13,0]],["art5-speaking",null,null,0,"block",[],[2,0]]],"art-mosaic-story-b1-04":[["art4-start",null,null,0,"block",[],[1,0]],["art4-words",14,"match",6,null,[14,14,14,14,14,14],[0,0]],["art4-read",6,null,0,"block",[],[12,0]],["art4-language",22,"gap",4,null,[22,22,22,22],[0,0]],["art4-labels",null,null,0,"block",[],[1,0]],["art4-speaking",42,null,0,"block",[],[1,0]],["art4-wrap",45,null,0,"block",[],[1,0]]],"art-public-mural-b1-06":[["art6-look",2,null,0,"block",[],[0,0]],["art6-words",null,null,0,"block",[],[18,0]],["art6-read",6,null,0,"block",[],[12,0]],["art6-language",22,null,0,"block",[],[7,0]],["art6-debate",41,null,0,"block",[],[0,0]],["art6-wrap",41,null,0,"block",[],[0,0]],["art6-wall-at-the-bus-stop",null,null,0,"block",[],[16,0]]],"art-seurat-b1-07":[["art7-warm",38,null,0,"block",[],[0,0]],["art7-vocab",13,null,0,"block",[],[0,0]],["art7-read",null,null,0,"block",[],[9,0]],["art7-language",22,null,0,"block",[],[6,0]],["art7-compare",38,null,0,"block",[],[0,0]],["art7-speak",null,null,0,"block",[],[1,0]]],"finance-b1-business-models":[["bm-receipts",4,null,0,null,[],[0,0]],["bm-words",13,null,0,null,[],[0,0]],["bm-read",null,null,0,"block",[],[0,8]],["bm-listen",30,"choice",4,null,[30,30,30,30],[0,0]],["bm-listen-cinema",null,null,4,"block",[],[1,4]],["bm-transfer",22,"gap",5,null,[22,22,22,22,22],[0,0]],["bm-exit",45,"write",1,null,[45],[0,0]],["bm-extra-bike-shop-reading-dec16",1,null,0,"append",[],[0,0]]],"finance-payment-review-b2":[["f3-warmup",null,null,0,"block",[],[1,0]],["f3-words",14,"match",8,null,[14,14,14,14,14,14,14,14],[0,0]],["f3-reading",6,null,0,"block",[],[12,0]],["f3-language",22,"gap",4,null,[22,22,22,22],[0,0]],["f3-decision",null,null,0,"block",[],[1,0]],["f3-roleplay",42,null,0,"block",[],[1,0]],["f3-exit",null,"write",1,"block",[],[1,0]]],"finance-train-refund-b2":[["refund-hook",41,null,0,"block",[],[0,0]],["refund-words",null,null,0,"block",[],[6,0]],["refund-reading",6,null,0,"block",[],[9,0]],["refund-language",null,null,0,"block",[],[6,0]],["refund-simulation",null,null,0,"block",[],[9,0]],["refund-negotiation",42,null,0,"block",[],[1,0]],["refund-wrap",45,null,0,"block",[],[1,0]]]};
 const authored={"tiktok-a2":[["tiktok-a2-section-0",41,"Look at the examples and discuss what appears in your feed.",null,[]],["tiktok-a2-section-1",22,"Read each situation, then choose the action that fits.",null,[["clip-recipe",22],["clip-creator",22],["clip-sister",22]]],["tiktok-a2-section-2",30,"Listen to Mia. Choose the answer to each question.",null,[["listen-first",30],["listen-recipe",30],["listen-dinner",30]]],["tiktok-a2-section-3",23,"Type an adverb of frequency in each gap.",null,[["frequency-usually",23],["frequency-sometimes",23],["frequency-never",23]]],["tiktok-a2-section-4",45,"Write an opening line and two things you would show.",null,[["video-pitch",45]]],["tiktok-a2-section-5",34,"Complete the vocabulary first, then watch and answer the detail questions.",null,[["tt6-word-pan",22],["tt6-word-heat",22],["tt6-word-cook",22],["tt6-word-add",22],["tt6-word-mix",22],["tt6-word-sauce",22],["tt6-word-garlic",22],["tt6-word-fresh",22],["tt6-watch-where",34],["tt6-watch-time",34],["tt6-watch-herbs",34],["tt6-watch-pasta",34]]],["tiktok-a2-section-6",41,"Discuss the video, then write short answers in the boxes.",null,[["tt7-plan",45],["tt7-change",45],["tt7-edit",45],["tt7-share",45],["tt7-recommend",45]]]],"my-trip-to-vietnam-a2":[["welcome-aboard",41,"Look at the travel situations. Discuss them and write one preference.",null,[["vnm-welcome-note",45]]],["airport-introduction",42,"Read the examples. Write a short introduction about yourself.",null,[["vnm-intro",45]]],["present-simple",23,"Read the rule and examples. Type the correct form in each gap.",null,[["vnm-g1-0",23],["vnm-g1-1",23],["vnm-g1-2",23],["vnm-g1-3",23],["vnm-g1-4",23],["vnm-g1-5",23],["vnm-g1-6",23],["vnm-g1-7",23],["vnm-g1-8",23],["vnm-g1-9",23],["vnm-g1-10",23],["vnm-g1-11",23],["vnm-g2-0",23],["vnm-g2-1",23],["vnm-g2-2",23],["vnm-g2-3",23],["vnm-g2-4",23],["vnm-g3-0",23],["vnm-g3-1",23],["vnm-g3-2",23],["vnm-g3-3",23],["vnm-g3-4",23],["vnm-g3-5",23]]],["on-the-plane",30,"Listen to your teacher read the conversation. Write short answers.","teacher-read-listening",[["vnm-listen-0",30],["vnm-listen-1",30],["vnm-listen-2",30],["vnm-listen-3",30],["vnm-listen-4",30],["vnm-listen-5",30],["vnm-listen-6",30]]],["daily-routine",46,"Read the examples, then write about your own routine.",null,[["vnm-routine",46]]],["family-and-plans",45,"Discuss your family plans and write a few sentences.",null,[["vnm-family-note",45]]],["final-speaking",41,"Use the prompts to introduce yourself. Then write a short reflection.",null,[["vnm-final-note",45],["vnm-reflection",45],["vnm-extra-0",23],["vnm-extra-1",23],["vnm-extra-2",23],["vnm-extra-3",23],["vnm-extra-4",23],["vnm-extra-5",23],["vnm-extra-6",23],["vnm-extra-7",23],["vnm-extra-8",23],["vnm-extra-9",23]]]],"first-sales-c1-03":[["fs3-recap",45,"Review the call. Write one fact and one assumption you need to check.",null,[["fs3-recap-note",45]]],["fs3-brief",1,"Read the follow-up, select the best answers and note what you would verify.",null,[["fs3-read-1",6],["fs3-read-2",6],["fs3-read-3",6],["fs3-read-4",6],["fs3-read-evidence",45]]],["fs3-vocab",14,"Match the terms with their meanings, then choose words for the gaps.",null,[["fs3-match-1",14],["fs3-match-2",14],["fs3-match-3",14],["fs3-match-4",14],["fs3-gap-1",22],["fs3-gap-2",22],["fs3-gap-3",22],["fs3-gap-4",22]]],["fs3-language",27,"Choose the most careful wording, then rewrite the stronger claim.",null,[["fs3-hedge-1",21],["fs3-hedge-2",21],["fs3-hedge-3",21],["fs3-rewrite",27]]],["fs3-numbers",40,"Use the figures to answer the questions, then outline a pilot.",null,[["fs3-calc-1",40],["fs3-calc-2",40],["fs3-calc-3",40],["fs3-pilot",45]]],["fs3-objections",42,"Choose the best response, then write your own reply.",null,[["fs3-objection-1",42],["fs3-objection-own",45]]],["fs3-followup",46,"Write a follow-up email using the checklist.",null,[["fs3-email",46]]],["fs3-exit",45,"Write one change you would make to your next follow-up.",null,[["fs3-exit-note",45]]]]};
 const approved={
  'finance-b1-when-a-big-company-fails':[["kdf-warm",41,null,0,"block",[]],["kdf-lead",41,null,0,"block",[]],["kdf-vocab",13,null,0,null,[]],["kdf-vocab-practice",22,"gap",8,null,[22,22,22,22,22,22,22,22]],["kdf-reading",1,"choice",5,"append",[6,6,6,6,6]],["kdf-watch",33,"choice",4,"append",[34,34,34,34]],["kdf-grammar",21,"choice",4,"append",[22,22,22,22]],["kdf-case",38,null,0,"block",[]],["kdf-speaking",41,"write",1,null,[45]]],
  'general-english-b1-notice-nobody-read':[["general-english-b1-notice-nobody-read-1",38,null,0,"block",[]],["general-english-b1-notice-nobody-read-2",13,"choice",6,"append",[14,14,14,14,14,14]],["general-english-b1-notice-nobody-read-3",1,"choice",7,"append",[5,7,7,7,7,7,7]],["general-english-b1-notice-nobody-read-4",21,"choice",4,"append",[22,22,22,22]],["general-english-b1-notice-nobody-read-5",1,"choice",3,"append",["sequence-choice",6,6]],["general-english-b1-notice-nobody-read-6",41,null,0,"block",[]]],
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
   ["business-ai-b2c1-03-v3-8-ai-safety",null,null,0,"block",[],[40,0]],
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
  "emilia-new-year-new-me-b2":[
   ["ny-warm",2,null,0,null,[]],
   ["ny-words",13,null,0,null,[]],
   ["ny-read",1,null,6,"block",[],{"eminy-read-1":6,"eminy-read-2":6,"eminy-read-3":6,"eminy-read-4":6,"eminy-read-5":6,"eminy-read-6":6}],
   ["ny-use",22,"gap",8,null,[22,22,22,22,22,22,22,22]],
   ["ny-grammar",21,"choice",5,null,[22,22,22,22,22]],
   ["ny-speak",41,"write",1,null,[45]],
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
  if(Object.hasOwn(authored,slug)){
   const expected=authored[slug],actual=lesson?.steps;
   if(!Array.isArray(actual)||actual.length!==expected.length||!expected.every(([id,,,,controls],i)=>{
    const step=actual[i];if(step?.id!==id||typeof step.html!=='string')return false;
    const actualFields=[...step.html.matchAll(/<(?:input|select|textarea)\b[^>]*>/gi)].map(
      ([tag])=>tag.match(/(?:data-exercise-field|id)="([^"]+)"/)?.[1]);
    return actualFields.length===controls.length&&controls.every(([name],i)=>name===actualFields[i]);
   }))return null;
   return Object.freeze(expected.map(([,mechanism,instruction,variant,controls])=>Object.freeze({
     mechanism,instruction,variant,html:'block',rows:Object.freeze([]),custom:Object.freeze(Object.fromEntries(controls)),
   })));
  }
  if(!Object.hasOwn(approved,slug))return null;
  const actual=lesson?.steps;
  // Allow the exact reviewed supplement without invalidating the original five panels.
  const expected=slug==='art-b1-08' && actual?.length===6
    ? [...approved[slug],['art-b1-08-6-room',null,null,0,'append',[],[8,8]]]
    : slug==='travel-a2-culture-shock' && actual?.length===7
    ? [...approved[slug],['travel-a2-culture-shock-7-holidays',null,null,0,'append',[],[8,16]]]
    : approved[slug];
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
 window.FluenviaReviewedPrivate = Object.freeze({resolve, has: slug=>Object.hasOwn(approved,slug)||Object.hasOwn(authored,slug)});
})();
