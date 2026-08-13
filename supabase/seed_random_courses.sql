-- Not a migration — run manually in the Supabase SQL Editor to generate
-- test data. Requires at least one profile with role 'instructor' or
-- 'admin' already present (see seed_admin.sql / approve an instructor
-- request first).
--
-- Titles are prefixed with "[SEED]" so this batch is easy to find and
-- remove later:
--   delete from courses where title like '[SEED]%';

do $$
declare
  instructor_ids uuid[];
  subjects text[] := array[
    'Python', 'JavaScript', 'TypeScript', 'Diseño UX/UI', 'Marketing Digital',
    'Finanzas Personales', 'Fotografía', 'Excel Avanzado', 'SQL', 'Machine Learning',
    'Ilustración Digital', 'Gestión de Proyectos', 'Inglés de Negocios',
    'Edición de Video', 'Ciberseguridad', 'Redes Sociales', 'Copywriting',
    'React', 'Data Science', 'Diseño de Videojuegos', 'Contabilidad',
    'Emprendimiento', 'SEO', 'Producción Musical', 'Negociación'
  ];
  levels text[] := array[
    'para principiantes', 'nivel intermedio', 'nivel avanzado',
    'desde cero', 'nivel profesional', 'edición 2026'
  ];
  chosen_instructor uuid;
  chosen_subject text;
  chosen_level text;
  chosen_status text;
begin
  select array_agg(id) into instructor_ids
  from profiles
  where role in ('instructor', 'admin');

  if instructor_ids is null or array_length(instructor_ids, 1) = 0 then
    raise exception 'No hay ningún perfil con role instructor/admin. Aprueba al menos una solicitud de instructor antes de correr este seed.';
  end if;

  for i in 1..50 loop
    chosen_instructor := instructor_ids[1 + floor(random() * array_length(instructor_ids, 1))::int];
    chosen_subject := subjects[1 + floor(random() * array_length(subjects, 1))::int];
    chosen_level := levels[1 + floor(random() * array_length(levels, 1))::int];
    chosen_status := case when random() < 0.8 then 'published' else 'draft' end;

    insert into courses (instructor_id, title, description, status)
    values (
      chosen_instructor,
      '[SEED] ' || chosen_subject || ' ' || chosen_level,
      'Curso de prueba generado automáticamente sobre ' || lower(chosen_subject) || '.',
      chosen_status
    );
  end loop;
end $$;