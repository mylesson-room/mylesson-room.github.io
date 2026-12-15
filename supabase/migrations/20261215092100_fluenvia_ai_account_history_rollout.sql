-- Reuse the owner-scoped history RPC and its existing permissions for every written-chat course.
-- This changes eligibility only; no stored turns, retention or clear epochs are changed.
create or replace function fluenvia_ai_history_private.account_history(p_action text, p_epoch integer, p_turns jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  now_at timestamptz := pg_catalog.clock_timestamp();
  snapshot fluenvia_ai_history_private.history%rowtype;
  retained jsonb; additions jsonb; input_turn jsonb; inserted boolean := false; state text := 'ok';
begin
  if actor is null or not exists(
    select 1 from auth.users u where u.id=actor and u.role='authenticated'
    and u.deleted_at is null and u.is_anonymous is not true
  ) or not exists(
    select 1 from public.gostudy_my_destinations() d where d.course in (
  'business-ai-finance','engineering-c1','general-english-b2','sports-b2',
  'general-english-b1-stories','general-english-b1','country-house','business-ai',
  'art-b1','ielts-reading','english-placement','sweden-a2','travel-a2','finance-b1',
  'tiktok-a2','feed-b2','first-sales','pharma-c1','general-english-a1'

    )
  )
    or exists(select 1 from public.gostudy_my_destinations() d where d.course in ('teacher','teacher-assigned'))
  then return jsonb_build_object('enabled',false); end if;

  if p_action is null or p_action not in ('get','append','import','clear')
     or (p_action <> 'get' and (p_epoch is null or p_epoch < 0))
  then raise exception 'Invalid history action' using errcode='22023'; end if;

  if p_action in ('append','import') then
    if p_turns is null or jsonb_typeof(p_turns) <> 'array' or pg_catalog.octet_length(p_turns::text)>600000 then
      raise exception 'Invalid history turns' using errcode='22023';
    end if;
    if jsonb_array_length(p_turns) not between 1 and (case p_action when 'append' then 1 else 30 end)
       or exists (select 1 from jsonb_array_elements(p_turns) as t(value) where
         jsonb_typeof(value) is distinct from 'object'
         or jsonb_typeof(value -> 'id') is distinct from 'string'
         or (value ->> 'id') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
         or jsonb_typeof(value -> 'user') is distinct from 'string'
         or char_length(value ->> 'user') not between 1 and 800
         or btrim(value ->> 'user') = ''
         or jsonb_typeof(value -> 'assistant') is distinct from 'string'
         or char_length(value ->> 'assistant') not between 1 and 4000
         or btrim(value ->> 'assistant') = '')
    then raise exception 'Invalid history turn' using errcode='22023'; end if;
  elsif p_turns is not null then raise exception 'Unexpected history turns' using errcode='22023';
  end if;

  -- Serialize transitions for the same account, never across learners.
  insert into fluenvia_ai_history_private.history(owner_id) values (actor) on conflict do nothing;
  select * into strict snapshot from fluenvia_ai_history_private.history where owner_id=actor for update;
  retained := fluenvia_ai_history_private.recent_turns(snapshot.turns,now_at - interval '90 days');
  if retained <> snapshot.turns then
    update fluenvia_ai_history_private.history set turns=retained, epoch=epoch+1, revision=revision+1
    where owner_id=actor returning * into snapshot;
  end if;

  if p_action <> 'get' and p_epoch <> snapshot.epoch then
    state := 'changed';
  elsif p_action = 'clear' then
    update fluenvia_ai_history_private.history set turns='[]'::jsonb, epoch=epoch+1, revision=revision+1
    where owner_id=actor returning * into snapshot;
  elsif p_action = 'import' and snapshot.epoch <> 0 then
    state := 'import_closed';
  elsif p_action in ('append','import') then
    additions := '[]'::jsonb;
    for input_turn in select value from jsonb_array_elements(p_turns) loop
      if not exists(select 1 from jsonb_array_elements(snapshot.turns || additions) as seen(value) where
        value ->> 'id' = input_turn ->> 'id'
        or (p_action='import' and value ->> 'user'=input_turn ->> 'user'
          and value ->> 'assistant'=input_turn ->> 'assistant'))
      then
        additions := additions || jsonb_build_array(jsonb_build_object(
          'id',input_turn ->> 'id','at',now_at,'user',input_turn ->> 'user','assistant',input_turn ->> 'assistant'));
        inserted := true;
      end if;
    end loop;
    if inserted then
      retained := case when p_action='import' then additions || snapshot.turns else snapshot.turns || additions end;
      select coalesce(jsonb_agg(item order by seq), '[]'::jsonb) into retained
      from jsonb_array_elements(retained) with ordinality as t(item,seq)
      where seq > jsonb_array_length(retained)-30;
      update fluenvia_ai_history_private.history set turns=retained, revision=revision+1
      where owner_id=actor returning * into snapshot;
    end if;
  end if;
  return jsonb_build_object('enabled',true,'status',state,'epoch',snapshot.epoch,
    'revision',snapshot.revision,'turns',snapshot.turns);
end
$$;
