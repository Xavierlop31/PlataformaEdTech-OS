## Why

No existe todavía ninguna plataforma para que instructores publiquen cursos en video y estudiantes se inscriban y los cursen. Se necesita un MVP tipo Udemy que cubra el ciclo completo: catálogo público, inscripción, gestión de cursos/lecciones por el instructor, progreso del estudiante y reseñas, construido sobre Next.js y Supabase con autorización enforced a nivel de base de datos vía RLS (no solo en la capa de aplicación).

## What Changes

- Nueva app Next.js (App Router) con Supabase Auth para login/signup y sesión gestionada vía middleware.
- Modelo de datos en Postgres (Supabase): `profiles`, `instructor_requests`, `courses`, `sections`, `lessons`, `enrollments`, `lesson_progress`, `reviews`.
- Políticas RLS por tabla que reflejan tres roles (`student`, `instructor`, `admin`) y las reglas de visibilidad/edición descritas en las capabilities de abajo.
- Bucket privado de Supabase Storage (`lesson-videos`) con policies sobre `storage.objects` y entrega de video vía signed URLs de corta duración (~1h), generadas server-side.
- Catálogo público de cursos publicados (`status = published`), con detalle de curso, secciones/lecciones (metadata visible, video protegido) y reseñas.
- Flujo de inscripción gratuita (sin cobro) a cursos publicados.
- CRUD de cursos, secciones y lecciones para instructores sobre sus propios cursos (incluye subir video y publicar/despublicar).
- Tracking de progreso del estudiante por lección completada.
- Reseñas (rating + texto) restringidas a estudiantes inscritos en el curso reseñado.
- Flujo de solicitud/aprobación de rol instructor (`instructor_requests`) con decisión por un admin.
- Panel de admin básico: revisar y aprobar/rechazar solicitudes de instructor, moderar cursos y reseñas.

## Capabilities

### New Capabilities
- `course-catalog`: Catálogo público de cursos publicados — listado, detalle, y visibilidad de secciones/lecciones para visitantes y estudiantes.
- `course-management`: CRUD de cursos, secciones y lecciones por parte del instructor propietario, incluyendo carga de video y control de estado draft/published.
- `video-delivery`: Almacenamiento del video de lección en Supabase Storage y entrega controlada vía signed URLs de corta duración, solo a usuarios con acceso (inscrito o instructor propietario).
- `enrollment`: Inscripción gratuita de estudiantes a cursos publicados y consulta de sus propias inscripciones.
- `lesson-progress`: Registro de lecciones completadas por estudiante inscrito y consulta de su propio progreso por curso.
- `reviews`: Publicación y edición de una reseña (rating + texto) por estudiante inscrito, y lectura pública de reseñas de cursos publicados.
- `instructor-onboarding`: Solicitud de rol instructor por un usuario y aprobación/rechazo por un admin, con la promoción de rol resultante.
- `admin-moderation`: Panel de administración para revisar solicitudes de instructor y moderar (ocultar/eliminar) cursos y reseñas.

### Modified Capabilities
(ninguna — proyecto greenfield, no hay specs existentes)

## Impact

- **Base de datos**: nuevas tablas `profiles`, `instructor_requests`, `courses`, `sections`, `lessons`, `enrollments`, `lesson_progress`, `reviews`, todas con RLS habilitado y policies por rol.
- **Storage**: nuevo bucket privado `lesson-videos` con policies sobre `storage.objects`.
- **Auth**: Supabase Auth (email/password como mínimo) + trigger para crear fila en `profiles` al registrarse.
- **App Next.js**: nuevas rutas segmentadas por rol (`(public)`, `(student)`, `(instructor)`, `(admin)`), middleware de sesión, server actions para todas las mutaciones (nunca se usa la service role key desde el cliente).
- **Dependencias nuevas**: `@supabase/supabase-js`, `@supabase/ssr` (o equivalente para Next.js App Router).
