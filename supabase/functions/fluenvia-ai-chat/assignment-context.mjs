// Server-owned resolution of currently assigned student-visible study material.
// No response, filename, raw HTML, IDs, URLs or backend error reaches the model.
const SITE = 'https://fluenvia.ru';
const FILE = /^[a-z0-9-]{1,100}\.html$/;
const SLUG = /^[a-z0-9-]{1,100}$/;
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const LEGACY = {
  'business-ai-finance': ['finance_selection','business-ai-finance-b2-02.html', {
    'business-ai-finance-b2-02.html':'business-ai-finance-b2-02-homework.html',
    'business-ai-finance-b2-02-new.html':'business-ai-finance-b2-02-homework.html',
    'business-ai-finance-b2-03.html':'business-ai-finance-b2-03-homework.html',
    'business-ai-finance-b2-04.html':'business-ai-finance-b2-02-homework.html',
  }],
  'art-b1': ['art_selection','art-b1-06.html', {
    'art-b1-03.html':'art-b1-03-homework.html',
    'art-b1-04.html':'art-b1-04-homework.html',
    'art-b1-05.html':'art-b1-05-homework.html',
    'art-b1-06.html':'art-b1-06-homework.html',
  }],
  'sweden-a2': ['sweden_selection','sweden-a2-02-michael.html',{
    'sweden-a2-02-michael.html':'sweden-a2-02-michael-homework.html',
    'sweden-a2-03.html':'sweden-a2-03-homework.html',
  }],
  'travel-a2': ['travel_plan_room','positive-thinking-a2.html',{
    'positive-thinking-a2.html':null, 'travel-a2-change-of-plan.html':'travel-a2-change-of-plan-homework.html',
  }],
  'english-placement': ['placement_published','my-trip-to-vietnam-a2.html',{
    'my-trip-to-vietnam-a2.html':'my-trip-to-vietnam-a2-homework.html',
    'alla-apartment-a2-02.html':'my-trip-to-vietnam-a2-homework.html',
  }],
};
const sectionCap=24;
const bounded = (value, max=320) => typeof value==='string' ? value
  .replace(/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g,' ')
  .replace(/https?:\/\/[^\s]+/gi,'[link]')
  .replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,max) : '';
