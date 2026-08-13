import { createClient } from "@/lib/supabase/server";
import { approveInstructorRequest, rejectInstructorRequest } from "@/lib/actions/instructor-requests";

export default async function AdminInstructorRequestsPage() {
  const supabase = await createClient();
  const { data: requests } = await supabase
    .from("instructor_requests")
    .select("id, status, created_at, profiles!user_id(display_name)")
    .eq("status", "pending")
    .order("created_at", { ascending: true });

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="mb-6 text-2xl font-semibold">Solicitudes de instructor pendientes</h1>
      {!requests || requests.length === 0 ? (
        <p className="text-gray-500">No hay solicitudes pendientes.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {requests.map((request) => (
            <li key={request.id} className="flex items-center justify-between rounded border p-4">
              <div>
                <p className="font-medium">
                  {(request.profiles as { display_name: string | null } | null)?.display_name ??
                    "Sin nombre"}
                </p>
                <p className="text-xs text-gray-500">
                  {new Date(request.created_at).toLocaleDateString()}
                </p>
              </div>
              <div className="flex gap-2">
                <form action={approveInstructorRequest.bind(null, request.id)}>
                  <button type="submit" className="rounded bg-green-700 px-3 py-1 text-sm text-white">
                    Aprobar
                  </button>
                </form>
                <form action={rejectInstructorRequest.bind(null, request.id)}>
                  <button type="submit" className="rounded bg-red-700 px-3 py-1 text-sm text-white">
                    Rechazar
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
