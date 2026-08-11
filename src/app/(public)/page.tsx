import Link from "next/link";
import { listPublishedCourses } from "@/lib/data/courses";

export default async function CatalogPage() {
  const courses = await listPublishedCourses();

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="mb-8 text-3xl font-semibold">Catálogo de cursos</h1>
      {courses.length === 0 ? (
        <p className="text-gray-500">Todavía no hay cursos publicados.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {courses.map((course) => (
            <li key={course.id} className="rounded border p-4">
              <Link href={`/courses/${course.id}`} className="text-lg font-medium underline">
                {course.title}
              </Link>
              {course.instructorName && (
                <p className="text-sm text-gray-500">Por {course.instructorName}</p>
              )}
              {course.description && <p className="mt-2 text-sm">{course.description}</p>}
              <p className="mt-2 text-sm text-gray-500">
                {course.averageRating !== null
                  ? `★ ${course.averageRating.toFixed(1)} (${course.reviewCount} reseñas)`
                  : "Sin reseñas todavía"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
