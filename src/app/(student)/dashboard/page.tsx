import Link from "next/link";
import { getMyEnrollments } from "@/lib/data/enrollments";

export default async function StudentDashboardPage() {
  const enrollments = await getMyEnrollments();

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="mb-6 text-2xl font-semibold">Mis cursos</h1>
      {enrollments.length === 0 ? (
        <p className="text-gray-500">
          Todavía no te has inscrito en ningún curso. <Link href="/" className="underline">Ver catálogo</Link>
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {enrollments.map((enrollment) => {
            const course = enrollment.courses as { id: string; title: string; description: string | null } | null;
            if (!course) return null;
            return (
              <li key={enrollment.id} className="rounded border p-4">
                <Link href={`/learn/${course.id}`} className="font-medium underline">
                  {course.title}
                </Link>
                {course.description && <p className="mt-1 text-sm text-gray-500">{course.description}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
