import { getCourseEnrollments } from "@/lib/data/enrollments";
import { getCourseDetail } from "@/lib/data/courses";
import { getCourseProgressSummary } from "@/lib/data/progress";

export default async function InstructorCourseEnrollmentsPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const [enrollments, course, progressByStudent] = await Promise.all([
    getCourseEnrollments(courseId),
    getCourseDetail(courseId),
    getCourseProgressSummary(courseId),
  ]);

  const totalLessons = course?.sections.reduce((sum, s) => sum + s.lessons.length, 0) ?? 0;

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="mb-6 text-2xl font-semibold">Estudiantes inscritos</h1>
      {enrollments.length === 0 ? (
        <p className="text-gray-500">Todavía no hay estudiantes inscritos.</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="py-2">Estudiante</th>
              <th className="py-2">Estado</th>
              <th className="py-2">Progreso</th>
              <th className="py-2">Inscrito el</th>
            </tr>
          </thead>
          <tbody>
            {enrollments.map((enrollment) => {
              const completed = progressByStudent.get(enrollment.student_id) ?? 0;
              return (
                <tr key={enrollment.id} className="border-b">
                  <td className="py-2">
                    {(enrollment.profiles as { display_name: string | null } | null)?.display_name ??
                      "Sin nombre"}
                  </td>
                  <td className="py-2">{enrollment.status}</td>
                  <td className="py-2">
                    {completed}/{totalLessons} lecciones
                  </td>
                  <td className="py-2">{new Date(enrollment.created_at).toLocaleDateString()}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
