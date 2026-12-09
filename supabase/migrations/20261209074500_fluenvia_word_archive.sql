alter table public.gostudy_finance_word_progress
  add column archive_modes integer not null default 0 check (archive_modes between 0 and 15),
  add column archived_at timestamptz;

-- A word only accumulates archive credit in a round started from Learned.
-- Existing callers keep the three-argument RPC and cannot archive words.
create function public.fluenvia_record_word_mastery(p_word_key text, p_mode text, p_correct boolean, p_review boolean)
returns jsonb language plpgsql security invoker set search_path = ''
as $$
declare
  student uuid := (select auth.uid());
  word text := pg_catalog.btrim(p_word_key);
  mode_bit integer := case p_mode when 'cards' then 1 when 'choice' then 2 when 'type' then 4 when 'listen' then 8 end;
  result jsonb;
begin
  if student is null then
    raise exception 'Sign-in required' using errcode = '42501';
  end if;
  if word is null or pg_catalog.char_length(word) not between 1 and 150 or mode_bit is null or p_correct is null or p_review is null then
    raise exception 'Invalid word attempt' using errcode = '22023';
  end if;

  insert into public.gostudy_finance_word_progress as progress
    (student_id, word_key, successful_count, studied_at, practice_modes)
  values (student, word, case when p_correct and not p_review then 1 else 0 end, null, case when p_correct and not p_review then mode_bit else 0 end)
  on conflict (student_id, word_key) do update
    set practice_modes = case when progress.archived_at is not null then progress.practice_modes
                              when not p_correct then 0
                              when p_review or progress.studied_at is not null then progress.practice_modes
                              else progress.practice_modes | mode_bit end,
        successful_count = case when progress.archived_at is not null then progress.successful_count
                                when not p_correct then 0
                                when p_review or progress.studied_at is not null then progress.successful_count
                                else pg_catalog.bit_count((progress.practice_modes | mode_bit)::bit(4)) end,
        studied_at = case when progress.archived_at is not null then progress.studied_at
                          when not p_correct then null
                          when progress.studied_at is not null then progress.studied_at
                          when not p_review and pg_catalog.bit_count((progress.practice_modes | mode_bit)::bit(4)) >= 2 then pg_catalog.now()
                          else null end,
        archive_modes = case when progress.archived_at is not null then progress.archive_modes
                             when not p_correct then 0
                             when p_review and progress.studied_at is not null then progress.archive_modes | mode_bit
                             else progress.archive_modes end,
        archived_at = case when progress.archived_at is not null then progress.archived_at
                           when p_correct and p_review and progress.studied_at is not null
                             and pg_catalog.bit_count((progress.archive_modes | mode_bit)::bit(4)) >= 2 then pg_catalog.now()
                           else null end,
        updated_at = pg_catalog.now()
  returning pg_catalog.jsonb_build_object('word_key', progress.word_key,
    'studied_at', progress.studied_at, 'archived_at', progress.archived_at) into result;

  return result;
end;
$$;

create or replace function public.fluenvia_record_word_mastery(p_word_key text, p_mode text, p_correct boolean)
returns jsonb language sql security invoker set search_path = ''
as $$
  select public.fluenvia_record_word_mastery(p_word_key, p_mode, p_correct, false)
$$;

create function public.fluenvia_restore_archived_word(p_word_key text)
returns jsonb language plpgsql security invoker set search_path = ''
as $$
declare
  student uuid := (select auth.uid());
  word text := pg_catalog.btrim(p_word_key);
  result jsonb;
begin
  if student is null then
    raise exception 'Sign-in required' using errcode = '42501';
  end if;
  if word is null or pg_catalog.char_length(word) not between 1 and 150 then
    raise exception 'Invalid word' using errcode = '22023';
  end if;
  update public.gostudy_finance_word_progress as progress
     set studied_at = null, archived_at = null, successful_count = 0, practice_modes = 0, archive_modes = 0,
         updated_at = pg_catalog.now()
   where progress.student_id = student and progress.word_key = word and progress.archived_at is not null
  returning pg_catalog.jsonb_build_object('word_key', progress.word_key,
    'studied_at', progress.studied_at, 'archived_at', progress.archived_at) into result;
  return result;
end;
$$;

revoke all on function public.fluenvia_record_word_mastery(text, text, boolean, boolean) from public, anon;
grant execute on function public.fluenvia_record_word_mastery(text, text, boolean, boolean) to authenticated;
revoke all on function public.fluenvia_restore_archived_word(text) from public, anon;
grant execute on function public.fluenvia_restore_archived_word(text) to authenticated;
