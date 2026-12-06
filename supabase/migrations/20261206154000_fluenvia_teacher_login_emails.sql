-- Auth email is the current login. The existing public invoker wrapper keeps
-- its authenticated-only grant; expand its private lookup to include the
-- primary teacher's centrally assigned courses and separate finance room.
create or replace function gostudy_private.gostudy_teacher_student_emails()
returns table(id uuid, email text)
language sql stable security definer set search_path = ''
as $$
  with me as (
    select auth.uid() as id
    where exists (
      select 1 from public.gostudy_my_destinations() d where d.course='teacher'
    )
  ),
  assigned as (
    select s.student_id from gostudy_private.travel_a2_students s join me on s.teacher_id=me.id
    union select s.student_id from gostudy_private.finance_b1_students s join me on s.teacher_id=me.id
    union select s.student_id from public.gostudy_feed_b2_roster s join me on s.teacher_id=me.id
    union select s.student_id from public.gostudy_first_sales_roster s join me on s.teacher_id=me.id
    union select s.student_id from public.gostudy_pharma_c1_roster s join me on s.teacher_id=me.id
    union select s.student_id from public.gostudy_tiktok_a2_roster s join me on s.teacher_id=me.id
    union select s.student_id from gostudy_private.lesson_course_students s join me on s.teacher_id=me.id
    union select s.student_id from public.gostudy_finance_room s join me on s.teacher_id=me.id
  )
  select u.id, u.email::text
  from auth.users u
  join assigned on assigned.student_id=u.id
  where u.deleted_at is null
    and nullif(pg_catalog.btrim(u.email),'') is not null
    and u.id <> (select id from me);
$$;

revoke all on function gostudy_private.gostudy_teacher_student_emails() from public, anon;
grant execute on function gostudy_private.gostudy_teacher_student_emails() to authenticated;
