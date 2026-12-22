(()=>{
'use strict';
const dashboard=document.getElementById('teacher-dashboard');
if(!dashboard)return;
const digest="294a3496e8cf37c053e140da8294f389d91babb6aac0d800ddfe6c41fac4951f",api=()=>window.GoStudyTeacherAuth;
const panel=document.createElement('section');panel.hidden=true;panel.className='teacher-panel';panel.id='teacher-gift-certificates';
panel.innerHTML='<header style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><h2>Подарочные сертификаты <span id="gift-unread" style="color:#b9362d"></span></h2><button type="button" id="gift-reload">Обновить</button></header><details><summary>Создать оплаченный сертификат</summary><form id="gift-issue" style="display:grid;gap:10px;max-width:540px;margin-top:15px"><label>Подпись для получателя<input name="recipient" maxlength="80" placeholder="Для Анны"></label><label>Количество занятий<input name="lessons" type="number" min="1" max="100" placeholder="Не указывать"></label><label>Дополнительное пожелание<textarea name="wish" maxlength="1000" rows="3"></textarea></label><button type="submit">Создать уникальную ссылку</button></form><p id="gift-issued" role="status"></p><a id="gift-editor" hidden target="_blank" rel="noopener noreferrer">Открыть редактор с этим QR-кодом</a></details><p id="gift-status" role="status"></p><ul id="gift-list" style="list-style:none;padding:0;display:grid;gap:10px"></ul>';
dashboard.prepend(panel);
const find=s=>panel.querySelector(s);
let user=null,epoch=0,pending=null,loading=false,signedOut=false,timer=null;
const verified=()=>!signedOut&&!dashboard.hidden&&user&&api()?.userId()===user;
const request=async(action,extra={})=>{
 const a=api(),token=await a.token();if(!verified()||!token)throw Error('Войдите заново.');
 const r=await a.request('/functions/v1/fluenvia-gift',{method:'POST',body:{action,...extra}},token);
 if(!r.ok)throw Error(r.data?.message||'Сервис временно недоступен.');return r.data;
};
function clear(){++epoch;loading=false;panel.hidden=true;find('#gift-list').replaceChildren();find('#gift-issued').textContent='';find('#gift-editor').hidden=true;find('#gift-editor').removeAttribute('href');find('#gift-issue').reset();find('#gift-unread').textContent='';find('#gift-status').textContent='';clearInterval(timer);timer=null;}
const date=t=>new Date(t).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'});
async function reload(){
 if(!verified()||loading)return;loading=true;const g=epoch;const current=()=>verified()&&g===epoch;
 try{const data=await request('list');if(!current())return;const rows=data.rows||[];const count=rows.filter(r=>(r.activated_at||r.intent_at)&&!r.seen_at).length;find('#gift-unread').textContent=count?'('+count+' новых)':'';const list=find('#gift-list');const elements=rows.map(r=>{
 const li=document.createElement('li');li.style.cssText='padding:12px;border:1px solid #e1e5e7;border-radius:12px';const name=document.createElement('strong');
 name.textContent=(r.recipient||'Сертификат')+(r.lesson_count?' · '+r.lesson_count+' занятий':'')+((r.activated_at||r.intent_at)&&!r.seen_at?' · НОВАЯ ЗАЯВКА':'');li.append(name);
 const p=document.createElement('div');p.textContent=r.revoked_at?'Отменён':r.activated_at?'Активирован '+date(r.activated_at):r.intent_at?'Активирован по кнопке '+date(r.intent_at):r.opened_at?'Письмо открыто '+date(r.opened_at):'Создан '+date(r.created_at);li.append(p);
 if(r.activated_at||r.intent_at){const contacts=document.createElement('div');contacts.textContent=[r.contact_name,r.whatsapp&&'WhatsApp: '+r.whatsapp,r.telegram&&'Telegram: '+r.telegram].filter(Boolean).join(' · ');if(contacts.textContent)li.append(contacts);if(!r.seen_at){const b=document.createElement('button');b.type='button';b.textContent='Отметить просмотренным';b.onclick=async()=>{try{await request('seen',{id:r.id});await reload();}catch(e){find('#gift-status').textContent=e.message;}};li.append(b);}}
 return li;});list.replaceChildren(...elements);find('#gift-status').textContent=rows.length?'':'Пока нет сертификатов.';
 }catch(e){if(current())find('#gift-status').textContent=e.message;}finally{if(current())loading=false;}
}
find('#gift-issue').addEventListener('submit',async e=>{
 e.preventDefault();const f=e.currentTarget,b=f.querySelector('button'),g=epoch,fd=new FormData(f);b.disabled=true;find('#gift-issued').textContent='Создаём…';find('#gift-editor').hidden=true;
 try{const data=await request('issue',{recipient:fd.get('recipient'),lessons:fd.get('lessons'),wish:fd.get('wish')});if(!verified()||epoch!==g)return;
 const p=find('#gift-issued');p.replaceChildren();const link=document.createElement('a');link.href=data.url;link.textContent='Открыть письмо';link.target='_blank';link.rel='noopener noreferrer';p.append(link,document.createTextNode(' '));const copy=document.createElement('button');copy.type='button';copy.textContent='Скопировать ссылку';copy.onclick=()=>navigator.clipboard.writeText(data.url).then(()=>copy.textContent='Скопировано').catch(()=>copy.textContent=data.url);p.append(copy);
 const editor=find('#gift-editor');const info=new URLSearchParams({token:data.url.split('#')[1],recipient:String(fd.get('recipient')||''),lessons:String(fd.get('lessons')||'')});editor.href='https://fluenvia-gifts-dn22.coyfinch.chatgpt.site/#'+info.toString();editor.hidden=false;
 f.reset();await reload();
 }catch(e2){if(verified()&&epoch===g)find('#gift-issued').textContent=e2.message;}finally{b.disabled=false;}
});
find('#gift-reload').onclick=reload;
function sync(){const id=api()?.userId();if(signedOut||dashboard.hidden||!id){user=null;pending=null;clear();return;}if(verified())return;if(pending===id)return;clear();user=null;pending=id;crypto.subtle.digest('SHA-256',new TextEncoder().encode('fluenvia-trial-owner:'+id.toLowerCase())).then(buf=>{const h=Array.from(new Uint8Array(buf),v=>v.toString(16).padStart(2,'0')).join('');if(!signedOut&&!dashboard.hidden&&api()?.userId()===id&&h===digest){user=id;panel.hidden=false;reload();timer=setInterval(reload,30000);}}).catch(()=>{});}
document.getElementById('teacher-signout')?.addEventListener('click',()=>{signedOut=true;clear();},{capture:true});
new MutationObserver(sync).observe(dashboard,{attributes:true,attributeFilter:['hidden']});
document.addEventListener('gostudy-teacher-confirmed',sync);window.addEventListener('pagehide',()=>{user=null;pending=null;clear()});window.addEventListener('pageshow',sync);sync();
})();
