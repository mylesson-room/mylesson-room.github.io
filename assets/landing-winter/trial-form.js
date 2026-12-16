'use strict';
{
 const form=document.getElementById('trial-booking-form');
 if(form){
  const fields=form.elements, status=document.getElementById('trial-booking-status');
  const submit=form.querySelector('button[type=submit]');
  const endpoint='https://kawfqlohguwvmmplvrny.supabase.co/functions/v1/book-trial-lesson';
  const publicKey="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imthd2ZxbG9oZ3V3dm1tcGx2cm55Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQzODA0ODgsImV4cCI6MjEwOTk1NjQ4OH0.1fAqe5_fSWMZGgQyeHlTD_a3Ozp3coImQW8Qo_d7r_M";
  let busy=false, complete=false;
  const say=(text,state)=>{status.textContent=text; status.dataset.state=state;};
  const bad=(field,text)=>{field.setCustomValidity(text);field.reportValidity();};
  [fields.name,fields.whatsapp,fields.telegram].forEach(field=>field.addEventListener('input',()=>{
   fields.whatsapp.setCustomValidity('');fields.telegram.setCustomValidity('');fields.name.setCustomValidity('');
  }));
  form.addEventListener('submit',async event=>{
   event.preventDefault(); if(busy||complete)return;
   if(fields.consent?.checked!==true){fields.consent?.reportValidity();return;}
   const name=fields.name.value.trim().replace(/\s+/g,' ');
   const phone=fields.whatsapp.value.trim();
   const rawTelegram=fields.telegram.value.trim();
   const whatsapp=phone.replace(/[\s().-]/g,'');
   const telegram=rawTelegram ? '@'+rawTelegram.replace(/^@/,'') : '';
   if(name.length<2) return bad(fields.name,'Введи имя.');
   if(!phone&&!rawTelegram) return bad(fields.whatsapp,'Введи номер WhatsApp или никнейм Telegram.');
   if(phone&&!/^\+[1-9]\d{7,14}$/.test(whatsapp)) return bad(fields.whatsapp,'Введи номер с кодом страны, начиная с +.');
   if(telegram&&!/^@[A-Za-z0-9_]{5,32}$/.test(telegram)) return bad(fields.telegram,'Введи никнейм Telegram латиницей, без ссылки или пробелов.');
   busy=true;submit.disabled=true;form.setAttribute('aria-busy','true');say('Отправляем заявку…','working');
   const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),12000);
   try{
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',apikey:publicKey,Authorization:'Bearer '+publicKey},body:JSON.stringify({name,whatsapp,telegram,website:fields.website.value,consent:true,consentVersion:'trial-contact-v1'}),credentials:'omit',cache:'no-store',signal:controller.signal});
    const result=await response.json().catch(()=>null);
    if(response.ok&&result?.ok===true){complete=true;form.reset();say('Заявка принята. Напишем тебе, чтобы договориться о времени.','success');}
    else if(response.status===429) say('Слишком много попыток. Попробуй немного позже.','error');
    else if(response.status===400||response.status===422) say('Проверь имя и контакты и попробуй ещё раз.','error');
    else say('Не удалось подтвердить отправку. Попробуй ещё раз чуть позже.','error');
   }catch{say('Не удалось подтвердить отправку. Проверь интернет и попробуй ещё раз.','error');}
   finally{clearTimeout(timer);busy=false;submit.disabled=complete;form.removeAttribute('aria-busy');}
  });
  form.hidden=false;
 }
}
