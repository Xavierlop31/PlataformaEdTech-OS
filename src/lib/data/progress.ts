import { createClient } from "@/lib/supabase/server";

export async function getMyCompletedLessonIds(lessonIds: string[]): Promise<Set<string>> {
  if (lessonIds.length === 0) return new Set();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return new Set();

  const { data } = await supabase
    .from("lesson_progress")
    .select("lesson_id")
    .eq("student_id", user.id)
    .in("lesson_id", lessonIds);

  return new Set((data ?? []).map((row) => row.lesson_id));
}

// Instructor-facing summary: completed lesson count per enrolled student,
// out of the course's total lesson count. Relies on RLS
// (lesson_progress_select_own_owner_or_admin) to scope this to owned courses.
export async function getCourseProgressSummary(courseId: string) {
  const supabase = await createClient();

  const { data: enrollments } = await supabase
    .from("enrollments")
    .select("student_id")
    .eq("course_id", courseId);

  const studentIds = (enrollments ?? []).map((e) => e.student_id);
  if (studentIds.length === 0) return new Map<string, number>();

  const { data: lessonIdRows } = await supabase
    .from("lessons")
    .select("id, sections!inner(course_id)")
    .eq("sections.course_id", courseId);

  const lessonIds = (lessonIdRows ?? []).map((l) => l.id);
  if (lessonIds.length === 0) return new Map<string, number>();

  const { data: progressRows } = await supabase
    .from("lesson_progress")
    .select("student_id, lesson_id")
    .in("student_id", studentIds)
    .in("lesson_id", lessonIds);

  const completedByStudent = new Map<string, number>();
  for (const row of progressRows ?? []) {
    completedByStudent.set(row.student_id, (completedByStudent.get(row.student_id) ?? 0) + 1);
  }

  return completedByStudent;
}
