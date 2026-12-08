-- Preserve previously learned words. New correct attempts are distinct by mode.
alter table public.gostudy_finance_word_progress
  add column practice_modes integer not null default 0 check (practice_modes between 0 and 15);

create function public.fluenvia_record_word_mastery(p_word_key text, p_mode text, p_correct boolean)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  student uuid := (select auth.uid());
  word text := pg_catalog.btrim(p_word_key);
  mode_bit integer := case p_mode when 'cards' then 1 when 'choice' then 2 when 'type' then 4 when 'listen' then 8 end;
  status jsonb;
begin
  if student is null then
    raise exception 'Sign-in required' using errcode = '42501';
  end if;
  if word is null or pg_catalog.char_length(word) not between 1 and 150 or mode_bit is null or p_correct is null then
    raise exception 'Invalid word attempt' using errcode = '22023';
  end if;

  insert into public.gostudy_finance_word_progress as progress
    (student_id, word_key, successful_count, studied_at, practice_modes)
  values (student, word, case when p_correct then 1 else 0 end, null, case when p_correct then mode_bit else 0 end)
  on conflict (student_id, word_key) do update
    set practice_modes = case when p_correct then progress.practice_modes | mode_bit else 0 end,
        successful_count = case when p_correct then pg_catalog.bit_count((progress.practice_modes | mode_bit)::bit(4)) else 0 end,
        studied_at = case when not p_correct then null
                          when progress.studied_at is not null then progress.studied_at
                          when pg_catalog.bit_count((progress.practice_modes | mode_bit)::bit(4)) >= 2 then pg_catalog.now()
                          else null end,
        updated_at = pg_catalog.now()
  returning pg_catalog.jsonb_build_object('word_key', progress.word_key, 'studied_at', progress.studied_at) into status;

  return status;
end;
$$;

revoke all on function public.fluenvia_record_word_mastery(text, text, boolean) from public, anon;
grant execute on function public.fluenvia_record_word_mastery(text, text, boolean) to authenticated;
