import Link from "next/link";
import { getSession } from "@/lib/auth";

export async function Header() {
  const session = await getSession();

  return (
    <header className="border-b">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-4">
        <Link href="/" className="text-lg font-semibold">
          Motorcycle Store
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/products">Products</Link>
          {session ? (
            <>
              <Link href="/cart">Cart</Link>
              <Link href="/orders">Orders</Link>
              <Link href="/checkout">Checkout</Link>
            </>
          ) : null}
          <span className="text-zinc-500">{session?.email ?? "guest"}</span>
          <Link href={session ? "/logout" : "/login"}>
            {session ? "Sign out" : "Sign in"}
          </Link>
        </nav>
      </div>
    </header>
  );
}
