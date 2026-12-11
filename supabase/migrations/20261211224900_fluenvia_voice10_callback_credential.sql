begin;
create table fluenvia_ai_private.voice10_callback_credential (
 singleton boolean primary key default true check(singleton),
 public_anon_jwt text not null check(length(public_anon_jwt) <= 2048
  and public_anon_jwt ~ '^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$')
);
alter table fluenvia_ai_private.voice10_callback_credential enable row level security;
revoke all on fluenvia_ai_private.voice10_callback_credential from public, anon, authenticated, service_role;
create function fluenvia_ai_private.voice10_callback_credential()
returns text language sql stable security definer set search_path = ''
as $$ select p.public_anon_jwt from fluenvia_ai_private.voice10_callback_credential p where p.singleton $$;
revoke all on function fluenvia_ai_private.voice10_callback_credential() from public, anon, authenticated, service_role;
grant execute on function fluenvia_ai_private.voice10_callback_credential() to service_role;
create function public.fluenvia_ai_voice10_callback_credential()
returns text language sql stable security invoker set search_path = ''
as $$ select fluenvia_ai_private.voice10_callback_credential() $$;
revoke all on function public.fluenvia_ai_voice10_callback_credential() from public, anon, authenticated, service_role;
grant execute on function public.fluenvia_ai_voice10_callback_credential() to service_role;
commit;
