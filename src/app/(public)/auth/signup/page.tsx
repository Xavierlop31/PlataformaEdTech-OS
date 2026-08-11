import Link from "next/link";
import { signUp } from "@/lib/actions/auth";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="mx-auto max-w-sm px-6 py-12">
      <h1 className="mb-6 text-2xl font-semibold">Crear cuenta</h1>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <form action={signUp} className="flex flex-col gap-4">
        <input
          type="text"
          name="displayName"
          placeholder="Nombre"
          required
          className="rounded border px-3 py-2"
        />
        <input
          type="email"
          name="email"
          placeholder="Email"
          required
          className="rounded border px-3 py-2"
        />
        <input
          type="password"
          name="password"
          placeholder="Contraseña"
          required
          minLength={6}
          className="rounded border px-3 py-2"
        />
        <button type="submit" className="rounded bg-black px-3 py-2 text-white">
          Crear cuenta
        </button>
      </form>
      <p className="mt-4 text-sm">
        ¿Ya tienes cuenta? <Link href="/auth/login" className="underline">Iniciar sesión</Link>
      </p>
    </div>
  );
}
