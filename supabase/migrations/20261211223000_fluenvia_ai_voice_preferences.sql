begin;

create schema fluenvia_ai_voice_settings_private;
revoke all on schema fluenvia_ai_voice_settings_private from public, anon, authenticated;
grant usage on schema fluenvia_ai_voice_settings_private to service_role;

create table fluenvia_ai_voice_settings_private.preference (
  actor uuid primary key references auth.users(id) on delete cascade,
  voice text not null check (voice in ('marin', 'cedar', 'coral', 'sage', 'verse'))
);
alter table fluenvia_ai_voice_settings_private.preference enable row level security;
revoke all on fluenvia_ai_voice_settings_private.preference from public, anon, authenticated;
grant select, insert, update on fluenvia_ai_voice_settings_private.preference to service_role;

create function public.fluenvia_ai_voice_preference(p_actor uuid, p_voice text)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare selected text;
begin
  if p_actor is null then raise exception 'missing account' using errcode='22023'; end if;
  if p_voice is not null then
    insert into fluenvia_ai_voice_settings_private.preference as pref(actor, voice)
    values (p_actor, p_voice)
    on conflict (actor) do update set voice=excluded.voice
    returning pref.voice into selected;
  else
    select pref.voice into selected
    from fluenvia_ai_voice_settings_private.preference as pref
    where pref.actor=p_actor;
  end if;
  return coalesce(selected,'marin');
end;
$$;
revoke all on function public.fluenvia_ai_voice_preference(uuid,text) from public, anon, authenticated;
grant execute on function public.fluenvia_ai_voice_preference(uuid,text) to service_role;

commit;
