import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Defense in depth only — the RLS policies are the real boundary. This just
// avoids flashing instructor-only UI at a student before a query fails.
export default async function InstructorLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || (profile.role !== "instructor" && profile.role !== "admin")) {
    redirect("/");
  }

  return <>{children}</>;
}
