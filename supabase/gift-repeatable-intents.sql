-- Snapshot of already-applied migration fluenvia_gift_repeatable_intent_events.
begin;
alter table public.fluenvia_gift_certificates add column if not exists last_intent_at timestamptz, add column if not exists intent_count bigint not null default 0 check(intent_count>=0);
create table public.fluenvia_gift_intent_events (
 id uuid primary key default gen_random_uuid(),
 gift_id uuid not null references public.fluenvia_gift_certificates(id) on delete restrict,
 clicked_at timestamptz not null default now()
);
alter table public.fluenvia_gift_intent_events enable row level security;
revoke all on public.fluenvia_gift_intent_events from public, anon, authenticated;
grant select,insert on public.fluenvia_gift_intent_events to service_role;
create index fluenvia_gift_intent_events_lookup on public.fluenvia_gift_intent_events(gift_id,clicked_at desc);
create function public.fluenvia_record_gift_intent(p_token_hash text)
returns table(clicked_at timestamptz,click_count bigint)
language plpgsql security invoker set search_path='' as $gift$
declare v_id uuid; v_count bigint; v_now timestamptz:=clock_timestamp();
begin
 update public.fluenvia_gift_certificates
 set intent_at=coalesce(intent_at,v_now),last_intent_at=v_now,intent_count=intent_count+1,seen_at=null
 where token_hash=p_token_hash and revoked_at is null
 returning id,intent_count into v_id,v_count;
 if v_id is null then return; end if;
 insert into public.fluenvia_gift_intent_events(gift_id,clicked_at) values(v_id,v_now);
 return query select v_now,v_count;
end
$gift$;
revoke all on function public.fluenvia_record_gift_intent(text) from public, anon, authenticated;
grant execute on function public.fluenvia_record_gift_intent(text) to service_role;
commit;
