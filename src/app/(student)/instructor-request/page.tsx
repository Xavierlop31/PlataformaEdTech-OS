import { createClient } from "@/lib/supabase/server";
import { requestInstructorRole } from "@/lib/actions/instructor-requests";

export default async function InstructorRequestPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: requests } = await supabase
    .from("instructor_requests")
    .select("id, status, created_at")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false })
    .limit(1);

  const latest = requests?.[0] ?? null;
  const canRequest = !latest || latest.status !== "pending";

  return (
    <div className="mx-auto max-w-lg px-6 py-12">
      <h1 className="mb-6 text-2xl font-semibold">Convertirme en instructor</h1>

      {latest && (
        <p className="mb-4 text-sm">
          Estado de tu última solicitud: <strong>{latest.status}</strong>
        </p>
      )}

      {canRequest ? (
        <form action={requestInstructorRole}>
          <button type="submit" className="rounded bg-black px-4 py-2 text-white">
            Solicitar rol de instructor
          </button>
        </form>
      ) : (
        <p className="text-sm text-gray-500">
          Ya tienes una solicitud pendiente de revisión por un administrador.
        </p>
      )}
    </div>
  );
}
