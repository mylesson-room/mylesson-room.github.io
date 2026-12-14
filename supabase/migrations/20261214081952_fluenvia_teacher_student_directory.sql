-- Derive the allowed account set from the existing teacher-only, ownership-checked
-- readers. Display metadata is not used in any authorization or enrollment decision.
create or replace function gostudy_private.gostudy_teacher_student_directory()
returns table(id uuid, email text, display_name text, without_course boolean)
language sql stable security definer set search_path = ''
as $$
  with assigned as (
    select a.id from gostudy_private.gostudy_teacher_student_emails() a
  ), without_course as (
    select n.id from gostudy_private.gostudy_students_without_course() n
  ), allowed as (
    select a.id from assigned a
    union
    select n.id from without_course n
  )
  select student.id, student.email::text,
    case when pg_catalog.jsonb_typeof(student.raw_user_meta_data -> 'display_name') = 'string'
      then nullif(pg_catalog.left(pg_catalog.btrim(student.raw_user_meta_data ->> 'display_name'),80),'')
      else null end,
    exists (select 1 from without_course n where n.id = student.id)
      and not exists (select 1 from assigned a where a.id = student.id)
  from allowed
  join auth.users student on student.id = allowed.id
  where student.deleted_at is null
    and student.id <> (select auth.uid())
    and exists (select 1 from public.gostudy_my_destinations() d where d.course = 'teacher')
  order by student.email, student.id;
$$;

revoke all on function gostudy_private.gostudy_teacher_student_directory() from public, anon, authenticated;
grant execute on function gostudy_private.gostudy_teacher_student_directory() to authenticated;

create or replace function public.gostudy_teacher_student_directory()
returns table(id uuid, email text, display_name text, without_course boolean)
language sql stable security invoker set search_path = ''
as $$
  select * from gostudy_private.gostudy_teacher_student_directory();
$$;

revoke all on function public.gostudy_teacher_student_directory() from public, anon, authenticated;
grant execute on function public.gostudy_teacher_student_directory() to authenticated;

comment on function public.gostudy_teacher_student_directory() is
  'Returns login and optional display name for the caller’s authorized students only.';
