begin;
-- Separate cohort gate; existing pilot RPCs, quotas and teardown are untouched.
create table fluenvia_ai_private.voice_cohort_gate (
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default false
);
insert into fluenvia_ai_private.voice_cohort_gate default values;
create table fluenvia_ai_private.voice_cohort_reservation (
 ticket uuid primary key,
 started_at timestamptz not null
);
create index on fluenvia_ai_private.voice_cohort_reservation(started_at);
alter table fluenvia_ai_private.voice_cohort_gate enable row level security;
alter table fluenvia_ai_private.voice_cohort_reservation enable row level security;
revoke all on fluenvia_ai_private.voice_cohort_gate,fluenvia_ai_private.voice_cohort_reservation from public,anon,authenticated,service_role;

-- Explicit actor equivalent of gostudy_my_destinations, callable only internally.
-- Do not synthesize a JWT or mutate request claims.
CREATE FUNCTION fluenvia_ai_private.cohort_voice_courses(p_actor uuid)
 RETURNS TABLE(course text)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  with me as (select u.id from auth.users u where u.id=p_actor and u.role='authenticated' and u.deleted_at is null and u.is_anonymous is not true and (u.banned_until is null or u.banned_until<=pg_catalog.now()))
  select 'travel-a2' from me where exists (
    select 1 from gostudy_private.travel_a2_students s where s.student_id=me.id
  )
  union all
  select 'finance-b1' from me where exists (
    select 1 from gostudy_private.finance_b1_students s where s.student_id=me.id
  )
  union all
  select 'feed-b2' from me where exists (
    select 1 from public.gostudy_feed_b2_roster s where s.student_id=me.id
  )
  union all
  select 'first-sales' from me where exists (
    select 1 from public.gostudy_first_sales_roster s where s.student_id=me.id
  )
  union all
  select 'pharma-c1' from me where exists (
    select 1 from public.gostudy_pharma_c1_roster s where s.student_id=me.id
  )
  union all
  select 'tiktok-a2' from me where exists (
    select 1 from public.gostudy_tiktok_a2_roster s where s.student_id=me.id
  )
  union all
  select a.course from me join gostudy_private.lesson_course_students a on a.student_id=me.id
  union all
  select 'teacher' from me where
       exists (select 1 from gostudy_private.travel_a2_students s where s.teacher_id=me.id)
    or exists (select 1 from gostudy_private.finance_b1_students s where s.teacher_id=me.id)
    or exists (select 1 from public.gostudy_feed_b2_roster s where s.teacher_id=me.id)
    or exists (select 1 from public.gostudy_first_sales_roster s where s.teacher_id=me.id)
    or exists (select 1 from public.gostudy_pharma_c1_roster s where s.teacher_id=me.id)
    or exists (select 1 from public.gostudy_tiktok_a2_roster s where s.teacher_id=me.id)
  union all
  select 'teacher-assigned' from me where exists (
    select 1 from gostudy_private.classroom_co_teachers a where a.teacher_id=me.id
  );
$function$
;
revoke all on function fluenvia_ai_private.cohort_voice_courses(uuid) from public,anon,authenticated,service_role;
create function fluenvia_ai_private.is_voice_cohort_actor(p_actor uuid) returns boolean
language sql stable set search_path = ''
as $$
 with roles as (select course from fluenvia_ai_private.cohort_voice_courses(p_actor))
 select not fluenvia_ai_private.is_olga_voice10_actor(p_actor)
   and not exists(select 1 from roles where course in ('teacher','teacher-assigned'))
   and exists(select 1 from roles where course in (
     'business-ai-finance','engineering-c1','general-english-b2','sports-b2',
     'general-english-b1-stories','general-english-b1','country-house','business-ai',
     'art-b1','ielts-reading','english-placement','sweden-a2','travel-a2','finance-b1',
     'tiktok-a2','feed-b2','first-sales','pharma-c1','general-english-a1'));
$$;
revoke all on function fluenvia_ai_private.is_voice_cohort_actor(uuid) from public,anon,authenticated,service_role;

