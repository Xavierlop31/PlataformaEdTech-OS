import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCourseDetail } from "@/lib/data/courses";
import { getMyEnrollment } from "@/lib/data/enrollments";
import { getMyCompletedLessonIds } from "@/lib/data/progress";
import { getLessonVideoUrl } from "@/lib/actions/video";
import { markLessonComplete } from "@/lib/actions/progress";

export default async function LearnCoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ lesson?: string }>;
}) {
  const { courseId } = await params;
  const { lesson: lessonParam } = await searchParams;

  const course = await getCourseDetail(courseId);
  if (!course) {
    notFound();
  }

  const enrollment = await getMyEnrollment(courseId);
  if (enrollment?.status !== "active") {
    redirect(`/courses/${courseId}`);
  }

  const allLessons = course.sections.flatMap((s) => s.lessons);
  if (allLessons.length === 0) {
    notFound();
  }

  const completedIds = await getMyCompletedLessonIds(allLessons.map((l) => l.id));
  const currentLesson =
    allLessons.find((l) => l.id === lessonParam) ??
    allLessons.find((l) => !completedIds.has(l.id)) ??
    allLessons[0];

  const { url: videoUrl, error: videoError } = await getLessonVideoUrl(currentLesson.id);
  const markCompleteForCurrent = markLessonComplete.bind(null, courseId, currentLesson.id);

  return (
    <div className="mx-auto flex max-w-5xl gap-8 px-6 py-12">
      <aside className="w-64 shrink-0">
        <h2 className="mb-3 font-medium">{course.title}</h2>
        <ol className="flex flex-col gap-3">
          {course.sections.map((section) => (
            <li key={section.id}>
              <p className="text-sm font-medium text-gray-500">{section.title}</p>
              <ol className="mt-1 flex flex-col gap-1">
                {section.lessons.map((lesson) => (
                  <li key={lesson.id}>
                    <Link
                      href={`/learn/${courseId}?lesson=${lesson.id}`}
                      className={`text-sm ${lesson.id === currentLesson.id ? "font-semibold underline" : ""}`}
                    >
                      {completedIds.has(lesson.id) ? "✓ " : ""}
                      {lesson.title}
                    </Link>
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ol>
      </aside>

      <div className="flex-1">
        <h1 className="mb-4 text-xl font-semibold">{currentLesson.title}</h1>
        {videoUrl ? (
          <video key={videoUrl} src={videoUrl} controls className="w-full rounded" />
        ) : (
          <p className="text-sm text-gray-500">{videoError ?? "Video no disponible todavía."}</p>
        )}
        <form action={markCompleteForCurrent} className="mt-4">
          <button type="submit" className="rounded bg-black px-3 py-2 text-sm text-white">
            {completedIds.has(currentLesson.id) ? "Marcada como completada ✓" : "Marcar como completada"}
          </button>
        </form>
      </div>
    </div>
  );
}
