-- RLS helper functions and policies.
-- See openspec/changes/add-course-platform/design.md - "RLS policy strategy".
--
-- All helper functions are SECURITY DEFINER + STABLE so they can be reused
-- across policies without each policy re-deriving the same joins, and so
-- they always evaluate against auth.uid() rather than a caller-supplied id
-- (never accept a user id parameter in these — that would defeat the point).

-- 3.1 Helper functions ------------------------------------------------------

create function is_admin()
returns boolean
language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = 'admin'
  )
$$;

create function is_course_owner(target_course_id uuid)
returns boolean
language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from courses c
    where c.id = target_course_id and c.instructor_id = auth.uid()
  )
$$;

create function is_course_published(target_course_id uuid)
returns boolean
language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from courses c
    where c.id = target_course_id and c.status = 'published'
  )
$$;

create function is_enrolled(target_course_id uuid)
returns boolean
language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from enrollments e
    where e.course_id = target_course_id
      and e.student_id = auth.uid()
      and e.status = 'active'
  )
$$;

create function course_id_for_section(target_section_id uuid)
returns uuid
language sql security definer stable set search_path = public as $$
  select s.course_id from sections s where s.id = target_section_id
$$;

create function course_id_for_lesson(target_lesson_id uuid)
returns uuid
language sql security definer stable set search_path = public as $$
  select s.course_id
  from lessons l
  join sections s on s.id = l.section_id
  where l.id = target_lesson_id
$$;

create function is_section_owner(target_section_id uuid)
returns boolean
language sql security definer stable set search_path = public as $$
  select is_course_owner(course_id_for_section(target_section_id))
$$;

create function is_lesson_owner(target_lesson_id uuid)
returns boolean
language sql security definer stable set search_path = public as $$
  select is_course_owner(course_id_for_lesson(target_lesson_id))
$$;

-- 3.2 profiles ----------------------------------------------------------------

create policy "profiles_select_own_or_admin"
  on profiles for select
  using (id = auth.uid() or is_admin());

create policy "profiles_update_own_or_admin"
  on profiles for update
  using (id = auth.uid() or is_admin())
  with check (id = auth.uid() or is_admin());

