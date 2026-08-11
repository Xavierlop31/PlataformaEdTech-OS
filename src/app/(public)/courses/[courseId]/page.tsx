import { notFound } from "next/navigation";
import Link from "next/link";
import { getCourseDetail } from "@/lib/data/courses";
import { getMyEnrollment } from "@/lib/data/enrollments";
import { getCourseReviews, getMyReview } from "@/lib/data/reviews";
import { enrollInCourse } from "@/lib/actions/enrollment";
import { submitReview, deleteReview } from "@/lib/actions/reviews";

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const course = await getCourseDetail(courseId);

  if (!course) {
    notFound();
  }

  const enrollment = await getMyEnrollment(courseId);
  const [reviews, myReview] = await Promise.all([
    getCourseReviews(courseId),
    getMyReview(courseId),
  ]);
  const enrollInThisCourse = enrollInCourse.bind(null, courseId);
  const submitReviewForThisCourse = submitReview.bind(null, courseId);

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-semibold">{course.title}</h1>
      {course.instructorName && (
        <p className="mt-1 text-sm text-gray-500">Por {course.instructorName}</p>
      )}
      <p className="mt-2 text-sm text-gray-500">
        {course.averageRating !== null
          ? `★ ${course.averageRating.toFixed(1)} (${course.reviewCount} reseñas)`
          : "Sin reseñas todavía"}
      </p>
      {course.description && <p className="mt-4">{course.description}</p>}

      <div className="mt-6">
        {enrollment?.status === "active" ? (
          <Link href={`/learn/${courseId}`} className="rounded bg-black px-4 py-2 text-white">
            Ir al curso
          </Link>
        ) : (
          course.status === "published" && (
            <form action={enrollInThisCourse}>
              <button type="submit" className="rounded bg-black px-4 py-2 text-white">
                Inscribirme (gratis)
              </button>
            </form>
          )
        )}
      </div>

      <h2 className="mt-8 mb-4 text-xl font-medium">Contenido del curso</h2>
      <ol className="flex flex-col gap-4">
        {course.sections.map((section) => (
          <li key={section.id}>
            <h3 className="font-medium">{section.title}</h3>
            <ol className="ml-4 mt-1 list-decimal">
              {section.lessons.map((lesson) => (
                <li key={lesson.id} className="text-sm">
                  {lesson.title}
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ol>

      <h2 className="mt-8 mb-4 text-xl font-medium">Reseñas</h2>

      {enrollment?.status === "active" && (
        <form action={submitReviewForThisCourse} className="mb-6 flex flex-col gap-2 rounded border p-4">
          <label className="text-sm font-medium">
            {myReview ? "Editar tu reseña" : "Deja tu reseña"}
          </label>
          <select
            name="rating"
            defaultValue={myReview?.rating ?? 5}
            className="w-24 rounded border px-2 py-1"
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} ★
              </option>
            ))}
          </select>
          <textarea
            name="body"
            defaultValue={myReview?.body ?? ""}
            placeholder="Cuéntanos qué te pareció el curso"
            className="rounded border px-3 py-2"
          />
          <button type="submit" className="w-fit rounded bg-black px-3 py-2 text-sm text-white">
            {myReview ? "Actualizar reseña" : "Publicar reseña"}
          </button>
        </form>
      )}

      {reviews.length === 0 ? (
        <p className="text-sm text-gray-500">Todavía no hay reseñas.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {reviews.map((review) => (
            <li key={review.id} className="rounded border p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">
                  {(review.profiles as { display_name: string | null } | null)?.display_name ??
                    "Estudiante"}{" "}
                  · {review.rating} ★
                </p>
                {myReview?.id === review.id && (
                  <form action={deleteReview.bind(null, courseId, review.id)}>
                    <button type="submit" className="text-xs text-red-600">
                      Eliminar
                    </button>
                  </form>
                )}
              </div>
              {review.body && <p className="mt-1 text-sm">{review.body}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
