/* Four bounded diagnostics fields. No account/session, page URL or raw errors. */
(() => {
  'use strict';
  const url = 'https://kawfqlohguwvmmplvrny.supabase.co/rest/v1/rpc/fluenvia_report_technical_failure';
  const key = 'sb_publishable_aAZxKwYpLcIXAjCiN5lBSg_qdFxvYwL';
  const codes = new Map([
    ['login', new Set(['timeout','network','service'])],
    ['cabinet', new Set(['timeout'])],
    ['startup', new Set(['timeout'])],
    ['homework', new Set(['timeout'])],
    ['lesson', new Set(['timeout','service','unavailable'])],
    ['video', new Set(['V1','V2','V3','V4','V5','V6','V7'])],
  ]);
  const seen = new Set();
  function browser() {
    const ua = navigator.userAgent || '';
    if (/Edg(?:e|A|iOS)?\//.test(ua)) return 'edge';
    if (/Firefox\/|FxiOS\//.test(ua)) return 'firefox';
    if (/Chrome\/|CriOS\//.test(ua)) return 'chrome';
    if (/Version\/.*Safari\//.test(ua)) return 'safari';
    return 'other';
  }
  function report(stage, code, elapsed) {
    if (!codes.get(stage)?.has(code) || !Number.isFinite(elapsed) || navigator.onLine === false) return;
    const dedupe = stage + ':' + code;
    if (seen.has(dedupe)) return;
    seen.add(dedupe);
    try {
      void fetch(url, {
        method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true,
        headers: { apikey: key, 'Content-Type':'application/json' },
        body: JSON.stringify({p_stage:stage,p_code:code,p_browser:browser(),p_wait:Math.max(0,Math.min(45,Math.round(elapsed / 1000)))}),
      }).catch(() => {});
    } catch { /* Diagnostics must not change application behaviour. */ }
  }
  window.FluenviaDiagnostics = {report};
})();
