/* IELTS Academic Reading: content and answers delivered only after server-authorized access. */
(() => {
'use strict';
const SLUG='ielts-reading-04',LOCAL='gostudy-ielts-reading-04-v1',WORD_KEY='gostudy-ielts-reading-01-v1';
const auth=window.GoStudyPrivateAccess;
const owner=document.body.dataset.vocabularyOwner;
const isStudent=()=>auth.userId()===owner;
const progressKey=()=>isStudent()?LOCAL:LOCAL+':'+auth.userId();
let latestStudentPage=null,liveReady=false,toastTimer=null;
let booted=false,payload=null,state={page:0,answers:{},prediction:'',reflection:'',checked:false},revision=0,timer=null,writing=false,dirty=false,retries=0;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize=s=>String(s??'').toLowerCase().trim().replace(/\s+/g,' ');
const $=s=>document.querySelector(s);
const fail=s=>{const n=$('#gostudyLessonLoad');if(n){n.hidden=false;n.textContent=s;}};
const getLocal=()=>{try{return JSON.parse(localStorage.getItem(progressKey())||'{}')||{};}catch{return {};}};
const pages=[
 {label:'Warm-up',minutes:5},
 {label:'Reading',minutes:13},
 {label:'Matching information',minutes:9},
 {label:'Yes / No / Not Given',minutes:9},
 {label:'Summary completion',minutes:9},
 {label:'Review & reflection',minutes:5},
 {label:'Vocabulary',minutes:0}
];
function save(){
  state.updatedAt=Date.now();
  dirty=true;retries=0;
  try{localStorage.setItem(progressKey(),JSON.stringify(state));}catch(e){console.warn('Local save failed');}
  const status=$('#gostudyLessonSaved');if(status){status.hidden=false;status.textContent='Сохранено в браузере';}
  clearTimeout(timer);timer=setTimeout(saveCloud,700);
}
async function saveCloud(){
  if(!auth?.userId()||writing)return;
  writing=true;
  dirty=false;
  const current={page:state.page,answers:{...state.answers},prediction:state.prediction,reflection:state.reflection,checked:state.checked,updatedAt:state.updatedAt};
  const status=$('#gostudyLessonSaved');
  try{
    const result=await auth.request('/rest/v1/gostudy_progress?on_conflict=user_id,lesson_key',{
      method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},
      body:{user_id:auth.userId(),lesson_key:SLUG,state:current,revision:revision+1}
    });
    if(!result.ok)throw Error('Не удалось синхронизировать прогресс ('+result.status+').');
    revision++;retries=0;
    if(status)status.textContent='Сохранено в аккаунте ✓';
  }catch(e){dirty=true;retries++;if(status)status.textContent='Локально сохранено · облако недоступно';}
  finally{writing=false;if(dirty&&retries<3){clearTimeout(timer);timer=setTimeout(saveCloud,2000*Math.pow(2,retries));}}
}
let reviewedPanelNumber=0;
function panel(title,body,subtitle='',mechanism=1){
 const number=++reviewedPanelNumber;
 return '<section class="page panel" data-fluenvia-exercise-presentation="reviewed-02" data-reviewed-authored data-reviewed-mechanism="'+esc(mechanism)+'">'+
  '<div class="reviewed-exercise-head"><span class="reviewed-exercise-number">'+number+'</span><p class="reviewed-exercise-instruction">'+esc(subtitle)+'</p></div>'+
  '<h2 class="reviewed-exercise-title">'+esc(title)+'</h2>'+body+'</section>';
}
const ieltsCoreMechanism=Object.freeze({features:'ielts-matching-information',claims:7,completion:10});
const ieltsExtraMechanism=Object.freeze({headings:8,facts:7,completion:10});
function questionsOf(type){
 return payload.questions.filter(q=>q[1]===type).map(([id,,question])=>{
  const input=type==='completion'
   ?'<input type="text" autocomplete="off" aria-label="Question '+esc(id)+'" placeholder="Answer">'
   :'<select aria-label="Question '+esc(id)+'"><option value="">Choose…</option>'+(type==='claims'?['YES','NO','NOT GIVEN']:['A','B','C','D','E','F']).map(v=>'<option value="'+v+'">'+v+'</option>').join('')+'</select>';
  return '<div class="gostudy-ielts-question" data-reviewed-row="'+ieltsCoreMechanism[type]+'" data-question="'+esc(id)+'"><label for="reading-answer-'+id+'"><b>'+id+'.</b> '+esc(question)+'</label>'+input+'<p class="gostudy-ielts-feedback" role="status"></p></div>';
 }).join('');
}
const extraPages=[
 {label:'Extra reading',minutes:6},
 {label:'Extra · Matching headings',minutes:5},
 {label:'Extra · True / False / Not Given',minutes:4},
 {label:'Extra · Sentence completion',minutes:4}
];
let extraPractice=null;
function getExtraPractice(value){
 const nonEmpty=s=>typeof s==='string'&&s.trim().length>0;
 if(!value||!nonEmpty(value.title)||!Array.isArray(value.paragraphs)||value.paragraphs.length!==6||!value.paragraphs.every(nonEmpty)||
    !Array.isArray(value.headings)||value.headings.length!==8||!value.headings.every(row=>Array.isArray(row)&&row.length===2&&row.every(nonEmpty))||
    !Array.isArray(value.sets)||value.sets.length!==3)return null;
 const keys=['headings','facts','completion'], counts=[6,4,3], seen=new Set();
 const valid=value.sets.every((set,i)=>set?.key===keys[i]&&nonEmpty(set.label)&&nonEmpty(set.instruction)&&
   Array.isArray(set.questions)&&set.questions.length===counts[i]&&set.questions.every(q=>{
    if(!Array.isArray(q)||q.length!==4||!Number.isInteger(q[0])||q[0]<1||q[0]>13||seen.has(q[0])||!q.slice(1).every(nonEmpty))return false;
    seen.add(q[0]);return true;
   }));
 return valid?value:null;
}
function makeExtraPages(p){
 if(!p)return [];
 const extraPassage='<div class="gostudy-ielts-passage" lang="en">'+p.paragraphs.map((t,i)=>'<p><b>'+String.fromCharCode(65+i)+'.</b> '+esc(t)+'</p>').join('')+'</div>';
 return [panel(p.title,extraPassage,'Extra practice · Read the new passage, then continue to Questions 1–13.'),...p.sets.map((set,i)=>{
   const choices=set.key==='headings'?p.headings.map(r=>r[0]):['TRUE','FALSE','NOT GIVEN'];
   const questions=set.questions.map(([number,prompt])=>{
    const key='extra1-'+number;
    const control=set.key==='completion'?'<input type="text" autocomplete="off" placeholder="Answer" id="'+key+'">':
      '<select id="'+key+'"><option value="">Choose…</option>'+choices.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('')+'</select>';
    return '<div class="gostudy-ielts-question" data-reviewed-row="'+ieltsExtraMechanism[set.key]+'" data-extra-question="'+key+'"><label for="'+key+'"><b>'+number+'.</b> '+esc(prompt)+'</label>'+control+'<p class="gostudy-ielts-feedback" role="status"></p></div>';
   }).join('');
   const headings=set.key==='headings'?'<dl class="tip">'+p.headings.map(([id,title])=>'<div><strong>'+esc(id)+'.</strong> '+esc(title)+'</div>').join('')+'</dl>':'';
   const start=set.questions[0][0],end=set.questions.at(-1)[0];
   return panel(set.label,'<div data-extra-set="'+i+'"><p>'+esc(set.instruction)+'</p>'+headings+questions+'<details class="tip"><summary>Show reading passage</summary>'+extraPassage+'</details><div class="gostudy-ielts-actions"><button type="button" class="primary" data-extra-check>Check answers</button></div><p role="status" data-extra-score></p></div>','Extra practice · Questions '+start+'–'+end,ieltsExtraMechanism[set.key]);
 })];
}
function bindExtraPractice(){
 if(!extraPractice)return;
 extraPractice.sets.forEach((set,i)=>{
  const panel=$('[data-extra-set="'+i+'"]');
  const score=panel.querySelector('[data-extra-score]');
  const controls=set.questions.map(([number,,expected,evidence])=>{
   const key='extra1-'+number, row=panel.querySelector('[data-extra-question="'+key+'"]');
   const input=row.querySelector('input,select'), feedback=row.querySelector('.gostudy-ielts-feedback');
   input.value=state.answers[key]||'';
   input.addEventListener('input',()=>{
    state.answers[key]=input.value;
    row.classList.remove('gostudy-ielts-correct','gostudy-ielts-incorrect');
    feedback.textContent='';score.textContent='';save();
   });
   return {row,input,feedback,expected,evidence};
  });
  panel.querySelector('[data-extra-check]').addEventListener('click',()=>{
   let points=0;
   controls.forEach(({row,input,feedback,expected,evidence})=>{
    const correct=normalize(input.value)===normalize(expected);
    if(correct)points++;
    row.classList.toggle('gostudy-ielts-correct',correct);
    row.classList.toggle('gostudy-ielts-incorrect',!correct);
    feedback.textContent=(correct?'Correct. ':'Answer: '+expected+'. ')+evidence;
   });
   score.textContent=points+' / '+controls.length+' correct';
  });
 });
}
function makePages(){
 reviewedPanelNumber=0;
 const p=payload;
 return [
 panel('Investigate','<p>'+esc(p.mission)+'</p><div class="gostudy-ielts-evidence"><span>🚶 Pedestrians: safety</span><span>🕊️ Birds: migration</span><span>🏙️ Council: cost</span></div><label for="reading-hypothesis">What evidence would you need before making a decision?</label><textarea id="reading-hypothesis" rows="4" placeholder="I would compare... because..."></textarea>','Make a prediction before you read.',45),
 panel('Academic text','<div class="gostudy-ielts-passage" lang="en">'+p.reading+'</div>','When the Night Became a Public Resource · Read for the main argument and supporting evidence.'),
 panel('Matching information','<p>Which paragraph A–F contains each piece of information? A letter may be used more than once.</p>'+questionsOf('features'),'Questions 1–4 · Use evidence from the text, not just matching keywords.','ielts-matching-information'),
 panel('Yes / No / Not Given','<p><b>YES</b>: agrees with the writer. <b>NO</b>: contradicts the writer. <b>NOT GIVEN</b>: not stated.</p>'+questionsOf('claims'),'Questions 5–8 · Is the claim supported, contradicted, or absent?',7),
 panel('Summary completion','<p>Complete with <b>NO MORE THAN TWO WORDS</b> from the reading passage.</p><div class="tip">'+esc(p.summary)+'</div>'+questionsOf('completion'),'Questions 9–12 · Use words from the passage.',10),
 panel('Review & reflection','<p>Locate the exact evidence before checking. Incorrect answers show the relevant paragraph.</p><div class="gostudy-ielts-actions"><button id="reading-check" class="primary" type="button">Проверить ответы</button><button id="reading-clear" type="button">Очистить ответы</button></div><p id="reading-score" role="status" aria-live="polite"></p><details id="reading-keys"><summary>Ответы и объяснения</summary><div id="reading-key-list"></div></details><label for="reading-reflection">Why is a change in bird counts not proof that lighting caused it?</label><textarea id="reading-reflection" rows="4" placeholder="The difference is..."></textarea>','Make your evidence explicit.',47),
 panel('Vocabulary','<p>Choose useful academic words for your personal dictionary and training.</p><div id="reading-words" class="gostudy-ielts-words"></div>','Your words are shown in the GoStudy cabinet.',20),
 ...makeExtraPages(extraPractice)
 ];
}
function drawNav(){
 const n=$('#lessonSections');if(!n)return;
 n.innerHTML=pages.map((p,i)=>'<button data-page="'+i+'" type="button"><span class="num">'+String(i+1).padStart(2,'0')+'</span>'+esc(p.label)+'</button>').join('');
 n.addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(b)navigate(Number(b.dataset.page));});
 $('#back').addEventListener('click',()=>navigate(state.page-1));
 $('#next').addEventListener('click',()=>navigate(state.page+1));
 $('#moveStudent').addEventListener('click',()=>{
  if(!window.FinanceLive?.teacher())return;
  FinanceLive.send('page',{action:'move',page:state.page});
 });
}
function go(index,scroll=true){
 state.page=Math.max(0,Math.min(pages.length-1,index));
 document.querySelectorAll('#lessonPages>.page').forEach((element,i)=>element.classList.toggle('active',i===state.page));
 document.querySelectorAll('#lessonSections [data-page]').forEach((element,i)=>{
  element.classList.toggle('active',i===state.page);
  if(window.FluenviaClassroom){
   if(i===state.page)element.setAttribute('aria-current','step');
   else element.removeAttribute('aria-current');
  }
 });
 const b=$('#back'),n=$('#next');b.disabled=state.page===0;n.disabled=state.page===pages.length-1;n.textContent=pages[state.page+1]?.label==='Vocabulary'?'Словарь →':'Продолжить →';
 const menu=$('.lesson-section-menu');if(menu&&!window.FluenviaClassroom)menu.open=false;
 window.FluenviaClassroom?.updatePage(state.page,pages);
 if(scroll)window.scrollTo({top:0,behavior:'auto'});
 updateMoveStudentButton();
 save();
}
function updateMoveStudentButton(){
 const button=$('#moveStudent');
 if(button)button.hidden=!(liveReady&&window.FinanceLive?.teacher()&&latestStudentPage!==state.page);
}
function sendPresence(){
 if(liveReady)window.FinanceLive?.send('page',{action:'presence',page:state.page});
}
function navigate(index){go(index);sendPresence();}
function renderFeedback(){
 let score=0;
 const keyList=$('#reading-key-list');keyList.replaceChildren();
 for(const [id,type,prompt,expected,evidence] of payload.questions){
  const element=$('[data-question="'+id+'"]');
  const answer=normalize(state.answers[id]),ok=answer===normalize(expected);
  if(ok)score++;
  element.classList.toggle('gostudy-ielts-correct',ok);
  element.classList.toggle('gostudy-ielts-incorrect',!ok);
  element.querySelector('.gostudy-ielts-feedback').textContent=(ok?'Верно. ':'Ответ: '+expected+'. ')+evidence;
  const line=document.createElement('p');line.textContent=id+'. '+expected+' — '+evidence;keyList.append(line);
 }
 $('#reading-score').textContent=score+' / '+payload.questions.length+' · '+(score===payload.questions.length?'Отлично!':'Проверьте доказательства и исправьте ошибки.');
}
function clearFeedback(){
 document.querySelectorAll('[data-question].gostudy-ielts-question').forEach(el=>{
  el.classList.remove('gostudy-ielts-correct','gostudy-ielts-incorrect');
  el.querySelector('.gostudy-ielts-feedback').textContent='';
 });
 $('#reading-score').textContent='';
}
function savedWords(){
 try{const p=JSON.parse(localStorage.getItem(WORD_KEY)||'{}')||{};return Array.isArray(p.words)?p.words:[];}catch{return [];}
}
function storeWord(en,ru){
 try{
  window.GoStudyWordActions?.restore({en},WORD_KEY,localStorage);
  const record=JSON.parse(localStorage.getItem(WORD_KEY)||'{}')||{};
  const list=Array.isArray(record.words)?record.words:[];
  const index=list.findIndex(w=>normalize(w.en)===normalize(en));
  if(index<0)list.push({en,ru});else list[index]={...list[index],en,ru};
  record.words=list;localStorage.setItem(WORD_KEY,JSON.stringify(record));
  renderWords();document.dispatchEvent(new Event('gostudy-vocabulary-updated'));return true;
 }catch{return false;}
}
async function addWord(en,ru){
 const word=window.GoStudyLessonControls.makeWord(en,ru);
 if(!word)return false;
 await window.GoStudyWordActions.saveRoomWord(word);
 return true;
}
function showWordFailure(error,target){
 if(target){target.hidden=false;target.textContent='Слово не сохранено. '+error.message;}
}
function wordToast(word){
 const toast=$('#finance-toast');if(!toast)return;
 const title=document.createElement('strong'),meaning=document.createElement('span');
 title.textContent=word.en;meaning.textContent=word.ru;toast.replaceChildren(title,meaning);toast.hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>{toast.hidden=true;},5000);
}
function bindLive(){
 document.addEventListener('finance-ready', event=>{
  liveReady=true;updateMoveStudentButton();renderWords();
  if(isStudent() && event.detail?.student_id===owner) window.FluenviaCleanLessonRoute?.confirmLesson(owner);
  $('#dictionaryAddForm').hidden=false;
  sendPresence();
 });
 document.addEventListener('finance-word',event=>{
  const word=event.detail?.word;
  if(!word||typeof word.en!=='string'||typeof word.ru!=='string')return;
  if (word.removed === true) {
   window.GoStudyWordActions?.hide(word,WORD_KEY,localStorage);
   renderWords();
   return;
  }
  window.GoStudyWordActions?.restore(word,WORD_KEY,localStorage);
  storeWord(word.en,word.ru);
  if(event.detail.notify)wordToast(word);
 });
 document.addEventListener('finance-event',event=>{
  const {kind,payload,teacher,own,initial}=event.detail;
  if(kind!=='page'||!Number.isInteger(payload?.page)||!pages[payload.page])return;
  if(payload.action==='presence'&&!teacher&&window.FinanceLive?.teacher()){
   latestStudentPage=payload.page;updateMoveStudentButton();
   const status=$('#finance-activity');if(status)status.textContent='Дарья: '+pages[payload.page].label;
  }
  if(payload.action==='move'&&teacher&&!own&&!initial&&isStudent()){
   go(payload.page);sendPresence();
  }
 });
}
function renderWords(){
 const list=savedWords().filter(word=>!window.GoStudyWordActions?.hidden(word,WORD_KEY,localStorage)), container=$('#reading-words'),dict=$('#myWords');
 if(container){
  container.replaceChildren();
  for(const [en,ru] of payload.words){
   const div=document.createElement('div');div.className='term';
   const b=document.createElement('strong');b.textContent=en;const info=document.createElement('p');info.textContent=ru;
   const button=document.createElement('button');button.type='button';
   const added=list.some(w=>normalize(w.en)===normalize(en));
   button.textContent=added?'✓ Добавлено':'+ В словарь';button.disabled=added||(!isStudent()&&!liveReady);button.onclick=async()=>{button.disabled=true;try{await addWord(en,ru);}catch(error){showWordFailure(error,$('#ieltsWordError'));button.disabled=false;}};
   div.append(b,info,button);container.append(div);
  }
 }
 if(dict){
  dict.replaceChildren();
  const status=document.querySelector('#finance-activity');
  for(const word of list){
   const row=document.createElement('div');row.className='term';
   const text=document.createElement('span');text.className='word-action-copy';
   const strong=document.createElement('strong');strong.textContent=word.en;
   text.append(strong,' — '+word.ru);
   if(window.GoStudyWordActions)row.append(GoStudyWordActions.buildRow(word,text,status,async item=>{
    if (window.FinanceLive?.connected()) await FinanceLive.removeWord(item);
    else if (isStudent()) GoStudyWordActions.hide(item,WORD_KEY,localStorage);
    else throw Error('Словарь ещё подключается.');
    renderWords();
   }));else row.append(text);
   dict.append(row);
  }
 }
 const counter=$('#wordCountSidebar');if(counter)counter.textContent=String(list.length);
}
function bind(){
 drawNav();
 bindExtraPractice();
 for(const [id] of payload.questions){
  const element=$('[data-question="'+id+'"]');
  const input=element.querySelector('select,input');
  input.id='reading-answer-'+id;
  input.value=state.answers[id]||'';
  input.addEventListener('input',()=>{state.answers[id]=input.value;state.checked=false;clearFeedback();save();});
 }
 const hypothesis=$('#reading-hypothesis'), reflection=$('#reading-reflection');
 hypothesis.value=state.prediction||'';
 reflection.value=state.reflection||'';
 hypothesis.addEventListener('input',()=>{state.prediction=hypothesis.value;save();});
 reflection.addEventListener('input',()=>{state.reflection=reflection.value;save();});
 $('#reading-check').addEventListener('click',()=>{state.checked=true;renderFeedback();save();});
 $('#reading-clear').addEventListener('click',()=>{if(!confirm('Очистить ответы только IELTS Reading 04?'))return;for(const [id] of payload.questions)delete state.answers[id];state.checked=false;for(const node of document.querySelectorAll('[data-question] select,[data-question] input'))node.value='';clearFeedback();save();});
 const dictBtn=$('#openLessonDictionary'), dialog=$('#lessonDictionary');
 if(dictBtn&&dialog)dictBtn.addEventListener('click',()=>{renderWords();if(window.FluenviaClassroom)window.FluenviaClassroom.openDictionary();else dialog.showModal();});
 const source=$('#dictionarySource'),translation=$('#dictionaryTranslation');
 let translationTimer,translationRequest,translationSequence=0;
 source.addEventListener('input',()=>{
  clearTimeout(translationTimer);translationRequest?.abort();
  const text=source.value.trim(),sequence=++translationSequence;translation.value='';
  if(!text)return;
  translationTimer=setTimeout(async()=>{
   translationRequest=new AbortController();
   const from=/[А-Яа-яЁё]/.test(text)?'ru':'en',to=from==='en'?'ru':'en';
   try{
    const response=await fetch('https://translate.googleapis.com/translate_a/single?'+new URLSearchParams({client:'gtx',sl:from,tl:to,dt:'t',q:text}),{signal:translationRequest.signal});
    if(!response.ok)throw Error('Translation unavailable');
    const result=await response.json();
    if(sequence===translationSequence&&!translation.value)translation.value=(result?.[0]||[]).map(part=>part?.[0]||'').join('');
   }catch(error){if(error.name!=='AbortError')console.warn('Dictionary translation unavailable');}
  },350);
 });
 const form=$('#dictionaryAddForm');
 form.hidden=!isStudent();
 const wordError=document.createElement('p');
 wordError.id='dictionaryWordError';
 wordError.setAttribute('role','status');
 wordError.hidden=true;
 const lessonWordError=wordError.cloneNode();lessonWordError.id='ieltsWordError';
 form.after(wordError);
 $('#reading-words')?.before(lessonWordError);
 form.addEventListener('submit',async e=>{
  e.preventDefault();
  const submit=form.querySelector('button[type=submit]');
  if(submit.disabled)return;
  wordError.hidden=true;
  submit.disabled=true;
  try{
   if(await addWord($('#dictionarySource').value,$('#dictionaryTranslation').value)){
    clearTimeout(translationTimer);translationRequest?.abort();translationSequence++;form.reset();
   }
  }catch(error){showWordFailure(error,wordError);}
  finally{submit.disabled=false;}
 });
 const controls=window.GoStudyLessonControls;
 controls.bindDivider();
 controls.bindChat();
 controls.bindTranslation(window.GoStudyLesson,word=>addWord(word.en,word.ru));
 bindLive();
 go(Number.isInteger(state.page)?state.page:0,false);
 if(state.checked)renderFeedback();
 renderWords();
 document.addEventListener('gostudy-vocabulary-sync',renderWords);
}
async function fetchCloud(){
 const local=getLocal(),userId=auth.userId();
 let saved=local;
 try{
  const result=await auth.request('/rest/v1/gostudy_progress?select=state,revision&user_id=eq.'+encodeURIComponent(userId)+'&lesson_key=eq.'+encodeURIComponent(SLUG));
  if(!result.ok)throw Error('Не удалось получить прогресс ('+result.status+').');
  const data=Array.isArray(result.data)?result.data[0]:null;
  if(data?.state){
    const isLocalNewer=Number(local.updatedAt||0)>Number(data.state.updatedAt||0);
    saved=isLocalNewer?{...data.state,...local,answers:{...(data.state.answers||{}),...(local.answers||{})}}:{...local,...data.state,answers:{...(local.answers||{}),...(data.state.answers||{})}};
    revision=data.revision||0;
  }
 }catch(error){console.warn('Cloud progress unavailable:',error.message);}
 state={page:0,answers:{},prediction:'',reflection:'',checked:false,...saved};
 if(!state.answers||typeof state.answers!=='object')state.answers={};
}
function loadScript(src){
 return new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=src;script.onload=resolve;script.onerror=()=>reject(new Error('Failed to load '+src));document.body.append(script);});
}
async function start(){
 if(booted||!auth.userId())return;booted=true;
 const loading=$('#gostudyLessonLoad');
 if(loading)loading.hidden=false;
 window.FluenviaLessonLoading?.show(loading);
 try{
  const result=await auth.request('/rest/v1/gostudy_private_lessons?select=lesson_payload&slug=eq.'+encodeURIComponent(SLUG));
  if(!result.ok)throw Error('Ошибка доступа к материалам ('+result.status+').');
  const data=Array.isArray(result.data)?result.data[0]:null;
  if(!data?.lesson_payload)throw Error('Нет доступа к материалам урока.');
  payload=data.lesson_payload;
  extraPractice=getExtraPractice(payload.extraPractice);
  pages.splice(7,pages.length-7,...(extraPractice?extraPages:[]));
  if(!Array.isArray(payload.questions)||!Array.isArray(payload.words))throw Error('Некорректный формат урока.');
  await fetchCloud();
  const cabinet=isStudent()?'student-ielts-reading.html':'gostudy-teacher.html?selected='+encodeURIComponent('ielts_reading:'+owner);
  const cfg={
   title:payload.title,hero:payload.title,cabinet,footer:'GoStudy · Original IELTS-style reading practice',pages:makePages(),
   lessonWords:payload.words.map(([en,ru])=>({en,ru})),
   privateRoom:{course:'ielts-reading',lesson:SLUG+'.html',student:owner}
  };
  const script=document.createElement('script');script.type='application/json';script.id='lesson-data';script.textContent=JSON.stringify(cfg);document.body.append(script);
  await loadScript(document.body.dataset.lessonScript);
  const signout=$('#gostudyAccessSignout'),headerTools=$('header .header-right');
  if(signout&&headerTools)headerTools.append(signout);
  const bar=$('.hero');if(bar)bar.insertAdjacentHTML('beforeend','<p>'+esc(payload.subtitle||'IELTS Reading')+'</p><div class="hero-chips"><span>IELTS Academic</span><span>50 минут</span><span>12 вопросов</span></div>');
  const section=$('#gostudyLessonLoad');if(section)section.hidden=true;
  const accessLine=$('.classroom-access');if(accessLine)accessLine.hidden=true;
  if(document.body.dataset.classroomPresentationScript){
   if(document.body.dataset.videoScript)await loadScript(document.body.dataset.videoScript);
   await loadScript(document.body.dataset.classroomPresentationScript).catch(() => {});
   bind();
  }else{
   bind();
   if(document.body.dataset.videoScript)await loadScript(document.body.dataset.videoScript);
  }
  loadScript(document.body.dataset.liveScript).catch(()=>{
   $('#finance-live-status').textContent='Не удалось подключить чат. Обновите страницу.';
  });
 }catch(e){booted=false;fail('Не удалось открыть урок: '+e.message+' Проверьте вход и соединение.');}
}
window.addEventListener('online',()=>{if(dirty&&auth.userId()){retries=0;saveCloud();}});
document.addEventListener('gostudy-private-authorized',start);
document.addEventListener('gostudy-private-signed-out',()=>location.reload());
auth.ready.then(ok=>{if(ok)start();});
})();