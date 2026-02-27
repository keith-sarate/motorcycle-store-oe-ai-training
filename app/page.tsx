import Link from "next/link";

export default function Home() {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col justify-center px-6 py-16">
      <main className="space-y-8">
        <h1 className="text-4xl font-bold">Motorcycle Store</h1>
        <p className="max-w-2xl text-lg text-zinc-600 dark:text-zinc-300">
          Full ecommerce with product listing page (PLP), product detail page
          (PDP), cart, and checkout using Next.js + PostgreSQL.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/products"
            className="rounded-md bg-foreground px-4 py-2 text-background"
          >
            Browse catalog
          </Link>
          <Link href="/signup" className="rounded-md border px-4 py-2">
            Create account
          </Link>
          <Link href="/login" className="rounded-md border px-4 py-2">
            Sign in
          </Link>
        </div>
        <p className="text-sm text-zinc-500">
          Tip: run the seed to populate products and test the full flow.
        </p>
      </main>
    </div>
  );
}
