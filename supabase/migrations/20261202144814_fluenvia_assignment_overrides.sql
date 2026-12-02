-- Read-only compatibility boundary for dynamic lesson selections.
-- Existing tables remain authoritative. Classroom paths are not generic
-- assignments; publishing a private lesson does not automatically assign it.
create function public.gostudy_assignment_overrides(p_student_id uuid)
returns table(student_id uuid, course text, lesson_path text, source text)
language sql stable security invoker set search_path = ''
as $$
  select s.student_id, 'business-ai-finance'::text, s.lesson_path, 'finance_selection'::text
    from public.gostudy_finance_lesson_selection s where s.student_id = p_student_id
  union all
  select s.student_id, 'art-b1'::text, s.lesson_path, 'art_selection'::text
    from public.gostudy_art_lesson_selection s where s.student_id = p_student_id
  union all
  select s.student_id, 'sweden-a2'::text,
    case when s.lesson_path = 'sweden-a2-02.html' then 'sweden-a2-02-michael.html' else s.lesson_path end,
    'sweden_selection'::text
    from public.gostudy_sweden_lesson_selection s where s.student_id = p_student_id
  union all
  select r.student_id, 'travel-a2'::text, r.lesson_path, 'travel_plan_room'::text
    from public.gostudy_classroom_rooms r where r.student_id = p_student_id
      and r.course = 'travel-a2' and r.lesson_path = 'travel-a2-change-of-plan.html'
  union all
  select l.student_id, 'english-placement'::text, l.slug || '.html', 'placement_published'::text
    from public.gostudy_private_lessons l where l.student_id = p_student_id
      and l.course = 'vietnam-a2' and l.slug = 'alla-apartment-a2-02' and l.published
$$;
revoke all on function public.gostudy_assignment_overrides(uuid) from public, anon, authenticated;
grant execute on function public.gostudy_assignment_overrides(uuid) to authenticated;
comment on function public.gostudy_assignment_overrides(uuid) is
  'Read-only dynamic assignment overrides; caller RLS applies. Missing row means use the existing cabinet default, not the classroom room path. Does not select or modify homework.';
