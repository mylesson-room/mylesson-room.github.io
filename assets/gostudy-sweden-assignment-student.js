/* Olga Sweden A2: display only the current teacher-assigned lesson.
 * Defaults to new-design Lesson 02; preserves every historical localStorage key.
 */
(() => {
  'use strict';
  const lessons=Object.freeze({
    'sweden-a2-02.html':{
      title:'Your first day in Sweden',homework:'sweden-a2-02-homework.html',
      label:'Урок 2 · выбран по умолчанию'
    },
    'sweden-a2-02-michael.html':{
      title:'Your First Full Day in Stockholm',homework:'sweden-a2-02-michael-homework.html',
      label:'Урок 2 · дизайн и функции Михаила'
    },
    'sweden-a2-03.html':{
      title:'A Day Trip from Stockholm',homework:'sweden-a2-03-homework.html',
      label:'Урок 3 · назначен преподавателем'
    }
  });
  const card=document.querySelector('a.lesson-card-link');
  const homework=document.querySelector('a.homework-link');
  if(!card || !homework)return;
  const status=document.createElement('p');
  status.className='sweden-assignment-status';
  const statusText=document.createElement('span');
  statusText.setAttribute('role','status');
  const retry=document.createElement('button');
  retry.type='button';
  retry.className='secondary';
  retry.textContent='Повторить проверку';
  retry.hidden=true;
  const login=document.createElement('a');
  login.href='login.html';
  login.textContent='Войти в аккаунт';
  login.hidden=true;
  status.append(statusText,' ',retry,' ',login);
  const dashboard=card.closest('.michael-dashboard') || card.closest('.cards');
  dashboard.before(status);
  const detail=document.createElement('details');
  detail.className='sweden-legacy-details';
  const summary=document.createElement('summary');
  summary.textContent='Архив';
  const message=document.createElement('p');
  message.textContent='Старые слова и ответы не удалены. Открывайте этот раздел с того же устройства, на котором Вы занимались раньше.';
  const old=document.createElement('a');old.href='sweden-cabinet-legacy.html';old.textContent='Открыть старый кабинет для проверки сохранённых ответов';
  detail.append(summary,message,old);
  // Keep archived browser data reachable without rendering an extra cabinet card.
  document.querySelector('#student-account-panel .student-account-menu__logout')?.before(detail);
  let liveLoadedFor=null;
  let verified=null;
  let pending=null;
  const links=[card,homework];
  function showStatus(message='', canRetry=false, needsLogin=false, retrying=false){
    // Update visibility and live text separately so a focused action stays in the DOM.
    status.hidden=!message;
    statusText.textContent=message;
    retry.hidden=!canRetry && !retrying;
    if(retrying)retry.setAttribute('aria-disabled','true');
    else retry.removeAttribute('aria-disabled');
    login.hidden=!needsLogin;
  }
  function disableLinks(){
    for(const link of links){
      link.removeAttribute('href');
      link.setAttribute('role','link');
      link.setAttribute('aria-disabled','true');
    }
  }
  function loadLive(userId){
    if(liveLoadedFor || window.GoStudyFinanceAuth?.userId()!==userId)return;
    liveLoadedFor=userId;
    const script=document.createElement('script');
    script.src='assets/gostudy-finance-live.js?v=classroom-sweden-1';
    script.onerror=()=>{
      liveLoadedFor=null;
      if(!pending && verified?.userId===userId && retry.hidden)
        showStatus('Словарь и чат временно не синхронизируются.',true);
    };
    document.head.append(script);
  }
  function show(path,userId){
    const key=path==='sweden-a2-03.html' ? path : 'sweden-a2-02-michael.html';
    const selected=lessons[key];
    if(liveLoadedFor && (liveLoadedFor!==userId || document.body.dataset.classroomLesson!==key)){
      // The existing subscription is bound to the verified account and lesson.
      disableLinks();
      location.reload();
      return false;
    }
    document.body.dataset.liveCourse='sweden-a2';
    document.body.dataset.classroomLesson=key;
    window.FluenviaAssignmentView.apply({lesson:key,title:selected.title,label:selected.label,
      ariaLabel:'Открыть '+selected.title,homework:selected.homework,
      homeworkTitle:'Домашнее задание · '+selected.title});
    for(const link of links){
      link.removeAttribute('aria-disabled');
      link.removeAttribute('role');
    }
    verified={userId,key};
    window.FluenviaCleanLessonRoute?.confirmCabinet(userId,key,()=>window.GoStudyFinanceAuth?.userId());
    return true;
  }
  function refresh(fromRetry=false){
    const auth=window.GoStudyFinanceAuth;
    const userId=auth?.userId();
    if(!userId){
      pending=null;
      verified=null;
      disableLinks();
      window.FluenviaCabinetReadiness?.unavailable(true);
      showStatus('Чтобы открыть назначенный урок, войдите в свой аккаунт.',false,true);
      return;
    }
    if(pending?.userId===userId)return pending.promise;
    const hadVerified=verified?.userId===userId;
    if(!hadVerified){
      verified=null;
      disableLinks();
    }
    showStatus('Проверяем назначение урока…',false,false,fromRetry);
    const current={userId};
    pending=current;
    current.promise=(async()=>{
      try{
        const row=await window.FluenviaAssignmentReader.read(async path=>auth.request(path,{},await auth.token()),userId,'sweden-a2');
        if(pending!==current)return;
        if(window.GoStudyFinanceAuth?.userId()!==userId){ pending=null; return refresh(); }
        if(row && !Object.hasOwn(lessons,row.lesson_path))throw Error('Неизвестный урок в назначении.');
        if(show(row?.lesson_path ?? 'sweden-a2-02-michael.html',userId)){
          if(fromRetry && document.activeElement===retry)card.focus();
          showStatus();
          window.FluenviaCabinetReadiness?.ready();
          loadLive(userId);
        }
      }catch(error){
        if(pending!==current)return;
        if(window.GoStudyFinanceAuth?.userId()!==userId){ pending=null; return refresh(); }
        if(!hadVerified){disableLinks();window.FluenviaCabinetReadiness?.unavailable(false,()=>refresh());}
        showStatus(hadVerified
          ? 'Не удалось обновить назначение. Показан последний подтверждённый урок.'
          : 'Не удалось проверить назначение урока. Проверьте соединение и попробуйте снова.',true);
        console.warn('Sweden assignment read:',error.message);
      }finally{
        if(pending===current)pending=null;
      }
    })();
    return current.promise;
  }
  disableLinks();
  retry.addEventListener('click',()=>refresh(true));
  refresh();
  window.addEventListener('pageshow',()=>refresh());
})();
