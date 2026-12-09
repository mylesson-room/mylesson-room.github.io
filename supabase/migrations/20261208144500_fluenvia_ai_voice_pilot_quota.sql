-- Separate pilot quota. No audio, transcripts, SDP, provider keys or call ids are written.
create table if not exists fluenvia_ai_private.voice_quota (
  actor uuid not null,
  utc_day date not null,
  calls integer not null check (calls between 1 and 3),
  last_call timestamptz not null,
  primary key(actor,utc_day)
);
alter table fluenvia_ai_private.voice_quota enable row level security;
revoke all on fluenvia_ai_private.voice_quota from public, anon, authenticated;
grant select, insert, update on fluenvia_ai_private.voice_quota to service_role;
create or replace function public.fluenvia_ai_take_voice_call(p_actor uuid)
returns boolean language sql security invoker set search_path = ''
as $$
  with slot as (
    insert into fluenvia_ai_private.voice_quota(actor,utc_day,calls,last_call)
    values (p_actor,(pg_catalog.now() at time zone 'UTC')::date,1,pg_catalog.now())
    on conflict (actor,utc_day) do update
    set calls=fluenvia_ai_private.voice_quota.calls+1,last_call=pg_catalog.now()
    where fluenvia_ai_private.voice_quota.calls<3
      and fluenvia_ai_private.voice_quota.last_call <= pg_catalog.now()-interval '80 seconds'
    returning 1
  ) select exists(select 1 from slot)
$$;
revoke all on function public.fluenvia_ai_take_voice_call(uuid) from public, anon, authenticated;
grant execute on function public.fluenvia_ai_take_voice_call(uuid) to service_role;
