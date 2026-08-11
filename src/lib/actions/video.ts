"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

const SIGNED_URL_TTL_SECONDS = 60 * 60; // 1 hour — see design.md "Video delivery"

// Authorization is enforced by the storage RLS policies on
// storage.objects (lesson_videos_read_owner_or_enrolled), not by this
// function — createSignedUrl fails for a caller who isn't the owning
// instructor or an actively enrolled student.
export async function getLessonVideoUrl(lessonId: string) {
  const supabase = await createClient();

  const { data: lesson, error: lessonError } = await supabase
    .from("lessons")
    .select("video_path")
    .eq("id", lessonId)
    .single();

  if (lessonError || !lesson?.video_path) {
    return { url: null, error: "Video not found or not accessible" };
  }

  const { data, error } = await supabase.storage
    .from("lesson-videos")
    .createSignedUrl(lesson.video_path, SIGNED_URL_TTL_SECONDS);

  if (error || !data) {
    return { url: null, error: error?.message ?? "Unable to create signed URL" };
  }

  return { url: data.signedUrl, error: null };
}

// Used directly as a <form action> (void-returning) — failures throw rather
// than returning { error }; see courses.ts for the same convention.
//
// courseId is caller-supplied context (the instructor's current course page
// already knows it) but is never trusted as an authorization grant: the
// storage write policy re-derives ownership from the path itself via
// is_course_owner(), so a forged courseId is rejected regardless.
export async function uploadLessonVideo(
  courseId: string,
  lessonId: string,
  formData: FormData,
) {
  const supabase = await createClient();
  const file = formData.get("file");

  if (!(file instanceof File) || file.size === 0) {
    throw new Error("No file provided");
  }

  const path = `${courseId}/${lessonId}/${file.name}`;

  const { error: uploadError } = await supabase.storage
    .from("lesson-videos")
    .upload(path, file, { upsert: true });

  if (uploadError) {
    throw new Error(uploadError.message);
  }

  const { error: updateError } = await supabase
    .from("lessons")
    .update({ video_path: path })
    .eq("id", lessonId);

  if (updateError) {
    throw new Error(updateError.message);
  }

  revalidatePath(`/instructor/courses/${courseId}`);
}
