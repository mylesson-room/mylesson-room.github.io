-- Single write gateway for existing, approved teacher lesson selectors.
-- Keep existing RLS, allow-lists, and Sweden's atomic room update intact.
create function public.gostudy_set_current_lesson(p_student_id uuid,p_course text,p_lesson_path text)
returns table(student_id uuid, lesson_path text)
language plpgsql security invoker set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_count integer;
begin
  if v_actor is null or p_student_id is null or p_student_id=v_actor or p_lesson_path is null then
    raise exception 'Not authorized to assign lesson' using errcode='42501';
  end if;
  if p_course='business-ai-finance' then
    return query update public.gostudy_finance_lesson_selection s
      set lesson_path=p_lesson_path,updated_at=now()
      where s.student_id=p_student_id and s.teacher_id=v_actor
      returning s.student_id,s.lesson_path;
  elsif p_course='art-b1' then
    return query update public.gostudy_art_lesson_selection s
      set lesson_path=p_lesson_path,updated_at=now()
      where s.student_id=p_student_id and s.teacher_id=v_actor
      returning s.student_id,s.lesson_path;
  elsif p_course='sweden-a2' then
    -- The legacy RPC is teacher-scoped, not student-scoped. Confirm its unique
    -- target before calling it; an accidental different student must fail.
    select count(*) into v_count from public.gostudy_sweden_lesson_selection s
      where s.teacher_id=v_actor;
    if v_count<>1 or not exists(select 1 from public.gostudy_sweden_lesson_selection s
      where s.teacher_id=v_actor and s.student_id=p_student_id) then
      raise exception 'Not authorized to assign Sweden lesson' using errcode='42501';
    end if;
    return query select s.student_id,s.lesson_path
      from public.gostudy_sweden_set_lesson(p_lesson_path) s
      where s.student_id=p_student_id;
  else
    raise exception 'Course does not support this selection yet' using errcode='22023';
  end if;
  get diagnostics v_count = row_count;
  if v_count<>1 then raise exception 'Assignment not confirmed' using errcode='42501'; end if;
end
$$;
revoke all on function public.gostudy_set_current_lesson(uuid,text,text) from public, anon, authenticated;
grant execute on function public.gostudy_set_current_lesson(uuid,text,text) to authenticated;
comment on function public.gostudy_set_current_lesson(uuid,text,text) is
'Existing teacher selectors only. Invoker rights, existing course constraints and atomic Sweden RPC; does not assign independent homework or change authorization.';
