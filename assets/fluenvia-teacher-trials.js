(() => {
  'use strict';
  const panel = document.getElementById('teacher-trial-bookings');
  const dashboard = document.getElementById('teacher-dashboard');
  const logout = document.getElementById('teacher-signout');
  const ownerDigest = panel?.dataset.ownerDigest;
  if (!dashboard || !/^[\da-f]{64}$/i.test(ownerDigest || '') || !globalThis.crypto?.subtle) return;

  const list = panel.querySelector('[data-trial-list]');
  const status = panel.querySelector('[data-trial-status]');
  const reload = panel.querySelector('[data-trial-reload]');
  const more = panel.querySelector('[data-trial-more]');
  const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle:'medium', timeStyle:'short' });
  const size = 25;
  let generation = 0, started = false, busy = false, offset = 0, signedOut = false;
  const api = () => window.GoStudyTeacherAuth;
  let ownerMatch = null, pendingId = null;
  const verified = () => !signedOut && !dashboard.hidden && !!ownerMatch && api()?.userId() === ownerMatch;

  function clear() {
    ++generation;
    started = busy = false;
    offset = 0;
    panel.hidden = more.hidden = true;
    status.textContent = '';
    list.replaceChildren();
    reload.disabled = more.disabled = false;
  }

  function entry(row) {
    const item = document.createElement('li');
    const name = document.createElement('strong');
    const contact = document.createElement('span');
    const when = document.createElement('time');
    name.textContent = typeof row?.name === 'string' ? row.name : '—';
    const contacts = [['WhatsApp',row?.whatsapp], ['Telegram',row?.telegram]];
    contacts.forEach(([label,value])=>{
      if(typeof value!=='string'||!value.trim())return;
      const line=document.createElement('span');
      line.textContent=label+': '+value;
      contact.append(line);
    });
    if(!contact.childElementCount) contact.textContent='Контакт не указан';
    contact.className='trial-contact-lines';
    const date = typeof row?.created_at === 'string' ? new Date(row.created_at) : null;
    if (date && Number.isFinite(date.valueOf())) {
      when.dateTime = date.toISOString();
      when.textContent = dateFormat.format(date);
    } else when.textContent = 'Время не указано';
    item.append(name, contact, when);
    return item;
  }

  async function load(append = false) {
    if (busy || !verified()) return;
    const auth = api(), ticket = ++generation;
    const current = () => ticket === generation && verified() && api() === auth;
    busy = started = true;
    reload.disabled = more.disabled = true;
    const pageOffset = append ? offset : 0;
    if (!append) { list.replaceChildren(); more.hidden = true; }
    if (append) panel.hidden = false;
    status.textContent = 'Загружаем заявки…';
    try {
      const token = await auth.token();
      if (!current()) return;
      if (!token) { clear(); return; }
      const params = new URLSearchParams({
        select:'id,name,whatsapp,telegram,created_at', order:'created_at.desc,id.desc',
        limit:String(size+1), offset:String(pageOffset)
      });
      const result = await auth.request('/rest/v1/fluenvia_trial_bookings?' + params, {method:'GET'}, token);
      if (!current()) return;
      if ([401, 403].includes(result?.status)) { clear(); started = true; return; }
      if (!result?.ok || !Array.isArray(result.data)) throw Error('unavailable');
      const page = result.data.slice(0,size).map(entry);
      panel.hidden = false;
      list.append(...page);
      offset = pageOffset + page.length;
      more.hidden = result.data.length <= size;
      status.textContent = offset ? '' : 'Пока нет заявок.';
    } catch {
      if (current()) { panel.hidden = false; status.textContent = 'Не удалось загрузить заявки. Попробуйте ещё раз.'; }
    } finally {
      if (current()) { busy = false; reload.disabled = more.disabled = false; }
    }
  }

  function sync() {
    if (signedOut || dashboard.hidden || !api()?.userId()) { ownerMatch=null; pendingId=null; clear(); return; }
    const id=api().userId();
    if(verified()){ if(!started)void load(); return; }
    if(pendingId===id)return;
    clear();ownerMatch=null;pendingId=id;
    crypto.subtle.digest('SHA-256',new TextEncoder().encode('fluenvia-trial-owner:'+id.toLowerCase())).then(buf=>{
      const hash=Array.from(new Uint8Array(buf),byte=>byte.toString(16).padStart(2,'0')).join('');
      if(!signedOut&&!dashboard.hidden&&api()?.userId()===id&&hash===ownerDigest){ ownerMatch=id; if(!started)void load(); }
    }).catch(()=>{});
  }
  reload.addEventListener('click', () => load());
  more.addEventListener('click', () => load(true));
  logout?.addEventListener('click', () => { signedOut = true; clear(); }, {capture:true});
  window.addEventListener('pagehide', () => { pendingId=null;ownerMatch=null;clear(); });
  window.addEventListener('pageshow', sync);
  new MutationObserver(sync).observe(dashboard, {attributes:true,attributeFilter:['hidden']});
  document.addEventListener('gostudy-teacher-confirmed', sync);
  sync();
})();
