(async () => {
const config = window.GoStudyLesson;
const {vocab:VOCAB=[], reading:READING=[], gaps:GAPS=[], advice={}, key:STORAGE, wordsKey:WORDS_KEY} = config;
const LESSONS = config.labels || config.steps;
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const workbook = config.steps ? window.GoStudyExercises.render(config,esc) : null;
const student = config.privateRoom
  ? window.GoStudyPrivateAccess.userId() === config.privateRoom.teacher ? config.privateRoom.student : null
  : window.GoStudyFinanceAuth.classroomStudent;
const answerNamespace = typeof config.answerNamespace === 'string' ? config.answerNamespace : '';
const stores = window.GoStudyStorage || localStorage;
let cached = {};
let state={page:0,values:{}};
if (config.preserve === 'cloud') await window.GoStudyV1Progress?.ready;
try {
  if (workbook && student && config.preserve === 'cloud') cached = {answers:await window.GoStudyTravelAnswers.read()};
  else if (workbook && !student) cached = JSON.parse(stores.getItem(STORAGE)||'{}') || {};
  else if (!document.body.dataset.classroomCourse) cached = JSON.parse(localStorage.getItem(STORAGE)||'{}') || {};
} catch {}
state.page = Math.max(0,Math.min(LESSONS.length-1,Number(cached.page)||0));
state.values = workbook ? workbook.fromSaved(cached.answers) : cached.values || {};
let replaying = true;
function save(){
  if (replaying || student) return;
  if (workbook) {
    const record = {...cached,page:state.page,answers:workbook.toSaved(state.values,cached.answers)};
    if (config.preserve === 'cloud') record.version = 2;
    try { stores.setItem(STORAGE,JSON.stringify(record)); cached = record; } catch {}
  } else if (!document.body.dataset.classroomCourse && !window.FinanceLive?.connected()) {
    try { localStorage.setItem(STORAGE,JSON.stringify(state)); } catch {}
  }
}
const stableWriting = document.body.hasAttribute('data-stable-writing');
const editorId = stableWriting ? crypto.randomUUID() : null;
const writingFields = new Map();
const localEdits = new Map();
const deferredAnswers = new Map();

function bindWritingField(key, control) {
  if (!stableWriting) return;
  writingFields.set(key, control);
  control.addEventListener('blur', () => {
    if (!deferredAnswers.has(key)) return;
    const value = deferredAnswers.get(key);
    deferredAnswers.delete(key);
    if (!localEdits.has(key)) applyAnswer(key, value, false);
  });
}
function setValue(k,v){
  if (writingFields.has(k)) {
    localEdits.set(k, v);
    deferredAnswers.delete(k);
  }
  state.values[k]=v;save();sendAnswer(k,v);
}
function getValue(k){return state.values[k]??""}
const singlePageHomework = document.body.hasAttribute("data-homework-single-page");
function go(n, reveal = false){
  state.page=Math.max(0,Math.min(n,LESSONS.length-1));
  document.querySelectorAll(".page").forEach((page,index)=>page.classList.toggle("active",index===state.page));
  document.querySelectorAll('#lessonSections button').forEach((button,index) => {
    if (index === state.page) button.setAttribute('aria-current','step');
    else button.removeAttribute('aria-current');
  });
  for (const audio of document.querySelectorAll('.page:not(.active) audio')) if (!audio.paused) audio.pause();
  $("#next").textContent=state.page===LESSONS.length-1?"Finish lesson":"Continue";
  window.FluenviaClassroom?.updatePage(state.page, LESSONS);
  setLessonNavigationAccess();
  updateMoveStudentButton();
  if (singlePageHomework && reveal) {
    const section = document.getElementById("page-"+state.page);
    requestAnimationFrame(() => {
      const heading = section?.querySelector("h2");
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({preventScroll:true});
      }
      section?.scrollIntoView({block:"start"});
    });
  }
  if (!singlePageHomework) $(".lesson-content").scrollTop=0;
  if(!singlePageHomework && window.matchMedia("(max-width: 800px)").matches){
    const content=$(".lesson-content");
    const headerHeight=$("header").getBoundingClientRect().height;
    window.scrollTo({top:Math.max(0,window.scrollY+content.getBoundingClientRect().top-headerHeight),behavior:"instant"});
  }
  save();
}
let latestStudentPage=null;
let restoredPage=null;
function updateMoveStudentButton(){
  const button=$("#moveStudent");
  window.FluenviaClassroom?.updateStudentPage(latestStudentPage);
  button.hidden=!(window.FinanceLive?.connected() && window.FinanceLive.teacher()
    && latestStudentPage!==null && latestStudentPage!==state.page);
}
function sendPagePresence(){
  if(window.FinanceLive?.connected()) window.FinanceLive.send("page",{action:"presence",page:state.page});
}
function navigateFromControls(nextPage){
  // Each participant moves locally. Position reports do not navigate the other participant.
  go(nextPage, true);
  sendPagePresence();
}
function setLessonNavigationAccess(){
  $("#back").disabled=state.page===0;
  $("#next").disabled=false;
  $("#back").removeAttribute("title");
  $("#next").removeAttribute("title");
}
$("#back").onclick=()=>navigateFromControls(state.page-1);
$("#next").onclick=()=>navigateFromControls(state.page===LESSONS.length-1?0:state.page+1);
$("#moveStudent").onclick=()=>{
  if(!window.FinanceLive?.connected() || !window.FinanceLive.teacher() || latestStudentPage===state.page)return;
  window.FinanceLive.send("page",{action:"move",page:state.page});
};
const defs = [5,2,0,7,4,1,6,3].flatMap(index => VOCAB[index] ? [VOCAB[index][1]] : []);

const definitionPickers = [];
const optionPicker = window.GoStudyOptionPicker;
if ($("#vocab")) {
  $("#vocab").innerHTML = VOCAB.map((word,index) => `
    <div class="term">
      <div class="vocab-term" id="term${index}">${index+1}. ${esc(word[0])}
        <button type="button" onclick="addWord(${index})" title="Save to vocabulary">＋ Save word</button>
      </div>
      ${optionPicker.markup(defs.map((label,value)=>({label,value})),"Choose a definition…",word[0])}
      <span id="vf${index}" class="feedback"></span>
    </div>`).join("");
  definitionPickers.push(...$("#vocab").querySelectorAll(".definition-picker"));
  definitionPickers.forEach((picker,index) => {
    const key = "v"+index;
    optionPicker.show(picker,getValue(key));
    optionPicker.bind(picker,value => {
      setValue(key,value);
      gradeSection("v",true);
    });
  });
}

if ($("#reading")) $("#reading").innerHTML=READING.map((x,i)=>'<div class="question-item"><strong>'+(i+1)+'. '+esc(x[0])+'</strong>'+x[1].map((s,j)=>'<label><input type="radio" name="read'+i+'" value="'+j+'">'+esc(s)+'</label>').join("")+'<span class="result" id="rf'+i+'"></span></div>').join("");
document.querySelectorAll("#reading input").forEach(x=>{x.checked=getValue(x.name)===x.value;x.onchange=()=>{setValue(x.name,x.value);gradeSection("read", true)}});
if ($("#gaps")) $("#gaps").innerHTML=GAPS.map((x,i)=>'<div class="gap-item"><label for="gap'+i+'">'+(i+1)+'. '+esc(x[0])+'</label><input id="gap'+i+'" autocomplete="off" data-key="gap'+i+'" placeholder="Type the missing expression"><small class="feedback" id="gf'+i+'"></small></div>').join("");
document.querySelectorAll("#gaps input").forEach((x,i)=>{x.value=getValue("gap"+i);bindWritingField("gap"+i,x);x.oninput=()=>{setValue("gap"+i,x.value);if(x.value.trim().toLowerCase().replace(/\s+/g," ")===GAPS[i][1])gradeSection("gap",true)};x.onblur=()=>gradeSection("gap",true);x.onkeydown=event=>{if(event.key==="Enter"){event.preventDefault();gradeSection("gap",true)}}});
document.querySelectorAll("#decision input").forEach(x=>{x.checked=getValue("decision")===x.value;x.onchange=()=>{setValue("decision",x.value);$("#decisionAdvice").textContent=advice[x.value]}});
if(advice[getValue("decision")])$("#decisionAdvice").textContent=advice[getValue("decision")];
document.querySelectorAll("[data-save]").forEach(x=>{x.value=getValue(x.dataset.save);bindWritingField(x.dataset.save,x);x.oninput=()=>{setValue(x.dataset.save,x.value);if(x.id==="homework")updateWords()}});
function updateWords(){
  const homework = $("#homework");
  if (!homework) return;
  const n = homework.value.trim().split(/\s+/).filter(Boolean).length;
  $("#wordCount").textContent=n+" words · Target: 140–180";
}
updateWords();
window.copyHomework=()=>navigator.clipboard.writeText($("#homework").value).then(()=>alert("Email copied")).catch(()=>alert("Copy unavailable in this browser"));
function readWords(){
  return readStoredWords().filter(word=>!window.GoStudyWordActions?.hidden(word,WORDS_KEY,stores));
}
async function removeLessonWord(word) {
  if (window.FinanceLive?.connected()) await FinanceLive.removeWord(word);
  else if (config.privateRoom || document.body.dataset.classroomCourse || document.body.dataset.financeLive !== undefined) {
    throw Error('Словарь ещё подключается.');
  } else GoStudyWordActions.hide(word,WORDS_KEY,stores);
  drawWords();
}
function readStoredWords(){
  // Sweden A2 uses authenticated Supabase as its ONLY source of vocabulary.
  // Do not display historical browser-local words: the owner has waived them.
  if (document.body.dataset.cloudVocabulary === 'sweden-a2')
    return window.GoStudySwedenCloudWords?.words() || [];
  if (config.preserve) {
    const words = new Map();
    for (const key of student ? [] : [...(config.legacyWords || []),WORDS_KEY]) for (const store of new Set([localStorage,stores])) {
      try {
        const record = JSON.parse(store.getItem(key)||'{}');
        for (const word of record.words || []) {
          if (typeof word.en === 'string' && word.en.trim()) words.set(word.en.trim().toLowerCase(),word);
        }
        for (const removed of record.removed || []) words.delete(removed);
      } catch {}
    }
    if (config.course === 'general-english-b1-stories') {
      for (const word of window.GoStudyB1AssignedWords || []) if (word.en?.trim())
        words.set(word.en.trim().toLowerCase(),{en:word.en,ru:word.ru});
    }
    for (const word of window.FinanceLive?.words() || []) words.set(word.en.trim().toLowerCase(),word);
    return [...words.values()].filter(word => !window.FinanceLive?.hasRemovedWord?.(word.en));
  }
  if(window.FinanceLive?.connected())return FinanceLive.words();
  if(config.privateRoom || document.body.dataset.classroomCourse)return [];
  try{
    const v=JSON.parse(localStorage.getItem(WORDS_KEY)||"{}");
    return Array.isArray(v.words)?v.words:[];
  } catch { return []; }
}
$("#openLessonDictionary").addEventListener("click",()=>{
  drawWords();
  if (window.FluenviaClassroom) window.FluenviaClassroom.openDictionary();
  else if (window.FluenviaHomework) window.FluenviaHomework.toggleDictionary();
  else $("#lessonDictionary").showModal();
});
function drawWords(){
  const words = readWords();
  const list = $("#myWords");
  $("#wordCountSidebar").textContent = words.length;
  if (!document.body.hasAttribute('data-word-actions') || !window.GoStudyWordActions || !words.length) {
    list.innerHTML = words.slice().reverse().map(word => '<small><b>'+esc(word.en)+'</b> — '+esc(word.ru)+'</small>').join("") || '<small>No words saved yet.</small>';
    return;
  }
  const status = $("#lessonDictionaryActionStatus") || document.createElement('p');
  status.id = 'lessonDictionaryActionStatus';
  status.setAttribute('role', 'status');
  if (!status.isConnected) list.after(status);
  list.replaceChildren(...words.slice().reverse().map(word => {
    const text = document.createElement('span');
    text.className = 'word-action-copy';
    const term = document.createElement('b');
    term.textContent = word.en;
    text.append(term, ' — ' + (word.ru || ''));
    return GoStudyWordActions.buildRow(word,text,status,removeLessonWord);
  }));
}
window.addWord=async i=>{
  const word=VOCAB[i];
  if(!word)return;
  try { await saveVocabulary({en:word[0],ru:word[2]}); }
  catch(error) { showVocabularyFailure(error); }
};

function showVocabularyFailure(error,form){
  const message='Слово не сохранено: '+error.message;
  if(form){
    const status=document.querySelector('#wordSaveError') || document.createElement('p');
    status.id='wordSaveError';
    status.setAttribute('role','status');
    status.textContent=message;
    if(!status.isConnected)form.after(status);
    return;
  }
  const toast=$('#finance-toast');
  toast.textContent=message;
  toast.hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{toast.hidden=true;},5000);
}

