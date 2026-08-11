-- Core schema for the course platform.
-- See openspec/changes/add-course-platform/design.md for the full data model rationale.

create extension if not exists pgcrypto;

-- 2.1 profiles ---------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'student' check (role in ('student', 'instructor', 'admin')),
  display_name text,
  created_at timestamptz not null default now()
);

-- 2.2 auth.users -> profiles creation trigger ---------------------------
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2.3 instructor_requests ------------------------------------------------
create table instructor_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references profiles (id),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

-- At most one pending request per user.
create unique index instructor_requests_one_pending_per_user
  on instructor_requests (user_id)
  where (status = 'pending');

-- 2.4 courses -------------------------------------------------------------
create table courses (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid not null references profiles (id),
  title text not null,
  description text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now()
);

-- 2.5 sections --------------------------------------------------------------
create table sections (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses (id) on delete cascade,
  title text not null,
  order_index int not null
);

-- 2.6 lessons -----------------------------------------------------------------
create table lessons (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references sections (id) on delete cascade,
  title text not null,
  video_path text,
  order_index int not null
);

-- 2.7 enrollments -----------------------------------------------------------
create table enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles (id),
  course_id uuid not null references courses (id),
  status text not null default 'active' check (status in ('active', 'cancelled')),
  created_at timestamptz not null default now(),
  unique (student_id, course_id)
);

-- 2.8 lesson_progress ---------------------------------------------------------
create table lesson_progress (
  student_id uuid not null references profiles (id),
  lesson_id uuid not null references lessons (id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (student_id, lesson_id)
);

-- 2.9 reviews -----------------------------------------------------------------
create table reviews (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles (id),
  course_id uuid not null references courses (id),
  rating int not null check (rating between 1 and 5),
  body text,
  created_at timestamptz not null default now(),
  unique (student_id, course_id)
);

-- 2.10 Enable RLS on every table (no policies yet — fully locked until 0002). ----
alter table profiles enable row level security;
alter table instructor_requests enable row level security;
alter table courses enable row level security;
alter table sections enable row level security;
alter table lessons enable row level security;
alter table enrollments enable row level security;
alter table lesson_progress enable row level security;
alter table reviews enable row level security;
