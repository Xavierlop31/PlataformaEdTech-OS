"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

// Used directly as a <form action>, whose type requires a void return, so
// failures are surfaced by throwing rather than returning { error } — Next.js
// renders the nearest error boundary for a thrown error from a server action.

// RLS (courses_insert_instructor_self) already requires profiles.role in
// ('instructor','admin') and instructor_id = auth.uid() — this action does
// not duplicate that check, it just surfaces the resulting error.
export async function createCourse(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;

  if (!title) {
    throw new Error("El título es obligatorio");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("No autenticado");
  }

  const { data, error } = await supabase
    .from("courses")
    .insert({ title, description, instructor_id: user.id })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "No se pudo crear el curso");
  }

  redirect(`/instructor/courses/${data.id}`);
}

export async function updateCourse(courseId: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;

  if (!title) {
    throw new Error("El título es obligatorio");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("courses")
    .update({ title, description })
    .eq("id", courseId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/instructor/courses/${courseId}`);
}

// redirectTo lets the two callers (instructor's own course page, admin
// moderation) send the user somewhere sensible after the course they were
// looking at no longer exists — it's server-supplied, never user input.
export async function deleteCourse(courseId: string, redirectTo?: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("courses").delete().eq("id", courseId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/admin/moderation");
  revalidatePath("/");
  if (redirectTo) {
    redirect(redirectTo);
  }
}

// "At least one section with at least one lesson" is checked here rather
// than as a DB constraint (design.md: publish validation spans 3 tables).
export async function publishCourse(courseId: string) {
  const supabase = await createClient();

  const { data: sections, error: sectionsError } = await supabase
    .from("sections")
    .select("id, lessons(id)")
    .eq("course_id", courseId);

  if (sectionsError) {
    throw new Error(sectionsError.message);
  }

  const hasPublishableContent = (sections ?? []).some(
    (s) => ((s.lessons ?? []) as { id: string }[]).length > 0,
  );

  if (!hasPublishableContent) {
    throw new Error("El curso necesita al menos una sección con una lección para publicarse");
  }

  const { error } = await supabase
    .from("courses")
    .update({ status: "published" })
    .eq("id", courseId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/instructor/courses/${courseId}`);
  revalidatePath("/");
}

export async function unpublishCourse(courseId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("courses")
    .update({ status: "draft" })
    .eq("id", courseId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/instructor/courses/${courseId}`);
  revalidatePath("/");
}
