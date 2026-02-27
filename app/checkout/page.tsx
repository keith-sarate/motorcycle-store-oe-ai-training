import { redirect } from "next/navigation";
import { checkoutAction } from "@/app/actions";
import { getSession } from "@/lib/auth";
import { formatCurrency } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getSession();

  if (!session) {
    redirect("/login?error=Sign in to complete your purchase");
  }

  const params = await searchParams;
  const [user, cart] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.userId } }),
    prisma.cart.findUnique({ where: { userId: session.userId }, include: { items: true } }),
  ]);

  if (!cart || cart.items.length === 0) {
    redirect("/cart?error=Cart is empty");
  }

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-6 py-10">
      <h1 className="text-3xl font-bold">Checkout</h1>
      {params.error ? (
        <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{params.error}</p>
      ) : null}

      <form action={checkoutAction} className="space-y-4 rounded border p-4">
        <label className="block space-y-1 text-sm">
          Shipping address
          <textarea
            name="address"
            required
            minLength={8}
            defaultValue={user?.address ?? ""}
            className="min-h-24 w-full rounded border px-3 py-2"
          />
        </label>

        <label className="block space-y-1 text-sm">
          Shipping method
          <select name="shippingMethod" defaultValue="STANDARD" className="w-full rounded border px-3 py-2">
            <option value="STANDARD">Standard</option>
            <option value="EXPRESS">Express</option>
          </select>
        </label>

        <div className="grid gap-3 md:grid-cols-2">
          <label className="space-y-1 text-sm">
            Cardholder name
            <input name="cardHolder" required className="w-full rounded border px-3 py-2" />
          </label>
          <label className="space-y-1 text-sm">
            Card number
            <input name="cardNumber" required minLength={12} className="w-full rounded border px-3 py-2" />
          </label>
        </div>

        <p className="text-lg font-semibold">Order total: {formatCurrency(cart.totalPrice.toString())}</p>

        <button type="submit" className="rounded bg-foreground px-4 py-2 text-background">
          Place order
        </button>
      </form>
    </main>
  );
}
