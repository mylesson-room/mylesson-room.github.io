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
const draftMessage=()=>Number(gift?.lessons)>1?'Здравствуйте, у меня уроки английского в подарок!':'Здравствуйте, у меня урок английского в подарок';
const contactLinks=contacts=>{
 const c=contacts||{},q=encodeURIComponent(draftMessage()),links=[];
 if(typeof c.whatsapp==='string'&&/^[1-9][0-9]{6,14}$/.test(c.whatsapp))links.push(['WhatsApp','https://wa.me/'+c.whatsapp+'?text='+q,'#217a53']);
 if(typeof c.telegram==='string'&&/^[A-Za-z0-9_]{5,32}$/.test(c.telegram))links.push(['Telegram','https://t.me/'+c.telegram+'?text='+q,'#247caa']);
 return links;
};
function showContactOptions(contacts) {
 const links=contactLinks(contacts);if(!links.length)return;
 let modal=$('gift-contact-dialog'),reopen=$('gift-contact-reopen');
 if(!modal){
 const style=document.createElement('style');
 style.textContent='#gift-contact-dialog{width:min(400px,calc(100vw - 32px));max-width:100%;border:1px solid #dce7d9;border-radius:20px;padding:24px;color:#243d30;background:#fffdf7;box-shadow:0 18px 54px #142a1f33;text-align:center}#gift-contact-dialog::backdrop{background:#153d2c77;backdrop-filter:blur(3px)}#gift-contact-dialog h2{font:normal 27px/1.2 Georgia,serif;margin:4px 0 14px;color:#164a39}#gift-contact-dialog p{font:15px/1.5 system-ui;margin:0 0 18px;color:#4d6a5a}#gift-contact-dialog a{display:flex;align-items:center;justify-content:center;min-height:52px;padding:10px;border-radius:12px;margin:10px 0;font:600 16px system-ui;color:white;text-decoration:none}#gift-contact-dialog a:focus-visible{outline:2px solid #7e9e8b;outline-offset:2px}#gift-contact-dialog h2:focus{outline:none}#gift-contact-dialog button,#gift-contact-reopen{border:0;background:none;color:#285844;font:600 14px system-ui;cursor:pointer;padding:10px 14px;min-height:44px;text-decoration:underline}';
 document.head.append(style);
 modal=document.createElement('dialog');modal.id='gift-contact-dialog';modal.setAttribute('aria-labelledby','gift-contact-title');
 const title=document.createElement('h2');title.id='gift-contact-title';title.tabIndex=-1;title.setAttribute('autofocus','');title.textContent='Напишите нам';
 const p=document.createElement('p');p.textContent='Выберите удобный мессенджер и просто отправьте уже напечатанное сообщение.';
 modal.append(title,p);
 for(const [name,href,color] of links){const a=document.createElement('a');a.href=href;a.rel='noopener noreferrer';a.textContent=name;a.style.background=color;modal.append(a)}
 const copy=document.createElement('button');copy.type='button';copy.textContent='Скопировать сообщение';copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(draftMessage());copy.textContent='Сообщение скопировано';}catch{copy.textContent=draftMessage();}});
 const close=document.createElement('button');close.type='button';close.textContent='Закрыть';close.addEventListener('click',()=>{if(typeof modal.close==='function')modal.close();else modal.removeAttribute('open');});
 modal.append(copy,close);document.body.append(modal);
 reopen=document.createElement('button');reopen.type='button';reopen.id='gift-contact-reopen';reopen.textContent='Связаться с преподавателем';reopen.addEventListener('click',()=>{if(typeof modal.showModal==='function')modal.showModal();else modal.setAttribute('open','');$('gift-contact-title')?.focus({preventScroll:true});});$('success').append(reopen);
 }
 if(!modal.open){if(typeof modal.showModal==='function')modal.showModal();else modal.setAttribute('open','');$('gift-contact-title')?.focus({preventScroll:true});}
}
const success=contacts=>{$('intro').hidden=true;$('letter').hidden=true;$('gift-actions').hidden=true;$('success').hidden=false;$('success').scrollIntoView({block:'nearest'});showContactOptions(contacts);};
let gift=null;
function fillGift(g) {
 if(!g)return;
 const name=typeof g.recipient==='string'?g.recipient.trim():'';
 if(/^для\s+/i.test(name))$('recipient-title').textContent=name.charAt(0).toLowerCase()+name.slice(1);
 const count=Number(g.lessons);
 if(Number.isInteger(count)&&count>0){
   const unit=count%10,teens=count%100>=11&&count%100<=14;
   const phrase=!teens&&unit===1?' индивидуальный урок':!teens&&unit>=2&&unit<=4?' индивидуальных урока':' индивидуальных уроков';
   $('lessons').textContent=count+phrase+' английского';$('lessons').hidden=false;
 }
 if(typeof g.wish==='string'&&g.wish.trim()){
  let parts=g.wish.trim().split(/\r?\n\s*\r?\n/);
  const last=parts[parts.length-1]||'';
  const sender=/^от\s+[\p{L}\p{M} .’'-]{1,80}$/iu.test(last.trim())?parts.pop().trim():'';
  let headline='С Новым годом!';
  if(parts.length>1&&parts[0].length<90&&/[!！]$/.test(parts[0].trim()))headline=parts.shift().trim();
  $('letter-title').textContent=headline;$('lift-title').textContent=headline;
  $('wish').textContent=parts.join('\n\n');$('wish').hidden=!parts.length;
  $('default-one').hidden=true;$('default-two').hidden=true;$('default-sign').hidden=true;$('personal').hidden=true;
  if(sender){$('personal-sign').textContent=sender;$('personal-sign').hidden=false;$('sender-preview').textContent=sender.charAt(0).toUpperCase()+sender.slice(1);$('sender-preview').hidden=false;}
 }else if(name){$('personal').textContent=name;$('personal').hidden=false;}
}
const prefetch=api('read').then(g=>{gift=g;fillGift(g);return g;}).catch(()=>null);
$('open').addEventListener('click',async()=>{
 const b=$('open');if(b.disabled)return;b.disabled=true;$('status').textContent='';
 try{
   gift=gift||await prefetch||await api('read');
   fillGift(gift);
   $('intro').classList.add('opening');$('envelope').classList.add('open');
   const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
   await new Promise(resolve=>setTimeout(resolve,reduced?0:1220));
   $('intro').hidden=true;$('letter').hidden=false;$('gift-actions').hidden=false;
   $('letter').scrollIntoView({block:'start',behavior:reduced?'instant':'smooth'});
   $('activate').focus({preventScroll:true});
   api('opened').catch(()=>{});
 }catch(e){$('status').textContent=e.message||'Не удалось открыть письмо.';$('intro').classList.remove('opening');$('envelope').classList.remove('open');b.disabled=false;}
});
$('activate').addEventListener('click',async()=>{
 const b=$('activate');b.disabled=true;
 const status=$('activation-status');status.textContent='Готовим сообщение…';
 try{if(isPreview){success();return;}const result=await api('intent');success(result.contacts);}catch(e){status.textContent=e.message||'Не удалось активировать подарок. Попробуйте ещё раз.';}finally{b.disabled=false;}
});
if(isPreview)document.querySelector('.foot').textContent='Предпросмотр · данные не отправляются';
})();
