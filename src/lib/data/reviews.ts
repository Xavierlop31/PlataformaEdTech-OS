import { createClient } from "@/lib/supabase/server";

export async function getCourseReviews(courseId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("reviews")
    .select("id, student_id, rating, body, created_at, profiles(display_name)")
    .eq("course_id", courseId)
    .order("created_at", { ascending: false });

  return data ?? [];
}

export async function getMyReview(courseId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase
    .from("reviews")
    .select("id, rating, body")
    .eq("course_id", courseId)
    .eq("student_id", user.id)
    .maybeSingle();

  return data;
}
