"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

// Used directly as a <form action> (void-returning) — failures throw rather
// than returning { error }; see courses.ts for the same convention.

export async function createSection(courseId: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) {
    throw new Error("El título de la sección es obligatorio");
  }

  const supabase = await createClient();

  const { count } = await supabase
    .from("sections")
    .select("id", { count: "exact", head: true })
    .eq("course_id", courseId);

  const { error } = await supabase
    .from("sections")
    .insert({ course_id: courseId, title, order_index: count ?? 0 });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/instructor/courses/${courseId}`);
}

export async function updateSection(
  courseId: string,
  sectionId: string,
  formData: FormData,
) {
  const title = String(formData.get("title") ?? "").trim();
  const orderIndex = Number(formData.get("orderIndex"));

  if (!title || Number.isNaN(orderIndex)) {
    throw new Error("Datos de sección inválidos");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("sections")
    .update({ title, order_index: orderIndex })
    .eq("id", sectionId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/instructor/courses/${courseId}`);
}

export async function deleteSection(courseId: string, sectionId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("sections").delete().eq("id", sectionId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/instructor/courses/${courseId}`);
}
