import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { formatCurrency } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string }>;
}) {
  const session = await getSession();

  if (!session) {
    redirect("/login?error=Sign in to view your orders");
  }

  const params = await searchParams;

  const orders = await prisma.order.findMany({
    where: { userId: session.userId },
    include: {
      items: {
        include: {
          product: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-6 py-10">
      <h1 className="text-3xl font-bold">My orders</h1>

      {params.success ? (
        <p className="rounded border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          {params.success}
        </p>
      ) : null}

      {orders.length === 0 ? (
        <p className="rounded border p-4 text-zinc-600">You don&apos;t have any orders yet.</p>
      ) : (
        <section className="space-y-4">
          {orders.map((order) => (
            <article key={order.id} className="space-y-3 rounded border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">Order {order.id.slice(-8).toUpperCase()}</p>
                <p className="text-sm text-zinc-600">Status: {order.status}</p>
              </div>
              <p className="text-sm text-zinc-600">
                Date: {new Intl.DateTimeFormat("en-US").format(order.createdAt)} • Shipping: {order.shippingMethod}
              </p>
              <ul className="space-y-1 text-sm">
                {order.items.map((item) => (
                  <li key={item.id}>
                    {item.product.name} — {item.quantity} x {formatCurrency(item.unitPrice.toString())}
                  </li>
                ))}
              </ul>
              <p className="font-medium">Total: {formatCurrency(order.totalAmount.toString())}</p>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
