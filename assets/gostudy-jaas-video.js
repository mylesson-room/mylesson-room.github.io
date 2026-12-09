/* GoStudy shared video adapter. Opt-in pilot: the finance lesson only.
   Existing vocabulary, chat, answers and homework remain untouched. */
(() => {
  'use strict';
  if (!document.body.hasAttribute('data-jaas-video-pilot')) return;
  const workspace = document.querySelector('#lessonVideo .video-workspace');
  const placeholder = workspace?.querySelector('.video-preview');
  const actions = workspace?.querySelector('.video-actions');
  const state = workspace?.querySelector('.video-state');
  if (!workspace || !placeholder || !actions || !state) return;
  const oneClickPilot = document.body.hasAttribute('data-fluenvia-video-panel-pilot');
  const connectingLabel = oneClickPilot ? 'Connecting…' : 'Подключаемся…';
  if (oneClickPilot) workspace.classList.add('jaas-direct-entry');
  const BASE = 'https://kawfqlohguwvmmplvrny.supabase.co';
  const ANON_KEY = 'sb_publishable_aAZxKwYpLcIXAjCiN5lBSg_qdFxvYwL';
  const b1Stories = document.body?.dataset?.jaasScope === 'b1-stories';
  const countryHouse = document.body?.dataset?.jaasScope === 'country-house';
  const swedenA2 = document.body?.dataset?.jaasScope === 'sweden-a2';
  const artB1 = document.body?.dataset?.jaasScope === 'art-b1';
  const ieltsReading = document.body?.dataset?.jaasScope === 'ielts-reading';
  const classroom = document.body?.dataset?.jaasScope === 'classroom';
  const endpoint = BASE + (classroom ? '/functions/v1/gostudy-jaas-classroom-token' :
    b1Stories ? '/functions/v1/gostudy-jaas-b1-token' :
    countryHouse ? '/functions/v1/gostudy-jaas-country-house-token' :
    swedenA2 ? '/functions/v1/gostudy-jaas-sweden-token' :
    artB1 ? '/functions/v1/gostudy-jaas-art-b1-token' :
    ieltsReading ? '/functions/v1/gostudy-jaas-ielts-token' : '/functions/v1/gostudy-jaas-token');
  const appIdFormat = /^vpaas-magic-cookie-[A-Za-z0-9-]+$/;
  const roomFormat = classroom ? /^gostudy-classroom-[a-z][a-z0-9-]{1,48}-[0-9a-f]{32}$/ :
    b1Stories ? /^gostudy-b1-stories-[0-9a-f]{32}$/ :
    countryHouse ? /^gostudy-country-house-[0-9a-f]{32}$/ :
    swedenA2 ? /^gostudy-sweden-a2-[0-9a-f]{32}$/ :
    artB1 ? /^gostudy-art-b1-[0-9a-f]{32}$/ :
    ieltsReading ? /^gostudy-ielts-reading-[0-9a-f]{32}$/ : /^gostudy-finance-[0-9a-f]{32}$/;
  const connect = document.createElement('button');
  connect.type = 'button';
  connect.className = 'call-btn jaas-connect';
  connect.setAttribute('aria-label', 'Включить видео');
  connect.title = 'Включить видеосвязь';
  // A click must always produce a visible response, even before login.
  connect.disabled = false;
  const leaveButton = document.createElement('button');
  leaveButton.type = 'button';
  leaveButton.className = 'jaas-leave';
  leaveButton.setAttribute('aria-label', 'Завершить звонок');
  leaveButton.title = 'Завершить звонок';
  leaveButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="M3 3l18 18"/><path d="M8.8 5.2h-2A2 2 0 0 0 4.8 7c.1 6.2 5.1 11.2 11.2 11.2a2 2 0 0 0 1.8-2v-2"/><path d="M14.7 12.8c.7.4 1.5.8 2.4 1l1.6-1.6a1.5 1.5 0 0 1 1.6-.3l1.8.8"/></svg>';
  leaveButton.hidden = true;
  const expand = document.createElement('button');
  expand.type = 'button';
  expand.className = 'jaas-expand';
  expand.textContent = 'Развернуть';
  expand.hidden = true;
  // Keep the original iframe mounted for the entire lesson. Moving/replacing it
  // when the section changes can interrupt an active WebRTC call on iOS Safari.
  const sizeButton = document.createElement('button');
  sizeButton.type = 'button';
  sizeButton.className = 'jaas-size';
  sizeButton.textContent = 'Увеличить';
  sizeButton.setAttribute('aria-label', 'Увеличить видео');
  sizeButton.setAttribute('aria-pressed', 'false');
  sizeButton.hidden = true;
  const message = document.createElement('p');
  message.className = 'jaas-message';
  message.setAttribute('role', 'status');
  message.setAttribute('aria-live', 'polite');
  message.textContent = 'Видеосвязь доступна после входа в урок.';
  // Reference design: two vertical video tiles, visually matching the approved
  // teacher/student panel. These are pre-join placeholders, not fake media streams.
  // Real participant video continues to render only inside the live Jitsi iframe.
  for (const legacy of actions.querySelectorAll?.(':scope > a, :scope > span') || []) legacy.remove();
  const personIcon = '<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="10.5" r="5.1"/><path d="M6 27v-3c0-5 4.2-9 10-9s10 4 10 9v3"/></svg>';
  function makeTile(role) {
    const tile = document.createElement('div');
    tile.className = 'jaas-person-tile jaas-person-' + role;
    const avatar = document.createElement('div');
    avatar.className = 'jaas-person-icon';
    avatar.innerHTML = personIcon;
    tile.append(avatar);
    if (!oneClickPilot) {
      const caption = document.createElement('span');
      caption.className = 'jaas-person-label';
      caption.textContent = role === 'teacher' ? 'Преподаватель' : 'Ученик';
      tile.append(caption);
    }
    return tile;
  }
  placeholder.replaceChildren(makeTile('teacher'), makeTile('student'));
  placeholder.setAttribute('role','button');
  placeholder.setAttribute('tabindex','0');
  placeholder.setAttribute('aria-label','Включить видеосвязь между преподавателем и учеником');
  placeholder.title = 'Нажмите для подключения видеосвязи';
  const micButton = document.createElement('button');
  micButton.type = 'button';
  micButton.className = 'jaas-mic';
  micButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5 10.5a7 7 0 0 0 14 0M12 17.5V21m-4 0h8"/></svg>';
  const cameraButton = document.createElement('button');
  cameraButton.type = 'button';
  cameraButton.className = 'jaas-camera';
  cameraButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="2.5" y="5.5" width="13.5" height="13" rx="3"/><path d="m16 9 5.5-3v12L16 15z"/></svg>';
  const shareButton = document.body.hasAttribute('data-fluenvia-classroom') ? document.createElement('button') : null;
  if (shareButton) {
    shareButton.type = 'button';
    shareButton.className = 'jaas-share';
    shareButton.setAttribute('aria-label', 'Показать экран');
    shareButton.setAttribute('aria-pressed', 'false');
    shareButton.title = 'Показать экран';
    shareButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 22h8m-4-5v5m-4-12 4-4 4 4m-4-4v8"/></svg>';
  }
  connect.innerHTML = cameraButton.innerHTML;
  connect.innerHTML += '<span class="jaas-visually-hidden">Включить видео</span>';
  actions.prepend(micButton, connect, cameraButton, leaveButton);
  if (shareButton) leaveButton.before(shareButton);
  actions.classList.add('jaas-control-bar');
  workspace.append(sizeButton, expand);
  workspace.append(message);
  let api = null;
  let frame = null;
  let busy = false;
  let joinGeneration = 0;
  let meeting = false;
  let joinTimer = null;
  let scriptPromise = null;
  let compact = true;
  let audioMuted = true; // mirrors startWithAudioMuted until Jitsi emits actual status
  let videoMuted = false;
  function setMediaButton(button, muted, media) {
    const enabled = !muted;
    button.classList.toggle('is-muted', muted);
    button.setAttribute('aria-pressed', String(enabled));
    const label = media === 'audio' ? 'микрофон' : 'камеру';
    const title = (enabled ? 'Выключить ' : 'Включить ') + label;
    button.setAttribute('aria-label', title);
    button.title = title;
  }
  let audioAvailable = true;
  let micPending = false;
  function setAudioMuted(muted) {
    if (typeof muted !== 'boolean') return;
    audioMuted = muted;
    if (!muted) {
      audioAvailable = true;
      clearMicWarning();
    }
    updateMedia();
  }
  async function readActualAudio(instance = api) {
    if (!instance || instance !== api || typeof instance.isAudioMuted !== 'function') return;
    try {
      const muted = await instance.isAudioMuted();
      if (instance === api) setAudioMuted(muted);
    } catch {}
  }
  function updateMedia() {
    setMediaButton(micButton, audioMuted, 'audio');
    setMediaButton(cameraButton, videoMuted, 'video');
    micButton.disabled = !api || !meeting || micPending;
    cameraButton.disabled = !api || !meeting;
    if (shareButton) shareButton.disabled = !api || !meeting;
  }
  const mobile = () => window.matchMedia?.('(max-width: 800px)').matches ?? false;
  const mobilePanel = document.body.hasAttribute('data-jaas-mobile-panel');
  const participants = new Map();
  let selfId = null;
  let selectedId = null;
  let panelTop = null;
  let miniPosition = null;
  let drag = null;
  let suppressDragClick = false;
  const grip = document.createElement('div');
  grip.className = 'jaas-mobile-grip';
  grip.setAttribute('aria-hidden', 'true');
  const tileTargets = document.createElement('div');
  tileTargets.className = 'jaas-mobile-targets';
  if (mobilePanel) workspace.prepend(grip);

  function positionPanel(top, left) {
    if (!mobilePanel || !mobile() || !api) return;
    const viewport = window.visualViewport;
    const width = viewport?.width || window.innerWidth;
    const height = viewport?.height || window.innerHeight;
    const minTop = (viewport?.offsetTop || 0) + 8;
    const minLeft = (viewport?.offsetLeft || 0) + 8;
    const clamp = (value, min, max) => Math.round(Math.min(Math.max(min, value), Math.max(min, max)));
    const y = clamp(top, minTop, minTop + height - workspace.offsetHeight - 16);
    workspace.style.setProperty('--jaas-panel-top', y + 'px');
    if (compact) {
      const x = clamp(left, minLeft, minLeft + width - workspace.offsetWidth - 16);
      miniPosition = {top: y, left: x};
      workspace.style.setProperty('--jaas-panel-left', x + 'px');
    } else {
      panelTop = y;
    }
  }

  function restorePanelPosition() {
    if (!mobilePanel || !mobile()) return;
    if (compact && miniPosition) {
      positionPanel(miniPosition.top, miniPosition.left);
    } else if (!compact && panelTop !== null) {
      positionPanel(panelTop);
    } else {
      workspace.style.removeProperty('--jaas-panel-top');
    }
  }

  function setCompact(next) {
    compact = Boolean(next);
    workspace.classList.toggle('jaas-compact', compact);
    sizeButton.textContent = compact ? 'Увеличить' : 'Свернуть';
    sizeButton.setAttribute('aria-label', compact ? 'Увеличить видео' : 'Свернуть видео');
    sizeButton.setAttribute('aria-pressed', String(!compact));
    if (mobilePanel && mobile() && meeting) {
      const id = selectedId || [...participants.keys()].find(key => key !== selfId) || selfId;
      api.executeCommand('setTileView', !compact);
      if (compact && id) {
        api.pinParticipant?.(id);
        api.setLargeVideoParticipant?.(id);
      }
      drawTileTargets();
    }
    restorePanelPosition();
  }
  function drawTileTargets() {
    if (!frame || !mobilePanel || !meeting) return;
    tileTargets.replaceChildren();
    if (compact) {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', 'Показать обоих участников');
      button.addEventListener('click', () => setCompact(false));
      tileTargets.append(button);
      return;
    }
    for (const [id, name] of participants) {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', 'Оставить в мини-окне: ' + name);
      button.textContent = name;
      button.addEventListener('click', () => {
        selectedId = id;
        setCompact(true);
      });
      tileTargets.append(button);
    }
  }
  if (mobilePanel) {
    workspace.addEventListener('pointerdown', event => {
      if (!mobile() || !api || drag || event.button !== 0) return;
      suppressDragClick = false;
      if (!(compact && meeting) && !grip.contains(event.target)) return;
      const {left, top} = workspace.getBoundingClientRect();
      const tapTarget = compact && meeting && event.pointerType === 'touch'
        ? event.target.closest('.jaas-mobile-targets button') : null;
      drag = {id: event.pointerId, x: event.clientX, y: event.clientY, left, top, compact, moved: false, tapTarget};
    });
    workspace.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId || drag.compact !== compact) return;
      const dx = compact ? event.clientX - drag.x : 0;
      const dy = event.clientY - drag.y;
      if (!drag.moved) {
        if (Math.hypot(dx, dy) < 7) return;
        drag.moved = suppressDragClick = true;
        workspace.setPointerCapture(event.pointerId);
      }
      positionPanel(drag.top + dy, drag.left + dx);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      workspace.addEventListener(type, event => {
        // Capture switching from the touched child to the panel also bubbles
        // a lostpointercapture event. Only the panel's own loss ends the drag.
        if (type === 'lostpointercapture' && event.target !== workspace) return;
        if (drag?.id !== event.pointerId) return;
        const tap = type === 'pointerup' && compact && meeting && !drag.moved &&
          drag.tapTarget && drag.tapTarget.contains(event.target);
        drag = null;
        if (tap) {
          // A touch can expand directly even if the browser drops its synthetic click.
          suppressDragClick = true;
          setCompact(false);
        }
      });
    }
    workspace.addEventListener('click', event => {
      if (!suppressDragClick || event.detail === 0) return;
      event.preventDefault();
      event.stopPropagation();
      suppressDragClick = false;
    }, true);
    window.visualViewport?.addEventListener('resize', restorePanelPosition);
    window.visualViewport?.addEventListener('scroll', restorePanelPosition);
    window.addEventListener('resize', () => {
      if (api && meeting) {
        if (mobile()) setCompact(compact);
        else api.executeCommand('setTileView', true);
      }
    });
  }
  const getAuth = () => {
    // Private A2 classroom: reuse the existing JWT and room authorization.
    // No second login, local tokens or cross-student room guessing.
    if (classroom && window.GoStudyLesson?.privateRoom) {
      const auth = window.GoStudyPrivateAccess;
      const room = window.GoStudyLesson.privateRoom;
      if (!auth || !room) return null;
      return {
        userId: auth.userId, token: auth.token, request: auth.request,
        classroomStudent: auth.userId() === room.teacher ? room.student : null,
      };
    }
    if (ieltsReading) {
      const auth = window.GoStudyPrivateAccess;
      if (!auth) return null;
      const owner = document.body.dataset.vocabularyOwner;
      return {
        userId: auth.userId, token: auth.token, request: auth.request,
        classroomStudent: auth.userId() === owner ? null : owner
      };
    }
    return b1Stories ? window.GoStudyB1VideoAuth : window.GoStudyFinanceAuth;
  };
  // Video authorization lives in the Supabase token endpoint, not in the
  // independent live-chat transport. Never silently disable the button.
  const hasSession = () => Boolean(getAuth()?.userId());
  let callStatus = message.textContent;
  let micWarning = null;
  let phaseStarted = null;
  const status = (text, warning = null) => {
    const code = /\((V[1-7])\)$/.exec(text)?.[1];
    if (code && phaseStarted !== null) window.FluenviaDiagnostics?.report('video', code, meeting ? 0 : Date.now()-phaseStarted);
    micWarning = warning;
    if (!warning) callStatus = text;
    state.textContent = text;
    message.textContent = text;
    if (oneClickPilot) {
      const lang = text === connectingLabel ? 'en' : 'ru';
      state.lang = message.lang = lang;
    }
    // Keep the reference layout clean, but never hide an authentication,
    // camera or network error from the user.
    workspace.classList.toggle('jaas-status-alert',
      /ошиб|не удалось|не ответил|нет доступа|не назначена|войдите|истекла|неверн|недоступ|не поддерживается|проверьте|не пройдена/i.test(text));
  };
  function clearMicWarning() {
    if (micWarning) status(callStatus);
  }
  function sync() {
    connect.disabled = busy || Boolean(api);
    connect.title = busy ? connectingLabel : 'Включить видеосвязь';
    connect.setAttribute('aria-label', busy ? connectingLabel : 'Включить видео');
    connect.setAttribute('aria-busy', String(busy));
    connect.hidden = Boolean(api);
    actions.hidden = false;
    micButton.hidden = false;
    cameraButton.hidden = !api;
    leaveButton.hidden = false;
    leaveButton.disabled = !api;
    expand.hidden = !api;
    sizeButton.hidden = !api;
    workspace.classList.toggle('jaas-joining', busy || joinTimer !== null);
    updateMedia();
  }
  function end() {
    joinGeneration++;
    if (joinTimer !== null) clearTimeout(joinTimer);
    joinTimer = null;
    const previous = api;
    api = null;
    meeting = false;
    participants.clear();
    selfId = null;
    if (mobilePanel) {
      selectedId = panelTop = miniPosition = drag = null;
      suppressDragClick = false;
      tileTargets.replaceChildren();
      workspace.style.removeProperty('--jaas-panel-top');
      workspace.style.removeProperty('--jaas-panel-left');
      workspace.classList.remove('jaas-mobile-ready');
    }
    audioMuted = true;
    audioAvailable = true;
    micPending = false;
    videoMuted = false;
    if (shareButton) {
      shareButton.classList.remove('is-sharing');
      shareButton.setAttribute('aria-pressed', 'false');
      shareButton.setAttribute('aria-label', 'Показать экран');
      shareButton.title = 'Показать экран';
    }
    try { previous?.dispose(); } catch {}
    frame?.remove();
    frame = null;
    placeholder.hidden = false;
    workspace.classList.remove('jaas-on-call', 'jaas-compact', 'jaas-in-room');
    document.body.classList.remove('jaas-video-active');
    status('Видео отключено');
    busy = false;
    sync();
  }
  function requestLibrary(appId) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      let finished = false;
      const timer = setTimeout(() => finish(Error('Jitsi не ответил за 15 секунд. Попробуйте другой браузер или сеть. (V3)')), 15000);
      function finish(error) {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        script.onload = null;
        script.onerror = null;
        if (error) {
          script.remove();
          reject(error);
        } else resolve();
      }
      script.src = 'https://8x8.vc/' + appId + '/external_api.js';
      script.async = true;
      script.onload = () => finish(window.JitsiMeetExternalAPI ? null : Error('Видеоплеер Jitsi не загрузился.'));
      script.onerror = () => finish(Error('Не удалось загрузить Jitsi с 8x8.vc. Попробуйте другой браузер или сеть. (V3)'));
      document.head.append(script);
    });
  }
  function loadLibrary(appId) {
    if (window.JitsiMeetExternalAPI) return Promise.resolve();
    if (!scriptPromise) {
      scriptPromise = requestLibrary(appId).catch(() => {
        if (!oneClickPilot) status('Повторно загружаем видеоплеер Jitsi…');
        return window.JitsiMeetExternalAPI ? undefined : requestLibrary(appId);
      }).catch(error => { scriptPromise = null; throw error; });
    }
    return scriptPromise;
  }
  async function resolveStudentId(auth, accessToken) {
    if (classroom) {
      if (auth.classroomStudent) return auth.classroomStudent;
      const course = window.GoStudyLesson?.privateRoom?.course || document.body.dataset.classroomCourse;
      const lessonPath = window.GoStudyLesson?.privateRoom?.lesson || document.body.dataset.classroomLesson;
      if (!course || !lessonPath) throw Error('Для видео не указан текущий урок.');
      const query = new URLSearchParams({
        select: 'student_id,teacher_id,course,lesson_path',
        course: 'eq.' + course,
        lesson_path: 'eq.' + lessonPath,
      });
      const result = await auth.request('/rest/v1/gostudy_classroom_rooms?' + query, {}, accessToken);
      if (!result.ok || !Array.isArray(result.data))
        throw Error('Не удалось проверить доступ к видеокомнате.');
      const me = auth.userId();
      const rooms = result.data.filter(room =>
        room.course === course && room.lesson_path === lessonPath &&
        (room.student_id === me || room.teacher_id === me)
      );
      if (rooms.length !== 1)
        throw Error(rooms.length
          ? 'Откройте урок через кабинет преподавателя, выбрав ученика.'
          : 'Видеокомната не назначена этому аккаунту.');
      return rooms[0].student_id === me ? null : rooms[0].student_id;
    }
    // The B1 token endpoint validates the existing restricted B1 course RPC.
    // Do not look at the unrelated finance-room table for this lesson.
    if (b1Stories || countryHouse || swedenA2 || artB1 || ieltsReading) return auth.classroomStudent || null;
    // Teacher links normally include classStudent, but direct lesson URLs do not.
    // Find the single finance room the signed-in user can access via RLS.
    // Do not guess a room if the teacher has more than one.
    if (auth.classroomStudent) return auth.classroomStudent;
    const response = await auth.request(
      '/rest/v1/gostudy_finance_room?select=teacher_id,student_id',
      {}, accessToken
    );
    if (!response.ok || !Array.isArray(response.data))
      throw Error('Не удалось проверить доступ к видеокомнате.');
    const userId = auth.userId();
    const rooms = response.data.filter(room =>
      room?.student_id === userId || room?.teacher_id === userId
    );
    if (rooms.length !== 1)
      throw Error(rooms.length === 0
        ? 'Видеокомната не назначена этому аккаунту.'
        : 'Откройте урок через кабинет преподавателя, выбрав ученика.');
    const room = rooms[0];
    return room.student_id === userId ? null : room.student_id;
  }
  // This endpoint checks access and issues a short-lived room token; it does not join the call.
  async function requestRoomAccess(token, body) {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    let timer;
    const failure = message => Object.assign(Error(message + ' (V2)'), { retryable: true });
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => {
        reject(failure('Сервис входа в видеокомнату не ответил.'));
        if (controller) controller.abort();
      }, 15000);
    });
    try {
      const request = fetch(endpoint, {
        method: 'POST',
        cache: 'no-store',
        headers: {
          apikey: ANON_KEY,
          Authorization: 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body,
        ...(controller ? { signal: controller.signal } : {}),
      }).then(async response => ({
        response,
        data: await response.json().catch(error => {
          if (!response.ok || error?.name === 'SyntaxError') return {};
          throw error;
        }),
      })).catch(error => {
        if (error instanceof TypeError || ['AbortError', 'TimeoutError'].includes(error?.name))
          throw failure('Не удалось связаться с сервисом входа в видеокомнату.');
        throw error;
      });
      return await Promise.race([request, deadline]);
    } finally {
      clearTimeout(timer);
    }
  }
  async function join(retryUnconfirmedJoin = false) {
    if (busy || api) return;
    const generation = ++joinGeneration;
    const isCurrent = () => generation === joinGeneration;
    busy = true;
    phaseStarted = Date.now();
    sync();
    status(oneClickPilot ? connectingLabel : 'Проверяем доступ к видеокомнате…');
    try {
      const auth = getAuth();
      if (!hasSession() || !auth?.token || !auth?.request)
        throw Error('Войдите в аккаунт GoStudy для видеозвонка.');
      const token = await auth.token();
      if (!isCurrent()) return;
      if (!token) throw Error('Сессия GoStudy истекла. Войдите заново. (V1)');
      const studentId = await resolveStudentId(auth, token);
      if (!isCurrent()) return;
      if (!oneClickPilot) status('Запрашиваем вход в видеокомнату…');
      const body = JSON.stringify(classroom ? {
        studentId,
        course: window.GoStudyLesson?.privateRoom?.course || document.body.dataset.classroomCourse,
        lessonPath: window.GoStudyLesson?.privateRoom?.lesson || document.body.dataset.classroomLesson,
      } : { studentId });
      let admission;
      for (let attempt = 0; attempt < 2; attempt++) {
        if (attempt) {
          status(oneClickPilot ? connectingLabel : 'Повторяем подключение к видеокомнате…');
          await new Promise(resolve => setTimeout(resolve, 650));
          if (!isCurrent()) return;
          if (!hasSession()) throw Error('Сессия GoStudy завершена. Войдите заново. (V1)');
        }
        try {
          admission = await requestRoomAccess(token, body);
          if (!isCurrent()) return;
        } catch (error) {
          if (!isCurrent()) return;
          if (attempt || !error.retryable) throw error;
          continue;
        }
        if (!attempt && [502, 503, 504].includes(admission.response.status) &&
            !admission.data?.error && !admission.response.headers.get('Retry-After')) continue;
        break;
      }
      const { response, data } = admission;
      if (response.status === 401) throw Error('Сессия GoStudy истекла. Войдите заново. (V1)');
      if (response.status >= 500) window.FluenviaDiagnostics?.report('video', 'V2', Date.now()-phaseStarted);
      if (!response.ok) throw Error(data.error || 'Нет доступа к видеокомнате.');
      if (!appIdFormat.test(data.appId) || !roomFormat.test(data.room) || typeof data.jwt !== 'string')
        throw Error('Неверный ответ сервиса видео.');
      if (!oneClickPilot) status('Загружаем видеоплеер Jitsi…');
      await loadLibrary(data.appId);
      if (!isCurrent()) return;
      if (!hasSession()) throw Error('Сессия GoStudy завершена. Войдите заново.');
      frame = document.createElement('div');
      frame.className = 'jaas-frame';
      frame.setAttribute('aria-label', 'Видеозвонок GoStudy');
      placeholder.hidden = true;
      placeholder.after(frame);
      api = new window.JitsiMeetExternalAPI('8x8.vc', {
        roomName: data.appId + '/' + data.room,
        parentNode: frame,
        width: '100%',
        height: '100%',
        jwt: data.jwt,
        lang: 'ru',
        configOverwrite: {
          startWithAudioMuted: true,
          ...(oneClickPilot ? {
            prejoinPageEnabled: false,
            prejoinConfig: { enabled: false },
          } : { prejoinPageEnabled: true }),
          // Fluenvia renders the call controls below the iframe.
          toolbarButtons: [],
          disableDeepLinking: true,
          ...(mobilePanel && mobile() ? {
            filmstrip: {disabled:true},
            disableSelfView: false,
          } : {}),
        },
        interfaceConfigOverwrite: {
          TILE_VIEW_MAX_COLUMNS: 1,
          SHOW_JITSI_WATERMARK: false,
        },
      });
      workspace.classList.add('jaas-on-call');
      document.body.classList.add('jaas-video-active');
      setCompact(mobile() && !mobilePanel);
      const instance = api;
      const updateParticipants = () => {
        if (!meeting) return;
        const text = participants.size > (participants.has(selfId) ? 1 : 0)
          ? 'Собеседник в видеокомнате'
          : 'Вы в видеокомнате. Ждём собеседника';
        if (callStatus.endsWith('(V5)')) return;
        if (micWarning) callStatus = text;
        else status(text);
      };
      if (mobilePanel) frame.append(tileTargets);
      api.addEventListener('participantJoined', ({id, displayName}) => {
        if (api !== instance || !id || id === selfId) return;
        participants.set(id, displayName || 'Собеседник');
        updateParticipants();
        if (meeting && mobilePanel && mobile()) setCompact(compact);
      });
      api.addEventListener('participantLeft', ({id}) => {
        if (api !== instance) return;
        participants.delete(id);
        if (selectedId === id) selectedId = null;
        updateParticipants();
        if (meeting && mobilePanel && mobile()) setCompact(compact);
      });
      api.addEventListener('videoConferenceJoined', (event = {}) => {
        if (api !== instance) return;
        clearTimeout(joinTimer);
        joinTimer = null;
        meeting = true;
        workspace.classList.add('jaas-in-room');
        selfId = event.id;
        if (selfId) participants.set(selfId, 'Вы');
        for (const entry of api.getParticipantsInfo?.() || []) {
          const id = entry.participantId;
          if (id && id !== selfId) participants.set(id, entry.displayName || 'Собеседник');
        }
        status('Вы в видеозвонке');
        updateParticipants();
        sync();
        void readActualAudio(api);
        if (mobilePanel) {
          workspace.classList.add('jaas-mobile-ready');
          if (mobile()) setCompact(true);
          else api.executeCommand('setTileView', true);
        } else {
          try { api?.executeCommand?.('toggleTileView'); } catch {}
        }
      });
      api.addEventListener('audioMuteStatusChanged', event => setAudioMuted(event?.muted));
      api.addEventListener('audioAvailabilityChanged', event => {
        if (typeof event?.available !== 'boolean') return;
        audioAvailable = event.available;
        if (!audioAvailable) {
          status('Микрофон недоступен. Проверьте разрешение браузера и выбранный микрофон в настройках устройства.', 'availability');
        } else if (micWarning === 'availability') {
          clearMicWarning();
        }
        void readActualAudio(api);
      });
      api.addEventListener('micError', () => {
        status('Не удалось получить звук с микрофона. Проверьте разрешение браузера и настройки звука.', 'activation');
        void readActualAudio(api);
      });
      api.addEventListener('videoMuteStatusChanged', event => {
        if (typeof event?.muted === 'boolean') videoMuted = event.muted;
        updateMedia();
      });
      if (shareButton) api.addEventListener('screenSharingStatusChanged', event => {
        const sharing = event?.on === true;
        shareButton.classList.toggle('is-sharing', sharing);
        shareButton.setAttribute('aria-pressed', String(sharing));
        const label = sharing ? 'Остановить показ экрана' : 'Показать экран';
        shareButton.setAttribute('aria-label', label);
        shareButton.title = label;
      });
      api.addEventListener('browserSupport', event => {
        if (api !== instance || event?.supported !== false) return;
        end();
        status('Этот браузер не поддерживается Jitsi. Откройте урок в обновлённом браузере. (V7)');
      });
      api.addEventListener('cameraError', () => {
        if (api === instance) status('Камера недоступна. Проверьте разрешение браузера и закройте другие приложения с камерой. (V6)');
      });
      api.addEventListener('peerConnectionFailure', () => {
        if (api === instance && meeting) status('Не удалось передать звук и видео. Если связь не восстановится, попробуйте другую сеть. (V5)');
      });
      api.addEventListener('errorOccurred', event => {
        if (api !== instance) return;
        status(event?.type === 'CONNECTION'
          ? 'Jitsi сообщает об ошибке сети. Если связь не восстановится, выйдите из звонка и подключитесь снова. (V5)'
          : 'Jitsi сообщает об ошибке видеозвонка. Попробуйте переподключиться. (V4)');
      });
      const recoverUnconfirmedJoin = () => {
        // Only a user-started attempt that never reached the room can retry.
        const providerError = /\(V[4-7]\)$/.test(callStatus) ? callStatus : null;
        end();
        if (providerError) {
          status(providerError);
        } else if (!retryUnconfirmedJoin && hasSession() && navigator.onLine !== false) {
          void join(true);
        } else {
          status('Не удалось войти в видеокомнату. Нажмите «Включить видео», чтобы попробовать снова. (V4)');
        }
      };
      const closeCall = () => {
        if (api !== instance) return;
        if (oneClickPilot && !meeting) {
          recoverUnconfirmedJoin();
          return;
        }
        const failure = /\(V[45]\)$/.test(callStatus) ? callStatus : null;
        end();
        if (failure) status(failure);
      };
      api.addEventListener('videoConferenceLeft', closeCall);
      api.addEventListener('readyToClose', closeCall);
      if (!oneClickPilot) status('Открываем видеокомнату…');
      joinTimer = setTimeout(() => {
        if (api !== instance || meeting) return;
        joinTimer = null;
        if (oneClickPilot) recoverUnconfirmedJoin();
        else {
          sync();
          if (!/\(V[45]\)$/.test(callStatus))
            status('Вход в видеокомнату не завершён. Нажмите «Присоединиться». Если кнопки нет, выйдите из звонка и попробуйте снова. (V4)');
        }
      }, oneClickPilot ? 25000 : 45000);
    } catch (error) {
      if (!isCurrent()) return;
      end();
      status(error instanceof Error ? error.message : 'Не удалось подключить видео.');
    } finally {
      if (isCurrent()) {
        busy = false;
        sync();
      }
    }
  }
  connect.addEventListener('click', () => join());
  placeholder.addEventListener('click', () => { if (!api && !busy) join(); });
  placeholder.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!api && !busy) join();
    }
  });
  micButton.addEventListener('click', async () => {
    if (!api || !meeting || micPending) return;
    const instance = api;
    micPending = true;
    updateMedia();
    try {
      await readActualAudio(instance);
      if (instance !== api) return;
      const wasMuted = audioMuted;
      instance.executeCommand('toggleAudio');
      // Commands are asynchronous: do not pretend that a click proves unmute.
      await new Promise(resolve => setTimeout(resolve, 1200));
      if (instance !== api) return;
      await readActualAudio(instance);
      if (wasMuted && audioMuted) status('Микрофон остался выключен. Проверьте разрешение и попробуйте кнопку микрофона внутри видеозвонка.', 'activation');
      else if (!audioAvailable) status('Микрофон недоступен. Проверьте выбранное устройство.', 'availability');
    } catch { status('Не получилось переключить микрофон. Проверьте разрешения браузера.', 'activation'); }
    finally {
      if (instance === api) { micPending = false; updateMedia(); }
    }
  });
  cameraButton.addEventListener('click', () => {
    if (!api || !meeting) return;
    try { api.executeCommand('toggleVideo'); }
    catch { status('Не получилось переключить камеру. Проверьте разрешения браузера.'); }
  });
  shareButton?.addEventListener('click', () => {
    if (!api || !meeting) return;
    try { api.executeCommand('toggleShareScreen'); }
    catch { status('Не получилось показать экран. Проверьте поддержку и разрешения браузера.'); }
  });
  sizeButton.addEventListener('click', () => setCompact(!compact));
  leaveButton.addEventListener('click', end);
  expand.addEventListener('click', async () => {
    if (!frame) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (frame.requestFullscreen) await frame.requestFullscreen();
    } catch { status('Полноэкранный режим не поддерживается.'); }
  });
  document.addEventListener('finance-ready', () => { if (!api && !busy) status('Можно включить видео'); sync(); });
  document.addEventListener('finance-connect', sync);
  document.addEventListener('gostudy-private-signed-out', end);
  window.addEventListener('pagehide', end);
  updateMedia();
  sync();
})();