CREATE FUNCTION public.fluenvia_ai_take_cohort_voice10_call(p_actor uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_at timestamptz := pg_catalog.clock_timestamp(); v_ticket uuid; v_taken integer;
begin
  -- Lock order: global cohort, gate row, then the existing learner lock.
  perform pg_catalog.pg_advisory_xact_lock(674523101, 761409);
  perform 1 from fluenvia_ai_private.voice_cohort_gate where singleton and enabled for share;
  if not found or not fluenvia_ai_private.is_voice_cohort_actor(p_actor) then return null; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_actor::text, 6196012));
  v_at := pg_catalog.clock_timestamp();
  delete from fluenvia_ai_private.voice_cohort_reservation where started_at < v_at - interval '2 days';
  -- Conservative maxima: six reservations rolling 24h; at most two starts rolling
  -- 12min (longer than the 10m call and watchdog's 610s deadline).
  if (select count(*) from fluenvia_ai_private.voice_cohort_reservation where started_at>v_at-interval '24 hours') >= 6
     or (select count(*) from fluenvia_ai_private.voice_cohort_reservation where started_at>v_at-interval '12 minutes') >= 2
  then return null; end if;
  -- The immediately previous UTC day is also checked, so midnight does not
  -- reset the exclusivity timer. Existing voice_quota remains authoritative.
  if exists(select 1 from fluenvia_ai_private.voice_quota
      where actor=p_actor and utc_day >= (v_at at time zone 'UTC')::date - 1
        and last_call > v_at - interval '12 minutes') then return null; end if;
  insert into fluenvia_ai_private.voice_quota as q(actor,utc_day,calls,last_call)
    values (p_actor,(v_at at time zone 'UTC')::date,1,v_at)
  on conflict (actor,utc_day) do update set calls=q.calls+1,last_call=v_at
    where q.calls<3 and q.last_call<=v_at-interval '12 minutes'
  returning 1 into v_taken;
  if v_taken is null then return null; end if;
  insert into fluenvia_ai_private.voice10_watchdog(actor,started_at,expires_at)
    values(p_actor,v_at,v_at+interval '60 seconds') returning ticket into v_ticket;
  insert into fluenvia_ai_private.voice_cohort_reservation(ticket,started_at) values(v_ticket,v_at);
  return v_ticket;
end $function$
;
CREATE FUNCTION public.fluenvia_ai_register_cohort_voice10_call(p_ticket uuid, p_call_id text, p_nonce text, p_public_anon_jwt text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_claims jsonb; v_segment text; v_at timestamptz; v_rows integer;
begin
  if p_ticket is null or p_call_id is null or p_call_id !~ '^rtc_[a-zA-Z0-9_-]{1,160}$'
     or p_nonce is null or p_nonce !~ '^[0-9a-f]{64}$' or p_public_anon_jwt is null
     or length(p_public_anon_jwt)>2048
     or p_public_anon_jwt !~ '^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$' then return false; end if;
  v_segment:=pg_catalog.translate(pg_catalog.split_part(p_public_anon_jwt,'.',2),'-_','+/');
  begin
    v_claims:=pg_catalog.convert_from(pg_catalog.decode(
      v_segment||pg_catalog.repeat('=',(4-length(v_segment)%4)%4),'base64'),'UTF8')::jsonb;
  exception when others then
    return false;
  end;
  -- This is a role/type guard, not auth: the gateway verifies JWT signature.
  -- In particular do not accidentally copy or persist the service-role JWT.
  if v_claims->>'role' is distinct from 'anon'
     or v_claims->>'ref' is distinct from 'kawfqlohguwvmmplvrny' then return false; end if;
  v_at:=pg_catalog.clock_timestamp();
  perform 1 from fluenvia_ai_private.voice_cohort_gate where singleton and enabled for share;
  if not found then return false; end if;
  update fluenvia_ai_private.voice10_watchdog w set call_id=p_call_id,nonce=p_nonce,
      public_anon_jwt=p_public_anon_jwt,due_at=v_at+interval '610 seconds',
      expires_at=v_at+interval '20 minutes'
    where w.ticket=p_ticket and w.call_id is null and w.finished_at is null
      and w.expires_at > v_at and fluenvia_ai_private.is_voice_cohort_actor(w.actor)
      and exists(select 1 from fluenvia_ai_private.voice_cohort_reservation r where r.ticket=w.ticket);
  get diagnostics v_rows = row_count;
  return v_rows=1;
end $function$
;
revoke all on function public.fluenvia_ai_take_cohort_voice10_call(uuid) from public,anon,authenticated,service_role;
revoke all on function public.fluenvia_ai_register_cohort_voice10_call(uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.fluenvia_ai_take_cohort_voice10_call(uuid) to service_role;
grant execute on function public.fluenvia_ai_register_cohort_voice10_call(uuid,text,text,text) to service_role;
commit;
