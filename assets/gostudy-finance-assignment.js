/* Shared teacher lesson selection. Michael is the default pilot; other courses opt in through settings. */
(() => {
'use strict';
const teacherPage=(document.querySelector('meta[name="fluenvia-document-source"]')?.content || location.pathname).endsWith('/gostudy-teacher.html');
const defaults={
 id:'michael',name:'Михаил',toName:'Михаилу',ofName:'Михаила',profileCourse:'business_ai_finance',
 cabinet:'student-business-ai-finance.html',roomQuery:'/rest/v1/gostudy_finance_room?select=student_id,teacher_id',
 table:'gostudy_finance_lesson_selection',initial:'business-ai-finance-b2-02.html',
 lessons:{
  'business-ai-finance-b2-02.html':{title:'Can AI predict a financial crisis before it happens?',homework:'business-ai-finance-b2-02-homework.html',label:'Текущий урок · прогнозирование финансовых рисков'},
  'business-ai-finance-b2-02-new.html':{title:'AI in Finance — Lesson 2 (NEW)',homework:'business-ai-finance-b2-02-homework.html',label:'Light Edition · новый дизайн'},
  'business-ai-finance-b2-03.html':{title:'AI has flagged the payment. What would you do?',homework:'business-ai-finance-b2-03-homework.html',label:'Следующий урок · When AI Flags a Payment'},
  'business-ai-finance-b2-04.html':{title:'The €60 Refund',homework:'business-ai-finance-b2-02-homework.html',homeworkTitle:'AI in Finance',label:'Текущий урок · The €60 Refund'},
  'business-ai-finance-b2-05.html':{title:'The Refund That Came Twice',homework:'business-ai-finance-b2-02-homework.html',homeworkTitle:'AI in Finance',label:'B2 · 50 минут'}
 }
};
let extras=[];try{extras=JSON.parse(document.querySelector('#lesson-assignment-settings')?.textContent||'[]');}catch{}
for(const spec of [defaults,...(Array.isArray(extras)?extras:[])]){
 if(!/^[a-z][a-z0-9-]*$/.test(spec.id)||!/^gostudy_[a-z_]+_lesson_selection$/.test(spec.table))continue;
 const studentPage=(document.querySelector('meta[name="fluenvia-document-source"]')?.content || location.pathname).endsWith('/'+spec.cabinet);
 if(!teacherPage&&!studentPage)continue;
 const OLD=spec.initial,catalog=spec.lessons;
let busy=false,room=null,current=OLD,form=null,status=null,ready=false;
const auth=()=>teacherPage?window.GoStudyTeacherAuth:window.GoStudyFinanceAuth;
async function api(path,options={}){
 const a=auth();if(!a?.userId())throw Error('Войдите в GoStudy.');
 const response=await a.request(path,options,await a.token());
 if(!response.ok)throw Error('Не удалось сохранить или загрузить назначение ('+response.status+').');
 return response.data;
}
const link=path=>path+'?classStudent='+encodeURIComponent(room.student_id);
function reflect(){
 const item=catalog[current];if(!item||!room)return;
 if(studentPage){
  window.FluenviaAssignmentView.apply({lesson:current,title:item.title,label:item.label,homework:item.homework,homeworkTitle:item.homeworkTitle || item.title});
  return;
 }
 const list=document.querySelector('#teacher-student-list');
 for(const enter of list?.querySelectorAll('.teacher-enter-class')||[]){
  if(enter.getAttribute('href')?.includes('classStudent='+room.student_id))enter.href=link(current);
 }
 if(form){
  const active=form.querySelector('[data-current]');
  const description='Сейчас у '+spec.ofName+': '+item.title;
  if(active.textContent!==description)active.textContent=description;
  const enter=form.querySelector('[data-enter-current]');
  if(enter.getAttribute('href')!==link(current))enter.href=link(current);
  const pick=form.elements.lesson;
  if(!busy && document.activeElement!==pick && !form.dataset.dirty)pick.value=current;
  form.querySelector('button[type=submit]').disabled=busy||pick.value===current;
 }
 const picker=document.querySelector('#teacher-student');
 if(picker?.value===spec.profileCourse+':'+room.student_id){
  // Keep the finance course list and the existing assignment selector together in Michael's card.
  if(spec.id==='michael'){
   const classroom=document.querySelector('#teacher-classroom');
   const courseList=document.querySelector('#teacher-classroom-lessons');
   const assignment=document.getElementById('michael-lesson-assignment');
   if(classroom&&assignment&&assignment.parentNode!==classroom)classroom.append(assignment);
   if(courseList){
    for(const [path,entry] of Object.entries(catalog)){
     if([...courseList.querySelectorAll('a')].some(a=>a.getAttribute('href')===link(path)))continue;
     const row=document.createElement('li');
     const preview=document.createElement('a');preview.href=link(path);preview.textContent=entry.title;row.append(preview);
     if(entry.homework){const hw=document.createElement('a');hw.href=link(entry.homework);hw.textContent='Домашнее задание';row.append(hw);}
     courseList.append(row);
    }
   }
  }
  const panel=document.querySelector('#teacher-current-lesson');
  if(panel && panel.querySelector('h3')?.textContent!==item.title){
   const title=panel.querySelector('h3');if(title)title.textContent=item.title;
   const actions=panel.querySelectorAll('a');
   for(const action of actions)action.href=link(action.textContent.includes('Домашнее')?item.homework:current);
  }
  auth()?.showHomework?.(picker.value,item.homework,item.homeworkTitle || item.title);
 }else if(spec.id==='michael'){
  const assignment=document.getElementById('michael-lesson-assignment'),dashboard=document.querySelector('#teacher-dashboard');
  if(assignment&&dashboard&&assignment.parentNode!==dashboard)dashboard.prepend(assignment);
 }
}
function mount(){
 if(!teacherPage || form || !room)return;
 const dashboard=document.querySelector('#teacher-dashboard');if(!dashboard)return;
 const section=document.createElement('section');section.className='teacher-panel';
 section.id=spec.id+'-lesson-assignment';
 section.innerHTML='<h2>'+spec.name+' · назначение урока</h2><p data-current></p><form><label for="'+spec.id+'-next-lesson">Урок на главной ученика</label><select id="'+spec.id+'-next-lesson" name="lesson"></select><div class="home-actions" style="display:flex;gap:12px;flex-wrap:wrap;margin-top:14px"><button type="submit">Назначить '+spec.toName+'</button><a data-preview>Предпросмотр выбранного урока</a><a data-enter-current>Войти в текущий урок</a></div><p role="status" aria-live="polite"></p></form>';
 dashboard.prepend(section);form=section.querySelector('form');
 // Current title lives outside the form; expose it to the render path.
 const line=section.querySelector('[data-current]');form.prepend(line);
 for(const [path,item] of Object.entries(catalog)){const o=document.createElement('option');o.value=path;o.textContent=item.title;form.elements.lesson.append(o);}
 form.elements.lesson.style.cssText='font:inherit;width:100%;max-width:100%;min-height:44px;padding:8px';
 status=form.querySelector('[role=status]');
 const preview=()=>{form.querySelector('[data-preview]').href=link(form.elements.lesson.value);};
 form.elements.lesson.addEventListener('change',()=>{form.dataset.dirty='true';preview();reflect();status.textContent='Выбор ещё не назначен. У '+spec.ofName+' остаётся текущий урок.';});
 form.addEventListener('submit',async event=>{
  event.preventDefault();const chosen=form.elements.lesson.value;
  if(busy||!Object.hasOwn(catalog,chosen)||chosen===current)return;
  busy=true;form.elements.lesson.disabled=true;reflect();status.textContent='Сохраняем назначение…';
  try{
   const a=auth();
   await window.FluenviaAssignmentReader.write(async (path,options)=>a.request(path,options,await a.token()),room.student_id,spec.profileCourse.replaceAll('_','-'),chosen);
   current=chosen;delete form.dataset.dirty;
   status.textContent='Назначено: '+catalog[current].title+'. Главная '+spec.ofName+' обновится автоматически в течение 5 секунд.';
  }catch(error){status.textContent=error.message+' Обновите страницу, чтобы проверить текущее назначение.';}
  finally{busy=false;form.elements.lesson.disabled=false;reflect();preview();}
 });
 reflect();preview();
}
async function refresh(){
 if(busy||document.hidden)return;
 const a=auth();if(!a?.userId()){
   if(studentPage)window.FluenviaCabinetReadiness?.unavailable(true);
   return;
 }
 try{
  if(!room){
   const rows=await api(spec.roomQuery);
   room=rows?.find(r=>(!spec.studentId||r.student_id===spec.studentId)&&(teacherPage?r.teacher_id===a.userId():r.student_id===a.userId()));
   if(!room)return;
  }
  const row=await window.FluenviaAssignmentReader.read(async path=>a.request(path,{},await a.token()),room.student_id,spec.profileCourse.replaceAll('_','-'));
  const openingCabinet = studentPage && (document.body.hasAttribute('data-cabinet-loading') || document.body.hasAttribute('data-fluenvia-cabinet-wait'));
  // A successful read with no override confirms the configured default.
  const selectedPath = row?.lesson_path || (openingCabinet ? OLD : null);
  if(!selectedPath||!Object.hasOwn(catalog,selectedPath))throw Error('Назначение не найдено.');
  current=selectedPath;ready=true;mount();reflect();
  if(studentPage && a.userId()===room.student_id){
   window.FluenviaCleanLessonRoute?.confirmCabinet(room.student_id,selectedPath,()=>auth()?.userId());
  }
  if(openingCabinet){
   window.FluenviaCabinetReadiness?.ready();
   document.dispatchEvent(new Event('fluenvia-cabinet-assignment-ready'));
  }
 }catch(error){if(studentPage)window.FluenviaCabinetReadiness?.unavailable();if(status)status.textContent=error.message;else console.warn('Lesson selection:',error.message);}
}
const start=()=>{
 refresh();const timer=setInterval(refresh,5000);
 window.addEventListener('pageshow',refresh);window.addEventListener('focus',refresh);
 document.addEventListener('visibilitychange',refresh);
 if(teacherPage){
  const list=document.querySelector('#teacher-student-list'),panel=document.querySelector('#teacher-current-lesson');
  const observer=new MutationObserver(()=>{if(ready)reflect();});
  for(const node of [list,panel,document.querySelector('#teacher-classroom-lessons')])if(node)observer.observe(node,{childList:true,subtree:true});
 }
 window.addEventListener('pagehide',e=>{if(!e.persisted)clearInterval(timer);});
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
}
})();