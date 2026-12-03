/* Isolated live-class state pilot. No production imports; no auth, storage or DOM side effects. */
function createLiveLessonState({studentId, sessionId, allowedLessonIds, initialLessonId, initialRevision=0}) {
  if (typeof studentId!=="string" || !studentId || typeof sessionId!=="string" || !sessionId) throw new Error("Missing authenticated session context");
  const allowed=new Set(allowedLessonIds);
  if (!allowed.has(initialLessonId) || typeof initialLessonId!=="string" || !Number.isSafeInteger(initialRevision) || initialRevision<0) throw new Error("Invalid initial lesson");
  let active=Object.freeze({lessonId:initialLessonId,revision:initialRevision});
  let desired=active, pending=null, serial=0;
  const view=()=>({active:{...active},desired:{...desired},loading:pending!==null});
  const inSession=event=>event?.studentId===studentId && event?.sessionId===sessionId && event?.mode==="lesson";
  function prepare(event, verifiedRole) {
    // verifiedRole must be derived by the integration adapter from authenticated server state, never from event payload.
    if (verifiedRole!=="teacher" || !inSession(event) || event.kind!=="lesson-switch" || !allowed.has(event.lessonId) || !Number.isSafeInteger(event.revision) || event.revision<0) return null;
    if (event.revision<desired.revision || (event.revision===desired.revision && (event.lessonId!==desired.lessonId || pending || active.revision===desired.revision))) return null;
    desired=Object.freeze({lessonId:event.lessonId,revision:event.revision});
    pending=Object.freeze({...desired,token:++serial});
    return pending;
  }
  function commit(ticket) {
    if (!ticket || ticket!==pending) return false;
    active=desired;
    pending=null;
    return true;
  }
  function fail(ticket) {
    if (!ticket || ticket!==pending) return false;
    pending=null;
    return true;
  }
  function acceptsPage(event) {
    // No navigation during loading, no replay from an earlier activation, no homework events.
    return !pending && active.revision===desired.revision && inSession(event) && event.kind==="page" && event.lessonId===active.lessonId && event.revision===active.revision;
  }
  function acceptsAnswer(event) {
    // Late answers can be persisted under their original canonical lesson; never paint them into the wrong workbook.
    return !pending && active.revision===desired.revision && inSession(event) && event.kind==="answer" && event.lessonId===active.lessonId && event.revision===active.revision;
  }
  return Object.freeze({view,prepare,commit,fail,acceptsPage,acceptsAnswer});
}
if (typeof module === 'object' && module.exports) module.exports = {createLiveLessonState};
else if (typeof window !== 'undefined') window.GoStudyLiveLessonState = {createLiveLessonState};