const {makeWord} = window.GoStudyLessonControls;
function keepStoriesLegacyCopy(word){
 const legacy=JSON.parse(stores.getItem(WORDS_KEY)||'{}')||{};
 const words=Array.isArray(legacy.words)?legacy.words:[];
 const match=words.findIndex(w=>String(w.en||'').toLowerCase()===word.en.toLowerCase());
 if(match<0)words.push(word);else words[match]=word;
 stores.setItem(WORDS_KEY,JSON.stringify({...legacy,words}));
}
async function saveVocabulary(word){
 if(!word)return false;
 if(document.body.dataset.cloudVocabulary==='sweden-a2')
   return window.GoStudySwedenCloudWords?.save(word) || Promise.reject(Error('Облачный словарь недоступен.'));
 // Both roles in a live classroom write to the same server-backed dictionary
 // that the cabinet reads. A queued send is not a confirmed save.
 if(window.FinanceLive?.connected()){
   await window.GoStudyWordActions.saveRoomWord(word);
   try {
     window.GoStudyWordActions?.restore(word,WORDS_KEY,stores);
     if(config.course === 'general-english-b1-stories' && !student) keepStoriesLegacyCopy(word);
   } catch(error) { console.warn('Vocabulary legacy copy:',error.message); }
   // Old Stories resources still read the legacy source. Mirror only after the
   // shared save; a legacy error cannot invalidate an already-persisted word.
   if(config.course === 'general-english-b1-stories' && student) {
     void window.GoStudyWorkbookWords?.add(word.en,word.ru).catch(error=>console.warn('Vocabulary legacy copy:',error.message));
   }
   drawWords();
   return true;
 }
 if(config.privateRoom || document.body.dataset.classroomCourse)
   throw Error('Словарь ещё подключается. Попробуйте снова.');
 window.GoStudyWordActions?.restore(word,WORDS_KEY,stores);
 if(config.course === 'general-english-b1-stories'){
   // B1 Stories materials without a live classroom keep their legacy storage.
   // The active lesson uses the shared room path above.
   if(student) {
     return (async()=>{
       if(!window.GoStudyWorkbookWords?.add)throw Error('Назначение слова пока недоступно.');
       await window.GoStudyWorkbookWords.add(word.en,word.ru);
       window.GoStudyB1AssignedWords=await window.GoStudyWorkbookWords.read();
       drawWords();
       return true;
     })();
   }
   try{
     keepStoriesLegacyCopy(word);
     drawWords();
     return true;
   }catch(error){console.warn('B1 vocabulary save:',error.message);return false;}
 }

 try{
  const data=JSON.parse(localStorage.getItem(WORDS_KEY)||"{}");
  data.words=Array.isArray(data.words)?data.words:[];
  const i=data.words.findIndex(w=>String(w.en||"").toLowerCase()===word.en.toLowerCase());
  if(i<0)data.words.push(word);else data.words[i]=word;
  localStorage.setItem(WORDS_KEY,JSON.stringify(data));drawWords();return true;
 }catch(e){console.warn("Word save failed",e);return false}
}
async function translateVocabulary(source,signal){
 const from=/[А-Яа-яЁё]/.test(source)?"ru":"en",to=from==="ru"?"en":"ru";
 // The approved Michael/Google mode must also apply to the dictionary form,
 // not only the selection popup. Retain the old provider for archived lessons.
 if(document.body.dataset.translateEngine === 'google-web-pilot'){
  const params=new URLSearchParams({client:'gtx',sl:from,tl:to,dt:'t',q:source});
  const response=await fetch('https://translate.googleapis.com/translate_a/single?'+params,{signal});
  if(!response.ok)throw Error('Google Translate unavailable');
  const data=await response.json();
  const value=Array.isArray(data?.[0])?data[0].map(part=>Array.isArray(part)?part[0]:'').filter(Boolean).join('').trim():'';
  if(!value)throw Error('Google Translate unavailable');
  return value;
 }
 const response=await fetch("https://api.mymemory.translated.net/get?"+new URLSearchParams({q:source,langpair:from+"|"+to}),{signal});
 if(!response.ok)throw Error("Translation unavailable");
 const data=await response.json(),value=String(data?.responseData?.translatedText||"").trim();
 if(!value||Number(data?.responseStatus||0)>=400||/QUERY LENGTH LIMIT|MYMEMORY WARNING/i.test(value))throw Error("Translation unavailable");
 return value;
}
{
 const source=$("#dictionarySource"),translation=$("#dictionaryTranslation");
 let seq=0,timer=0,controller=null,edited=false;
 translation.addEventListener("input",()=>{edited=true});
 source.addEventListener("input",()=>{
  clearTimeout(timer);controller?.abort();
  const text=source.value.trim(),n=++seq;edited=false;translation.value="";
  if(!text)return;
  timer=setTimeout(async()=>{
   controller=new AbortController();
   try{const result=await translateVocabulary(text,controller.signal);if(n===seq&&!edited)translation.value=result;}
   catch(e){if(e.name!=="AbortError")console.warn("Dictionary translation unavailable")}
  },350);
 });
 $("#dictionaryAddForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const form=$("#dictionaryAddForm"),submit=form.querySelector('button[type=submit],button:not([type])');
  if(submit)submit.disabled=true;
  $('#wordSaveError')?.remove();
  try{
    if(!await saveVocabulary(makeWord(source.value,translation.value)))return;
    source.value="";translation.value="";edited=false;seq++;controller?.abort();clearTimeout(timer);source.focus();
  }catch(error){
    console.warn('Vocabulary save:',error.message);
    showVocabularyFailure(error,form);
  }finally{if(submit)submit.disabled=false;}
 });
}
window.GoStudyLessonControls.bindDivider();
const checks = {
  v: {answers:VOCAB.map(word => String(defs.indexOf(word[1]))),feedback:"vf",score:"vocabScore"},
  read: {answers:READING.map(row => String(row[2])),feedback:"rf",score:"readingScore"},
  gap: {answers:GAPS.map(row => row[1]),feedback:"gf",score:"gapsScore"}
};
const completed = new Set();
let celebrationTimer;
function celebrate(){
  const panel = $("#finance-celebrate");
  panel.hidden = true;
  clearTimeout(celebrationTimer);
  requestAnimationFrame(() => {
    panel.hidden = false;
    celebrationTimer = setTimeout(() => { panel.hidden = true; }, 3000);
  });
}
function gradeSection(key, animate = false){
  const {answers,feedback,score} = checks[key];
  let count = 0, attempted = 0;
  answers.forEach((answer,index) => {
    const value = String(getValue(key + index)).trim().toLowerCase().replace(/\s+/g," ");
    const correct = value === answer;
    attempted += Number(Boolean(value));
    count += Number(correct);
    const result = $("#" + feedback + index);
    result.textContent = value ? (correct ? "✓ Correct" : "Try again") : "";
    result.classList.toggle("good",correct);
    result.classList.toggle("bad",Boolean(value) && !correct);
    result.closest(".term,.question-item,.gap-item")?.classList.toggle("finance-correct",correct);
  });
  const label = $("#" + score);
  if (label) label.textContent = attempted ? count + " / " + answers.length + " correct" : "";
  if(count === answers.length){
    if(animate && !completed.has(key)) celebrate();
    completed.add(key);
  }else completed.delete(key);
}
const sections = (workbook?.sections || [
  [], checks.v.answers.map((_,i) => "v"+i), checks.read.answers.map((_,i) => "read"+i),
  checks.gap.answers.map((_,i) => "gap"+i), ["decision","decisionNotes"], ["roleNotes"], ["finalOpinion"], ["homework"]
]).slice(0,LESSONS.length);
const sectionGrades = workbook ? [] : [null,"v","read","gap"];
const allowedKeys = new Set(sections.flat());
const pending = new Map();
function sendAnswer(key,value){
  if (!window.FinanceLive?.connected()) return;
  clearTimeout(pending.get(key)?.timer);
  const field = workbook?.fields.get(key);
  const wireKey = answerNamespace + key;
  const payload = field ? {page:field.page,key:wireKey,value} : {key:wireKey,value};
  if (writingFields.has(key)) payload.editor = editorId;
  const typing = field ? workbook.controls.get(key)?.[0]?.matches('textarea,input[type=text]') :
    /^(gap\d+|decisionNotes|roleNotes|finalOpinion|homework)$/.test(key);
  if (!typing) {
    FinanceLive.send("answer",payload);
    return;
  }
  const timer=setTimeout(() => flushAnswer(key),250);
  pending.set(key,{timer,payload});
}
function flushAnswer(key) {
  const item = pending.get(key);
  if (!item) return;
  clearTimeout(item.timer);
  pending.delete(key);
  FinanceLive.send("answer",item.payload);
}
window.addEventListener("pagehide",() => [...pending.keys()].forEach(flushAnswer));
function redrawAnswer(key){
  if (workbook) return workbook.redraw(key,getValue(key),setExerciseValue);
  if(/^v\d+$/.test(key)){
    const picker = definitionPickers[Number(key.slice(1))];
    if (picker) optionPicker.show(picker,getValue(key));
    return;
  }
  document.querySelectorAll("input,textarea").forEach(input => {
    if (input.type === "radio" && input.name === key) input.checked = input.value === getValue(key);
    if ((input.dataset.save === key || input.id === key) && input.value !== getValue(key))
      input.value = getValue(key);
  });
  if(key==="decision") $("#decisionAdvice").textContent=advice[getValue(key)]||"";
  if(key==="homework") updateWords();
}
function clearSection(page, preserveEditing = false){
  sections[page]?.forEach(key=>{
    if (preserveEditing && localEdits.has(key)) return;
    const control = writingFields.get(key);
    if (preserveEditing && control && document.activeElement === control) {
      deferredAnswers.set(key, '');
      return;
    }
    localEdits.delete(key);
    deferredAnswers.delete(key);
    clearTimeout(pending.get(key)?.timer);
    pending.delete(key);
    delete state.values[key];
    redrawAnswer(key);
  });
  if(workbook) workbook.grade(page,getValue,false);
  if(sectionGrades[page]) gradeSection(sectionGrades[page]);
  save();
}
sections.forEach((keys,page)=>{
  if(!keys.length)return;
  const button=document.createElement("button");
  button.type="button";
  button.className="finance-reset";
  button.textContent="×";
  button.title="Сбросить ответы";
  button.setAttribute("aria-label",button.title);
  button.addEventListener("click",()=>{
    clearSection(page);
    window.FinanceLive?.send("reset",{page,namespace:answerNamespace});
  });
  $("#page-"+page+" .activity-head").append(button);
});
if (!workbook) Object.keys(checks).forEach(key=>gradeSection(key));
function setExerciseValue(key,value,animate = true) {
  if (!workbook.valid(key,value)) return;
  setValue(key,value);
  if (workbook.controls.get(key)?.[0]?.hasAttribute('data-order')) redrawAnswer(key);
  if (workbook.grade(workbook.fields.get(key).page,getValue,animate)) celebrate();
}
if (workbook) {
  for (const [key,controls] of workbook.controls) {
    redrawAnswer(key);
    for (const control of controls) {
      if (control.hasAttribute('data-order')) continue;
      if (control.classList.contains('definition-picker')) {
        optionPicker.bind(control,value=>setExerciseValue(key,value));
        continue;
      }
      const type = control.matches('textarea,input[type=text]') ? 'input' : 'change';
      if (type === 'input') bindWritingField(key, control);
      control.addEventListener(type,event=> {
        if (stableWriting && event.isComposing) return;
        const value = control.type === 'checkbox' ? (control.checked ? 'true' : '') : control.value;
        setExerciseValue(key,value);
      });
    }
  }
  sections.forEach((_,page)=> {
    workbook.grade(page,getValue,false);
    $('#page-'+page+' [data-check-section]')?.addEventListener('click',()=> {
      if (workbook.grade(page,getValue,true)) celebrate();
    });
  });
}
document.querySelectorAll('[data-lesson-word]').forEach(button => button.addEventListener('click', () => {
  saveVocabulary(config.lessonWords?.[Number(button.dataset.lessonWord)]);
}));
const sectionMenu = document.querySelector('#lessonSections');
LESSONS.forEach((part,page) => {
  const button = document.createElement('button');
  button.type='button';
  button.className='outline';
  button.textContent=part.label || part.title;
  button.onclick=()=>navigateFromControls(page);
  sectionMenu.append(button);
});
let toastTimer;
function showWord(word){
  const toast=$("#finance-toast");
  toast.replaceChildren();
  const title=document.createElement("strong");
  title.textContent=word.en;
  const meaning=document.createElement("span");
  meaning.textContent=word.ru;
  toast.append(title,meaning);
  toast.hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{toast.hidden=true},5000);
}
if (config.course === 'general-english-b1-stories') {
  const refreshLegacyWords = async () => {
    try {
      const words = await window.GoStudyWorkbookWords?.read();
      if (Array.isArray(words)) {window.GoStudyB1AssignedWords=words;drawWords();}
    } catch(error) {console.warn('B1 existing dictionary read:',error.message);}
  };
  refreshLegacyWords();
  document.addEventListener('b1-vocabulary-updated',drawWords);
  window.addEventListener('focus',refreshLegacyWords);
}
document.addEventListener("finance-word",event=>{
  drawWords();
  if(event.detail.notify)showWord(event.detail.word);
});
document.addEventListener("finance-connect",()=>{
  replaying = true;
  if (!workbook) sections.forEach((keys,page)=>{if(keys.length)clearSection(page, true)});
});
document.addEventListener("finance-ready",()=>{
  if(FinanceLive.teacher()) {
    for (const back of document.querySelectorAll('.lesson-brand,.lesson-home-link')) back.href=config.privateRoom ? config.cabinet : "gostudy-teacher.html";
  }
  if (restoredPage !== null && location.hash !== "#homework") go(restoredPage);
  replaying = false;
  setLessonNavigationAccess();
  sendPagePresence();
  updateMoveStudentButton();
  drawWords();
  for (const [key,value] of localEdits) if (!pending.has(key)) sendAnswer(key,value);
});
function applyAnswer(key, value, animate) {
  if (state.values[key] === value && writingFields.has(key)) return;
  state.values[key] = value;
  redrawAnswer(key);
  const type = Object.keys(checks).find(name=>key.startsWith(name) && /^\d+$/.test(key.slice(name.length)));
  if(workbook && workbook.grade(workbook.fields.get(key).page,getValue,animate)) celebrate();
  if(type) gradeSection(type,animate);
  save();
}
document.addEventListener("finance-event",event=>{
  const {kind,payload,initial,own,teacher}=event.detail;
  const role=teacher?"Преподаватель":"Ученик";
  const rawKey = typeof payload?.key === "string" ? payload.key : "";
  const key = answerNamespace && rawKey.startsWith(answerNamespace) ? rawKey.slice(answerNamespace.length) : answerNamespace ? "" : rawKey;
  if(kind==="answer" && allowedKeys.has(key) && (workbook ? workbook.valid(key,payload.value) : typeof payload.value==="string")){
    const control = writingFields.get(key);
    if (control && own && !initial && payload.editor === editorId) {
      if (!pending.has(key) && payload.value === localEdits.get(key)) localEdits.delete(key);
    } else if (!pending.has(key) && !localEdits.has(key)) {
      if (control && document.activeElement === control) deferredAnswers.set(key, payload.value);
      else applyAnswer(key, payload.value, !initial && !own);
    }
    if(!initial && !own) $("#finance-activity").textContent=role+" изменил ответ";
  }
  if(kind==="reset" && (payload.namespace || "") === answerNamespace && Number.isInteger(payload.page) && sections[payload.page]){
    if (!stableWriting || !own || initial) clearSection(payload.page, stableWriting && initial);
    if(!initial && !own) $("#finance-activity").textContent=role+" сбросил задание";
  }
  if(kind==="page" && Number.isInteger(payload.page) && LESSONS[payload.page]){
    if (own && initial && (payload.action === "presence" || !payload.action)) restoredPage = payload.page;
    // Student navigation is presence only: teachers never follow a student's page.
    if(payload.action==="presence" && !teacher && FinanceLive.teacher()){
      latestStudentPage=payload.page;
      updateMoveStudentButton();
    }
    if(payload.action==="move" && teacher && !own && !initial && !FinanceLive.teacher()){
      go(payload.page);
      sendPagePresence();
    }
  }
});
window.GoStudyLessonControls.bindChat();

document.addEventListener('fluenvia-classroom-presentation-ready', () => window.FluenviaClassroom?.updatePage(state.page, LESSONS), {once:true});
drawWords();go(location.hash === "#homework" ? LESSONS.length - 1 : state.page);
if (!config.course || workbook) replaying = false;


window.GoStudyLessonControls.bindTranslation(config,saveVocabulary);

const liveScript = document.createElement('script');
liveScript.src = document.body.dataset.liveScript;
document.head.append(liveScript);
})();
