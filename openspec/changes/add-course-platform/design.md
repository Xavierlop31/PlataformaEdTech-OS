## Context

Greenfield project — no existing code or schema. See proposal.md for motivation and scope. This document defines the data model, the RLS policy shape, video delivery, and the Next.js application structure needed to implement the eight capabilities in this change.

Stack: Next.js (App Router) + Supabase (Postgres, Auth, Storage), with authorization enforced primarily through Postgres Row Level Security rather than application-layer checks.

## Goals / Non-Goals

**Goals:**
- Every table has RLS enabled and enforces the access rules from the specs at the database level, so a bug in application code cannot leak data across users.
- Video content is only reachable through short-lived signed URLs, never through a public bucket or a persisted long-lived link.
- Mutations happen through server-side Supabase clients (server actions / route handlers) that carry the requesting user's JWT, never a service-role key exposed to the browser.

**Non-Goals:**
- Payments/checkout — `enrollments.status` is modeled to allow a future non-`active` state, but no payment provider integration is built now.
- Course search/filtering by category — not requested; catalog is a plain list of published courses.
- Multi-instructor courses (co-instructors) — `courses.instructor_id` is a single owner.
- Video transcoding/adaptive streaming — raw uploaded file is served as-is.

## Decisions

### Data model

```sql
profiles (
  id uuid primary key references auth.users(id),
  role text not null default 'student' check (role in ('student','instructor','admin')),
  display_name text,
  created_at timestamptz not null default now()
)

instructor_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
)
-- partial unique index: only one 'pending' row per user_id

courses (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid not null references profiles(id),
  title text not null,
  description text,
  status text not null default 'draft' check (status in ('draft','published')),
  created_at timestamptz not null default now()
)

sections (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  title text not null,
  order_index int not null
)

lessons (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references sections(id) on delete cascade,
  title text not null,
  video_path text,            -- storage object path, set after upload
  order_index int not null
)

enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id),
  course_id uuid not null references courses(id),
  status text not null default 'active' check (status in ('active','cancelled')),
  created_at timestamptz not null default now(),
  unique (student_id, course_id)
)

lesson_progress (
  student_id uuid not null references profiles(id),
  lesson_id uuid not null references lessons(id),
  completed_at timestamptz not null default now(),
  primary key (student_id, lesson_id)
)

reviews (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id),
  course_id uuid not null references courses(id),
  rating int not null check (rating between 1 and 5),
  body text,
  created_at timestamptz not null default now(),
  unique (student_id, course_id)
)
```

**Rationale**: `sections` sits between `courses` and `lessons` per the module/section requirement. `enrollments` and `reviews` both use a `unique (student_id, course_id)` constraint so "one active enrollment" and "one review per student" (specs: enrollment, reviews) are enforced by the database, not just by RLS/application logic — an `ON CONFLICT DO UPDATE` upsert covers the "editing an existing review" scenario. `lesson_progress` uses a composite primary key instead of a surrogate id since a (student, lesson) pair is naturally unique and this simplifies the RLS policy and upsert.

**Alternative considered**: Flat `lessons` directly under `courses` (no `sections`). Rejected per the explicit decision to model modules/sections like Udemy.

### RLS policy strategy: helper functions over repeated subqueries

Because `lessons`, `lesson_progress`, and the storage bucket policies all need to answer "does this course belong to this instructor?" or "is this student enrolled in the course this lesson belongs to?", these checks are defined once as `SECURITY DEFINER` SQL functions and reused across policies:

```sql
create function is_course_owner(course_id uuid) returns boolean
  language sql security definer stable as $$
    select exists (select 1 from courses c where c.id = course_id and c.instructor_id = auth.uid())
  $$;

create function is_enrolled(course_id uuid) returns boolean
  language sql security definer stable as $$
    select exists (
      select 1 from enrollments e
      where e.course_id = course_id and e.student_id = auth.uid() and e.status = 'active'
    )
  $$;

create function course_id_for_lesson(lesson_id uuid) returns uuid
  language sql security definer stable as $$
    select s.course_id from lessons l join sections s on s.id = l.section_id where l.id = lesson_id
  $$;
```

Policies then read as, e.g. on `lessons` SELECT: `is_course_owner(course_id_for_lesson(id)) OR is_enrolled(course_id_for_lesson(id)) OR (select status from courses ...) = 'published'` for metadata visibility (video access is handled separately, see below — lesson row metadata like title/order is visible as part of course-catalog even without enrollment, but `video_path` should not be trusted as an access grant by itself since the actual bytes are behind the storage policy).

