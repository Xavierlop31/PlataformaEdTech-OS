-- 4.1 Private bucket for lesson video -----------------------------------------
-- Objects are keyed as {course_id}/{lesson_id}/{filename}; see design.md.
insert into storage.buckets (id, name, public)
values ('lesson-videos', 'lesson-videos', false)
on conflict (id) do nothing;

-- 4.2 storage.objects policies for the lesson-videos bucket ---------------------
-- (storage.foldername(name))[1] is the first path segment, i.e. the course id.

create policy "lesson_videos_read_owner_or_enrolled"
  on storage.objects for select
  using (
    bucket_id = 'lesson-videos'
    and (
      is_course_owner(((storage.foldername(name))[1])::uuid)
      or is_enrolled(((storage.foldername(name))[1])::uuid)
      or is_admin()
    )
  );

create policy "lesson_videos_write_owner_only"
  on storage.objects for insert
  with check (
    bucket_id = 'lesson-videos'
    and is_course_owner(((storage.foldername(name))[1])::uuid)
  );

create policy "lesson_videos_update_owner_only"
  on storage.objects for update
  using (
    bucket_id = 'lesson-videos'
    and is_course_owner(((storage.foldername(name))[1])::uuid)
  )
  with check (
    bucket_id = 'lesson-videos'
    and is_course_owner(((storage.foldername(name))[1])::uuid)
  );

create policy "lesson_videos_delete_owner_only"
  on storage.objects for delete
  using (
    bucket_id = 'lesson-videos'
    and is_course_owner(((storage.foldername(name))[1])::uuid)
  );
