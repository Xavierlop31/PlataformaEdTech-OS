import { createClient } from "@/lib/supabase/server";

export type CourseSummary = {
  id: string;
  title: string;
  description: string | null;
  instructorName: string | null;
  averageRating: number | null;
  reviewCount: number;
};

// RLS (courses_select_published_own_or_admin) already restricts this to
// published courses for anonymous/student callers — the .eq() below is
// belt-and-suspenders, not the actual security boundary.
export async function listPublishedCourses(): Promise<CourseSummary[]> {
  const supabase = await createClient();

  const { data: courses, error } = await supabase
    .from("courses")
    .select("id, title, description, profiles(display_name)")
    .eq("status", "published")
    .order("created_at", { ascending: false });

  if (error) throw error;
  if (!courses || courses.length === 0) return [];

  const { data: ratings } = await supabase
    .from("course_ratings")
    .select("course_id, average_rating, review_count")
    .in(
      "course_id",
      courses.map((c) => c.id),
    );

  const ratingByCourse = new Map(ratings?.map((r) => [r.course_id, r]) ?? []);

  return courses.map((c) => ({
    id: c.id,
    title: c.title,
    description: c.description,
    instructorName: (c.profiles as { display_name: string | null } | null)?.display_name ?? null,
    averageRating: ratingByCourse.get(c.id)?.average_rating ?? null,
    reviewCount: ratingByCourse.get(c.id)?.review_count ?? 0,
  }));
}

export type CourseDetail = {
  id: string;
  title: string;
  description: string | null;
  status: "draft" | "published";
  instructorId: string;
  instructorName: string | null;
  averageRating: number | null;
  reviewCount: number;
  sections: {
    id: string;
    title: string;
    orderIndex: number;
    lessons: { id: string; title: string; orderIndex: number; hasVideo: boolean }[];
  }[];
};

// Returns null when the course doesn't exist OR the caller isn't allowed to
// see it (draft course, not owner/admin) — RLS makes those indistinguishable
// at the query level, which is the desired "not found" behavior for callers.
export async function getCourseDetail(courseId: string): Promise<CourseDetail | null> {
  const supabase = await createClient();

  const { data: course, error } = await supabase
    .from("courses")
    .select("id, title, description, status, instructor_id, profiles(display_name)")
    .eq("id", courseId)
    .single();

  if (error || !course) return null;

  const { data: sections } = await supabase
    .from("sections")
    .select("id, title, order_index, lessons(id, title, order_index, video_path)")
    .eq("course_id", courseId)
    .order("order_index", { ascending: true });

  const { data: rating } = await supabase
    .from("course_ratings")
    .select("average_rating, review_count")
    .eq("course_id", courseId)
    .maybeSingle();

  return {
    id: course.id,
    title: course.title,
    description: course.description,
    status: course.status,
    instructorId: course.instructor_id,
    instructorName: (course.profiles as { display_name: string | null } | null)?.display_name ?? null,
    averageRating: rating?.average_rating ?? null,
    reviewCount: rating?.review_count ?? 0,
    sections: (sections ?? [])
      .slice()
      .sort((a, b) => a.order_index - b.order_index)
      .map((s) => ({
        id: s.id,
        title: s.title,
        orderIndex: s.order_index,
        lessons: (
          (s.lessons ?? []) as { id: string; title: string; order_index: number; video_path: string | null }[]
        )
          .slice()
          .sort((a, b) => a.order_index - b.order_index)
          .map((l) => ({
            id: l.id,
            title: l.title,
            orderIndex: l.order_index,
            hasVideo: !!l.video_path,
          })),
      })),
  };
}
