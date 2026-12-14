(() => {
  'use strict';
  const section=document.querySelector('#teacher-next-lessons');
  if(!section)return;
  const form=section.querySelector('form'), choices=form.elements.lesson, button=form.querySelector('button');
  const preview=section.querySelector('[data-preview-next]'), status=section.querySelector('[role=status]');
  let entries=[],loadedFor=null,loading=false,busy=false;
  const auth=()=>window.GoStudyTeacherAuth;
  const call=async(path,options={})=>{ const a=auth();if(!a?.userId())throw Error('Войдите в учительский кабинет.'); return a.request(path,options,await a.token()); };
  function selection(){
    const row=entries.find(x=>x.room_id+'|'+x.lesson_path===choices.value);
    button.disabled=busy||!row||row.lesson_path===row.current_path;
    preview.hidden=!row;
    if(row)preview.href=row.lesson_path+'?classStudent='+encodeURIComponent(row.student_id);
    return row;
  }
  async function load(force=false){
    const id=auth()?.userId();
    if(!id){section.hidden=true;loadedFor=null;return;}
    if(loading||(!force&&loadedFor===id))return;
    loading=true;
    try{
      const response=await call('/rest/v1/rpc/fluenvia_teacher_next_lessons');
      if(auth()?.userId()!==id||!response.ok||!Array.isArray(response.data))return;
      const prior=choices.value;
      entries=response.data.filter(x=>/^[a-z0-9-]+\.html$/.test(x.lesson_path)&&typeof x.title==='string');
      choices.replaceChildren(...entries.map(x=>new Option(x.display_name+' · '+x.title+(x.current_path===x.lesson_path?' (назначен)':''),x.room_id+'|'+x.lesson_path)));
      if(entries.some(x=>x.room_id+'|'+x.lesson_path===prior))choices.value=prior;
      section.hidden=!entries.length;loadedFor=id;selection();
    } finally{loading=false;}
  }
  const refresh=()=>load().catch(()=>{});
  choices.addEventListener('change',()=>{selection();status.textContent='Урок ещё не назначен.';});
  form.addEventListener('submit',async e=>{
    e.preventDefault();const row=selection();if(!row||button.disabled)return;
    busy=true;choices.disabled=true;button.disabled=true;status.textContent='Сохраняем назначение…';
    const actor=auth()?.userId();
    try{
      const r=await call('/rest/v1/rpc/fluenvia_assign_next_lesson',{method:'POST',body:{p_room_id:row.room_id,p_lesson_path:row.lesson_path}});
      if(auth()?.userId()!==actor||!r.ok||r.data?.length!==1||r.data[0].lesson_path!==row.lesson_path||r.data[0].room_id!==row.room_id)throw Error('Сервер не подтвердил назначение. Попробуйте ещё раз.');
      row.current_path=row.lesson_path;
      const link=row.lesson_path+'?classStudent='+encodeURIComponent(row.student_id);
      for(const a of document.querySelectorAll('#teacher-student-list .teacher-enter-class')){
        const url=new URL(a.href,location.href);
        if(url.searchParams.get('classStudent')===row.student_id)a.href=link;
      }
      status.textContent='Назначено: '+row.title+'.';
      await load(true);
    }catch(e){status.textContent=e.message;}
    finally{busy=false;choices.disabled=false;selection();}
  });
  refresh();setInterval(refresh,3000);window.addEventListener('focus',()=>load(true).catch(()=>{}));
})();
