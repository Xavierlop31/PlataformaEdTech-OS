import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { publishCourse, unpublishCourse, deleteCourse } from "@/lib/actions/courses";
import { deleteReview } from "@/lib/actions/reviews";

export default async function AdminModerationPage() {
  const supabase = await createClient();

  const { data: courses } = await supabase
    .from("courses")
    .select("id, title, status, profiles(display_name)")
    .order("created_at", { ascending: false });

  const { data: reviews } = await supabase
    .from("reviews")
    .select("id, rating, body, course_id, courses(title), profiles(display_name)")
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="mb-6 text-2xl font-semibold">Moderación</h1>

      <h2 className="mb-3 text-lg font-medium">Cursos</h2>
      <ul className="mb-10 flex flex-col gap-2">
        {(courses ?? []).map((course) => (
          <li key={course.id} className="flex items-center justify-between rounded border p-3 text-sm">
            <div>
              <Link href={`/courses/${course.id}`} className="underline">
                {course.title}
              </Link>
              <span className="ml-2 text-xs uppercase text-gray-500">{course.status}</span>
              <p className="text-xs text-gray-500">
                Por {(course.profiles as { display_name: string | null } | null)?.display_name ?? "—"}
              </p>
            </div>
            <div className="flex gap-2">
              {course.status === "published" ? (
                <form action={unpublishCourse.bind(null, course.id)}>
                  <button type="submit" className="rounded bg-yellow-700 px-2 py-1 text-xs text-white">
                    Despublicar
                  </button>
                </form>
              ) : (
                <form action={publishCourse.bind(null, course.id)}>
                  <button type="submit" className="rounded bg-green-700 px-2 py-1 text-xs text-white">
                    Publicar
                  </button>
                </form>
              )}
              <form action={deleteCourse.bind(null, course.id, undefined)}>
                <button type="submit" className="rounded bg-red-700 px-2 py-1 text-xs text-white">
                  Eliminar
                </button>
              </form>
            </div>
          </li>
        ))}
        {(!courses || courses.length === 0) && (
          <p className="text-sm text-gray-500">No hay cursos todavía.</p>
        )}
      </ul>

      <h2 className="mb-3 text-lg font-medium">Reseñas</h2>
      <ul className="flex flex-col gap-2">
        {(reviews ?? []).map((review) => (
          <li key={review.id} className="flex items-center justify-between rounded border p-3 text-sm">
            <div>
              <p>
                {(review.profiles as { display_name: string | null } | null)?.display_name ?? "—"} ·{" "}
                {review.rating} ★ en{" "}
                {(review.courses as { title: string } | null)?.title ?? "—"}
              </p>
              {review.body && <p className="text-xs text-gray-500">{review.body}</p>}
            </div>
            <form action={deleteReview.bind(null, review.course_id, review.id)}>
              <button type="submit" className="rounded bg-red-700 px-2 py-1 text-xs text-white">
                Eliminar
              </button>
            </form>
          </li>
        ))}
        {(!reviews || reviews.length === 0) && (
          <p className="text-sm text-gray-500">No hay reseñas todavía.</p>
        )}
      </ul>
    </div>
  );
}
