(() => {
'use strict';
const $=id=>document.getElementById(id);
const token=location.hash.slice(1);
const isPreview=location.protocol==='file:'||location.hash==='#preview';
const endpoint='https://kawfqlohguwvmmplvrny.supabase.co/functions/v1/fluenvia-gift';
const code=/^[A-Za-z0-9_-]{43}$/.test(token)?token:null;
const api=async(action,fields={})=>{
 if(isPreview){if(action==='read')return {recipient:'',lessons:0,wish:''};if(action==='activate')throw Error('Это предпросмотр: заявка не отправляется.');return {};}
 if(!code)throw Error('Откройте ссылку из вашего подарочного сертификата.');
 const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},referrerPolicy:'no-referrer',body:JSON.stringify({action,token:code,...fields})});
 const data=await res.json().catch(()=>({}));if(!res.ok)throw Error(data.message||'Не удалось связаться с сервисом. Попробуйте ещё раз.');return data;
};
const success=()=>{$('intro').hidden=true;$('letter').hidden=true;$('success').hidden=false;$('success').scrollIntoView({block:'nearest'});};
let gift=null;
$('open').addEventListener('click',async()=>{
 const b=$('open');b.disabled=true;$('status').textContent='';
 try{gift=await api('read');if(gift.activated){success();return;}if(gift.recipient){$('personal').textContent=gift.recipient;$('personal').hidden=false;}if(gift.lessons>0){$('lessons').textContent='Вам дарят занятий: '+gift.lessons+'.';$('lessons').hidden=false;}if(gift.wish){$('wish').textContent=gift.wish;$('wish').hidden=false;$('default-one').hidden=true;$('default-two').hidden=true;$('default-sign').hidden=true;$('personal').hidden=true;}
 $('envelope').classList.add('open');const animation=matchMedia('(prefers-reduced-motion: reduce)').matches?0:650;
 setTimeout(()=>{$('intro').hidden=true;$('letter').hidden=false;$('activate').focus({preventScroll:true});},animation);
 api('opened').catch(()=>{}); 
 }catch(e){$('status').textContent=e.message||'Не удалось открыть письмо.';}finally{b.disabled=false;}
});
$('activate').addEventListener('click',async()=>{
 const b=$('activate');b.disabled=true;
 const status=$('activation-status');status.textContent='Активируем подарок…';
 try{if(isPreview){success();return;}await api('intent');success();}catch(e){status.textContent=e.message||'Не удалось активировать подарок. Попробуйте ещё раз.';}finally{b.disabled=false;}
});
if(isPreview)document.querySelector('.foot').textContent='Предпросмотр · данные не отправляются';
})();
