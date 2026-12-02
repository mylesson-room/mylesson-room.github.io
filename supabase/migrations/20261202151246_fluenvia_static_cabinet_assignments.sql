-- Seed from the verified cabinet settings at a8285a5013e50832d10f1c4c7a03ffe16b1bc8d4.
-- This is a read-only compatibility stage. Do not change live classroom paths
-- or derive homework from the lesson. The five dynamic courses keep their
-- original authoritative selection mechanisms.
create table public.gostudy_cabinet_assignments (
  room_id uuid primary key references public.gostudy_classroom_rooms(id) on delete cascade,
  lesson_path text not null check (lesson_path ~ '^[a-z0-9-]+[.]html$'),
  title text not null check (length(btrim(title)) between 1 and 300),
  homework_path text check (homework_path ~ '^[a-z0-9-]+[.]html$'),
  homework_title text,
  label text not null,
  aria_label text not null,
  duration text,
  updated_at timestamptz not null default now(),
  constraint cabinet_homework_pair check ((homework_path is null) = (homework_title is null))
);
alter table public.gostudy_cabinet_assignments enable row level security;
revoke all on table public.gostudy_cabinet_assignments from public, anon, authenticated;
grant select on table public.gostudy_cabinet_assignments to authenticated;
create policy cabinet_assignment_member_read on public.gostudy_cabinet_assignments for select to authenticated
using (exists (select 1 from public.gostudy_classroom_rooms r where r.id = room_id));
-- Abort rather than guess if the existing roster differs from the reviewed one.
do $seed$
declare inserted integer;
begin
  with defaults(course,lesson_path,title,homework_path,homework_title,label,aria_label,duration) as (values
    ('sports-b2', 'barcelona-appeal-b2-04.html', 'Inside the World''s Football Academies', 'barcelona-appeal-b2-04-homework.html', 'Homework · The Academy Director''s Report', 'B2 · 50 минут', 'Открыть урок 04 · Football Academies', '20 минут'),
    ('general-english-b1-stories', 'general-english-b1-stories-01.html', 'Would You Live Here? · Travel & Life', 'general-english-b1-stories-01-homework-02.html', 'The Two-Week Neighbourhood Trial', 'Перейти к уроку', 'Открыть урок General English · B1', '30–35 мин'),
    ('general-english-b1', 'general-english-b1-01.html', 'When are you free?', null, null, '50 минут', 'Открыть урок', null),
    ('business-ai', 'business-ai-b2c1-03.html', 'The Price of a Bad Decision: AI and Business Choices', 'business-ai-b2c1-03-homework.html', 'The Price of a Bad Decision: AI and Business Choices', 'Открыть урок', 'Открыть урок Business AI · B2–C1', '50'),
    ('country-house', 'country-house-travel-a2-05.html', 'The Little Joys of Travelling', 'country-house-travel-a2-05-homework-02.html', 'One Train, Two Stops', 'A2+ · 50 минут', 'Открыть новый урок', '22 минуты'),
    ('tiktok-a2', 'tiktok-a2.html', 'One More Video?', 'tiktok-a2-homework.html', 'What’s Going to Happen?', '50 минут', 'Открыть урок', '30–35 мин'),
    ('finance-b1', 'finance-b1-exchange-rate.html', 'The Payment That Changed Without Changing', 'finance-b1-ai-20261118-homework-02.html', 'Two Alerts, One Real Risk', '50 минут', 'Открыть урок', null),
    ('feed-b2', 'feed-b2-beyond-tourist-trail.html', 'Beyond the Tourist Trail', null, null, '50 минут', 'Открыть урок', null),
    ('first-sales', 'first-sales-c1-03.html', 'From Discovery to Value: The Follow-Up That Wins Trust', null, null, '50 минут', 'Открыть урок', null),
    ('pharma-c1', 'pharma-ai-evidence-c1-20261118.html', 'Can AI Really Invent New Medicines?', null, null, '50 минут', 'Открыть урок', null),
    ('engineering-c1', 'engineering-c1-01.html', 'AI in wind turbines and satellites', null, null, '50 минут', 'Войти на урок', null),
    ('ielts-reading', 'ielts-reading-04.html', 'After Dark: Who Owns the Night?', null, null, 'Reading 04 · 50 минут', 'Открыть новый урок', null),
    ('general-english-b2', 'general-english-b2-02.html', 'Could a Favourite Holiday Destination Become Home?', 'general-english-b2-02-homework.html', 'Could a Favourite Holiday Destination Become Home?', 'Открыть урок', 'Открыть урок 2 General English B2', '50 мин')
  ), matched as (
    select d.*, r.id as room_id, count(*) over (partition by d.course) as course_count
    from defaults d join public.gostudy_classroom_rooms r on r.course=d.course
  )
  insert into public.gostudy_cabinet_assignments(room_id,lesson_path,title,homework_path,homework_title,label,aria_label,duration)
  select room_id,lesson_path,title,homework_path,homework_title,label,aria_label,duration
  from matched where course_count=1;
  get diagnostics inserted = row_count;
  if inserted <> 13 then raise exception 'Expected exactly 13 reviewed assignments, got %',inserted; end if;
end $seed$;
create function public.gostudy_current_cabinet_assignments(p_student_id uuid)
returns table(student_id uuid, course text, lesson_path text, source text, title text,
  homework_path text, homework_title text, label text, aria_label text, duration text)
language sql stable security invoker set search_path = ''
as $$
  select r.student_id,r.course,a.lesson_path,'cabinet_assignment'::text,a.title,
    a.homework_path,a.homework_title,a.label,a.aria_label,a.duration
  from public.gostudy_cabinet_assignments a
  join public.gostudy_classroom_rooms r on r.id=a.room_id
  where r.student_id=p_student_id
  union all
  select o.student_id,o.course,o.lesson_path,o.source,
    null::text,null::text,null::text,null::text,null::text,null::text
  from public.gostudy_assignment_overrides(p_student_id) o
$$;
revoke all on function public.gostudy_current_cabinet_assignments(uuid) from public, anon, authenticated;
grant execute on function public.gostudy_current_cabinet_assignments(uuid) to authenticated;
comment on function public.gostudy_current_cabinet_assignments(uuid) is
'Read current cabinet assignments under caller RLS. For legacy dynamic sources metadata is resolved by the existing course adapter; null homework in those rows is not a deletion instruction.';
