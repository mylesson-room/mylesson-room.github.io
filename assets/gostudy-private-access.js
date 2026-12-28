/* GoStudy: reusable private-page authentication and Supabase REST access.
   Uses the same GoStudy session keys as the existing shared authentication. */
(() => {
'use strict';
const project='https://kawfqlohguwvmmplvrny.supabase.co';
const publishableKey='sb_publishable_aAZxKwYpLcIXAjCiN5lBSg_qdFxvYwL';
const sessionKey='gostudy-cloud-session-v1';
const studentKey='gostudy-student-session-v1';
const teacherKey='gostudy-teacher-session-v1';
const configNode=document.getElementById('private-access-config');
const config=configNode?JSON.parse(configNode.textContent):{};
const allowed=new Set(Array.isArray(config.allowedUserIds)?config.allowedUserIds:[]);
const gate=document.getElementById('gostudyAccessGate');
const form=document.getElementById('gostudyAccessForm');
const message=document.getElementById('gostudyAccessMessage');
const logout=document.getElementById('gostudyAccessSignout');
let session=null,user=null,rememberedKey=null,refreshInFlight=null,room=null;
const selectedStudent=new URLSearchParams(location.search).get("classStudent");
let readyResolve;
const ready=new Promise(resolve=>{readyResolve=resolve;});
const text=s=>{if(message)message.textContent=s;};
const show=ok=>{
 document.body.classList.toggle('gostudy-authorized',!!ok);
 if(gate)gate.hidden=!!ok;
 if(logout)logout.hidden=!ok;
};
function json(raw){try{return JSON.parse(raw||'null');}catch{return null;}}
function getStored(){
 const teacherEntry=((config.room || config.preferTeacherForPreview) && selectedStudent) ||
  (document.body.hasAttribute('data-ielts-private-lesson') && selectedStudent===document.body.dataset.vocabularyOwner);
 const teacher=[teacherKey,json(localStorage.getItem(teacherKey))];
 const list=[
  ...(teacherEntry?[teacher]:[]),
  ['session',json(sessionStorage.getItem(sessionKey))],
  [studentKey,json(localStorage.getItem(studentKey))],
  ...(!teacherEntry?[teacher]:[])
 ];
 for(const [key,value] of list)if(value?.access_token&&value?.user?.id){rememberedKey=key==='session'?null:key;return value;}
 return null;
}
function remember(data,persist=false){
 session={...data,expires_at:typeof data.expires_at==='number'&&data.expires_at>1e12?data.expires_at:Date.now()+(data.expires_in||3600)*1000};
 sessionStorage.setItem(sessionKey,JSON.stringify(session));
 sessionStorage.removeItem('fluenvia-student-signed-out-v1');
 if(persist)localStorage.setItem(rememberedKey||studentKey,JSON.stringify(session));
}
function clearSession(){
 const uid=session?.user?.id;
 session=null;user=null;room=null;sessionStorage.removeItem(sessionKey);
 for(const k of [studentKey,teacherKey]){const v=json(localStorage.getItem(k));if(v?.user?.id===uid)localStorage.removeItem(k);}
}
function clearStudentSession(){
 const uid=session?.user?.id;
 if(!uid || selectedStudent)return false;
 session=null;user=null;room=null;
 try{sessionStorage.removeItem(sessionKey);}catch{}
 try{
  if(json(localStorage.getItem(studentKey))?.user?.id===uid)localStorage.removeItem(studentKey);
 }catch{}
 return true;
}
function signOutStudent(){
 if(clearStudentSession()){
  try{sessionStorage.setItem('fluenvia-student-signed-out-v1','1');}catch{}
  try { sessionStorage.removeItem('fluenvia-student-clean-resume-v1'); } catch {}
  location.replace(window.FluenviaStudentRoutes ? '/login/?entry=student-signout' : 'login.html?entry=student-signout');
 }
}
if((document.querySelector('meta[name="fluenvia-document-source"]')?.content || location.pathname).split('/').pop().startsWith('student-')){
 window.addEventListener('storage',event=>{
  if(event.key!==studentKey || event.newValue!==null || !event.oldValue || !session)return;
  if(json(event.oldValue)?.user?.id!==session.user.id)return;
  signOutStudent();
 });
}
async function raw(path,opts={},bearer){
 const headers={apikey:publishableKey,...(bearer?{Authorization:'Bearer '+bearer}:{}),...(opts.body!==undefined?{'Content-Type':'application/json'}:{}),...(opts.headers||{})};
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),14000);
 try{
  const response=await fetch(project+path,{method:opts.method||'GET',headers,body:opts.body!==undefined?JSON.stringify(opts.body):undefined,signal:controller.signal});
  if(typeof opts.onResponse === 'function') return await opts.onResponse(response);
  const data=response.status===204?null:await response.json().catch(()=>null);
  return {ok:response.ok,status:response.status,data};
 }finally{
  clearTimeout(timeout);
 }
}
const temporaryAccessError=()=>Object.assign(Error('Сервис доступа временно недоступен. Обновите страницу и попробуйте снова.'),{name:'GoStudyAccessUnavailable'});
const expiredAccessError=()=>Object.assign(Error('Войдите заново.'),{name:'GoStudyAccessExpired'});
const revokedRefreshCodes=new Set(['refresh_token_not_found','refresh_token_already_used','session_not_found','session_expired','invalid_grant']);
async function token(){
 if(!session)throw expiredAccessError();
 if(Number(session.expires_at)>Date.now()+40000)return session.access_token;
 if(refreshInFlight)return refreshInFlight;
 refreshInFlight=(async()=>{
   const refreshUser=session.user.id;
  const r=await raw('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh_token}}).catch(()=>{throw temporaryAccessError();});
  if(session?.user?.id!==refreshUser)throw expiredAccessError();
  if(!r.ok||!r.data?.access_token){
   if(!r.ok && [400,401,403].includes(r.status) && revokedRefreshCodes.has(r.data?.code || r.data?.error_code || r.data?.error)){
    clearSession();throw expiredAccessError();
   }
   throw temporaryAccessError();
  }
  remember(r.data,!!rememberedKey);return session.access_token;
 })().finally(()=>{refreshInFlight=null;});
 return refreshInFlight;
}
async function request(path,options={}){
 const access=await token();
 return raw(path,options,access);
}
async function verify(){
 if(form)form.hidden=false;
 try{
  const r=await request('/auth/v1/user');
  if((!r.ok && ![401,403].includes(r.status)) || (r.ok && !r.data?.id))throw temporaryAccessError();
  const u=r.ok?r.data:null;
  if(!u?.id){user=null;show(false);text('Войдите по email и паролю.');return false;}
  if(allowed.size&&!allowed.has(u.id)){user=null;show(false);text('У этого аккаунта нет доступа к данному кабинету.');return false;}
  if(config.room){
   const query=new URLSearchParams({
    select:'student_id,teacher_id',
    course:'eq.'+config.room.course,
    lesson_path:'eq.'+config.room.lesson,
    student_id:'eq.'+(selectedStudent||u.id)
   });
   const result=await request('/rest/v1/gostudy_classroom_rooms?'+query);
   if((!result.ok && ![401,403].includes(result.status)) || (result.ok && !Array.isArray(result.data)))throw temporaryAccessError();
   const candidate=Array.isArray(result.data)?result.data[0]:null;
   const isTeacher = !!selectedStudent && candidate?.student_id === selectedStudent && u.id !== selectedStudent &&
    (candidate.teacher_id === u.id || config.allowAssignedTeachers === true);
   if(!result.ok || !candidate || (selectedStudent ? !isTeacher : candidate.student_id!==u.id)){
    user=null;room=null;show(false);text('У этого аккаунта нет доступа к данному кабинету.');return false;
   }
   room={...config.room,student:candidate.student_id,teacher:isTeacher ? u.id : candidate.teacher_id};
  }
  user=u;show(true);text('');
  document.dispatchEvent(new CustomEvent('gostudy-private-authorized',{detail:{userId:u.id}}));
  // Central reads use the same authenticated request and authorized owner.
  // In the IELTS owner preview, preserve the explicitly allowed teacher view.
  const centralCourse=document.body.dataset.centralAssignmentCourse;
  const centralStudent=room?.student||document.body.dataset.vocabularyOwner||u.id;
  if(centralCourse&&window.FluenviaAssignmentReader){
    const refreshAssignment=()=>window.FluenviaAssignmentReader.refreshFixed(path=>request(path),centralStudent,centralCourse)
      .then(() => { if (user?.id===u.id) window.FluenviaCabinetReadiness?.ready(); })
      .catch(error=>{
        window.FluenviaCabinetReadiness?.unavailable();
        console.warn('Cabinet assignment read:',error.message);
      });
    refreshAssignment();
  }
  return true;
 }catch(error){
  user=null;room=null;show(false);
  if(error.name==='GoStudyAccessExpired'){text('Войдите по email и паролю.');}
  else{
   if(form)form.hidden=true;
   text(temporaryAccessError().message);
   if(message){
    const retry=document.createElement('a');retry.href=location.href;retry.textContent='Попробовать снова';
    message.append(' ',retry);
   }
  }
  return false;
 }
}
function finishEntry() {
 const screen=document.getElementById('fluenviaEntryLoading');
 if(screen)screen.hidden=true;
 document.body.removeAttribute('data-fluenvia-starting');
}
const api=window.GoStudyPrivateAccess={
 ready,finishEntry,supportsResponseStream:true,room:()=>room,userId:()=>user?.id||null,token,request,getUser:()=>user,signOutStudent
};
form?.addEventListener('submit',async event=>{
 event.preventDefault();
 const button=form.querySelector('[type=submit]');button.disabled=true;text('Проверяем данные…');
 const password=form.elements.password.value;
 form.elements.password.value='';
 const start=Date.now();
 try{
  const result=await raw('/auth/v1/token?grant_type=password',{method:'POST',body:{email:form.elements.email.value.trim(),password}});
  if(result.status>=500)window.FluenviaDiagnostics?.report('login','service',Date.now()-start);
  if(!result.ok||!result.data?.access_token){show(false);text('Неверный email или пароль.');return;}
  remember(result.data,false);
  if(await verify())form.reset();
 }catch(e){
  window.FluenviaDiagnostics?.report('login',e?.name==='AbortError'?'timeout':'network',Date.now()-start);
  text('Не удалось подключиться к системе входа.');
 }
 finally{button.disabled=false;}
});
logout?.addEventListener('click',async()=>{
 logout.disabled=true;
 try{await request('/auth/v1/logout',{method:'POST'}).catch(()=>{});}
 finally{clearSession();show(false);text('Вы вышли из кабинета.');logout.disabled=false;document.dispatchEvent(new Event('gostudy-private-signed-out'));}
});
show(false);
try { session=getStored(); } catch { session=null; }
const completeInitialCheck = ok => {
 if(!ok)window.FluenviaCabinetReadiness?.ready();
 if(document.body.hasAttribute('data-fluenvia-entry-pending')){
  document.body.removeAttribute('data-fluenvia-entry-pending');
  const loading=document.querySelector('#gostudyLessonLoad,#vietnam-loading');
  if(!ok && loading)loading.hidden=true;
 }
 if(document.body.hasAttribute('data-fluenvia-starting') &&
    (!ok || !document.body.hasAttribute('data-fluenvia-starting-workbook'))) {
  const loading=document.querySelector('#gostudyLessonLoad,#vietnam-loading');
  if(!ok && loading)loading.hidden=true;
  finishEntry();
 }
 readyResolve(ok);
};
verify().then(completeInitialCheck).catch(()=>completeInitialCheck(false));
})();