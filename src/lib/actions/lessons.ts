"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

// Used directly as a <form action> (void-returning) — failures throw rather
// than returning { error }; see courses.ts for the same convention.

export async function createLesson(
  courseId: string,
  sectionId: string,
  formData: FormData,
) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) {
    throw new Error("El título de la lección es obligatorio");
  }

  const supabase = await createClient();

  const { count } = await supabase
    .from("lessons")
    .select("id", { count: "exact", head: true })
    .eq("section_id", sectionId);

  const { error } = await supabase
    .from("lessons")
    .insert({ section_id: sectionId, title, order_index: count ?? 0 });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/instructor/courses/${courseId}`);
}

export async function updateLesson(
  courseId: string,
  lessonId: string,
  formData: FormData,
) {
  const title = String(formData.get("title") ?? "").trim();
  const orderIndex = Number(formData.get("orderIndex"));

  if (!title || Number.isNaN(orderIndex)) {
    throw new Error("Datos de lección inválidos");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("lessons")
    .update({ title, order_index: orderIndex })
    .eq("id", lessonId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/instructor/courses/${courseId}`);
  revalidatePath(`/instructor/courses/${courseId}/lessons/${lessonId}`);
}

export async function deleteLesson(courseId: string, lessonId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("lessons").delete().eq("id", lessonId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/instructor/courses/${courseId}`);
}
