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
  const historyEndpoint = '/rest/v1/rpc/fluenvia_ai_history';
  const historyScopeKey = id => 'fluenvia.ai.account-history.v1:' + encodeURIComponent(id);
  const accountSeen = id => {
    try { return localStorage.getItem(historyScopeKey(id)) === '1'; } catch { return false; }
  };
  const rememberAccountScope = id => {
    try { localStorage.setItem(historyScopeKey(id), '1'); } catch { /* optional UX hint */ }
  };
  const removeLocalHistory = id => {
    try { localStorage.removeItem(key(id)); return true; } catch { return false; }
  };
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
  async function request(current, method, body, onAccepted, showAssignment = false) {
    const {api, id} = current;
    const token = await (typeof api.token === 'function' ? api.token() : api.token);
    if (!token || !valid(current)) return null;
    const wantsStream = onAccepted && current.canStream && api.supportsResponseStream === true && typeof ReadableStream === 'function';
    const query = new URLSearchParams();
    if (method === 'GET' && api.supportsResponseStream === true) query.set('readReceipts','1');
    if (method === 'GET' && showAssignment) query.set('assignmentContext','1');
    const params = query.toString();
    const url = params ? endpoint + '?' + params : endpoint;
    return api.request(url, {method, ...(body ? {body: wantsStream ? {...body, stream:true} : body} : {}),
      ...(wantsStream ? {onResponse: response => parseTurn(response, onAccepted)} : {})}, token);
  }
  async function historyRequest(current, p_action, extra = {}) {
    const {api} = current;
    const token = await (typeof api.token === 'function' ? api.token() : api.token);
    if (!token || !valid(current)) return null;
    return api.request(historyEndpoint,{method:'POST',body:{p_action,...extra}},token);
  }
  const historySnapshot = data => data?.enabled === true &&
    ['ok','changed','import_closed'].includes(data.status) &&
    Number.isSafeInteger(data.revision) && data.revision >= 0 &&
    Number.isInteger(data.epoch) && data.epoch >= 0 && Array.isArray(data.turns) &&
    data.turns.length <= maxHistory/2 && data.turns.every(turn => turn &&
      typeof turn.user === 'string' && turn.user.trim() && turn.user.length <= 1600 &&
      typeof turn.assistant === 'string' && turn.assistant.trim() && turn.assistant.length <= maxEntry*2);
  const newTurn = (user, assistant) => {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes,b => b.toString(16).padStart(2,'0')).join('');
    const id = hex.replace(/^(........)(....)(....)(....)(............)$/,'$1-$2-$3-$4-$5');
    return {id,user,assistant};
  };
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
    state.disposeVoicePreferences?.();
    state.disposeHistory?.();
    state.dialog?.remove();
    state = null;
    ++generation;
    nextProbe = 0;
  }
  const phoneIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" width="17" height="17"><path d="M7.1 3.1c.7-.2 1.4.15 1.7.8l1.3 2.9c.27.6.15 1.28-.3 1.75l-1.34 1.4a13.3 13.3 0 0 0 5.6 5.6l1.4-1.34c.47-.45 1.15-.57 1.75-.3l2.9 1.3c.65.3 1 .99.8 1.7l-.58 2.1a2.15 2.15 0 0 1-2.17 1.57C9.85 20.21 3.8 14.15 3.42 5.83A2.15 2.15 0 0 1 5 3.66l2.1-.56Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function makeConnectingSound() {
    // Unlock audio synchronously from the call button, but do not play while
    // the user is deciding whether to grant microphone access.
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return null;
    let context;
    try { context = new Audio(); } catch { return null; }
    try { void context.resume().catch(()=>{}); } catch { /* audio is optional */ }
    let timer, stopped = false;
    const active = new Set();
    const play = () => {
      if (stopped || context.state !== 'running') return;
      // Two blended frequencies make one sustained ringback, followed by silence.
      try {
        const start = context.currentTime + .13;
        for (const [pitch,weight] of [[440,.59],[480,.41]]) {
          const level = .14 * weight;
          const oscillator = context.createOscillator(), volume = context.createGain();
          oscillator.type = 'sine';
          oscillator.frequency.value = pitch;
          volume.gain.setValueAtTime(0,start);
          volume.gain.linearRampToValueAtTime(level,start+.018);
          volume.gain.setValueAtTime(level,start+1.957);
          volume.gain.linearRampToValueAtTime(0,start+2);
          oscillator.connect(volume);
          volume.connect(context.destination);
          active.add({oscillator,volume});
          oscillator.onended = () => {
            for (const node of active) if (node.oscillator === oscillator) active.delete(node);
            oscillator.disconnect();
            volume.disconnect();
          };
          oscillator.start(start);
          oscillator.stop(start+2);
        }
      } catch { /* unsupported sound does not block calling */ }
    };
    return {
      start() { if (stopped || timer) return; play(); timer = setInterval(play, 6000); },
      stop() {
        if (stopped) return;
        stopped = true;
        clearInterval(timer);
        for (const {oscillator,volume} of active) {
          oscillator.onended = null;
          try { volume.disconnect(); oscillator.disconnect(); oscillator.stop(); } catch { /* already ended */ }
        }
        active.clear();
        try { void context.close().catch(()=>{}); } catch { /* already closed */ }
      }
    };
  }
  const voiceNames = ['marin','cedar','coral','sage','verse'];
  const prettyVoice = voice => voice[0].toUpperCase() + voice.slice(1);
  function mountVoicePreferences(current,box,anchor) {
    const star=document.createElement('button'), panel=document.createElement('section');
    const audio=document.createElement('audio');
    const immediate=current.phoneCallUi===true;
    const speaker='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M3 9v6h4l5 4V5L7 9H3Zm13 0a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"/></svg>';
    const stopIcon='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/></svg>';
    star.type='button';
    star.className='ai-chat-voice-star';
    star.setAttribute('aria-label','Выбрать голос');
    star.title='Выбрать голос';
    star.setAttribute('aria-controls','fluenviaAiVoicePicker');
    star.setAttribute('aria-expanded','false');
    star.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false"><path d="m12 3 2.8 5.7 6.3.9-4.6 4.5 1.1 6.3-5.6-3-5.6 3 1.1-6.3L3 9.6l6.2-.9L12 3Z" stroke="currentColor" fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    if (current.phoneCallUi) box.classList.add('ai-chat-voice-library');
    panel.id='fluenviaAiVoicePicker';
    panel.className='ai-chat-voice-picker'+(immediate?' ai-chat-voice-picker-immediate':'');
    panel.setAttribute('aria-labelledby','fluenviaAiVoiceTitle');
    panel.hidden=true;
    panel.innerHTML=`<div class="ai-chat-voice-picker-head">
      <h3 id="fluenviaAiVoiceTitle">Голос ИИ</h3>
      <button type="button" class="ai-chat-voice-picker-close" aria-label="Закрыть выбор голоса">×</button>
    </div><p>${immediate?'Послушай образец справа. Выбранный голос включится при следующем звонке.':'Новый голос включится со следующего звонка.'}</p>
    <fieldset><legend>Выбери один из пяти голосов</legend></fieldset>
    <p role="status" class="ai-chat-voice-picker-status"></p>
    ${immediate?'':'<button type="button" class="ai-chat-voice-picker-save">Сохранить</button>'}`;
    const fieldset=panel.querySelector('fieldset'), status=panel.querySelector('[role=status]');
    const saveButton=panel.querySelector('.ai-chat-voice-picker-save');
    const closeButton=panel.querySelector('.ai-chat-voice-picker-close');
    audio.preload='none';
    audio.hidden=true;
    panel.append(audio);
    const controls=new Map();
    let selected=current.selectedVoice, draft=selected, playing, loading=false, generation=0;
    const safePreview = id => {
      const path=current.voicePreviewUrls?.[id] ?? (immediate && current.voicePreviewUrls==null
        ? '/assets/fluenvia-ai-voice-preview-'+id+'.mp3' : '');
      // Only packaged, voice-identified static assets on this same origin.
      return typeof path==='string' && new RegExp('^/assets/fluenvia-(?:ai-)?voice-(?:preview-)?' + id
        + '(?:-[a-z0-9]+)*\\.(?:mp3|m4a|ogg|wav)$').test(path) ? path : '';
    };
    function render() {
      for(const [id,{line,sample,input}] of controls){
        if(immediate)line.classList.toggle('is-selected',id===selected);
        input.checked=id===draft;
        input.disabled=loading;
        const available=!!safePreview(id);
        if(immediate)sample.innerHTML=playing===id?stopIcon:speaker;
        else sample.textContent=playing===id?'Стоп':available?'Послушать':'Нет образца';
        sample.setAttribute('aria-label',playing===id?'Остановить образец '+prettyVoice(id)
          :available?'Послушать '+prettyVoice(id):'Образец '+prettyVoice(id)+' недоступен');
        sample.disabled=!available || !!current.voiceCallActive;
      }
      if(saveButton)saveButton.disabled=loading || draft===selected || !voiceNames.includes(draft);
    }
    function stopPreview() {
      generation++;
      playing=undefined;
      audio.pause();
      if(audio.hasAttribute('src')) {audio.removeAttribute('src');audio.load();}
      render();
    }
    function close(restoreFocus=false) {
      stopPreview();
      panel.hidden=true;
      star.setAttribute('aria-expanded','false');
      if(restoreFocus && box.open) star.focus();
    }
    function toggle() {
      if(!valid(current)||!box.open) return;
      if(!panel.hidden){close(true);return;}
      draft=selected;
      panel.hidden=false;
      status.textContent='';
      star.setAttribute('aria-expanded','true');
      render();
      controls.get(selected)?.input.focus();
    }
    async function preview(id) {
      if(!valid(current)||!box.open||panel.hidden||current.voiceCallActive) return;
      if(playing===id){stopPreview();return;}
      const url=safePreview(id);
      if(!url)return;
      stopPreview();
      const attempt=generation;
      playing=id;
      audio.src=url;
      render();
      try {await audio.play();}
      catch {
        if(attempt!==generation||!valid(current)||!box.open||panel.hidden)return;
        stopPreview();
        status.textContent='Не удалось воспроизвести образец.';
      }
    }
    for(const id of voiceNames){
      const line=document.createElement('div');
      const label=document.createElement('label'), input=document.createElement('input');
      const title=document.createElement('span'), sample=document.createElement('button');
      line.className='ai-chat-voice-picker-row';
      input.type='radio';
      input.name='fluenvia-ai-preferred-voice';
      input.value=id;
      title.textContent=prettyVoice(id);
      title.lang='en';
      sample.type='button';
      sample.className='ai-chat-voice-picker-sample';
      label.append(input,title);
      line.append(label,sample);
      fieldset.append(line);
      controls.set(id,{line,input,sample});
      input.addEventListener('change',()=>{
        if(!input.checked)return;
        draft=id;status.textContent='';render();
        if(immediate)void save();
      });
      sample.addEventListener('click',event=>{event.stopPropagation();void preview(id);});
    }
    async function save() {
      if (!valid(current) || !box.open || panel.hidden || loading || draft===selected || !voiceNames.includes(draft)) return;
      const requested = draft;
      loading=true;
      current.voicePreferenceRevision=(current.voicePreferenceRevision||0)+1;
      current.savingVoicePreference=true;
      status.textContent='Сохраняем…';
      render();
      try {
        const api=current.api;
        const token=await (typeof api.token==='function'?api.token():api.token);
        if(!token||!valid(current))throw Error('unavailable');
        const result=await api.request(endpoint+'?voice-preference=1',{method:'POST',body:{voice:requested}},token);
        if(!valid(current))return;
        if(!result?.ok||!voiceNames.includes(result.data?.selectedVoice))throw Error('not saved');
        selected=draft=result.data.selectedVoice;
        current.selectedVoice=selected;
        status.textContent=prettyVoice(selected)+' сохранён. Он включится со следующего звонка.';
      } catch {
        if(valid(current)){
          if(immediate)draft=selected;
          status.textContent='Не удалось сохранить голос. Попробуй ещё раз.';
        }
      } finally {
        loading=false;
        current.savingVoicePreference=false;
        if(valid(current))render();
      }
    }
    current.updateVoicePreferences = data => {
      if(data?.voicePreferences!==true || !voiceNames.includes(data.selectedVoice) || loading)return;
      current.voicePreviewUrls=data.voicePreviewUrls;
      if(panel.hidden||draft===selected) draft=data.selectedVoice;
      current.selectedVoice=selected=data.selectedVoice;
      render();
    };
    current.closeVoicePreferences=()=>close();
    current.onVoiceCallChange=render;
    const outside=event=>{if(!panel.hidden&&!panel.contains(event.target)&&!star.contains(event.target))close();};
    const keydown=event=>{
      if(event.key==='Escape'&&!panel.hidden){event.preventDefault();event.stopPropagation();close(true);}
    };
    star.addEventListener('click',toggle);
    closeButton.addEventListener('click',()=>close(true));
    saveButton?.addEventListener('click',()=>void save());
    audio.addEventListener('ended',stopPreview);
    box.addEventListener('click',outside);
    box.addEventListener('keydown',keydown);
    box.addEventListener('close',current.closeVoicePreferences);
    window.addEventListener('pagehide',stopPreview);
    current.disposeVoicePreferences=()=>{
      close();
      window.removeEventListener('pagehide',stopPreview);
    };
    anchor.after(star);
    box.append(panel);
    render();
  }
  function mountVoice(current,box) {
    const row=document.createElement('div'), toggle=document.createElement('button');
    const note=document.createElement('p'), audio=document.createElement('audio');
    const phone = current.phoneCallUi;
    const disclosure = 'Голос передаётся в OpenAI для разговора.';
    const name = document.createElement('span');
    const buttonText = text => { if (phone) name.textContent=text; else toggle.textContent=text; };
    row.className='ai-chat-voice';
    toggle.type='button';
    if (phone) {
      toggle.className='ai-chat-phone-call';
      toggle.innerHTML=phoneIcon;
      toggle.append(name);
    }
    buttonText(phone ? 'Позвонить' : 'Говорить');
    note.setAttribute('role','status');
    note.textContent=phone ? '' : disclosure;
    audio.autoplay=true;
    audio.setAttribute('playsinline','');
    audio.hidden=true;
    if (phone) {
      const header=box.querySelector('.ai-chat-header');
      header.insertBefore(toggle,header.querySelector('form'));
      row.append(note,audio);
      row.hidden=true;
      const voicePrivacy=document.createElement('p');
      voicePrivacy.textContent=disclosure;
      box.querySelector('.ai-chat-data-panel').prepend(voicePrivacy);
    } else row.append(toggle,note,audio);
    box.querySelector('.ai-chat-footer').prepend(row);
    let active;
    function stop(message=phone ? '' : disclosure) {
      const call=active;
      active=undefined;
      current.voiceCallActive=false;
      current.onVoiceCallChange?.();
      if (call) {
        clearTimeout(call.timer);
        clearTimeout(call.reconnectTimer);
        call.sound?.stop();
        call.stream?.getTracks().forEach(track=>track.stop());
        call.resumeOffer?.();
        call.peer?.close();
        audio.pause();
        audio.srcObject=null;
      }
      audio.hidden=true;
      audio.controls=false;
      buttonText(phone ? 'Позвонить' : 'Говорить');
      note.textContent=message;
      if (phone) row.hidden=!message;
    }
    box.addEventListener('close',()=>stop());
    if (phone) box.addEventListener('cancel',()=>stop());
    const onPageHide=()=>stop();
    window.addEventListener('pagehide',onPageHide);
    current.disposeVoice=()=>{stop();window.removeEventListener('pagehide',onPageHide);};
    toggle.addEventListener('click',async()=>{
      if (active) { stop('Разговор завершён.'); return; }
      if (!valid(current) || !box.open) return;
      if (current.savingVoicePreference) return;
      current.closeVoicePreferences?.();
      const call={sound:phone ? makeConnectingSound() : null};
      active=call;
      current.voiceCallActive=true;
      current.onVoiceCallChange?.();
      buttonText(phone ? 'Отменить' : 'Завершить');
      if (phone) row.hidden=false;
      note.textContent='Подключаем голос…';
      const owns=()=>active===call && valid(current) && box.open;
      call.timer=setTimeout(()=>{if(owns()) stop('Не удалось подключить голос. Текстовый чат доступен.');},20000);
      try {
        const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
        if (!owns()) { stream.getTracks().forEach(track=>track.stop()); return; }
        call.stream=stream;
        call.sound?.start();
        const peer=new RTCPeerConnection();
        call.peer=peer;
        for (const track of stream.getAudioTracks()) peer.addTrack(track,stream);
        const events=peer.createDataChannel('oai-events');
        events.addEventListener('message',event=>{
          if (!owns()) return;
          try {
            const data=JSON.parse(event.data);
            if (data.type==='error') stop('Голосовой разговор прервался. Текстовый чат доступен.');
            else if(phone && data.type==='response.done' && data.response?.status==='incomplete' &&
              data.response?.status_details?.reason==='max_output_tokens') {
              note.textContent='Ответ оборвался. Можно сказать «продолжи» — звонок ещё идёт.';
            } else if(phone && data.type==='response.created' && peer.connectionState==='connected') {
              note.textContent='Голос включён.';
            }
          } catch { /* ignore unrelated events */ }
        });
        peer.addEventListener('track',event=>{
          if (!owns()) return;
          audio.srcObject=event.streams[0] || new MediaStream([event.track]);
          audio.play().catch(()=>{if(owns()){audio.hidden=false;audio.controls=true;}});
        });
        peer.addEventListener('connectionstatechange',()=>{
          if (!owns()) return;
          if (peer.connectionState==='connected') {
            if (call.reconnectTimer) {
              clearTimeout(call.reconnectTimer);
              call.reconnectTimer=null;
              if(call.connected)note.textContent='Голос включён.';
            }
            connected();
          }
          if(phone && peer.connectionState==='disconnected') {
            note.textContent='Связь прервалась. Пробуем восстановить…';
            if(!call.reconnectTimer) call.reconnectTimer=setTimeout(()=>{
              if(owns() && peer.connectionState==='disconnected')stop('Связь не восстановилась. Можно позвонить снова.');
            },4000);
            return;
          }
          if (['disconnected','failed','closed'].includes(peer.connectionState)) {
            stop('Голосовой разговор прервался. Текстовый чат доступен.');
          }
        });
        function connected() {
          call.sound?.stop();
          if (!call.deadline || call.connected) return;
          call.connected=true;
          buttonText('Завершить');
          clearTimeout(call.timer);
          call.timer=setTimeout(()=>{if(owns())stop(phone ? 'Время звонка закончилось.' : 'Пробная минута закончилась.');},Math.max(1,call.deadline-Date.now()));
          note.textContent=phone?'Голос включён.':'Голос включён. Говори по-английски.';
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
        const provided=Number(reply.data.maxSeconds);
        const seconds=phone
          ? (Number.isFinite(provided) && provided > 0 ? Math.min(600,Math.max(1,provided)) : 60)
          : Math.max(1,Math.min(60,provided||60));
        call.deadline=Date.now()+seconds*1000;
        await peer.setRemoteDescription({type:'answer',sdp:reply.data.sdp});
        if (!owns()) return;
        if (peer.connectionState==='connected') connected();
      } catch (error) {
        if (!owns()) return;
        stop(error?.name==='NotAllowedError'?'Микрофон не разрешён. Текстовый чат доступен.':'Голос сейчас недоступен. Текстовый чат работает.');
      }
    });
    if(current.voicePreferences)mountVoicePreferences(current,box,toggle);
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
          <p class="ai-chat-privacy">История сохраняется только в этом браузере. Для ответа сообщение и недавняя переписка отправляются в OpenAI. Не отправляй пароли и личные данные.</p>
          <p>Для проверки доступности чата сервер определяет страну по IP. <a href="https://db-ip.com" rel="noreferrer noopener" target="_blank">Данные IP-геолокации: DB-IP</a>.</p>
          <button type="button" class="ai-chat-import" hidden>Перенести переписку из этого браузера</button>
          <button type="button" class="ai-chat-clear">Удалить историю на этом устройстве</button>
          </div>
        </details>
        <form method="dialog"><button aria-label="Закрыть" class="ai-chat-close" autofocus>×</button></form>
      </header>
      <div class="ai-chat-scroll">
        <p class="ai-chat-assignment" aria-live="polite" hidden></p>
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
    if (current.phoneCallUi) {
      box.classList.add('ai-chat-phone-ui');
      const privacy = box.querySelector('.ai-chat-data');
      privacy.querySelector('summary').textContent = 'О чате и данных';
      box.querySelector('.ai-chat-footer').append(privacy);
    }
    if (current.canVoice && window.isSecureContext && navigator.mediaDevices?.getUserMedia && typeof RTCPeerConnection==='function') {
      mountVoice(current,box);
    }
    current.historyMode = !current.canHistory ? 'local' : accountSeen(current.id) ? 'account' : 'unknown';
    current.messages = accountSeen(current.id) ? [] : load(current.id);
    const scroll = box.querySelector('.ai-chat-scroll');
    const list = box.querySelector('#fluenviaAiMessages');
    const form = box.querySelector('#fluenviaAiForm');
    const input = form.querySelector('textarea');
    const send = form.querySelector('button');
    const info = box.querySelector('.ai-chat-data');
    const chips = box.querySelector('.ai-chat-chips');
    const typing = box.querySelector('.ai-chat-typing');
    const clear = box.querySelector('.ai-chat-clear');
    const importButton = box.querySelector('.ai-chat-import');
    const privacy = box.querySelector('.ai-chat-privacy');
    const assignment = box.querySelector('.ai-chat-assignment');
    let assignmentOpen = 0;
    function renderAssignment(data) {
      let lines = [];
      const label = (item, kind) => {
        if (!item) return (kind === 'Домашка' ? 'Домашка не назначена.' : 'Урок не назначен.');
        const title = typeof item.title === 'string' ? item.title.trim().slice(0,160) : '';
        if (item.status !== 'available') return title ? kind + ': ' + title + ' (материал недоступен)' : (kind === 'Домашка' ? 'Домашка пока недоступна.' : 'Урок пока недоступен.');
        return title ? kind + ': ' + title : (kind === 'Домашка' ? 'Домашка пока недоступна.' : 'Урок пока недоступен.');
      };
      if (data?.status === 'current') lines = [label(data.lesson,'Урок'),label(data.homework,'Домашка')];
      else if (data?.status === 'multiple_courses') lines = ['Открыто несколько курсов. Пока чат не может выбрать нужный урок. Можно прислать текст задания.'];
      else if (data?.status === 'unavailable') lines = ['Не удалось загрузить текущий урок и домашку.'];
      assignment.replaceChildren(...lines.map(line => {
        const item = document.createElement('span');
        item.textContent = line;
        item.style.display = 'block';
        return item;
      }));
      assignment.hidden = !lines.length;
    }
    async function readAssignment(openId) {
      if (!current.assignmentReady && !current.voicePreferences) return;
      const revision=current.voicePreferenceRevision;
      // Expected absence on accounts outside the pilot.
      try {
        const result = await request(current,'GET',undefined,undefined,current.assignmentReady);
        if (!valid(current) || !box.open || assignmentOpen !== openId) return;
        renderAssignment(result?.ok ? result.data?.assignmentContext : null);
        if (result?.ok && revision===current.voicePreferenceRevision) current.updateVoicePreferences?.(result.data);
      } catch {
        if (valid(current) && box.open && assignmentOpen === openId) renderAssignment(null);
      }
    }
    const localPrivacy = privacy.textContent;
    const accountPrivacy = 'Переписка сохраняется в твоём аккаунте: до 60 последних сообщений, не дольше 90 дней. Для ответа сообщение и недавняя переписка отправляются в OpenAI. Не отправляй пароли и личные данные.';
    let checkingRegion = false, refreshing = false, mutatingHistory = false, timer;
    const syncSend = () => {
      send.disabled = checkingRegion || current.regionDenied || current.running ||
        mutatingHistory || (current.canHistory && current.historyMode !== 'local' && !Number.isInteger(current.historyEpoch)) || !input.value.trim();
      clear.disabled = current.running || mutatingHistory ||
        (current.canHistory && current.historyMode !== 'local' && !Number.isInteger(current.historyEpoch));
      importButton.disabled = clear.disabled;
    };
    function reflectHistory() {
      const account = current.historyMode === 'account';
      privacy.textContent = account ? accountPrivacy : localPrivacy;
      clear.textContent = account ? 'Удалить историю на всех устройствах' : 'Удалить историю на этом устройстве';
      importButton.hidden = !(account && current.historyEpoch === 0 && load(current.id).length);
      syncSend();
    }
    const messagesFrom = turns => turns.flatMap(({user,assistant}) =>
      [{role:'user',content:user},{role:'assistant',content:assistant}]);
    function applyHistory(data) {
      if (!historySnapshot(data) || data.revision < (current.historyRevision ?? -1)) return false;
      current.historyMode = 'account';
      current.historyEpoch = data.epoch;
      current.historyRevision = data.revision;
      current.messages = messagesFrom(data.turns);
      rememberAccountScope(current.id);
      // Once cleared or expired, legacy entries must never reappear.
      if (data.epoch !== 0) removeLocalHistory(current.id);
      reflectHistory();
      return true;
    }
    async function refreshHistory({quiet = false} = {}) {
      if (!current.canHistory || !valid(current) || refreshing || mutatingHistory || current.running || current.regionDenied) return;
      refreshing = true;
      syncSend();
      try {
        const result = await historyRequest(current,'get');
        if (!valid(current) || current.running || mutatingHistory) return;
        const previousRevision = current.historyRevision;
        if (result?.ok && applyHistory(result.data)) {
          if (!quiet) current.status.textContent = importButton.hidden ? ''
            : 'На этом устройстве есть старая переписка. Перенести её можно через «О чате и данных».';
          if (previousRevision !== current.historyRevision) render();
        } else if (current.historyMode !== 'account' && (result?.status === 404 || result?.data?.enabled === false)) {
          current.historyMode = 'local';
          reflectHistory();
        } else if (!quiet) {
          current.status.textContent = 'Не удалось загрузить историю из аккаунта.';
        }
      } catch {
        if (!quiet && valid(current)) current.status.textContent = 'Не удалось загрузить историю из аккаунта.';
      } finally {
        refreshing = false;
        if (valid(current)) syncSend();
      }
    }
    function refreshVisible() {
      if (box.open && document.visibilityState !== 'hidden' && current.historyMode !== 'local') {
        void refreshHistory({quiet:true});
      }
    }
    document.addEventListener('visibilitychange',refreshVisible);
    window.addEventListener('focus',refreshVisible);
    current.disposeHistory = () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange',refreshVisible);
      window.removeEventListener('focus',refreshVisible);
    };
    input.addEventListener('input', syncSend);
    input.addEventListener('keydown', event => {
      if (event.key !== 'Enter' || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.keyCode === 229) return;
      event.preventDefault();
      if (!send.disabled && !event.repeat) form.requestSubmit(send);
    });
    box.addEventListener('close', () => { info.open = false; clearInterval(timer); assignmentOpen++; });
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
    clear.addEventListener('click', async () => {
      if (!valid(current) || clear.disabled) return;
      if (current.historyMode !== 'account') {
        if (!removeLocalHistory(current.id)) {
          current.status.textContent = 'Не удалось удалить историю из браузера.';
          return;
        }
        current.messages = [];
        current.status.textContent = 'История удалена.';
        render();
        return;
      }
      if (!window.confirm('Удалить переписку из аккаунта на всех устройствах? Отменить это нельзя.')) return;
      mutatingHistory = true;
      syncSend();
      try {
        const result = await historyRequest(current,'clear',{p_epoch:current.historyEpoch});
        if (!valid(current)) return;
        if (!result?.ok || !applyHistory(result.data)) throw Error('clear failed');
        current.status.textContent = result.data.status === 'ok' ? 'История в аккаунте удалена.'
          : 'История уже изменилась. Если нужно, подтверди удаление ещё раз.';
      } catch {
        if (valid(current)) current.status.textContent = 'Не удалось подтвердить удаление истории. Попробуй ещё раз.';
      } finally {
        mutatingHistory = false;
        if (valid(current)) render();
      }
    });
    importButton.addEventListener('click',async () => {
      if (!valid(current) || importButton.hidden || importButton.disabled) return;
      const local = load(current.id);
      if (!local.length || !window.confirm('Сохранить переписку из этого браузера в аккаунте, чтобы она открывалась на других устройствах?')) return;
      mutatingHistory = true;
      syncSend();
      try {
        const turns = [];
        for (let i=0;i<local.length;i+=2) turns.push(newTurn(local[i].content.slice(0,800), local[i+1].content));
        const result = await historyRequest(current,'import',{p_epoch:current.historyEpoch,p_turns:turns});
        if (!valid(current)) return;
        if (!result?.ok || !applyHistory(result.data)) throw Error('import failed');
        if (result.data.status === 'ok') {
          removeLocalHistory(current.id);
          current.status.textContent = 'Переписка перенесена.';
        } else {
          current.status.textContent = 'Старая переписка не перенесена: история уже была очищена.';
        }
        reflectHistory();
      } catch {
        if (valid(current)) current.status.textContent = 'Не удалось подтвердить перенос. Попробуй ещё раз.';
      } finally {
        mutatingHistory = false;
        if (valid(current)) render();
      }
    });
    const labelFor = error => error === 'daily_limit' ? 'На сегодня лимит сообщений исчерпан.'
      : error === 'region_unavailable' ? 'Чат недоступен в твоём регионе.'
      : 'Не удалось получить ответ. Попробуй ещё раз.';
    current.open = async () => {
      if (!valid(current) || box.open) return;
      const openId = ++assignmentOpen;
      renderAssignment(null);
      box.showModal();
      reflectHistory();
      render();
      clearInterval(timer);
      timer = window.setInterval(refreshVisible, 8000);
      if (!current.regionDenied) { await Promise.all([readAssignment(openId),refreshHistory()]); return; }
      checkingRegion = true;
      syncSend();
      current.status.textContent = 'Проверяем доступ…';
      try {
        const result = await request(current,'GET',undefined,undefined,true);
        if (!valid(current) || !box.open || assignmentOpen !== openId) return;
        current.regionDenied = !(result?.ok && result?.data?.enabled === true);
        current.canStream = result?.data?.readReceipts === true;
        current.canHistory = result?.data?.accountHistory === true;
        current.assignmentReady = result?.data?.assignmentContextReady === true;
        renderAssignment(result?.data?.assignmentContext);
        current.status.textContent = result?.ok && result?.data?.enabled === true ? '' : labelFor(result?.data?.error);
      } catch {
        if (valid(current)) current.status.textContent = labelFor();
      } finally {
        checkingRegion = false;
        if (valid(current)) syncSend();
      }
      if (!current.regionDenied) await refreshHistory();
    };
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      const content = input.value.trim().slice(0, 800);
      if (!content || current.running || send.disabled || !valid(current)) return;
      const startedAt = performance.now();
      const historyEpoch = current.historyEpoch;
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
        const reply = result.data.reply.slice(0,maxEntry);
        current.messages = [...current.messages, user, {role:'assistant', content:reply}].slice(-maxHistory);
        current.status.textContent = '';
        if (current.historyMode === 'account') {
          current.pending = null;
          current.typing = false;
          render();
          try {
            // Retry only the database append with the same ID, never the model request.
            const turn = newTurn(content,reply);
            const write = () => historyRequest(current,'append',{p_epoch:historyEpoch,p_turns:[turn]});
            let persisted;
            try { persisted = await write(); } catch { /* retry with the same turn ID */ }
            if (valid(current) && (!persisted || persisted.status === 408 || persisted.status === 429 || persisted.status >= 500)) {
              persisted = await write();
            }
            if (!valid(current)) return;
            if (!persisted?.ok || !applyHistory(persisted.data)) throw Error('append failed');
            if (persisted.data.status !== 'ok') current.status.textContent = 'История была изменена на другом устройстве. Этот ответ не сохранён.';
          } catch {
            if (valid(current)) current.status.textContent = 'Этот ответ не удалось сохранить в аккаунте.';
          }
        } else if (current.historyMode === 'local') {
          save(current);
        } else {
          // Do not overwrite a possibly importable legacy copy while account state is unknown.
          current.status.textContent = 'Не удалось подтвердить сохранение переписки.';
        }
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
      current.canHistory = probe?.data?.accountHistory === true;
      current.assignmentReady = probe?.data?.assignmentContextReady === true;
      current.canVoice = probe?.data?.voice === true;
      current.phoneCallUi = current.canVoice && probe?.data?.phoneCallUi === true;
      current.voicePreferences=current.canVoice && probe?.data?.voicePreferences===true && voiceNames.includes(probe.data.selectedVoice);
      if(current.voicePreferences){
        current.selectedVoice=probe.data.selectedVoice;
        current.voicePreviewUrls=probe.data.voicePreviewUrls;
      }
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
