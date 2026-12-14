-- Availability is distinct from assignment. Content stays in scoped private lessons.
create table public.fluenvia_teacher_lesson_options (
  room_id uuid not null references public.gostudy_classroom_rooms(id) on delete cascade,
  lesson_path text not null check (lesson_path ~ '^[a-z0-9-]+[.]html$'),
  display_name text not null check (length(btrim(display_name)) between 1 and 100),
  title text not null check (length(btrim(title)) between 1 and 300),
  primary key (room_id, lesson_path)
);
alter table public.fluenvia_teacher_lesson_options enable row level security;
revoke all on public.fluenvia_teacher_lesson_options from public,anon,authenticated;
grant select on public.fluenvia_teacher_lesson_options to authenticated;
create policy fluenvia_options_teacher_read on public.fluenvia_teacher_lesson_options
for select to authenticated using (exists (
  select 1 from public.gostudy_classroom_rooms r
  where r.id=room_id and r.teacher_id=(select auth.uid())
));
alter table public.gostudy_art_lesson_selection
  drop constraint gostudy_art_lesson_selection_lesson_path_check,
  add constraint gostudy_art_lesson_selection_lesson_path_check
    check (lesson_path in ('art-b1-03.html','art-b1-04.html','art-b1-05.html','art-b1-06.html','art-b1-07.html','art-b1-08.html'));
create function public.fluenvia_teacher_next_lessons()
returns table(room_id uuid,student_id uuid,lesson_path text,display_name text,title text,current_path text)
language sql stable security invoker set search_path=''
as $$
  select o.room_id,r.student_id,o.lesson_path,o.display_name,o.title,coalesce(ar.lesson_path,a.lesson_path)
  from public.fluenvia_teacher_lesson_options o
  join public.gostudy_classroom_rooms r on r.id=o.room_id
  join public.gostudy_private_lessons p on p.slug=left(o.lesson_path,-5)
    and p.course=r.course and p.student_id=r.student_id and p.teacher_id=r.teacher_id and p.published
  left join public.gostudy_cabinet_assignments a on a.room_id=r.id
  left join public.gostudy_art_lesson_selection ar on r.course='art-b1' and ar.student_id=r.student_id and ar.teacher_id=r.teacher_id
  where r.teacher_id=(select auth.uid())
  order by o.display_name,o.title;
$$;
create function public.fluenvia_assign_next_lesson(p_room_id uuid,p_lesson_path text)
returns table(room_id uuid,lesson_path text)
language plpgsql security definer set search_path=''
as $$
declare
  actor uuid := (select auth.uid());
  target record;
  written integer;
begin
  if actor is null then raise exception 'Assignment denied' using errcode='42501'; end if;
  select r.id,r.student_id,r.course,o.title into target
  from public.gostudy_classroom_rooms r
  join public.fluenvia_teacher_lesson_options o on o.room_id=r.id
  join public.gostudy_private_lessons p on p.slug=left(o.lesson_path,-5)
    and p.course=r.course and p.student_id=r.student_id and p.teacher_id=r.teacher_id and p.published
  where r.id=p_room_id and r.teacher_id=actor and r.student_id<>actor and o.lesson_path=p_lesson_path
  for update of r;
  if not found then raise exception 'Assignment denied' using errcode='42501'; end if;
  if target.course='art-b1' then
    update public.gostudy_art_lesson_selection ar set lesson_path=p_lesson_path,updated_at=now()
      where ar.student_id=target.student_id and ar.teacher_id=actor;
  else
    update public.gostudy_cabinet_assignments a
      set lesson_path=p_lesson_path,title=target.title,aria_label='Открыть урок · '||target.title,updated_at=now()
      where a.room_id=target.id;
  end if;
  get diagnostics written=row_count;
  if written<>1 then raise exception 'Assignment not confirmed' using errcode='42501'; end if;
  return query select target.id,p_lesson_path;
end;
$$;
revoke all on function public.fluenvia_teacher_next_lessons() from public,anon,authenticated;
revoke all on function public.fluenvia_assign_next_lesson(uuid,text) from public,anon,authenticated;
grant execute on function public.fluenvia_teacher_next_lessons() to authenticated;
grant execute on function public.fluenvia_assign_next_lesson(uuid,text) to authenticated;
notify pgrst,'reload schema';
