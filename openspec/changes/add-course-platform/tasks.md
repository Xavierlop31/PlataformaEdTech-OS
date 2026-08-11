## 1. Project setup

- [x] 1.1 Scaffold Next.js App Router project with TypeScript
- [x] 1.2 Create Supabase project; install `@supabase/supabase-js` and `@supabase/ssr` (libs installed; live project deferred — see .env.local.example)
- [x] 1.3 Add browser, server, and middleware Supabase client helpers (cookie-based session, no service-role key in app code)
- [x] 1.4 Add `middleware.ts` to refresh the Supabase session on every request — implemented as `src/proxy.ts` (Next.js 16 renamed the `middleware` file convention to `proxy`; the helper logic still lives in `lib/supabase/middleware.ts`)
- [x] 1.5 Build login/signup/sign-out pages and server actions for Supabase Auth (email/password) — added: proposal/design require auth but no task explicitly covered the UI for it

## 2. Database schema and constraints

- [x] 2.1 Create `profiles` table (`role` check constraint `student|instructor|admin`, default `student`)
- [x] 2.2 Create trigger on `auth.users` insert to create the matching `profiles` row
- [x] 2.3 Create `instructor_requests` table with `status` check constraint and a partial unique index enforcing at most one `pending` row per `user_id`
- [x] 2.4 Create `courses` table (`status` check constraint `draft|published`, `instructor_id` FK)
- [x] 2.5 Create `sections` table (`course_id` FK cascade delete, `order_index`)
- [x] 2.6 Create `lessons` table (`section_id` FK cascade delete, `video_path`, `order_index`)
- [x] 2.7 Create `enrollments` table (`status` check constraint `active|cancelled`, unique `(student_id, course_id)`)
- [x] 2.8 Create `lesson_progress` table (composite primary key `(student_id, lesson_id)`)
- [x] 2.9 Create `reviews` table (`rating` check constraint 1-5, unique `(student_id, course_id)`)
- [x] 2.10 Enable RLS on all tables above (no policies yet)

## 3. RLS helper functions and policies

- [x] 3.1 Create `is_course_owner(course_id)`, `is_enrolled(course_id)`, `course_id_for_lesson(lesson_id)` `SECURITY DEFINER` SQL functions (plus `is_admin`, `is_course_published`, `course_id_for_section`, `is_section_owner`, `is_lesson_owner` helpers)
- [x] 3.2 `profiles` policies: user reads/updates own row; admin reads/updates any row (needed for role promotion) — plus a trigger blocking non-admin `role` self-escalation
- [x] 3.3 `instructor_requests` policies: user inserts/reads own requests; admin reads all and updates status — plus `approve_instructor_request`/`reject_instructor_request` RPCs for the atomic role promotion
- [x] 3.4 `courses` policies: public/student SELECT where `status = 'published'`; owning instructor SELECT/UPDATE/DELETE/INSERT on own rows; admin full access
- [x] 3.5 `sections`/`lessons` policies: readable when parent course is `published` OR caller `is_course_owner`; write access only when `is_course_owner`; admin full access
- [x] 3.6 `enrollments` policies: student INSERT for self on a published course only; student SELECT own rows; instructor SELECT rows for owned courses; admin SELECT (no admin write policy — not required by any enrollment/admin-moderation spec scenario)
- [x] 3.7 `lesson_progress` policies: student INSERT/UPDATE own rows only when `is_enrolled(course_id_for_lesson(lesson_id))`; student SELECT own rows; instructor SELECT rows for owned courses
- [x] 3.8 `reviews` policies: student INSERT/UPDATE own row only when `is_enrolled(course_id)`; public SELECT when course `status = 'published'`; student DELETE own row; admin full access

## 4. Storage (video delivery)

