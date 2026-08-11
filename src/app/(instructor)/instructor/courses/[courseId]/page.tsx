import Link from "next/link";
import { notFound } from "next/navigation";
import { getCourseDetail } from "@/lib/data/courses";
import {
  updateCourse,
  deleteCourse,
  publishCourse,
  unpublishCourse,
} from "@/lib/actions/courses";
import { createSection, updateSection, deleteSection } from "@/lib/actions/sections";
import { createLesson, deleteLesson } from "@/lib/actions/lessons";

export default async function InstructorCourseEditPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const course = await getCourseDetail(courseId);

  if (!course) {
    notFound();
  }

  const updateCourseWithId = updateCourse.bind(null, courseId);
  const deleteCourseWithId = deleteCourse.bind(null, courseId, "/instructor/courses");
  const publishCourseWithId = publishCourse.bind(null, courseId);
  const unpublishCourseWithId = unpublishCourse.bind(null, courseId);
  const createSectionWithId = createSection.bind(null, courseId);

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Editar curso</h1>
        <span className="text-xs uppercase text-gray-500">{course.status}</span>
      </div>

      <div className="mb-4 flex gap-3">
        <Link href={`/instructor/courses/${courseId}/enrollments`} className="text-sm underline">
          Ver inscritos y progreso
        </Link>
      </div>

      <form action={updateCourseWithId} className="mb-4 flex flex-col gap-3">
        <input
          name="title"
          defaultValue={course.title}
          required
          className="rounded border px-3 py-2"
        />
        <textarea
          name="description"
          defaultValue={course.description ?? ""}
          className="rounded border px-3 py-2"
        />
        <button type="submit" className="w-fit rounded bg-black px-3 py-2 text-white">
          Guardar cambios
        </button>
      </form>

      <div className="mb-10 flex gap-3">
        {course.status === "draft" ? (
          <form action={publishCourseWithId}>
            <button type="submit" className="rounded bg-green-700 px-3 py-2 text-white">
              Publicar curso
            </button>
          </form>
        ) : (
          <form action={unpublishCourseWithId}>
            <button type="submit" className="rounded bg-yellow-700 px-3 py-2 text-white">
              Despublicar curso
            </button>
          </form>
        )}
        <form action={deleteCourseWithId}>
          <button type="submit" className="rounded bg-red-700 px-3 py-2 text-white">
            Eliminar curso
          </button>
        </form>
      </div>

      <h2 className="mb-4 text-lg font-medium">Secciones y lecciones</h2>
      <div className="flex flex-col gap-6">
        {course.sections.map((section) => {
          const updateSectionWithIds = updateSection.bind(null, courseId, section.id);
          const deleteSectionWithIds = deleteSection.bind(null, courseId, section.id);
          const createLessonWithIds = createLesson.bind(null, courseId, section.id);

          return (
            <div key={section.id} className="rounded border p-4">
              <form action={updateSectionWithIds} className="mb-3 flex items-center gap-2">
                <input
                  name="title"
                  defaultValue={section.title}
                  className="flex-1 rounded border px-2 py-1"
                />
                <input
                  type="number"
                  name="orderIndex"
                  defaultValue={section.orderIndex}
                  className="w-16 rounded border px-2 py-1"
                />
                <button type="submit" className="rounded border px-2 py-1 text-sm">
                  Guardar
                </button>
              </form>

              <ul className="mb-3 flex flex-col gap-1">
                {section.lessons.map((lesson) => (
                  <li key={lesson.id} className="flex items-center justify-between text-sm">
                    <Link
                      href={`/instructor/courses/${courseId}/lessons/${lesson.id}`}
                      className="underline"
                    >
                      {lesson.orderIndex}. {lesson.title} {lesson.hasVideo ? "🎬" : ""}
                    </Link>
                    <form action={deleteLesson.bind(null, courseId, lesson.id)}>
                      <button type="submit" className="text-xs text-red-600">
                        Eliminar
                      </button>
                    </form>
                  </li>
                ))}
                {section.lessons.length === 0 && (
                  <p className="text-xs text-gray-500">Sin lecciones todavía.</p>
                )}
              </ul>

              <form action={createLessonWithIds} className="mb-3 flex gap-2">
                <input
                  name="title"
                  placeholder="Nueva lección"
                  required
                  className="flex-1 rounded border px-2 py-1 text-sm"
                />
                <button type="submit" className="rounded border px-2 py-1 text-sm">
                  Añadir lección
                </button>
              </form>

              <form action={deleteSectionWithIds}>
                <button type="submit" className="text-xs text-red-600">
                  Eliminar sección
                </button>
              </form>
            </div>
          );
        })}
      </div>

      <form action={createSectionWithId} className="mt-6 flex gap-2">
        <input
          name="title"
          placeholder="Nueva sección"
          required
          className="flex-1 rounded border px-3 py-2"
        />
        <button type="submit" className="rounded bg-black px-3 py-2 text-white">
          Añadir sección
        </button>
      </form>
    </div>
  );
}
