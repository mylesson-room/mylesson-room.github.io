/* Shared read-only assignment resolver. Existing backend RLS is authoritative.
 * Never infer a lesson from a room path, or a homework from a lesson.
 */
(() => {
  'use strict';
  async function read(request,studentId,course) {
    if(typeof request !== 'function' || !studentId || !course) throw new TypeError('Missing assignment context');
    const query = new URLSearchParams({p_student_id:studentId});
    const response = await request('/rest/v1/rpc/gostudy_assignment_overrides?'+query);
    if(!response?.ok || !Array.isArray(response.data)) throw Error('Не удалось прочитать назначение.');
    const rows = response.data.filter(row=>row.student_id===studentId && row.course===course);
    if(rows.length>1) throw Error('Неоднозначное назначение.');
    const row = rows[0];
    if(row && (typeof row.lesson_path!=='string'||!row.lesson_path.endsWith('.html'))) throw Error('Некорректное назначение.');
    return row || null;
  }
  // The new RPC also returns metadata for centrally stored fixed assignments.
  // Keep dynamic adapters on their proven read endpoint during this transition.
  async function readCurrent(request,studentId,course) {
    if(typeof request !== 'function' || !studentId || !course) throw new TypeError('Missing assignment context');
    const response = await request('/rest/v1/rpc/gostudy_current_cabinet_assignments?'+new URLSearchParams({p_student_id:studentId}));
    if(!response?.ok || !Array.isArray(response.data)) throw Error('Не удалось прочитать назначение.');
    const rows=response.data.filter(row=>row.student_id===studentId&&row.course===course);
    const fixed=rows.filter(row=>row.source==='cabinet_assignment');
    const candidates=fixed.length ? fixed : rows;
    if(candidates.length>1) throw Error('Неоднозначное назначение.');
    return candidates[0]||null;
  }
  function fixedPatch(row) {
    if(!row || row.source!=='cabinet_assignment') return null;
    const validPath=p=>typeof p==='string'&&/^[a-z0-9-]+[.]html$/.test(p);
    if(!validPath(row.lesson_path)||typeof row.title!=='string'||!row.title.trim()||
      (row.homework_path!==null&&(!validPath(row.homework_path)||typeof row.homework_title!=='string'||!row.homework_title.trim()))||
      (row.homework_path===null&&row.homework_title!==null)) throw Error('Некорректное назначение.');
    return {lesson:row.lesson_path,title:row.title,homework:row.homework_path,
      homeworkTitle:row.homework_title||'',label:row.label,ariaLabel:row.aria_label,duration:row.duration};
  }
  // Call only after the existing authorization mechanism grants access.
  // Preserve the last valid displayed assignment during an outage.
  async function refreshFixed(request,studentId,course) {
    if(!course||document.body.dataset.centralAssignmentCourse!==course||!window.FluenviaAssignmentView) return false;
    const row=await readCurrent(request,studentId,course);
    const patch=fixedPatch(row);
    if(!patch)return false;
    window.FluenviaAssignmentView.apply(patch);
    document.body.dataset.assignmentSource='cabinet_assignment';
    if(document.body.hasAttribute('data-fluenvia-clean-cabinet') && window.GoStudyPrivateAccess?.userId()===studentId){
      window.FluenviaCleanLessonRoute?.confirmCabinet(studentId,patch.lesson,()=>window.GoStudyPrivateAccess?.userId());
    }
    return true;
  }
  async function write(request,studentId,course,lessonPath) {
    if(typeof request!=='function'||!studentId||!course||typeof lessonPath!=='string'||!/^[a-z0-9-]+[.]html$/.test(lessonPath))
      throw Error('Некорректное назначение.');
    const response=await request('/rest/v1/rpc/gostudy_set_current_lesson',{
      method:'POST',body:{p_student_id:studentId,p_course:course,p_lesson_path:lessonPath}
    });
    if(!response?.ok||!Array.isArray(response.data)||response.data.length!==1||
      response.data[0].student_id!==studentId||response.data[0].lesson_path!==lessonPath)
      throw Error('Сервер не подтвердил назначение.');
    return response.data[0];
  }
  window.FluenviaAssignmentReader = Object.freeze({read,readCurrent,fixedPatch,refreshFixed,write});
})();
