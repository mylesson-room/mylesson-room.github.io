# Michael live lesson switching — pilot, phase 1

Status: isolated state core only; not wired into existing lessons; no production release.

## Existing implementation
- `student-business-ai-finance.html` and `assets/gostudy-finance-assignment.js`: current cabinet assignment is independent of an active live class; do not overwrite it when switching in class.
- `business-ai-finance-b2-02.html` and `business-ai-finance-b2-02-new.html` share the same canonical workbook key; NEW is a presentation variant, not separate answers.
- `business-ai-finance-b2-03.html` loads protected content through `gostudy-finance-private-lesson.js`; preserve authenticated access and RLS.
- `gostudy-v1-lesson.js` creates video/chat and material together; `gostudy-v1-workbook.js` binds page and answer listeners to the document and global config; `gostudy-finance-live.js` uses periodic polling and pageScope. Re-running these scripts without disposal is not safe.
- `gostudy-jaas-video.js` explicitly keeps the original Jitsi iframe mounted. Do not reparent or reconstruct it on switch.

## Integration sequence
1. Establish a server-authorized active session for one teacher/student pair; separate from current cabinet assignment. Determine allowed canonical lesson IDs from actual authorized assignments, not URL input. NEW shares the canonical ID with lesson 2.
2. Separate persistent shell (Jitsi, chat, dictionary) and replaceable workbook. Extract mount/unmount lifecycle from the current workbook; ensure handlers, polling and timers are cleaned up, and flush acknowledged pending answers before leaving. Do not replace the document or video iframe.
3. Implement atomic teacher-only server switch with monotonically increasing revision and server-side room checks. Authorize both reading and writing; do not trust a client-reported role. Scope navigation and answers by student, session, canonical lesson, mode and revision. Do not accept legacy unscoped events in the pilot. Preserve late answers under their original storage key without rendering into a different workbook.
4. On switch, load and validate the target under existing authorization, retain old view until the new workbook is ready, prevent obsolete responses from mounting, display retry on failure. Keep video connected. On reconnect, get the current server state before consuming incremental events.
5. Add a teacher-only chooser in the existing header, with an explicit loading/error state. Student follows the teacher; existing free page navigation remains within the active workbook. Do not modify the cabinet assignment or homework.
6. Browser acceptance: two independent authenticated browsers, actual Jitsi call, both directions of switches, answers preserved after revisiting, failed loads/reconnects, rapid switching, homework open in a third browser, other student isolated, mobile layout. Check NEW and lesson 2 share progress. No rollout before pilot approval.

## Current verification
The standalone state module and 20 in-memory assertions cover session/mode boundaries, allowed IDs, role, revisions, failed loads and stale completions. They do not test real authentication, network, storage, DOM, video, or teacher/student synchronization. No changes to the existing pages or Supabase schema in this draft.
