-- Snapshot of already-applied migration fluenvia_gift_certificate_registry; not an automatic migration.
begin;
create table public.fluenvia_gift_certificates (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
 recipient text not null default '' check (char_length(recipient)<=80),
 lesson_count integer check (lesson_count between 1 and 100),
 wish text not null default '' check (char_length(wish)<=1000),
 opened_at timestamptz,
 intent_at timestamptz,
 activated_at timestamptz,
 contact_name text check (char_length(contact_name)<=80),
 whatsapp text check (char_length(whatsapp)<=32),
 telegram text check (char_length(telegram)<=33),
 consent_at timestamptz,
 consent_version text,
 seen_at timestamptz,
 notified_at timestamptz,
 revoked_at timestamptz,
 check (activated_at is null or (contact_name is not null and (whatsapp is not null or telegram is not null) and consent_at is not null and consent_version is not null))
);
alter table public.fluenvia_gift_certificates enable row level security;
revoke all on public.fluenvia_gift_certificates from public, anon, authenticated;
grant select,insert,update on public.fluenvia_gift_certificates to service_role;
create index fluenvia_gift_inbox on public.fluenvia_gift_certificates(activated_at desc) where activated_at is not null;
commit;
