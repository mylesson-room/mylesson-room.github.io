/* Shared private lesson loader: content fetched through the existing JWT/RLS client. */
(() => {
'use strict';
const auth=window.GoStudyPrivateAccess;
const singleEntry = document.body.hasAttribute('data-fluenvia-quiet-entry');
let booted=false;
const report=(text,retryable=false)=>{
 const n=document.querySelector('#gostudyLessonLoad');
 if(!n)return;
 n.textContent=text;
 if(singleEntry || retryable){
  const retry=document.createElement('a');retry.href=location.href;retry.textContent='Попробовать снова';
  n.append(' ',retry);
 }
};
const loadScript=src=>new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>reject(Error('Не удалось загрузить компоненты урока. Обновите страницу.'));document.head.append(s);});
async function boot(){
 if(booted||!auth.userId())return;
 booted=true;
 const loading = document.querySelector('#gostudyLessonLoad');
 if ((singleEntry || document.body.hasAttribute('data-fluenvia-starting-workbook')) && loading) loading.hidden = false;
 window.FluenviaLessonLoading?.show(loading);
 try{
  const slug=document.body.dataset.lessonSlug;
  const temporary=()=>Object.assign(Error('Материалы урока временно не загрузились.'),{retryable:true});
  const result=await auth.request('/rest/v1/gostudy_private_lessons?'+new URLSearchParams({select:'lesson_payload,student_id,teacher_id',slug:'eq.'+slug,published:'eq.true'})).catch(error=>{throw error.name==='GoStudyAccessExpired'?error:temporary();});
  if((!result.ok && ![401,403].includes(result.status)) || (result.ok && !Array.isArray(result.data)))throw temporary();
  if(!result.ok||result.data?.length!==1)throw Error('У этого аккаунта нет доступа к уроку.');
  const row=result.data[0];
  if(auth.userId()!==row.student_id && auth.userId()!==row.teacher_id)throw Error('Нет доступа к материалам.');
  const selected=new URLSearchParams(location.search).get('classStudent');
  if(selected && (auth.userId()!==row.teacher_id||selected!==row.student_id))throw Error('Неверно выбран ученик.');
  if(auth.userId()===row.teacher_id && !selected){const url=new URL(location.href);url.searchParams.set('classStudent',row.student_id);location.replace(url.href);return;}
  const config=row.lesson_payload;
  // Only the opt-in private-room shell bypasses the legacy classroom auth/CSS gate.
  // Existing lessons keep their original sync and classroom-authorized lifecycle.
  if(document.body.hasAttribute('data-room-auth-only')) {
   const room=auth.room();
   if(!room || room.student!==row.student_id || room.teacher!==row.teacher_id) throw Error('Нет доступа к комнате урока.');
   config.privateRoom=room;
  }
  if(document.body.hasAttribute('data-room-auth-only') && auth.userId()===row.teacher_id) config.cabinet='gostudy-teacher.html';
  const node=document.createElement('script');node.type='application/json';node.id='lesson-data';node.textContent=JSON.stringify(config);document.body.append(node);
  await loadScript(document.body.dataset.lessonScript);
  if(!document.body.hasAttribute('data-room-auth-only')) await loadScript(document.body.dataset.syncScript || 'assets/gostudy-sync.js?v=michael-assignment-20261121');
  // Private Art lessons reuse the verified session for JaaS and the live workbook.
  if(document.body.dataset.classroomCourse==='art-b1' &&
     (slug==='art-conservation-b1-05' || slug==='art-conservation-b1-05-homework' ||
      slug==='art-public-mural-b1-06' || slug==='art-public-mural-b1-06-homework' || slug==='art-seurat-b1-07')){
   window.GoStudyFinanceAuth={
    userId:auth.userId,token:auth.token,request:auth.request,
    classroomStudent:auth.userId()===row.teacher_id?row.student_id:null
   };
  }
  await loadScript(document.body.dataset.exercisesScript);
  if(document.body.hasAttribute('data-homework-only')){
   const aside=document.querySelector('#lessonVideo'),divider=document.querySelector('#lessonDivider');
   // Keep the shared workbook's controls mounted while hiding the entire video area.
   if(aside)aside.style.display='none';if(divider)divider.style.display='none';
   // Legacy homework still needs a single block; the Fluenvia homework
   // grid owns its left column and keeps the exercise pane on the same row.
   const layout=document.querySelector('.layout');
   if(layout && !document.body.hasAttribute('data-fluenvia-homework')) layout.style.display='block';
  }else{
   // Video and chat are optional. Keep their failure and network wait out of workbook entry.
   const optional=src=>loadScript(src).catch(()=>{});
   const video=optional(document.body.dataset.jaasVideoScript || 'assets/gostudy-jaas-video.js');
   const chat=optional('assets/gostudy-michael-chat.js?v=1');
   if(document.body.dataset.extraLessonScript)void optional(document.body.dataset.extraLessonScript);
   if(document.body.dataset.classroomPresentationScript){
    void Promise.all([video,chat]).then(async()=>{
     await optional(document.body.dataset.classroomPresentationScript);
     document.dispatchEvent(new Event('fluenvia-classroom-presentation-ready'));
    });
   }
  }
  await loadScript(document.body.dataset.workbookScript);
  // The legacy stylesheet also gates classroom layouts. For opt-in private
  // rooms, release that gate only after JWT, published row, room and workbook
  // have all been verified/loaded above; the private-access gate still applies.
  if(document.body.hasAttribute('data-room-auth-only') && config.privateRoom && document.body.hasAttribute('data-classroom-course')) {
   document.body.classList.add('classroom-authorized');
  }
  const finish = () => {
   document.querySelector('#gostudyLessonLoad')?.remove();
   auth.finishEntry?.();
   // The shared tutor independently checks signed-in eligibility on its own API.
   // Do not send this page's user, course, or lesson markup as trusted context.
   if(!selected && (document.body.hasAttribute('data-classroom-course') || document.body.hasAttribute('data-homework-only')) &&
      !document.body.hasAttribute('data-fluenvia-ai-surface')) {
     document.body.setAttribute('data-fluenvia-ai-surface','');
     const style=document.createElement('link');
     style.rel='stylesheet';
     style.href='/assets/fluenvia-ai-pilot.css?v=class-homework-1';
     document.head.append(style);
     void loadScript('/assets/fluenvia-ai-pilot.js?v=class-homework-1').catch(()=>{});
   }
   if(!selected && auth.userId()===row.student_id) window.FluenviaCleanLessonRoute?.confirmLesson(row.student_id);
  };
 if ((singleEntry || document.body.hasAttribute('data-fluenvia-starting-workbook')) && document.body.hasAttribute('data-classroom-course') &&
     !document.body.classList.contains('classroom-authorized')) {
  document.addEventListener('finance-ready', finish, {once:true});
 } else finish();
 }catch(error){booted=false;report(error.message,error.retryable);auth.finishEntry?.();}
}
document.addEventListener('gostudy-private-authorized',boot);
auth.ready.then(boot);
document.addEventListener('gostudy-private-signed-out',()=>location.reload());
})();