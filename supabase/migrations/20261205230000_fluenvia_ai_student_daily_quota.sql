-- Existing private counters only, no messages or transcripts. The legacy
-- pilot RPC and its behavior are not altered.
alter table fluenvia_ai_private.quota drop constraint if exists quota_calls_check;
alter table fluenvia_ai_private.quota add constraint quota_calls_check check (calls between 1 and 30);

create or replace function public.fluenvia_ai_take_student_turn(p_actor uuid)
returns boolean
language plpgsql
volatile security invoker set search_path = ''
as $$
declare
  utc_today date := (pg_catalog.statement_timestamp() at time zone 'UTC')::date;
begin
  if p_actor is null then return false; end if;
  -- A single transaction lock per UTC day serializes the cohort read + write.
  -- The following SQL statements in this volatile function get fresh snapshots
  -- in PostgREST's default Read Committed isolation.
  perform pg_catalog.pg_advisory_xact_lock(674523101, utc_today - date '2000-01-01');
  if (select coalesce(pg_catalog.sum(q.calls),0) from fluenvia_ai_private.quota q
      where q.utc_day=utc_today) >= 120 then return false; end if;

  insert into fluenvia_ai_private.quota(actor,utc_day,calls)
  values (p_actor,utc_today,1)
  on conflict (actor,utc_day) do update set calls=fluenvia_ai_private.quota.calls+1
  where fluenvia_ai_private.quota.calls<30;
  return found;
end;
$$;
revoke all on function public.fluenvia_ai_take_student_turn(uuid) from public, anon, authenticated;
grant execute on function public.fluenvia_ai_take_student_turn(uuid) to service_role;
