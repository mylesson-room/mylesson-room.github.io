-- All current classroom students use the same vocabulary mastery state.
-- The existing owner-only SELECT and UPDATE rules remain unchanged.
create policy fluenvia_classroom_student_insert_word_mastery
on public.gostudy_finance_word_progress for insert to authenticated
with check (
  student_id = (select auth.uid())
  and exists (
    select 1 from public.gostudy_classroom_rooms as room
    where room.student_id = (select auth.uid())
  )
);
