/* Canonical display routes. This module never authorizes a lesson or an account:
   the unified login and the existing cabinet/assignment gates remain authoritative. */
(() => {
  'use strict';
  const paths = Object.freeze({cabinet:'/cabinet/',lesson:'/cabinet/lesson/',homework:'/cabinet/homework/'});
  const mode = Object.keys(paths).find(key => paths[key] === location.pathname);
  if (!mode) return;
  const manifestPath = document.querySelector('meta[name="fluenvia-student-route-manifest"]')?.content;
  const source = document.querySelector('meta[name="fluenvia-document-source"]')?.content;
  const phase = document.querySelector('meta[name="fluenvia-student-route-phase"]')?.content;
  if (!/^\/assets\/gostudy-student-route-manifest\.json\?v=[a-f0-9]{12}$/.test(manifestPath || '')) return;
  const currentScript = document.currentScript.src;
  const preferencePrefix = 'fluenvia-student-route-course-v1:';
  const documentPath = value => typeof value === 'string' && /^\/?[a-z0-9-]+\.html$/.test(value)
    ? '/' + value.replace(/^\//,'') : null;
  let opening = false;
  function preference(userId) {
    try { return localStorage.getItem(preferencePrefix+userId); } catch { return null; }
  }
  function remember(userId, course) {
    try { localStorage.setItem(preferencePrefix+userId,course); } catch {}
  }
  async function openTemplate(kind, value, stillCurrent=()=>true) {
    const path = documentPath(value);
    if (!path || location.search || location.hash) throw new Error('Этот адрес нельзя открыть.');
    async function get(url, read) {
      // Older Safari lacks AbortSignal.timeout; time out the body read too.
      const controller = new AbortController();
      const timer = setTimeout(()=>controller.abort(),12000);
      try {
        const response = await fetch(url,{credentials:'same-origin',redirect:'error',cache:'no-cache',signal:controller.signal});
        return await read(response);
      } finally { clearTimeout(timer); }
    }
    const manifest = await get(manifestPath,response=>{
      if (!response.ok) throw new Error('Не удалось загрузить сайт. Попробуйте ещё раз.');
      return response.json();
    });
    if (!Array.isArray(manifest[kind]) || !manifest[kind].includes(path)) throw new Error('Материалы ещё не готовы.');
    const contents = await get(path,response=>{
      if (!response.ok || !response.headers.get('content-type')?.includes('text/html'))
        throw new Error('Не удалось загрузить материалы. Попробуйте ещё раз.');
      return response.text();
    });
    if (!stillCurrent()) throw new Error('Сессия изменилась. Попробуйте снова.');
    const doc = new DOMParser().parseFromString(contents,'text/html');
    if (doc.querySelector('base,meta[name^="fluenvia-student-route-"],meta[name="fluenvia-document-source"]'))
      throw new Error('Не удалось проверить адрес материалов.');
    const base = doc.createElement('base');
    base.href = '/';
    function meta(name, value) { const el=doc.createElement('meta'); el.name=name;el.content=value;return el; }
    const script = doc.createElement('script'); script.src = currentScript;
    doc.head.prepend(base,meta('fluenvia-document-source',path),
      meta('fluenvia-student-route-phase',kind),meta('fluenvia-student-route-manifest',manifestPath),script);
    if (kind === 'cabinet' && mode !== 'cabinet') {
      // Mark the resolver as non-visual before the browser parses any cabinet
      // markup, including when the next route script is still being fetched.
      doc.body.setAttribute('inert','');
      const hold = doc.createElement('style');
      hold.textContent = 'html > body {opacity:0!important;visibility:hidden!important;pointer-events:none!important}';
      doc.head.prepend(hold);
    }
    /* Reuse the publisher's original template and native parser/script order.
       Only exact same-origin generated route-manifest entries can get here. */
    window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false}));
    document.open();
    document.write('<!doctype html>'+doc.documentElement.outerHTML);
    document.close();
  }
  function status(message, retry = true) {
    if (mode === 'cabinet') return;
    let gate = document.getElementById('fluenviaStudentAssignmentGate');
    if (!gate) {
      // This must not be a <main>: cabinet layout code looks up its own main
      // landmark. Giving the overlay that tag moves cards outside the hidden body.
      gate = document.createElement('div');
      gate.id = 'fluenviaStudentAssignmentGate';
      gate.setAttribute('role','status');
      Object.assign(gate.style,{position:'fixed',inset:'0',zIndex:'2147483647',display:'grid',
        placeContent:'center',justifyItems:'center',gap:'12px',textAlign:'center',boxSizing:'border-box',
        margin:'0',background:'#f8f7f9',color:'#151823',font:'16px system-ui',padding:'24px'});
      document.documentElement.append(gate);
    }
    gate.replaceChildren();
    const loading = message === 'Getting ready…';
    const title = document.createElement('p');title.textContent=message;title.style.margin='0';
    if (loading) {
      const brand=document.createElement('span');
      brand.textContent='Fluenvia';brand.setAttribute('aria-hidden','true');
      Object.assign(brand.style,{fontWeight:'700',fontSize:'13px',letterSpacing:'.13em',color:'#625e6b'});
      gate.append(brand);
      title.lang='en';title.style.fontSize='clamp(30px,6vw,40px)';
    }
    gate.append(title);
    if (loading) {
      const track=document.createElement('span');
      const bar=document.createElement('span');
      track.setAttribute('aria-hidden','true');
      Object.assign(track.style,{display:'block',width:'min(184px,55vw)',height:'3px',
        borderRadius:'99px',overflow:'hidden',background:'#e3dfe8',marginTop:'5px'});
      Object.assign(bar.style,{display:'block',width:'38%',height:'100%',borderRadius:'inherit',background:'#80758d'});
      track.append(bar);gate.append(track);
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        bar.animate?.([{transform:'translateX(0)'},{transform:'translateX(163%)'}],
          {duration:1250,iterations:Infinity,direction:'alternate',easing:'ease-in-out'});
    }
    if (retry) {
      const again = document.createElement('a');again.href=paths[mode];again.textContent='Повторить загрузку';gate.append(again);
    }
    const home = document.createElement('a');home.href=paths.cabinet;home.textContent='В кабинет';home.style.marginTop='12px';gate.append(home);
  }
  function decorate(type, link, value) {
    if (!link) return;
    const path = documentPath(value);
    if (path) { link.dataset.assignmentPath=value; link.href=paths[type]; }
    else { delete link.dataset.assignmentPath;link.removeAttribute('href'); }
  }
  function confirmCabinet(studentId, lessonPath, identity) {
    if (phase !== 'cabinet' || !studentId || typeof identity !== 'function' || identity() !== studentId) return false;
    const assignment = window.FluenviaAssignmentView?.read();
    if (documentPath(assignment?.lesson) !== documentPath(lessonPath) || !documentPath(lessonPath)) return false;
    if (mode === 'cabinet') {
      decorate('lesson',document.querySelector('a.lesson-card-link'),lessonPath);
      decorate('homework',document.querySelector('a.homework-link'),assignment.homework);
      return true;
    }
    if (opening) return true;
    const file = mode === 'lesson' ? assignment.lesson : assignment.homework;
    if (!file) { opening=true;status('Домашнее задание пока не назначено.',false);return true; }
    opening = true;
    openTemplate(mode,file,()=>identity()===studentId).catch(error=>{opening=false;status(error.message);});
    return true;
  }
  if (phase === 'cabinet' && mode !== 'cabinet') {
    // The protected intermediate cabinet resolves assignments without ever
    // becoming the visible document or accepting clicks/keyboard input.
    const loadingTimer=setTimeout(()=>{if(!opening)status('Не удалось загрузить назначение.');},16500);
    window.addEventListener('pagehide',()=>clearTimeout(loadingTimer),{once:true});
    status('Getting ready…',false);
    const home = document.querySelector('#fluenviaStudentAssignmentGate a');
    home?.remove();
  }
  window.FluenviaStudentRoutes=Object.freeze({mode,phase,source,openCabinet:(value,identity)=>openTemplate('cabinet',value,identity),confirmCabinet,decorate,
    preference,remember,status});
})();