- [x] 4.1 Create private `lesson-videos` bucket
- [x] 4.2 Add `storage.objects` policies for `lesson-videos`: readable by `is_course_owner` or `is_enrolled` on the course id parsed from the object path; writable only by `is_course_owner`
- [x] 4.3 Implement server action `getLessonVideoUrl(lessonId)` that resolves the course, checks access, and returns a `createSignedUrl` result with 1-hour expiry
- [x] 4.4 Implement server action `uploadLessonVideo(lessonId, file)` for the owning instructor that writes to `{course_id}/{lesson_id}/{filename}` and stores the path on the lesson row

## 5. Course catalog (public)

- [x] 5.1 Build catalog list page (`(public)/page.tsx`) reading published courses
- [x] 5.2 Build course detail page (`(public)/courses/[courseId]/page.tsx` — id-based, no `slug` column in schema) showing ordered sections/lessons and aggregate rating, without exposing video
- [x] 5.3 Draft-course access implemented (`getCourseDetail` returns `null` when RLS denies the row, page calls `notFound()`); live verification against a real Supabase project deferred to 12.1

## 6. Instructor course management

- [x] 6.1 Build instructor course list/dashboard (`(instructor)/instructor/courses`)
- [x] 6.2 Server action: create course (role check `instructor`, defaults to `draft`) — role check enforced by RLS `courses_insert_instructor_self`
- [x] 6.3 Server action: update course title/description (own course only)
- [x] 6.4 Server action: create/reorder/delete sections (own course only) — reorder via editable `order_index` field, not drag-and-drop
- [x] 6.5 Server action: create/reorder/delete lessons within a section (own course only)
- [x] 6.6 Server action: publish/unpublish course, enforcing "at least one section with at least one lesson" before allowing `published`
- [x] 6.7 Build lesson editor UI wiring video upload (task 4.4) to a lesson

## 7. Enrollment

- [x] 7.1 Server action: enroll student in a published course (upsert-safe against duplicate enrollment)
- [x] 7.2 Build student dashboard listing own enrollments (`(student)/dashboard`)
- [x] 7.3 Build instructor view of enrolled students for an owned course

## 8. Lesson progress

- [x] 8.1 Server action: mark lesson complete for the current student (requires active enrollment)
- [x] 8.2 Build lesson player page (`(student)/learn/[courseId]`) showing completed/incomplete state and calling `getLessonVideoUrl` per lesson
- [x] 8.3 Build instructor-facing progress summary for an owned course

## 9. Reviews

- [x] 9.1 Server action: submit/update review as an upsert on `(student_id, course_id)` (requires active enrollment)
- [x] 9.2 Server action: delete own review
- [x] 9.3 Display reviews and aggregate rating on the public course detail page

## 10. Instructor onboarding

- [x] 10.1 Build "request to become instructor" page/action for authenticated students (blocks duplicate pending requests)
- [x] 10.2 Build admin queue listing pending instructor requests
- [x] 10.3 Server action: admin approves request (promotes `profiles.role`) or rejects it — via `approve_instructor_request`/`reject_instructor_request` RPCs

## 11. Admin moderation

- [x] 11.1 Build admin moderation view listing courses and reviews
- [x] 11.2 Server action: admin unpublish/delete any course (reuses the group-6 course actions — RLS already grants admin the same access as the owning instructor)
- [x] 11.3 Server action: admin delete any review (reuses the group-9 `deleteReview` action)
- [x] 11.4 Seed the first admin user manually (documented SQL, not a UI flow) — `supabase/seed_admin.sql`

## 12. Verification

- [ ] 12.1 Write RLS test cases covering every scenario in the specs — checklist written at `supabase/tests/RLS_TEST_PLAN.md` (one row per spec scenario, with suggested fixtures); not automated/executed — needs a real Supabase project, which was deliberately deferred (see proposal discussion)
- [ ] 12.2 Manually walk the golden path end-to-end — blocked on a real Supabase project + running app to click through
- [ ] 12.3 Verify signed URLs expire after 1 hour and are not retrievable by non-enrolled/non-owner users — blocked on a real Supabase project (`supabase/tests/RLS_TEST_PLAN.md` row 5 under video-delivery covers this once unblocked)