-- Defense in depth: the policy above lets a user update their own row, but
-- `role` must only ever change through an admin action (directly, or via the
-- approve_instructor_request RPC below). Block any non-admin role change here
-- so a student can never self-promote by issuing a plain UPDATE.
--
-- The auth.uid() is not null guard matters: this trigger runs for every
-- UPDATE regardless of RLS (triggers aren't skipped by RLS bypass), so
-- without it, the one-time manual admin seed in supabase/seed_admin.sql —
-- run from the SQL Editor with no authenticated session, hence
-- auth.uid() = null — would also be rejected.
create function public.prevent_role_self_escalation()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and new.role is distinct from old.role and not is_admin() then
    raise exception 'Only an admin can change profile role';
  end if;
  return new;
end;
$$;

create trigger profiles_protect_role
  before update on profiles
  for each row execute procedure public.prevent_role_self_escalation();

-- 3.3 instructor_requests -----------------------------------------------------

create policy "instructor_requests_select_own_or_admin"
  on instructor_requests for select
  using (user_id = auth.uid() or is_admin());

create policy "instructor_requests_insert_own"
  on instructor_requests for insert
  with check (user_id = auth.uid());

create policy "instructor_requests_update_admin_only"
  on instructor_requests for update
  using (is_admin())
  with check (is_admin());

-- Admin decision path: promotes profiles.role atomically with the request
-- status change, bypassing RLS internally (SECURITY DEFINER) but enforcing
-- the same is_admin() check the table policies already require.
create function approve_instructor_request(target_request_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  target_user_id uuid;
begin
  if not is_admin() then
    raise exception 'Only an admin can approve instructor requests';
  end if;

  update instructor_requests
    set status = 'approved', reviewed_by = auth.uid(), reviewed_at = now()
    where id = target_request_id and status = 'pending'
    returning user_id into target_user_id;

  if target_user_id is null then
    raise exception 'Request not found or not pending';
  end if;

  update profiles set role = 'instructor' where id = target_user_id;
end;
$$;

create function reject_instructor_request(target_request_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then
    raise exception 'Only an admin can reject instructor requests';
  end if;

  update instructor_requests
    set status = 'rejected', reviewed_by = auth.uid(), reviewed_at = now()
    where id = target_request_id and status = 'pending';
end;
$$;

-- 3.4 courses -------------------------------------------------------------------

create policy "courses_select_published_own_or_admin"
  on courses for select
  using (status = 'published' or instructor_id = auth.uid() or is_admin());

create policy "courses_insert_instructor_self"
  on courses for insert
  with check (
    instructor_id = auth.uid()
    and exists (
      select 1 from profiles p
      where p.id = auth.uid() and p.role in ('instructor', 'admin')
    )
  );

create policy "courses_update_own_or_admin"
  on courses for update
  using (instructor_id = auth.uid() or is_admin())
  with check (instructor_id = auth.uid() or is_admin());

create policy "courses_delete_own_or_admin"
  on courses for delete
  using (instructor_id = auth.uid() or is_admin());

-- 3.5 sections / lessons ---------------------------------------------------------

create policy "sections_select_published_own_or_admin"
  on sections for select
  using (is_course_published(course_id) or is_course_owner(course_id) or is_admin());

create policy "sections_insert_own"
  on sections for insert
  with check (is_course_owner(course_id));

create policy "sections_update_own_or_admin"
  on sections for update
  using (is_course_owner(course_id) or is_admin())
  with check (is_course_owner(course_id) or is_admin());

create policy "sections_delete_own_or_admin"
  on sections for delete
  using (is_course_owner(course_id) or is_admin());

create policy "lessons_select_published_own_or_admin"
  on lessons for select
  using (
    is_course_published(course_id_for_section(section_id))
    or is_section_owner(section_id)
    or is_admin()
  );

create policy "lessons_insert_own"
  on lessons for insert
  with check (is_section_owner(section_id));

create policy "lessons_update_own_or_admin"
  on lessons for update
  using (is_section_owner(section_id) or is_admin())
  with check (is_section_owner(section_id) or is_admin());

create policy "lessons_delete_own_or_admin"
  on lessons for delete
  using (is_section_owner(section_id) or is_admin());

-- 3.6 enrollments -----------------------------------------------------------------

create policy "enrollments_select_own_owner_or_admin"
  on enrollments for select
  using (student_id = auth.uid() or is_course_owner(course_id) or is_admin());

create policy "enrollments_insert_self_published"
  on enrollments for insert
  with check (student_id = auth.uid() and is_course_published(course_id));

-- 3.7 lesson_progress -----------------------------------------------------------

create policy "lesson_progress_select_own_owner_or_admin"
  on lesson_progress for select
  using (
    student_id = auth.uid()
    or is_course_owner(course_id_for_lesson(lesson_id))
    or is_admin()
  );

create policy "lesson_progress_insert_own_enrolled"
  on lesson_progress for insert
  with check (
    student_id = auth.uid() and is_enrolled(course_id_for_lesson(lesson_id))
  );

create policy "lesson_progress_update_own_enrolled"
  on lesson_progress for update
  using (student_id = auth.uid() and is_enrolled(course_id_for_lesson(lesson_id)))
  with check (student_id = auth.uid() and is_enrolled(course_id_for_lesson(lesson_id)));

-- 3.8 reviews ---------------------------------------------------------------------

create policy "reviews_select_published_own_owner_or_admin"
  on reviews for select
  using (
    is_course_published(course_id)
    or student_id = auth.uid()
    or is_course_owner(course_id)
    or is_admin()
  );

create policy "reviews_insert_own_enrolled"
  on reviews for insert
  with check (student_id = auth.uid() and is_enrolled(course_id));

create policy "reviews_update_own_enrolled"
  on reviews for update
  using (student_id = auth.uid() and is_enrolled(course_id))
  with check (student_id = auth.uid() and is_enrolled(course_id));

create policy "reviews_delete_own_or_admin"
  on reviews for delete
  using (student_id = auth.uid() or is_admin());
