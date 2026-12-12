-- Add the new Art B1 lesson to the existing selection allowlist.
-- This does not change auth, RLS, rooms, or existing assignments.
ALTER TABLE public.gostudy_art_lesson_selection
  DROP CONSTRAINT gostudy_art_lesson_selection_lesson_path_check,
  ADD CONSTRAINT gostudy_art_lesson_selection_lesson_path_check
    CHECK (lesson_path IN ('art-b1-03.html','art-b1-04.html','art-b1-05.html','art-b1-06.html','art-b1-07.html'));
