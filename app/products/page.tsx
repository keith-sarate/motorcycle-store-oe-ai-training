import Link from "next/link";
import { ProductListPageController } from "@/lib/controllers";
import { formatCurrency } from "@/lib/format";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; sort?: string; q?: string }>;
}) {
  const params = await searchParams;
  const controller = new ProductListPageController();
  const products = await controller.fetchProducts({
    categoryFilter: params.category,
    sortOption: params.sort,
    query: params.q,
  });

  const categories = await (async () => {
    const all = await controller.fetchProducts({});
    return Array.from(new Set(all.map((product) => product.category)));
  })();

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-6 py-10">
      <h1 className="text-3xl font-bold">Catalog (PLP)</h1>

      <form className="grid gap-3 rounded border p-4 md:grid-cols-4">
        <input
          type="text"
          name="q"
          placeholder="Search by name or description"
          defaultValue={params.q}
          className="rounded border px-3 py-2 md:col-span-2"
        />
        <select name="category" defaultValue={params.category ?? ""} className="rounded border px-3 py-2">
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        <select name="sort" defaultValue={params.sort ?? ""} className="rounded border px-3 py-2">
          <option value="">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="name">Name (A-Z)</option>
        </select>
        <button type="submit" className="rounded bg-foreground px-4 py-2 text-background md:col-span-4">
          Apply filters
        </button>
      </form>

      {products.length === 0 ? (
        <p className="rounded border p-4 text-zinc-600">No products found with the current filters.</p>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <article key={product.id} className="space-y-2 rounded border p-4">
              <p className="text-xs uppercase tracking-wide text-zinc-500">{product.category}</p>
              <h2 className="text-lg font-semibold">{product.name}</h2>
              <p className="line-clamp-2 text-sm text-zinc-600">{product.description}</p>
              <p className="font-medium">{formatCurrency(product.price.toString())}</p>
              <p className="text-sm text-zinc-500">Stock: {product.stock}</p>
              <Link href={`/products/${product.id}`} className="inline-block rounded border px-3 py-2 text-sm">
                View details
              </Link>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
