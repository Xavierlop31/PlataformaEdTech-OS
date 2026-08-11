import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/lib/actions/auth";

export async function Nav() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let role: string | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    role = profile?.role ?? null;
  }

  return (
    <nav className="flex items-center justify-between border-b px-6 py-4">
      <Link href="/" className="font-semibold">
        Course Platform
      </Link>
      <div className="flex items-center gap-4 text-sm">
        {user ? (
          <>
            {role === "student" && (
              <>
                <Link href="/dashboard">Mis cursos</Link>
                <Link href="/instructor-request">Ser instructor</Link>
              </>
            )}
            {role === "instructor" && <Link href="/instructor/courses">Mis cursos (instructor)</Link>}
            {role === "admin" && (
              <>
                <Link href="/admin/instructor-requests">Solicitudes</Link>
                <Link href="/admin/moderation">Moderación</Link>
              </>
            )}
            <form action={signOut}>
              <button type="submit" className="text-red-600">
                Salir
              </button>
            </form>
          </>
        ) : (
          <>
            <Link href="/auth/login">Iniciar sesión</Link>
            <Link href="/auth/signup">Crear cuenta</Link>
          </>
        )}
      </div>
    </nav>
  );
}
