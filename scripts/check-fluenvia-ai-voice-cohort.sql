-- Run on a clean disposable PostgreSQL only: psql -v ON_ERROR_STOP=1 -f scripts/check-fluenvia-ai-voice-cohort.sql
create role anon;
create role authenticated;
create role service_role;
create schema auth;
create schema gostudy_private;
create schema fluenvia_ai_private;
create table auth.users(id uuid primary key, role text default 'authenticated', deleted_at timestamptz,is_anonymous bool default false,banned_until timestamptz);
create table gostudy_private.travel_a2_students(student_id uuid,teacher_id uuid);
create table gostudy_private.finance_b1_students(like gostudy_private.travel_a2_students);
create table public.gostudy_feed_b2_roster(like gostudy_private.travel_a2_students);
create table public.gostudy_first_sales_roster(like gostudy_private.travel_a2_students);
create table public.gostudy_pharma_c1_roster(like gostudy_private.travel_a2_students);
create table public.gostudy_tiktok_a2_roster(like gostudy_private.travel_a2_students);
create table gostudy_private.lesson_course_students(student_id uuid,course text);
create table gostudy_private.classroom_co_teachers(teacher_id uuid);
create table fluenvia_ai_private.voice_quota(actor uuid,utc_day date,calls integer,last_call timestamptz,primary key(actor,utc_day));
create table fluenvia_ai_private.voice10_watchdog(ticket uuid primary key default gen_random_uuid(),actor uuid,started_at timestamptz,expires_at timestamptz,call_id text,nonce text,public_anon_jwt text,due_at timestamptz,finished_at timestamptz);
create function fluenvia_ai_private.is_olga_voice10_actor(uuid) returns boolean language sql stable as $$select $1='00000000-0000-0000-0000-000000000007'::uuid$$;
\ir ../supabase/migrations/20261216235900_fluenvia_ai_voice_cohort_admission.sql
insert into auth.users(id) select ('00000000-0000-0000-0000-00000000000'||i)::uuid from generate_series(1,9) g(i);
insert into gostudy_private.lesson_course_students select id,'art-b1' from auth.users where id::text not like '%9';
update auth.users set is_anonymous=true where id::text like '%5';
update auth.users set banned_until=now()+ interval '1 day' where id::text like '%8';
insert into gostudy_private.classroom_co_teachers values ('00000000-0000-0000-0000-000000000004');
insert into gostudy_private.travel_a2_students values ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000006');
do $$
declare t1 uuid; t2 uuid; a uuid; str text; jwt text;
begin
  if has_function_privilege('anon','public.fluenvia_ai_take_cohort_voice10_call(uuid)','EXECUTE')
     or has_function_privilege('authenticated','public.fluenvia_ai_register_cohort_voice10_call(uuid,text,text,text)','EXECUTE')
     or not has_function_privilege('service_role','public.fluenvia_ai_take_cohort_voice10_call(uuid)','EXECUTE')
  then raise exception 'bad grants'; end if;
  if public.fluenvia_ai_take_cohort_voice10_call('00000000-0000-0000-0000-000000000001') is not null then raise exception 'gate was not off'; end if;
  update fluenvia_ai_private.voice_cohort_gate set enabled=true;
  foreach str in array array['4','5','6','7','8','9'] loop
    a:=('00000000-0000-0000-0000-00000000000'||str)::uuid;
    if public.fluenvia_ai_take_cohort_voice10_call(a) is not null then raise exception 'ineligible actor admitted'; end if;
  end loop;
  t1:=public.fluenvia_ai_take_cohort_voice10_call('00000000-0000-0000-0000-000000000001');
  if t1 is null then raise exception 'eligible actor blocked'; end if;
  if not exists (select 1 from fluenvia_ai_private.voice10_watchdog where ticket=t1 and call_id is null and expires_at-started_at=interval '60 seconds')
    then raise exception 'unexpected pending watchdog row'; end if;
  t2:=public.fluenvia_ai_take_cohort_voice10_call('00000000-0000-0000-0000-000000000002');
  if t2 is null or public.fluenvia_ai_take_cohort_voice10_call('00000000-0000-0000-0000-000000000003') is null
    then raise exception 'independent third learner was incorrectly blocked'; end if;
  if public.fluenvia_ai_take_cohort_voice10_call('00000000-0000-0000-0000-000000000001') is not null then raise exception 'per-learner cooldown failed'; end if;
  jwt:='header.'||translate(encode(convert_to('{"role":"anon","ref":"kawfqlohguwvmmplvrny"}','UTF8'),'base64'),'+/=','-_')||'.signature';
  update fluenvia_ai_private.voice10_watchdog set expires_at=now()-interval '1 seconds' where ticket=t2;
  if public.fluenvia_ai_register_cohort_voice10_call(t2,'rtc_fake',repeat('a',64),jwt) then raise exception 'expired ticket registered'; end if;
  if not public.fluenvia_ai_register_cohort_voice10_call(t1,'rtc_fake',repeat('a',64),jwt) then raise exception 'eligible ticket did not register'; end if;
  if public.fluenvia_ai_register_cohort_voice10_call(t1,'rtc_fake_again',repeat('b',64),jwt) then raise exception 'registered ticket replayed'; end if;
end $$;
