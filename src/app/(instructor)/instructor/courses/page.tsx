import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createCourse } from "@/lib/actions/courses";

export default async function InstructorCoursesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: courses } = await supabase
    .from("courses")
    .select("id, title, status")
    .eq("instructor_id", user!.id)
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="mb-6 text-2xl font-semibold">Mis cursos</h1>

      <ul className="mb-10 flex flex-col gap-2">
        {(courses ?? []).map((course) => (
          <li key={course.id} className="flex items-center justify-between rounded border p-3">
            <Link href={`/instructor/courses/${course.id}`} className="underline">
              {course.title}
            </Link>
            <span className="text-xs uppercase text-gray-500">{course.status}</span>
          </li>
        ))}
        {(!courses || courses.length === 0) && (
          <p className="text-gray-500">Todavía no has creado ningún curso.</p>
        )}
      </ul>

      <h2 className="mb-4 text-lg font-medium">Crear nuevo curso</h2>
      <form action={createCourse} className="flex flex-col gap-3">
        <input
          name="title"
          placeholder="Título"
          required
          className="rounded border px-3 py-2"
        />
        <textarea
          name="description"
          placeholder="Descripción"
          className="rounded border px-3 py-2"
        />
        <button type="submit" className="w-fit rounded bg-black px-3 py-2 text-white">
          Crear curso
        </button>
      </form>
    </div>
  );
}
