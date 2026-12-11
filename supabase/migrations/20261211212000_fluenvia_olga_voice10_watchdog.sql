-- Olga-only duration pilot. Control data only: no audio, SDP, transcripts or
-- provider API credentials. One public anon JWT (not service_role) and a
-- random one-use dispatch nonce are held privately only while a call is open.
create extension if not exists pg_net;
create extension if not exists pg_cron;

create table if not exists fluenvia_ai_private.voice10_watchdog (
  ticket uuid primary key default gen_random_uuid(),
  actor uuid not null,
  started_at timestamptz not null,
  due_at timestamptz,
  expires_at timestamptz not null,
  call_id text check (call_id is null or call_id ~ '^rtc_[a-zA-Z0-9_-]{1,160}$'),
  nonce text check (nonce is null or nonce ~ '^[0-9a-f]{64}$'),
  public_anon_jwt text check (public_anon_jwt is null or length(public_anon_jwt) <= 2048),
  claim_id uuid,
  claim_until timestamptz,
  dispatched_at timestamptz,
  attempts integer not null default 0 check (attempts between 0 and 6),
  finished_at timestamptz,
  check (expires_at > started_at)
);
create index if not exists fluenvia_voice10_due
  on fluenvia_ai_private.voice10_watchdog(due_at)
  where finished_at is null and call_id is not null;
alter table fluenvia_ai_private.voice10_watchdog enable row level security;
revoke all on fluenvia_ai_private.voice10_watchdog from public, anon, authenticated, service_role;

-- Keep the predicate private. All public RPCs validate inputs and are
-- executable only by service_role. Their owner performs the bounded private
-- table operations; callers never need table grants or a supplied actor role.
create or replace function fluenvia_ai_private.is_olga_voice10_actor(p_actor uuid)
returns boolean language sql stable security invoker set search_path = ''
as $$
  select exists(
    select 1 from auth.users as u
    where u.id=p_actor and u.role='authenticated' and u.deleted_at is null
      and u.raw_app_meta_data->'fluenvia_ai_voice_pilot'='true'::jsonb
      and u.raw_app_meta_data->'fluenvia_ai_voice_10_pilot'='true'::jsonb
  ) and (select count(*) from public.gostudy_classroom_rooms as r
      where r.course='sweden-a2' and r.student_label='Ольга' and r.teacher_id is not null
        and r.student_id is not null)=1
    and exists(select 1 from public.gostudy_classroom_rooms as r
      where r.course='sweden-a2' and r.student_label='Ольга' and r.teacher_id is not null
        and r.student_id=p_actor)
$$;
revoke all on function fluenvia_ai_private.is_olga_voice10_actor(uuid) from public, anon, authenticated, service_role;

create or replace function fluenvia_ai_private.fluenvia_ai_take_voice10_call(p_actor uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_at timestamptz := pg_catalog.clock_timestamp(); v_ticket uuid; v_taken integer;
begin
  if p_actor is null or not fluenvia_ai_private.is_olga_voice10_actor(p_actor) then return null; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_actor::text, 6196012));
  v_at := pg_catalog.clock_timestamp();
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
  return v_ticket;
end $$;

create or replace function fluenvia_ai_private.fluenvia_ai_register_voice10_call(
  p_ticket uuid,p_call_id text,p_nonce text,p_public_anon_jwt text
)
returns boolean language plpgsql security definer set search_path = ''
as $$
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
  update fluenvia_ai_private.voice10_watchdog w set call_id=p_call_id,nonce=p_nonce,
      public_anon_jwt=p_public_anon_jwt,due_at=v_at+interval '610 seconds',
      expires_at=v_at+interval '20 minutes'
    where w.ticket=p_ticket and w.call_id is null and w.finished_at is null
      and w.expires_at > v_at and fluenvia_ai_private.is_olga_voice10_actor(w.actor);
  get diagnostics v_rows = row_count;
  return v_rows=1;
end $$;

create or replace function fluenvia_ai_private.fluenvia_ai_claim_voice10_call(p_ticket uuid,p_nonce text)
returns table(call_id text,seconds_until_due integer,claim_id uuid)
language plpgsql security definer set search_path = ''
as $$
declare v_at timestamptz := pg_catalog.clock_timestamp();
begin
  if p_ticket is null or p_nonce is null or p_nonce !~ '^[0-9a-f]{64}$' then return; end if;
  return query
    update fluenvia_ai_private.voice10_watchdog w
      set claim_id=gen_random_uuid(),claim_until=v_at+interval '82 seconds',attempts=w.attempts+1
    where w.ticket=p_ticket and w.nonce=p_nonce and w.finished_at is null
      and w.call_id is not null and w.due_at<=v_at+interval '60 seconds'
      and w.expires_at>v_at and w.attempts<6
      and (w.claim_until is null or w.claim_until<=v_at)
    returning w.call_id, greatest(0, ceil(extract(epoch from (w.due_at-v_at)))::integer),w.claim_id;
end $$;

create or replace function fluenvia_ai_private.fluenvia_ai_finish_voice10_call(
  p_ticket uuid,p_nonce text,p_claim_id uuid,p_success boolean
)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_rows integer; v_at timestamptz := pg_catalog.clock_timestamp();
begin
  if p_ticket is null or p_nonce is null or p_nonce !~ '^[0-9a-f]{64}$'
     or p_claim_id is null or p_success is null then return false; end if;
  if p_success then
    update fluenvia_ai_private.voice10_watchdog w
      set finished_at=v_at,call_id=null,nonce=null,public_anon_jwt=null,claim_id=null,claim_until=null
      where w.ticket=p_ticket and w.nonce=p_nonce and w.claim_id=p_claim_id
        and w.finished_at is null and w.due_at<=v_at;
  else
    update fluenvia_ai_private.voice10_watchdog w
      set claim_id=null,claim_until=null
      where w.ticket=p_ticket and w.nonce=p_nonce and w.claim_id=p_claim_id and w.finished_at is null;
  end if;
  get diagnostics v_rows = row_count;
  return v_rows=1;
