import Link from "next/link";
import { signupAction } from "@/app/actions";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  return (
    <main className="mx-auto w-full max-w-md px-6 py-10">
      <h1 className="mb-6 text-2xl font-semibold">Create account</h1>
      {params.error ? (
        <p className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {params.error}
        </p>
      ) : null}
      <form action={signupAction} className="space-y-4 rounded border p-4">
        <div className="space-y-1">
          <label htmlFor="email" className="text-sm">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            className="w-full rounded border px-3 py-2"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="password" className="text-sm">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            minLength={6}
            required
            className="w-full rounded border px-3 py-2"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="address" className="text-sm">
            Shipping address
          </label>
          <textarea
            id="address"
            name="address"
            minLength={8}
            required
            className="min-h-24 w-full rounded border px-3 py-2"
          />
        </div>
        <button type="submit" className="w-full rounded bg-foreground px-4 py-2 text-background">
          Create account
        </button>
      </form>
      <p className="mt-4 text-sm text-zinc-600">
        Already have an account? <Link href="/login" className="underline">Sign in</Link>
      </p>
    </main>
  );
}
