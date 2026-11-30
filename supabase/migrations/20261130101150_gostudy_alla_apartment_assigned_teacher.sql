create policy lesson_alla_apartment_assigned_teacher_read
on public.gostudy_private_lessons for select to authenticated
using (
  published and slug = 'alla-apartment-a2-02' and course = 'vietnam-a2'
  and gostudy_private.gostudy_assigned_teacher(student_id, teacher_id, 'vietnam-a2', 'my-trip-to-vietnam-a2.html')
);
