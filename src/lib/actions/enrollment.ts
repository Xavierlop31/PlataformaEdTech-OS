"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

// Upsert against the (student_id, course_id) unique constraint so a repeat
// enrollment attempt is a no-op rather than a duplicate-row error
// (enrollment spec: "Duplicate enrollment prevented").
export async function enrollInCourse(courseId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const { error } = await supabase.from("enrollments").upsert(
    { student_id: user.id, course_id: courseId, status: "active" },
    { onConflict: "student_id,course_id", ignoreDuplicates: true },
  );

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/courses/${courseId}`);
  redirect(`/learn/${courseId}`);
}
