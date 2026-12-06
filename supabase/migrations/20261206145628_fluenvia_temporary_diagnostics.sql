-- Collection is OFF until the verified website is deployed and an admin sets ends_at.
create extension if not exists pg_cron;
create schema fluenvia_diagnostics;
revoke all on schema fluenvia_diagnostics from public, anon, authenticated, service_role;

create table fluenvia_diagnostics.window (
  singleton boolean primary key default true check (singleton),
  ends_at timestamptz
);
insert into fluenvia_diagnostics.window default values;
create table fluenvia_diagnostics.errors (
  stage text not null,
  code text not null,
  browser text not null,
  wait_seconds smallint not null check (wait_seconds between 0 and 45),
  occurrences integer not null default 1 check (occurrences between 1 and 1000),
  primary key (stage, code, browser, wait_seconds)
);
alter table fluenvia_diagnostics.window enable row level security;
alter table fluenvia_diagnostics.errors enable row level security;
revoke all on all tables in schema fluenvia_diagnostics from public, anon, authenticated, service_role;

create function fluenvia_diagnostics.record_error(p_stage text,p_code text,p_browser text,p_wait integer)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_stage is null or p_code is null or p_browser is null or p_wait is null
     or p_wait not between 0 and 45
     or p_browser not in ('safari','chrome','firefox','edge','other')
     or not (
       (p_stage='login' and p_code in ('timeout','network','service'))
       or (p_stage in ('cabinet','lesson','homework','startup') and p_code='timeout')
       or (p_stage='lesson' and p_code in ('service','unavailable'))
       or (p_stage='video' and p_code in ('V1','V2','V3','V4','V5','V6','V7'))
     ) then return; end if;
  -- Share the window lock with other writers; cleanup takes an exclusive lock.
  if not exists (select 1 from fluenvia_diagnostics.window
      where singleton and ends_at > pg_catalog.clock_timestamp() for share) then return; end if;
  insert into fluenvia_diagnostics.errors as e (stage,code,browser,wait_seconds)
    values (p_stage,p_code,p_browser,p_wait)
    on conflict (stage,code,browser,wait_seconds) do update
    set occurrences=e.occurrences+1 where e.occurrences<1000;
end;
$$;
revoke all on function fluenvia_diagnostics.record_error(text,text,text,integer) from public,anon,authenticated,service_role;
grant usage on schema fluenvia_diagnostics to anon;
grant execute on function fluenvia_diagnostics.record_error(text,text,text,integer) to anon;

-- No user token required, even when diagnosing a broken login. Write only.
create function public.fluenvia_report_technical_failure(p_stage text,p_code text,p_browser text,p_wait integer)
returns void language sql security invoker set search_path = '' as $$
  select fluenvia_diagnostics.record_error(p_stage,p_code,p_browser,p_wait)
$$;
revoke all on function public.fluenvia_report_technical_failure(text,text,text,integer) from public,anon,authenticated,service_role;
grant execute on function public.fluenvia_report_technical_failure(text,text,text,integer) to anon;

select cron.schedule('fluenvia-diagnostics-expiry','* * * * *',$job$
  with expired as (
    update fluenvia_diagnostics.window set ends_at=null
    where singleton and ends_at <= pg_catalog.clock_timestamp()
    returning 1
  )
  , purged as (
    delete from fluenvia_diagnostics.errors where exists (select 1 from expired)
  )
  select cron.unschedule('fluenvia-diagnostics-expiry') from expired
$job$);
