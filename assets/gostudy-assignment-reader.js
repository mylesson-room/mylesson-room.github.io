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
  window.FluenviaAssignmentReader = Object.freeze({read});
})();