end $$;

revoke all on function fluenvia_ai_private.fluenvia_ai_take_voice10_call(uuid) from public, anon, authenticated;
grant execute on function fluenvia_ai_private.fluenvia_ai_take_voice10_call(uuid) to service_role;
create or replace function public.fluenvia_ai_take_voice10_call(p_actor uuid)
returns uuid language sql security invoker set search_path = ''
as $$ select fluenvia_ai_private.fluenvia_ai_take_voice10_call(p_actor) $$;
revoke all on function public.fluenvia_ai_take_voice10_call(uuid) from public, anon, authenticated;
grant execute on function public.fluenvia_ai_take_voice10_call(uuid) to service_role;

revoke all on function fluenvia_ai_private.fluenvia_ai_register_voice10_call(uuid,text,text,text) from public, anon, authenticated;
grant execute on function fluenvia_ai_private.fluenvia_ai_register_voice10_call(uuid,text,text,text) to service_role;
create or replace function public.fluenvia_ai_register_voice10_call(p_ticket uuid,p_call_id text,p_nonce text,p_public_anon_jwt text)
returns boolean language sql security invoker set search_path = ''
as $$ select fluenvia_ai_private.fluenvia_ai_register_voice10_call(p_ticket,p_call_id,p_nonce,p_public_anon_jwt) $$;
revoke all on function public.fluenvia_ai_register_voice10_call(uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.fluenvia_ai_register_voice10_call(uuid,text,text,text) to service_role;

revoke all on function fluenvia_ai_private.fluenvia_ai_claim_voice10_call(uuid,text) from public, anon, authenticated;
grant execute on function fluenvia_ai_private.fluenvia_ai_claim_voice10_call(uuid,text) to service_role;
create or replace function public.fluenvia_ai_claim_voice10_call(p_ticket uuid,p_nonce text)
returns table(call_id text,seconds_until_due integer,claim_id uuid) language sql security invoker set search_path = ''
as $$ select * from fluenvia_ai_private.fluenvia_ai_claim_voice10_call(p_ticket,p_nonce) $$;
revoke all on function public.fluenvia_ai_claim_voice10_call(uuid,text) from public, anon, authenticated;
grant execute on function public.fluenvia_ai_claim_voice10_call(uuid,text) to service_role;

revoke all on function fluenvia_ai_private.fluenvia_ai_finish_voice10_call(uuid,text,uuid,boolean) from public, anon, authenticated;
grant execute on function fluenvia_ai_private.fluenvia_ai_finish_voice10_call(uuid,text,uuid,boolean) to service_role;
create or replace function public.fluenvia_ai_finish_voice10_call(p_ticket uuid,p_nonce text,p_claim_id uuid,p_success boolean)
returns boolean language sql security invoker set search_path = ''
as $$ select fluenvia_ai_private.fluenvia_ai_finish_voice10_call(p_ticket,p_nonce,p_claim_id,p_success) $$;
revoke all on function public.fluenvia_ai_finish_voice10_call(uuid,text,uuid,boolean) from public, anon, authenticated;
grant execute on function public.fluenvia_ai_finish_voice10_call(uuid,text,uuid,boolean) to service_role;

-- Runs as the scheduling database owner. The only HTTP target is the
-- project's existing JWT-gated Edge Function, never a URL from user input.
-- Dispatch ahead of deadlines so the worker sleeps no more than 60 seconds
-- and dispatch cadence does not add a minute to the session itself.
create or replace function fluenvia_ai_private.dispatch_voice10_watchdog()
returns void language plpgsql security invoker set search_path = ''
as $$
declare v_at timestamptz := pg_catalog.clock_timestamp(); v_row record;
begin
  delete from fluenvia_ai_private.voice10_watchdog where expires_at<=v_at
    or (finished_at is not null and finished_at<v_at-interval '1 minute');
  for v_row in
    select ticket,nonce,public_anon_jwt from fluenvia_ai_private.voice10_watchdog w
    where w.finished_at is null and w.call_id is not null and w.attempts<6
      and w.due_at<=v_at+interval '58 seconds'
      and (w.claim_until is null or w.claim_until<=v_at)
      and (w.dispatched_at is null or w.dispatched_at<=v_at-interval '40 seconds')
    order by w.due_at limit 6 for update skip locked
  loop
    perform net.http_post(
      url:='https://kawfqlohguwvmmplvrny.supabase.co/functions/v1/fluenvia-ai-chat?voice-watchdog=1',
      headers:=pg_catalog.jsonb_build_object('Content-Type','application/json',
        'Authorization','Bearer '||v_row.public_anon_jwt,'apikey',v_row.public_anon_jwt),
      body:=pg_catalog.jsonb_build_object('ticket',v_row.ticket,'nonce',v_row.nonce),
      timeout_milliseconds:=72000
    );
    update fluenvia_ai_private.voice10_watchdog set dispatched_at=v_at where ticket=v_row.ticket;
  end loop;
end $$;
revoke all on function fluenvia_ai_private.dispatch_voice10_watchdog() from public, anon, authenticated, service_role;

select cron.schedule('fluenvia-voice10-watchdog','* * * * *',
  'select fluenvia_ai_private.dispatch_voice10_watchdog()');
