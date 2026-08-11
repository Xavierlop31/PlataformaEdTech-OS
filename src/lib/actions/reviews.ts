"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

// Used directly as a <form action> (void-returning) — failures throw rather
// than returning { error }; see courses.ts for the same convention.

// Upsert on (student_id, course_id): a second submission for the same
// course updates the existing review instead of creating a duplicate
// (reviews spec: "One review per student per course"). RLS
// (reviews_insert_own_enrolled / reviews_update_own_enrolled) requires an
// active enrollment either way.
export async function submitReview(courseId: string, formData: FormData) {
  const rating = Number(formData.get("rating"));
  const body = String(formData.get("body") ?? "").trim() || null;

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error("La calificación debe ser un número entre 1 y 5");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("No autenticado");
  }

  const { error } = await supabase
    .from("reviews")
    .upsert(
      { student_id: user.id, course_id: courseId, rating, body },
      { onConflict: "student_id,course_id" },
    );

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/courses/${courseId}`);
}

export async function deleteReview(courseId: string, reviewId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("reviews").delete().eq("id", reviewId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/courses/${courseId}`);
}
