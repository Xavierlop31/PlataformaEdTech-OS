"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

// Used directly as a <form action> (void-returning) — failures throw rather
// than returning { error }; see courses.ts for the same convention.

// RLS unique index instructor_requests_one_pending_per_user rejects a
// second pending request for the same user (instructor-onboarding spec).
export async function requestInstructorRole() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("No autenticado");
  }

  const { error } = await supabase.from("instructor_requests").insert({ user_id: user.id });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/instructor-request");
}

// Delegates to the approve_instructor_request/reject_instructor_request RPCs
// (0002_rls_policies.sql), which check is_admin() themselves and promote
// profiles.role atomically with the request status change.
export async function approveInstructorRequest(requestId: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("approve_instructor_request", {
    target_request_id: requestId,
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/admin/instructor-requests");
}

export async function rejectInstructorRequest(requestId: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("reject_instructor_request", {
    target_request_id: requestId,
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/admin/instructor-requests");
}
