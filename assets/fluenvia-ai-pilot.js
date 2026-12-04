(() => {
  'use strict';
  if (!document.body.hasAttribute('data-fluenvia-ai-pilot')) return;
  const tile=document.querySelector('.vocab-feature--ai');
  const endpoint='/functions/v1/fluenvia-ai-chat';
  if (!tile) return;
  let checked=false, running=false, sequence=0, messages=[];
  async function send(method,body) {
    const auth=window.GoStudyFinanceAuth;
    if (!auth?.userId()) return {ok:false,data:{}};
    return auth.request(endpoint,{method,...(body?{body}:{})},await auth.token());
  }
  async function activate() {
    if (checked || !window.FinanceLive?.connected() || window.FinanceLive.teacher()) return;
    checked=true;
    try {
      const probe=await send('GET');
      if (!probe.ok || probe.data?.enabled!==true) return;
    } catch { return; }
    const box=document.createElement('dialog');
    box.className='vocab-dialog fluenvia-ai-pilot-dialog';
    box.setAttribute('aria-labelledby','fluenviaAiHeading');
    box.innerHTML='<div class="dialog-top"><h2 id="fluenviaAiHeading">Чат с ИИ</h2><form method="dialog"><button aria-label="Закрыть">×</button></form></div><p class="dialog-description">Попрактикуй английский в переписке. Сообщения отправляются в OpenAI для ответа. Не вводи личные данные.</p><ol id="fluenviaAiMessages" aria-live="polite"></ol><p role="status" id="fluenviaAiStatus"></p><form id="fluenviaAiForm"><label for="fluenviaAiInput">Сообщение</label><textarea id="fluenviaAiInput" maxlength="800" rows="2" required></textarea><button class="primary" type="submit">Отправить</button></form>';
    document.body.append(box);
    const history=box.querySelector('#fluenviaAiMessages'), input=box.querySelector('textarea');
    const status=box.querySelector('#fluenviaAiStatus'), button=box.querySelector('button[type=submit]');
    const render=()=>{
      history.replaceChildren(...messages.map(m=>{
        const li=document.createElement('li');li.dataset.role=m.role;li.textContent=m.content;return li;
      }));
      history.scrollTop=history.scrollHeight;
    };
    box.addEventListener('close',()=>{
      sequence++; messages=[];input.value='';status.textContent='';running=false;button.disabled=false;render();
    });
    tile.querySelector('.vocab-feature__copy strong').textContent='Чат с ИИ';
    const state=tile.querySelector('.ai-development-status');if(state)state.textContent='Пилот';
    const meta=tile.querySelector('.vocab-feature__meta');if(meta)meta.textContent='Переписка на английском';
    const subtitle=tile.querySelector('.vocab-feature__copy > span');if(subtitle)subtitle.textContent='Попрактикуй английский в коротком диалоге';
    tile.setAttribute('aria-label','Чат с ИИ');
    const art=document.createElement('img');
    art.className='fluenvia-ai-robot-art';
    art.src='assets/fluenvia-ai-android-7.webp';
    art.alt='';
    art.width=320;
    art.height=360;
    art.decoding='async';
    tile.dataset.fluenviaAiArt='';
    tile.append(art);
    tile.disabled=false;
    tile.addEventListener('click',()=>{box.showModal();input.focus();});
    box.querySelector('#fluenviaAiForm').addEventListener('submit',async ev=>{
      ev.preventDefault();
      const content=input.value.trim();if (!content||running) return;
      const batch=[...messages.slice(-6),{role:'user',content}], request=++sequence;
      running=true;button.disabled=true;status.textContent='Ждём ответ…';
      try {
        const response=await send('POST',{messages:batch});
        if (request!==sequence||!box.open) return;
        if (!response.ok || typeof response.data?.reply!=='string') {
          status.textContent=response.data?.error==='daily_limit'?'Лимит пилота на сегодня исчерпан.':'Чат сейчас недоступен. Попробуй чуть позже.';
          return;
        }
        messages=[...batch,{role:'assistant',content:response.data.reply}];
        if (input.value.trim()===content) input.value='';
        render();status.textContent='';input.focus({preventScroll:true});
      } catch {
        if (request===sequence) status.textContent='Чат сейчас недоступен. Попробуй чуть позже.';
      } finally {
        if (request===sequence){running=false;button.disabled=false;}
      }
    });
  }
  document.addEventListener('finance-ready',activate);
  void activate();
})();
