# Assignment publishing contract

Student cabinet assignments are distinct from classroom room identities. Never rewrite room paths simply to update a lesson card: some legacy shared rooms intentionally keep their original lesson_path.

## Existing dynamic courses

- Business AI in Finance, Art B1, Sweden A2: teacher selectors call `gostudy_set_current_lesson` with student, course and approved lesson path; the server retains the existing course constraints and authorization. Sweden keeps its atomic room update.
- Travel A2 and English Placement retain their existing special assignment sources. A lesson change must not silently replace independent homework.

## Centrally stored courses

The 13 previously fixed assignments now have authoritative rows in `public.gostudy_cabinet_assignments`, keyed by `room_id`. Students and teachers read those rows under existing room membership permissions. Editing only the legacy cabinet-settings JSON is no longer sufficient to publish a new assignment.

For each new lesson or homework:
1. Verify the student's existing course and room; verify the new route and private payload permissions. Keep previous routes, storage keys and room identity intact.
2. Publish and test the content, including student and teacher entry.
3. In the authorized administrative publishing workflow, update the exact existing assignment row (guard on room_id and previous lesson/homework values; require exactly one changed row). Lesson-only changes must leave homework_path and homework_title unchanged; homework-only changes must leave lesson_path and title unchanged. A cleared homework is an explicit null pair, never inferred from the new lesson path.
4. Read back `gostudy_current_cabinet_assignments` under the student's identity and verify teacher and student links agree. Update the legacy cabinet fallback to match before release; fallback must never become a second authoritative assignment.
5. The published cover registry follows the actual lesson link, not the student or the live room's lesson_path.

The centralized fixed records are deliberately read-only to browser accounts. A teacher-facing general assignment library, with permission-checked published material choices and separate homework selection, is still required before arbitrary assignments become editable in the UI. Do not grant generic direct table writes or bypass RLS to implement it.

## Rollout

Migration and release history must be recorded. Use synthetic network tests for all 18 routes and live read-only authorization verification; do not change a production student's lesson merely to test a selector.
