import Link from "next/link";
import { redirect } from "next/navigation";
import { removeCartItemAction, updateCartItemAction } from "@/app/actions";
import { getSession } from "@/lib/auth";
import { formatCurrency } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export default async function CartPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getSession();
  const params = await searchParams;

  if (!session) {
    redirect("/login?error=Sign in to view your cart");
  }

  const cart = await prisma.cart.findUnique({
    where: { userId: session.userId },
    include: {
      items: {
        include: {
          product: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      },
    },
  });

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-6 py-10">
      <h1 className="text-3xl font-bold">Cart</h1>
      {params.error ? (
        <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{params.error}</p>
      ) : null}

      {!cart || cart.items.length === 0 ? (
        <div className="space-y-4 rounded border p-4">
          <p className="text-zinc-600">Your cart is empty.</p>
          <Link href="/products" className="inline-block rounded border px-4 py-2">
            Go to catalog
          </Link>
        </div>
      ) : (
        <>
          <section className="space-y-3">
            {cart.items.map((item) => {
              const lineTotal = Number(item.priceSnapshot) * item.quantity;

              return (
                <article key={item.id} className="space-y-3 rounded border p-4">
                  <div>
                    <h2 className="font-semibold">{item.product.name}</h2>
                    <p className="text-sm text-zinc-600">Unit price: {formatCurrency(item.priceSnapshot.toString())}</p>
                    <p className="text-sm text-zinc-600">Subtotal: {formatCurrency(lineTotal)}</p>
                  </div>
                  <div className="flex flex-wrap items-end gap-2">
                    <form action={updateCartItemAction} className="flex items-end gap-2">
                      <input type="hidden" name="itemID" value={item.id} />
                      <label className="text-sm">
                        Quantity
                        <input
                          type="number"
                          name="qty"
                          defaultValue={item.quantity}
                          min={1}
                          max={item.product.stock}
                          className="ml-2 w-20 rounded border px-2 py-1"
                        />
                      </label>
                      <button type="submit" className="rounded border px-3 py-1 text-sm">
                        Update
                      </button>
                    </form>
                    <form action={removeCartItemAction}>
                      <input type="hidden" name="itemID" value={item.id} />
                      <button type="submit" className="rounded border px-3 py-1 text-sm">
                        Remove
                      </button>
                    </form>
                  </div>
                </article>
              );
            })}
          </section>

          <div className="rounded border p-4">
            <p className="text-lg font-semibold">Total: {formatCurrency(cart.totalPrice.toString())}</p>
            <Link href="/checkout" className="mt-3 inline-block rounded bg-foreground px-4 py-2 text-background">
              Go to checkout
            </Link>
          </div>
        </>
      )}
    </main>
  );
}
