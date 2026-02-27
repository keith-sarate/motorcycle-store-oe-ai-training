import { logoutAction } from "@/app/actions";

export default function LogoutPage() {
  return (
    <main className="mx-auto w-full max-w-md px-6 py-10">
      <h1 className="mb-4 text-2xl font-semibold">End session</h1>
      <p className="mb-6 text-zinc-600">Click the button below to sign out of your account.</p>
      <form action={logoutAction}>
        <button type="submit" className="rounded bg-foreground px-4 py-2 text-background">
          Sign out
        </button>
      </form>
    </main>
  );
}
