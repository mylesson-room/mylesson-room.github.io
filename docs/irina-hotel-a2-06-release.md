# Irina · A Hotel Stay That Goes Wrong · A2+

## Release scope

- Route: `irina-hotel-a2-06.html`; shared private loader, lesson engine, workbook, dictionary, chat and JaaS video.
- Existing enrollment: `country-house`. Keep the room's compatibility path `country-house-a2-04.html` unchanged.
- Private material, answer keys and the 45-second original two-voice recording live in `gostudy_private_lessons`, protected by the existing published/member RLS policies. No material or audio transcript is committed to this repository.
- Seven stages, 60 minutes, eight expressions, 24 automatically checked items, saved speaking notes and exit message. The recording is explicitly labelled synthetic speech. No claim of native-speaker recording.
- The previous travel lesson stays in the cabinet history. Independent homework stays `country-house-travel-a2-05-homework-02.html`, “One Train, Two Stops”. Its payload and progress are untouched.
- Answer namespace and page scope are new. Chat/vocabulary keep the existing room so earlier words and messages remain available.

## Methodological review

Editorial self-assessment: **9.2/10**, not an independent teacher or learning-outcome evaluation. The agreed warm-up, vocabulary, Barcelona reading, polite requests, dialogue, speaking scenarios and final discussion are preserved. Listening adds gist before detail, two listens before transcript, then a supported dialogue and a less-supported retry. All 24 keys were checked in the real private draft on desktop/mobile. Spoken and written production remain teacher-assessed. The main limitation is synthetic audio rather than a human recording.

## Publication protocol

1. Read the real enrollment, room and existing central assignment; do not infer identity from a travel label.
2. Insert only the new private lesson with the existing room's student/teacher/course; verify RLS for student, teacher and an unrelated student.
3. Publish the static shell and additive catalog/cover changes through a dedicated branch, PR, CI and Pages deployment.
4. After the route is reachable, change exactly the existing assignment row, guarded on room ID, previous lesson/title and unchanged homework pair. Require exactly one changed row. Do not call `gostudy_set_current_lesson`, which does not support this course.
5. Read back `gostudy_current_cabinet_assignments` under both member identities. Verify the unchanged room and homework, and compare other-assignment fingerprints.
6. Check normal teacher navigation and record any remaining limitation in actual student sign-in or two-person audiovisual testing.

## Validation

- `node scripts/check-architecture.cjs`
- `node scripts/check-jaas-video.cjs`
- `node scripts/check-irina-a2-travel.cjs`
- `node scripts/check-irina-hotel-browser.cjs` — synthetic sessions, persistent mock transport, desktop/mobile; denial, grading, dictionary, two-party answer sync/reload, isolated namespaces, stable video iframe.
- Optional local `GOSTUDY_HOTEL_PAYLOAD` checks the real private draft, all 24 answers and actual audio playback. Keep that file outside the repository.
- Live database role checks run in rolled-back transactions. They verify real RLS and assignments without changing student answers, words, messages or homework.
