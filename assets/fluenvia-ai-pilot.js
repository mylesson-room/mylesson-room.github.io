(() => {
  'use strict';
  if (!document.body?.hasAttribute('data-fluenvia-ai-pilot') || document.body.hasAttribute('data-fluenvia-ai-mounted')) return;
  document.body.setAttribute('data-fluenvia-ai-mounted','');

  const endpoint = '/functions/v1/fluenvia-ai-chat';
  const greeting = 'Привет от Fluenvia! 👋 Давай попрактикуем английский. Можем просто поболтать, разобрать фразу, проверить твой текст или потренировать новые слова. С чего начнём?';
  const suggestions = [
    ['Поговорить', 'Давай поговорим по-английски.', 'practice'],
    ['Разобрать фразу', 'Помоги разобрать фразу: ', 'explain'],
    ['Проверить текст', 'Проверь мой текст: ', 'fix']
  ];
  const maxHistory = 60;
  const maxEntry = 4000;
  const key = id => 'fluenvia.ai.history.v1:' + encodeURIComponent(id);
  const auth = () => window.GoStudyPrivateAccess || window.FluenviaStudentChatAuth || window.GoStudyFinanceAuth;
  const identity = (api = auth()) => {
    if (api === window.GoStudyFinanceAuth && (window.FinanceLive?.teacher?.() || !window.FinanceLive?.connected?.())) return null;
    const id = typeof api?.userId === 'function' ? api.userId() : api?.userId;
    return typeof id === 'string' && id && id.length <= 160 ? id : null;
  };
  async function parseTurn(response, onAccepted) {
    if (!response.ok || !response.headers.get('content-type')?.startsWith('application/x-ndjson')) {
      return {ok: response.ok, status: response.status, data: await response.json().catch(() => null)};
    }
    if (!response.body) return {ok:false, data:null};
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let pending = '', received = 0, accepted = false, result;
    try {
      for (;;) {
        const {value, done} = await reader.read();
        if (done) break;
        received += value.byteLength;
        if (received > 8192) throw Error('oversized chat stream');
        pending += decoder.decode(value,{stream:true});
        for (let end; (end = pending.indexOf('\n')) >= 0;) {
          const event = JSON.parse(pending.slice(0,end));
          pending = pending.slice(end+1);
          if (event.type === 'accepted' && !accepted && !result) {
            accepted = true;
            onAccepted();
          } else if (accepted && !result && event.type === 'reply' && typeof event.reply === 'string') {
            result = {ok:true, data:{reply:event.reply}};
          } else if (accepted && !result && event.type === 'error') {
            result = {ok:false, data:{error:event.error}};
          } else {
            throw Error('unexpected chat stream event');
          }
        }
      }
      if (pending.trim() || !result) throw Error('incomplete chat stream');
      return result;
    } catch {
      await reader.cancel().catch(() => {});
      return {ok:false, data:null};
    } finally {
      reader.releaseLock();
    }
  }
  const load = id => {
    try {
      const parsed = JSON.parse(localStorage.getItem(key(id)) || '[]');
      const entries = Array.isArray(parsed) ? parsed.filter(m => m && ['user', 'assistant'].includes(m.role)
        && typeof m.content === 'string' && m.content.trim() && m.content.length <= maxEntry)
        .slice(-maxHistory).map(({role, content}) => ({role, content})) : [];
      return entries.length % 2 === 0 && entries.every((m, i) => m.role === (i % 2 ? 'assistant' : 'user')) ? entries : [];
    } catch { return []; }
  };

  let state;
  let generation = 0;
  let nextProbe = 0;
  const watchedTiles = new WeakSet();
  const chooseTile = () => document.querySelector('.vocab-feature--ai');
  async function request(current, method, body, onAccepted) {
    const {api, id} = current;
    const token = await (typeof api.token === 'function' ? api.token() : api.token);
    if (!token || !valid(current)) return null;
    const wantsStream = onAccepted && current.canStream && api.supportsResponseStream === true && typeof ReadableStream === 'function';
    const url = method === 'GET' && api.supportsResponseStream === true ? endpoint + '?readReceipts=1' : endpoint;
    return api.request(url, {method, ...(body ? {body: wantsStream ? {...body, stream:true} : body} : {}),
      ...(wantsStream ? {onResponse: response => parseTurn(response, onAccepted)} : {})}, token);
  }
  const valid = current => state === current && auth() === current.api && identity(current.api) === current.id;
  const save = (current, messages = current.messages) => {
    if (!valid(current)) return;
    try { localStorage.setItem(key(current.id), JSON.stringify(messages.slice(-maxHistory))); }
    catch { current.status.textContent = 'Не удалось сохранить переписку в этом браузере.'; }
  };

  function disarm() {
    if (!state) return;
    if (state.tile.dataset.fluenviaAiReady === 'true') {
      state.tile.disabled = true;
      delete state.tile.dataset.fluenviaAiReady;
    }
    state.disposeVoice?.();
    state.dialog?.remove();
    state = null;
    ++generation;
    nextProbe = 0;
  }
  function mountVoice(current,box) {
    const row=document.createElement('div'), toggle=document.createElement('button');
    const note=document.createElement('p'), audio=document.createElement('audio');
    row.className='ai-chat-voice';
    toggle.type='button';
    toggle.textContent='Говорить';
    note.setAttribute('role','status');
    note.textContent='Голос передаётся в OpenAI для разговора.';
    audio.autoplay=true;
    audio.setAttribute('playsinline','');
    audio.hidden=true;
    row.append(toggle,note,audio);
    box.querySelector('.ai-chat-footer').prepend(row);
    let active;
    function stop(message='Голос передаётся в OpenAI для разговора.') {
      const call=active;
      active=undefined;
      if (call) {
        clearTimeout(call.timer);
        call.stream?.getTracks().forEach(track=>track.stop());
        call.resumeOffer?.();
        call.peer?.close();
        audio.pause();
        audio.srcObject=null;
      }
      audio.hidden=true;
      audio.controls=false;
      toggle.textContent='Говорить';
      note.textContent=message;
    }
    box.addEventListener('close',()=>stop());
    const onPageHide=()=>stop();
    window.addEventListener('pagehide',onPageHide);
    current.disposeVoice=()=>{stop();window.removeEventListener('pagehide',onPageHide);};
    toggle.addEventListener('click',async()=>{
      if (active) { stop('Разговор завершён.'); return; }
      if (!valid(current) || !box.open) return;
      const call={};
      active=call;
      toggle.textContent='Завершить';
      note.textContent='Подключаем голос…';
      const owns=()=>active===call && valid(current) && box.open;
      call.timer=setTimeout(()=>{if(owns()) stop('Не удалось подключить голос. Текстовый чат доступен.');},20000);
      try {
        const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
        if (!owns()) { stream.getTracks().forEach(track=>track.stop()); return; }
        call.stream=stream;
        const peer=new RTCPeerConnection();
        call.peer=peer;
        for (const track of stream.getAudioTracks()) peer.addTrack(track,stream);
        const events=peer.createDataChannel('oai-events');
        events.addEventListener('message',event=>{
          if (!owns()) return;
          try {
            const data=JSON.parse(event.data);
            if (data.type==='error') stop('Голосовой разговор прервался. Текстовый чат доступен.');
          } catch { /* ignore unrelated events */ }
        });
        peer.addEventListener('track',event=>{
          if (!owns()) return;
          audio.srcObject=event.streams[0] || new MediaStream([event.track]);
          audio.play().catch(()=>{if(owns()){audio.hidden=false;audio.controls=true;}});
        });
        peer.addEventListener('connectionstatechange',()=>{
          if (!owns()) return;
          if (peer.connectionState==='connected') connected();
          if (['disconnected','failed','closed'].includes(peer.connectionState)) {
            stop('Голосовой разговор прервался. Текстовый чат доступен.');
          }
        });
        function connected() {
          if (!call.deadline || call.connected) return;
          call.connected=true;
          clearTimeout(call.timer);
          call.timer=setTimeout(()=>{if(owns())stop('Пробная минута закончилась.');},Math.max(1,call.deadline-Date.now()));
          note.textContent='Голос включён. Говори по-английски.';
        }
        const offer=await peer.createOffer();
        await peer.setLocalDescription(offer);
        if (!owns()) return;
        if (peer.iceGatheringState==='gathering' && !peer.localDescription?.sdp.includes('a=candidate:')) {
          await new Promise(resolve=>{
            const resume=()=>{
              clearTimeout(wait);
              peer.removeEventListener('icecandidate',resume);
              call.resumeOffer=null;
              resolve();
            };
            const wait=setTimeout(resume,1800);
            call.resumeOffer=resume;
            peer.addEventListener('icecandidate',resume,{once:true});
          });
        }
        if (!owns()) return;
        const {api}=current;
        const token=await (typeof api.token==='function'?api.token():api.token);
        if (!owns()) return;
        if (!token) throw Error('missing auth');
        const reply=await api.request(endpoint+'?voice=1',{method:'POST',body:{sdp:peer.localDescription.sdp}},token);
        if (!owns()) return;
        if (reply?.status===429) {stop('Лимит голосовых проб исчерпан или недавний звонок ещё завершается. Текстовый чат доступен.');return;}
        if (!reply?.ok || typeof reply.data?.sdp!=='string') throw Error('voice unavailable');
        const seconds=Math.max(1,Math.min(60,Number(reply.data.maxSeconds)||60));
        call.deadline=Date.now()+seconds*1000;
        await peer.setRemoteDescription({type:'answer',sdp:reply.data.sdp});
        if (!owns()) return;
        if (peer.connectionState==='connected') connected();
      } catch (error) {
        if (!owns()) return;
        stop(error?.name==='NotAllowedError'?'Микрофон не разрешён. Текстовый чат доступен.':'Голос сейчас недоступен. Текстовый чат работает.');
      }
    });
  }
  function makeDrawer(current) {
    const box = document.createElement('dialog');
    box.className = 'fluenvia-ai-pilot-dialog';
    box.setAttribute('aria-labelledby', 'fluenviaAiHeading');
    box.innerHTML = `
      <header class="ai-chat-header">
        <img src="/assets/fluenvia-ai-android-7.webp" alt="" width="40" height="40">
        <h2 id="fluenviaAiHeading">Чат с ИИ</h2>
        <details class="ai-chat-data"><summary aria-label="О чате и данных" title="О чате и данных"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></svg></summary>
          <div class="ai-chat-data-panel">
          <p>История сохраняется только в этом браузере. Для ответа сообщение и недавняя переписка отправляются в OpenAI. Не отправляй пароли и личные данные.</p>
          <p>Для проверки доступности чата сервер определяет страну по IP. <a href="https://db-ip.com" rel="noreferrer noopener" target="_blank">Данные IP-геолокации: DB-IP</a>.</p>
          <button type="button" class="ai-chat-clear">Удалить историю на этом устройстве</button>
          </div>
        </details>
        <form method="dialog"><button aria-label="Закрыть" class="ai-chat-close" autofocus>×</button></form>
      </header>
      <div class="ai-chat-scroll">
        <ol aria-label="Переписка" id="fluenviaAiMessages" aria-live="polite"></ol>
        <p class="ai-chat-typing" role="status" lang="en" hidden>Typing…</p>
        <div class="ai-chat-chips"></div>
      </div>
      <footer class="ai-chat-footer">
        <p role="status" id="fluenviaAiStatus"></p>
        <form id="fluenviaAiForm" novalidate>
          <textarea aria-label="Сообщение" id="fluenviaAiInput" placeholder="Напиши сообщение…" maxlength="800" rows="1" required></textarea>
          <button class="ai-chat-send" aria-label="Отправить" type="submit" disabled>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5m-6 6 6-6 6 6"/></svg>
          </button>
        </form>
      </footer>`;
    document.body.append(box);
    current.dialog = box;
    current.status = box.querySelector('#fluenviaAiStatus');
    if (current.canVoice && window.isSecureContext && navigator.mediaDevices?.getUserMedia && typeof RTCPeerConnection==='function') {
      mountVoice(current,box);
    }
    current.messages = load(current.id);
    const scroll = box.querySelector('.ai-chat-scroll');
    const list = box.querySelector('#fluenviaAiMessages');
    const form = box.querySelector('#fluenviaAiForm');
    const input = form.querySelector('textarea');
    const send = form.querySelector('button');
    const info = box.querySelector('.ai-chat-data');
    const chips = box.querySelector('.ai-chat-chips');
    const typing = box.querySelector('.ai-chat-typing');
    const clear = box.querySelector('.ai-chat-clear');
    let checkingRegion = false;
    const syncSend = () => { send.disabled = checkingRegion || current.regionDenied || current.running || !input.value.trim(); };
    input.addEventListener('input', syncSend);
    input.addEventListener('keydown', event => {
      if (event.key !== 'Enter' || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.keyCode === 229) return;
      event.preventDefault();
      if (!send.disabled && !event.repeat) form.requestSubmit(send);
    });
    box.addEventListener('close', () => { info.open = false; });
    box.addEventListener('click', event => { if (info.open && !info.contains(event.target)) info.open = false; });
    info.addEventListener('keydown', event => {
      if (event.key === 'Escape' && info.open) { event.preventDefault(); event.stopPropagation(); info.open = false; info.querySelector('summary').focus(); }
    });
    function render() {
      syncSend();
      list.replaceChildren(...[
        ...(!current.messages.length && !current.pending ? [{role: 'assistant', content: greeting}] : []),
        ...current.messages, ...(current.pending ? [current.pending] : [])
      ].map(({role, content}, index) => {
        const row = document.createElement('li');
        row.dataset.role = role;
        const bubble = document.createElement('div');
        bubble.className = 'ai-chat-bubble';
        bubble.textContent = content;
        row.append(bubble);
        // A completed exchange, or an actual successful reply waiting to be revealed.
        if (role === 'user' && (index < current.messages.length || current.pendingRead)) {
          const receipt = document.createElement('span');
          receipt.className = 'ai-chat-receipt';
          receipt.lang = 'en';
          receipt.textContent = 'Read';
          row.append(receipt);
        }
        return row;
      }));
      typing.hidden = !current.typing;
      chips.hidden = current.messages.length > 0 || current.running;
      scroll.scrollTop = scroll.scrollHeight;
    }
    suggestions.forEach(([label, value, mode]) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.textContent = label;
      chip.addEventListener('click', () => {
        input.value = value;
        syncSend();
        current.mode = mode;
        input.focus();
        input.setSelectionRange(value.length, value.length);
      });
      chips.append(chip);
    });
    clear.addEventListener('click', () => {
      if (!valid(current) || current.running) return;
      try { localStorage.removeItem(key(current.id)); }
      catch { current.status.textContent = 'Не удалось удалить историю из браузера.'; return; }
      current.messages = [];
      current.status.textContent = 'История удалена.';
      render();
    });
    const labelFor = error => error === 'daily_limit' ? 'На сегодня лимит сообщений исчерпан.'
      : error === 'region_unavailable' ? 'Чат недоступен в твоём регионе.'
      : 'Не удалось получить ответ. Попробуй ещё раз.';
    current.open = async () => {
      if (!valid(current) || box.open) return;
      box.showModal();
      render();
      if (!current.regionDenied) return;
      checkingRegion = true;
      syncSend();
      current.status.textContent = 'Проверяем доступ…';
      try {
        const result = await request(current, 'GET');
        if (!valid(current)) return;
        current.regionDenied = !(result?.ok && result?.data?.enabled === true);
        current.canStream = result?.data?.readReceipts === true;
        current.status.textContent = result?.ok && result?.data?.enabled === true ? '' : labelFor(result?.data?.error);
      } catch {
        if (valid(current)) current.status.textContent = labelFor();
      } finally {
        checkingRegion = false;
        if (valid(current)) syncSend();
      }
    };
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      const content = input.value.trim().slice(0, 800);
      if (!content || current.running || send.disabled || !valid(current)) return;
      const startedAt = performance.now();
      const user = {role: 'user', content};
      const messages = [...current.messages.slice(-6).map(m => ({role: m.role, content: m.content.slice(0, 800)})), {role:user.role, content:user.content}];
      const mode = current.mode || 'practice';
      const bodySize = () => new TextEncoder().encode(JSON.stringify({messages, mode})).length;
      while (messages.length > 1 && bodySize() > 7900) messages.splice(0, 2);
      current.pending = user;
      current.running = true;
      input.value = '';
      clear.disabled = true;
      current.status.textContent = '';
      render();
      let accepted = false;
      let receiptTimer, typingTimer;
      function showReceipt() {
        receiptTimer = setTimeout(() => {
          if (!valid(current) || current.pending !== user) return;
          current.pendingRead = true;
          render();
          typingTimer = setTimeout(() => {
            if (!valid(current) || current.pending !== user) return;
            current.typing = true;
            render();
          }, 120);
        }, Math.max(0, 1200 - (performance.now() - startedAt)));
      }
      try {
        const result = await request(current, 'POST', {messages, mode}, showReceipt);
        if (!valid(current)) return;
        if (!result?.ok || typeof result.data?.reply !== 'string' || !result.data.reply.trim()) {
          current.regionDenied = result?.data?.error === 'region_unavailable';
          current.status.textContent = labelFor(result?.data?.error);
          return;
        }
        accepted = true;
        current.messages = [...current.messages, user, {role:'assistant', content:result.data.reply.slice(0,maxEntry)}].slice(-maxHistory);
        current.status.textContent = '';
        save(current);
      } catch {
        if (valid(current)) current.status.textContent = labelFor();
      } finally {
        clearTimeout(receiptTimer);
        clearTimeout(typingTimer);
        if (valid(current)) {
          if (!accepted && !input.value) input.value = content;
          current.pending = null;
          current.pendingRead = false;
          current.typing = false;
          current.running = false;
          clear.disabled = false;
          render();
        }
      }
    });
    render();
  }

  function prepareTile(tile) {
    if (!tile || tile.hasAttribute('data-fluenvia-ai-art')) return;
    const heading = tile.querySelector('.vocab-feature__copy strong');
    if (heading) heading.textContent = 'Чат с ИИ';
    tile.querySelector('.ai-development-status')?.remove();
    tile.querySelector('.vocab-feature__meta')?.remove();
    const subtitle = tile.querySelector('.vocab-feature__copy > span');
    if (subtitle) subtitle.textContent = 'Попрактикуй английский';
    // The existing card is the only interactive element; this is its visible CTA.
    const copy = tile.querySelector('.vocab-feature__copy');
    if (copy && !copy.querySelector('.fluenvia-ai-cta')) {
      const cta = document.createElement('span');
      cta.className = 'fluenvia-ai-cta';
      cta.setAttribute('aria-hidden', 'true');
      cta.innerHTML = '<svg viewBox="0 0 24 24" fill="none" focusable="false" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      copy.append(cta);
    }

    tile.setAttribute('aria-label', 'Чат с ИИ');
    if (!tile.querySelector('.fluenvia-ai-robot-art')) {
      const art = document.createElement('img');
      art.className = 'fluenvia-ai-robot-art';
      art.src = '/assets/fluenvia-ai-android-7.webp';
      art.alt = '';
      art.width = 320;
      art.height = 360;
      art.decoding = 'async';
      tile.append(art);
    }
    if (!tile.querySelector('.fluenvia-ai-card-tab')) {
      const tab = document.createElement('span');
      tab.className = 'fluenvia-ai-card-tab';
      tab.textContent = 'работает с ВПН';
      tile.append(tab);
    }
    tile.dataset.fluenviaAiArt = '';
  }

  async function sync() {
    const api = auth(), id = identity(api), tile = chooseTile();
    // Render the current card before awaiting the availability probe.
    prepareTile(tile);
    if (state && (state.id !== id || state.api !== api || state.tile !== tile)) disarm();
    if (!id || !tile || typeof api?.request !== 'function' || state || Date.now() < nextProbe) return;
    const current = {api, id, tile};
    state = current;
    const captured = ++generation;
    try {
      const probe = await request(current, 'GET');
      if (!valid(current) || captured !== generation) return;
      const enabled = probe?.ok && probe.data?.enabled === true;
      current.canStream = probe?.data?.readReceipts === true;
      current.canVoice = probe?.data?.voice === true;
      current.regionDenied = probe?.data?.error === 'region_unavailable';
      if (!enabled && !current.regionDenied) {
        state = null;
        nextProbe = Date.now() + 10000;
        return;
      }
      makeDrawer(current);
      if (!watchedTiles.has(tile)) {
        watchedTiles.add(tile);
        tile.addEventListener('click', () => {
          if (state?.tile === tile && valid(state)) void state.open?.();
        });
      }
      tile.dataset.fluenviaAiReady = 'true';
      tile.disabled = false;
    } catch {
      if (valid(current)) {
        disarm();
        nextProbe = Date.now() + 5000;
      }
    }
  }
  for (const event of ['finance-ready', 'fluenvia-chat-auth-ready', 'gostudy-private-authorized', 'gostudy-private-signed-out', 'visibilitychange']) {
    document.addEventListener(event, sync);
  }
  window.addEventListener('pageshow', sync);
  // Legacy student views can create the tile after auth has resolved.
  window.setInterval(sync, 650);
  void sync();
})();
