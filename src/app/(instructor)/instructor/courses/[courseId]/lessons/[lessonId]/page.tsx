import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateLesson, deleteLesson } from "@/lib/actions/lessons";
import { uploadLessonVideo } from "@/lib/actions/video";

export default async function InstructorLessonEditPage({
  params,
}: {
  params: Promise<{ courseId: string; lessonId: string }>;
}) {
  const { courseId, lessonId } = await params;

  const supabase = await createClient();
  const { data: lesson, error } = await supabase
    .from("lessons")
    .select("id, title, order_index, video_path")
    .eq("id", lessonId)
    .single();

  if (error || !lesson) {
    notFound();
  }

  const updateLessonWithIds = updateLesson.bind(null, courseId, lessonId);
  const deleteLessonWithIds = deleteLesson.bind(null, courseId, lessonId);
  const uploadLessonVideoWithIds = uploadLessonVideo.bind(null, courseId, lessonId);

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="mb-6 text-2xl font-semibold">Editar lección</h1>

      <form action={updateLessonWithIds} className="mb-8 flex flex-col gap-3">
        <input
          name="title"
          defaultValue={lesson.title}
          required
          className="rounded border px-3 py-2"
        />
        <input
          type="number"
          name="orderIndex"
          defaultValue={lesson.order_index}
          className="w-24 rounded border px-3 py-2"
        />
        <button type="submit" className="w-fit rounded bg-black px-3 py-2 text-white">
          Guardar
        </button>
      </form>

      <h2 className="mb-3 text-lg font-medium">Video</h2>
      <p className="mb-3 text-sm text-gray-500">
        {lesson.video_path ? "Ya hay un video subido — subir uno nuevo lo reemplaza." : "Sin video todavía."}
      </p>
      <form action={uploadLessonVideoWithIds} className="mb-8 flex flex-col gap-3">
        <input type="file" name="file" accept="video/*" required />
        <button type="submit" className="w-fit rounded bg-black px-3 py-2 text-white">
          Subir video
        </button>
      </form>

      <form action={deleteLessonWithIds}>
        <button type="submit" className="rounded bg-red-700 px-3 py-2 text-white">
          Eliminar lección
        </button>
      </form>
    </div>
  );
}