const hasSolutionLabel = value => /(?:answer\s+key|model answer|correct answers\s*:|teacher(?:'s)?\s+notes|ответы\s*:|ключ\s+к\s+заданию)/i.test(value);
const contentText = (value,max) => typeof value==='string'&&!hasSolutionLabel(value) ? bounded(value,max) : '';
const courseName = c => typeof c==='string' && /^[a-z][a-z0-9-]{0,50}$/.test(c);
function subSignal(signal, ms) {
  return signal ? AbortSignal.any([signal,AbortSignal.timeout(ms)]) : AbortSignal.timeout(ms);
}
async function boundedBody(response, max) {
  if (!response.ok || !response.body) return '';
  const length = Number(response.headers.get('content-length'));
  if (length>max) return '';
  const reader = response.body.getReader(), d = new TextDecoder();
  let size=0, out='';
  try {
    for (;;) {
      const {value, done}=await reader.read();
      if (done) return out + d.decode();
      if ((size+=value.byteLength)>max) { await reader.cancel(); return ''; }
      out+=d.decode(value,{stream:true});
    }
  } finally { reader.releaseLock(); }
}
async function getRows(fetcher, url, options, max) {
  const response=await fetcher(url,{...options,redirect:'error'});
  const raw=await boundedBody(response,max);
  if(!raw) throw Error('context unavailable');
  const data=JSON.parse(raw);
  if(!Array.isArray(data)) throw Error('invalid context response');
  return data;
}
export async function loadPublicAssignmentDocument(path,{fetcher=fetch,signal}={}) {
  if (!FILE.test(path)) return '';
  const response=await fetcher(SITE+'/'+path,{redirect:'error',
    headers:{accept:'text/html','cache-control':'no-cache'},signal:subSignal(signal,1400)});
  if (!/^text\/html\b/i.test(response.headers.get('content-type')||'')) return '';
  return boundedBody(response,560_000);
}
function parsePublicDocument(document) {
  if(typeof document!=='string') return {};
  const body=/<body\b[^>]*>/i.exec(document)?.[0]||'';
  const slug=/\sdata-lesson-slug\s*=\s*["']([a-z0-9-]{1,100})["']/i.exec(body)?.[1];
  if (slug && SLUG.test(slug)) return {slug};
  const re=/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
  for (const m of document.matchAll(re)) {
    if(!/\sid\s*=\s*["'](?:lesson-data|vietnam-content)["']/i.test(' '+m[1]) ||
        !/\stype\s*=\s*["']application\/json["']/i.test(' '+m[1])) continue;
    try { return {payload:JSON.parse(m[2])}; } catch { return {}; }
  }
  return {};
}
function selectAssignment(rows, studentId, course) {
  const own=rows.filter(r=>r?.student_id===studentId&&r.course===course);
  const fixed=own.filter(r=>r.source==='cabinet_assignment');
  if (fixed.length) {
    const row=fixed[0];
    return fixed.length===1&&FILE.test(row.lesson_path||'')&&
      (row.homework_path===null||FILE.test(row.homework_path||'')) ?
      {lesson:row.lesson_path,lessonTitle:row.title,homework:row.homework_path,homeworkTitle:row.homework_title} : null;
  }
  const legacy=Object.hasOwn(LEGACY,course) ? LEGACY[course] : null;
  if (!legacy || own.length>1 || (own.length===1 && own[0].source!==legacy[0])) return null;
  const path=own[0]?.lesson_path??legacy[1];
  if (!Object.hasOwn(legacy[2],path)) return null;
  return {lesson:path,homework:legacy[2][path]};
}
function projectStep(step, index) {
  const source=Array.isArray(step?.source) ? step.source.slice(0,8)
    .map(v=>contentText(v,580)).filter(Boolean).join('\n').slice(0,1350) : contentText(step?.source,1350);
  const prompts=Array.isArray(step?.items) ? step.items.slice(0,14)
    .map(item=>contentText(Array.isArray(item)?item[0]:item?.prompt,200)).filter(Boolean) : [];
  // Never send step HTML, answer indexes, option solutions, transcripts,
  // answer objects, teacher notes or grading metadata.
  return {number:index+1,title:bounded(step?.title,110)||('Section '+(index+1)),
    instruction:contentText(step?.instruction,240),source,prompts};
}
function projectMaterial(payload, title) {
  const sectionList=Array.isArray(payload?.steps)?payload.steps.slice(0,sectionCap):[];
  if(!sectionList.length&&Array.isArray(payload?.labels)) {
    for(const [i,label] of payload.labels.slice(0,sectionCap).entries()){
      const items=i===0&&Array.isArray(payload.warmupQuestions) ? payload.warmupQuestions.map(q=>[q]) :
        i===2 ? payload.reading : i===3 ? payload.gaps : [];
      sectionList.push({title:label?.label,items});
    }
  }
  const sectionTitle=bounded(title,140)||bounded(payload?.title,140)||'';
  const level=bounded(payload?.level,72)||null;
  const words=Array.isArray(payload?.lessonWords) ? payload.lessonWords.slice(0,12)
    .map(word=>bounded(word?.en,42)).filter(Boolean) : [];
  return {title:sectionTitle,sections:sectionList.map(projectStep),hasMaterial:sectionList.length>0,level,words};
}
export async function readAssignmentContext({base,anon,bearer,studentId,courses,fetcher=fetch,loadStatic=loadPublicAssignmentDocument,signal,lessonOnly=false}={}) {
  if(!UUID.test(studentId||'')||!base||!anon||!bearer||!Array.isArray(courses)) return {status:'unavailable'};
  if(courses.includes('teacher')||courses.includes('teacher-assigned')) return {status:'unavailable'};
  const normalized=[...new Set(courses.filter(courseName))];
  // A multi-course student must select an authorized course in a future UI.
  // Never silently take the first set member or combine two courses.
  if(normalized.length!==1) return {status:normalized.length?'multiple_courses':'unavailable'};
  const course=normalized[0];
  const headers={apikey:anon,authorization:bearer,accept:'application/json'};
  const read=(path,params,max)=>getRows(fetcher,base+'/rest/v1/'+path+'?'+new URLSearchParams(params),{
    headers,signal:subSignal(signal,1300)
  },max);
  let assignment;
  try {
    const rows=await read('rpc/gostudy_current_cabinet_assignments',{p_student_id:studentId},48_000);
    assignment=selectAssignment(rows,studentId,course);
  } catch { return {status:'unavailable'}; }
  if(!assignment) return {status:'unavailable'};
  const privateCourse=course==='english-placement'?'vietnam-a2':course;
  const material=async (path,title) => {
    if (!path) return null;
    const unavailable=()=>projectMaterial(null,title);
    try {
      if(path==='business-ai-finance-b2-02-homework.html'&&course==='business-ai-finance'){
        // The legacy Finance homework shell displays only the published
        // exercise IDs from the source lesson, in publish order. A draft,
        // absent or malformed publication never provides homework content.
        const sourcePath='business-ai-finance-b2-02.html';
        const [published, source]=await Promise.all([
          read('gostudy_homework_published',{select:'student_id,lesson_path,exercise_ids,published_at',
            student_id:'eq.'+studentId,lesson_path:'eq.'+sourcePath,limit:'2'},24_000),
          loadStatic(sourcePath,{fetcher,signal})
        ]);
        const row=published[0], config=parsePublicDocument(source).payload;
        if(published.length!==1||row.student_id!==studentId||row.lesson_path!==sourcePath||
            !row.published_at||!Array.isArray(row.exercise_ids)||!config?.exerciseIds) return unavailable();
        const ids=config.exerciseIds, definitions=new Map();
        for(const [kind,group,describe] of [
          ['warmup',config.warmupQuestions,q=>q],
          ['vocab',config.vocab,q=>typeof q?.[0]==='string'?'Match the meaning of '+q[0]:null],
          ['reading',config.reading,q=>q?.[0]],
          ['gaps',config.gaps,q=>q?.[0]],
        ]) {
          const groupIds=ids[kind];
          if(!Array.isArray(group)||!Array.isArray(groupIds))continue;
          group.slice(0,sectionCap).forEach((entry,i)=>{
            if(typeof groupIds[i]==='string') definitions.set(groupIds[i],{title:describe(entry)});
          });
        }
        for(const [name,prompt] of Object.entries({
          decision:'Choose an approach to the financial scenario',
          decisionNotes:'Explain the financial decision',roleNotes:'Discuss the case: your notes',
          finalOpinion:'State and support your opinion',writing:config.homeworkPrompt||'Writing task'
        })) {
          if(typeof ids[name]==='string')definitions.set(ids[name],{title:prompt});
        }
        const steps=[...new Set(row.exercise_ids)].slice(0,sectionCap).map(id=>definitions.get(id)).filter(Boolean);
        return projectMaterial({steps,title:'AI in Finance · Homework'},title);
      }
      const document=parsePublicDocument(await loadStatic(path,{fetcher,signal}));
      if(document.payload) return projectMaterial(document.payload,title);
      if(!document.slug) return unavailable();
      const rows=await read('gostudy_private_lessons',{select:'student_id,course,slug,published,lesson_payload',
        student_id:'eq.'+studentId,course:'eq.'+privateCourse,slug:'eq.'+document.slug,published:'eq.true',limit:'2'},420_000);
      if(rows.length!==1) return unavailable();
      const row=rows[0];
      if(row.student_id!==studentId||row.course!==privateCourse||row.slug!==document.slug||row.published!==true) return unavailable();
      return projectMaterial(row.lesson_payload,title);
    } catch { return unavailable(); }
  };
  const [lesson,homework]=await Promise.all([material(assignment.lesson,assignment.lessonTitle),
    lessonOnly?null:material(assignment.homework,assignment.homeworkTitle)]);
  return {status:'current',lesson,homework};
}
function requestScope(lastUserText) {
  const low=typeof lastUserText==='string'?lastUserText.toLowerCase():'';
  const homework=/(?:\b(?:homework|hw)\b|(?:^|[^\p{L}\p{N}_])дз(?=$|[^\p{L}\p{N}_])|домашк|домашн)/iu.test(low);
  const lesson=/(?:\blesson\b|урок)/iu.test(low);
  const number=/(?:section|page|task|exercise|раздел\p{L}*|страниц\p{L}*|задани\p{L}*|упражнени\p{L}*)\s*[#№:]?\s*(\d{1,2})(?!\d)/iu.exec(low)?.[1];
  return {scope:homework===lesson?null:homework?'homework':'lesson',number:Number(number)||null};
}
// This object lets the handler answer ambiguity/missing deterministically and
// avoid inventing a match (without model quota or private content transmission).
export function selectAssignmentContext(context,lastUserText) {
  const {scope,number}=requestScope(lastUserText);
  if(context?.status!=='current') return {status:context?.status||'unavailable'};
  const candidates=scope?[scope]:['lesson','homework'];
  const available=candidates.filter(k=>context[k]?.hasMaterial);
  if(number) {
    if(!scope&&context.lesson&&context.homework) {
      // Even if one material has no parsed body, don't assert that its section
      // doesn't exist. A global unqualified reference needs clarification.
      const viable=candidates.filter(k=>context[k]&&(!context[k].hasMaterial||
        context[k].sections.some(s=>s.number===number)));
      if(viable.length>1) return {status:'ambiguous_section',number};
    }
    const match=available.filter(k=>context[k].sections.some(s=>s.number===number));
    if(!match.length) return {status:'missing_section',number,scope};
    const kind=match[0], m=context[kind], section=m.sections.find(s=>s.number===number);
    return {status:'section',kind,title:m.title,section};
  }
  if(scope&&!context[scope]) return {status:'not_assigned',scope};
  const materials=Object.fromEntries(candidates.map(k=>[k,context[k] ? {
    title:context[k].title, status:context[k].hasMaterial?'available':'unavailable',
    sections:context[k].sections.map(({number,title,instruction})=>({number,title,instruction:instruction.slice(0,60)})),
  } : null]));
  return {status:'summary',...materials};
}
export function assignmentContextMessage(context,lastUserText) {
  const selected=selectAssignmentContext(context,lastUserText);
  // Bound serialized input without ever truncating JSON syntax or nested data.
  if(selected.status==='summary') {
    for(const k of ['lesson','homework']) {
      if(selected[k]) selected[k].sections=selected[k].sections.map(s=>({number:s.number,title:s.title.slice(0,46)}));
    }
  } else if(selected.status==='section') {
    selected.section={...selected.section,prompts:selected.section.prompts.slice(0,9).map(s=>s.slice(0,145))};
  }
  return JSON.stringify(selected);
}