**Rationale**: centralizing these checks avoids six near-duplicate `EXISTS` subqueries across `lessons`, `lesson_progress`, `reviews`, and `storage.objects` policies, and gives one place to fix if the ownership/enrollment definition changes (e.g., if `enrollments.status` gains more values later).

**Alternative considered**: Inlining the `EXISTS` subquery in every policy. Rejected — harder to keep consistent, and Supabase's own guidance recommends `SECURITY DEFINER` helper functions for multi-table RLS checks.

### Video delivery: private bucket + short-lived signed URL, requested server-side

Bucket `lesson-videos`, objects keyed as `{course_id}/{lesson_id}/{filename}`. `storage.objects` policies use `(storage.foldername(name))[1]::uuid` as the course id and call `is_course_owner(...)` / `is_enrolled(...)`.

The signed URL is never generated client-side. A server action `getLessonVideoUrl(lessonId)` runs with the requesting user's Supabase server client (cookie-based session, not service role), calls `createSignedUrl(path, 3600)`, and returns only the URL to the client component rendering the player. The player re-requests a fresh URL on page load/refresh rather than caching it beyond the session — matching the "regenerate on load" choice.

**Rationale**: this keeps the 1-hour expiry meaningful (spec: video-delivery) — if the URL were minted client-side with a public anon key, RLS on `storage.objects` alone would still gate the underlying read, but funneling it through a server action means we don't expose the raw storage path or invoke `createSignedUrl` with any elevated privilege from the browser.

### Next.js route/access structure

Route groups mirror role boundaries: `(public)`, `(student)`, `(instructor)`, `(admin)`. `middleware.ts` refreshes the Supabase session on every request; each protected route group's layout re-checks `profiles.role` server-side before rendering (defense in depth — RLS is the real boundary, but a redirect avoids flashing a forbidden UI).

All writes (create course, upload lesson, enroll, mark progress, submit review, request instructor role, admin decisions) go through server actions using a server-side Supabase client scoped to the user's session, so every insert/update is subject to the same RLS policies a direct API call would hit — no route bypasses RLS via a service-role key except the one documented case below.

**Exception**: promoting `profiles.role` to `instructor` on admin approval (instructor-onboarding spec) is a cross-user write (admin updating another user's row) — this is expressed as an RLS policy on `profiles` UPDATE that allows `role = 'admin'` callers to update other rows' `role`/`profiles`, not a service-role bypass, keeping the "no service role from app code" rule uniform.

### Instructor role assignment happens only via approval

`profiles.role` starts at `'student'` on signup (trigger creates the `profiles` row from `auth.users`). The only path to `'instructor'` is the `instructor_requests` approval flow — there is no self-service "become an instructor" toggle, matching the request/approval decision.

## Risks / Trade-offs

- **[Risk]** Signed URLs regenerated on every page load adds a round trip before video playback starts → **Mitigation**: acceptable for MVP; the server action is a single indexed lookup plus a Storage API call, not a heavy query.
- **[Risk]** `SECURITY DEFINER` helper functions run with elevated privilege and are an easy place to accidentally introduce a privilege-escalation bug if modified carelessly → **Mitigation**: keep them minimal (single-purpose boolean/id lookups), never accept caller-supplied `auth.uid()` as a parameter (always use the built-in `auth.uid()`), and cover them with RLS tests per spec scenario.
- **[Risk]** `unique (student_id, course_id)` on `reviews` means the "submit again updates existing review" behavior (spec: reviews) must be implemented as an upsert (`ON CONFLICT (student_id, course_id) DO UPDATE`) in the server action, not a plain insert → **Mitigation**: document this explicitly in tasks.md so it isn't implemented as insert-then-fail.
- **[Trade-off]** Course publish validation ("at least one section with at least one lesson") is easiest to enforce in the server action (query + conditional update) rather than a pure SQL constraint, since it spans three tables → acceptable since publish is a single, low-frequency, already-authenticated mutation path.

## Migration Plan

1. Create `profiles`, `instructor_requests`, `courses`, `sections`, `lessons`, `enrollments`, `lesson_progress`, `reviews` tables with the constraints above; enable RLS on all of them (no policies yet = fully locked).
2. Create the `is_course_owner`, `is_enrolled`, `course_id_for_lesson` helper functions.
3. Add RLS policies per table per the access matrix in the specs, using the helper functions.
4. Create the `lesson-videos` private Storage bucket and its `storage.objects` policies.
5. Add the `auth.users` → `profiles` creation trigger (`role = 'student'` default).
6. Manually seed the first `admin` row (direct SQL / Supabase Studio) — no self-service path to admin, by design.
7. Build the Next.js route groups and server actions on top of the now-enforced schema.

No rollback complexity beyond dropping the new schema — no pre-existing data or users to migrate.
