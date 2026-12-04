-- Counters only, no messages or transcripts. Never callable by a student.
create schema if not exists fluenvia_ai_private;
revoke all on schema fluenvia_ai_private from public, anon, authenticated;
grant usage on schema fluenvia_ai_private to service_role;
create table if not exists fluenvia_ai_private.quota (
  actor uuid not null,
  utc_day date not null,
  calls integer not null default 0,
  primary key (actor, utc_day),
  check (calls between 1 and 12)
);
alter table fluenvia_ai_private.quota enable row level security;
revoke all on fluenvia_ai_private.quota from public, anon, authenticated;
grant select, insert, update on fluenvia_ai_private.quota to service_role;
create or replace function public.fluenvia_ai_take_turn(p_actor uuid)
returns boolean language sql security invoker set search_path = ''
as $$
  with request_slot as (
    insert into fluenvia_ai_private.quota(actor,utc_day,calls)
    values (p_actor,(pg_catalog.now() at time zone 'UTC')::date,1)
    on conflict (actor,utc_day) do update set calls=fluenvia_ai_private.quota.calls+1
    where fluenvia_ai_private.quota.calls<12 returning calls
  )
  select exists(select 1 from request_slot)
$$;
revoke all on function public.fluenvia_ai_take_turn(uuid) from public, anon, authenticated;
grant execute on function public.fluenvia_ai_take_turn(uuid) to service_role;
