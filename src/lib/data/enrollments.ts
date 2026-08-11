import { createClient } from "@/lib/supabase/server";

export async function getMyEnrollment(courseId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase
    .from("enrollments")
    .select("id, status")
    .eq("course_id", courseId)
    .eq("student_id", user.id)
    .maybeSingle();

  return data;
}

export async function getMyEnrollments() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  const { data } = await supabase
    .from("enrollments")
    .select("id, course_id, status, courses(id, title, description)")
    .eq("student_id", user.id)
    .order("created_at", { ascending: false });

  return data ?? [];
}

// Instructor-facing: relies on RLS (enrollments_select_own_owner_or_admin)
// to restrict this to courses the caller owns.
export async function getCourseEnrollments(courseId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("enrollments")
    .select("id, status, created_at, student_id, profiles(display_name)")
    .eq("course_id", courseId)
    .order("created_at", { ascending: false });

  return data ?? [];
}
