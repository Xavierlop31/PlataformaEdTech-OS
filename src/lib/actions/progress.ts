"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

// RLS (lesson_progress_insert_own_enrolled) requires an active enrollment
// in the lesson's course — a non-enrolled caller's insert is rejected there.
export async function markLessonComplete(courseId: string, lessonId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("No autenticado");
  }

  const { error } = await supabase
    .from("lesson_progress")
    .upsert(
      { student_id: user.id, lesson_id: lessonId },
      { onConflict: "student_id,lesson_id" },
    );

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/learn/${courseId}`);
}
