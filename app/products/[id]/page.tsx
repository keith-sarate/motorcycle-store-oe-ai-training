import Link from "next/link";
import { notFound } from "next/navigation";
import { addToCartAction, addReviewAction } from "@/app/actions";
import { ProductDetailPageController } from "@/lib/controllers";
import { formatCurrency } from "@/lib/format";

export default async function ProductDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const route = await params;
  const query = await searchParams;
  const controller = new ProductDetailPageController();
  const details = await controller.getProductDetails(route.id);

  if (!details) {
    notFound();
  }

  const { selectedProduct, reviews, relatedProducts } = details;

  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 px-6 py-10">
      <div className="space-y-2">
        <p className="text-sm text-zinc-500">{selectedProduct.category}</p>
        <h1 className="text-3xl font-bold">{selectedProduct.name}</h1>
        <p className="max-w-3xl text-zinc-700 dark:text-zinc-300">{selectedProduct.description}</p>
        <p className="text-xl font-semibold">{formatCurrency(selectedProduct.price.toString())}</p>
        <p className="text-sm text-zinc-500">Available stock: {selectedProduct.stock}</p>
      </div>

      {query.error ? (
        <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{query.error}</p>
      ) : null}

      <form action={addToCartAction} className="flex flex-wrap items-end gap-3 rounded border p-4">
        <input type="hidden" name="productId" value={selectedProduct.id} />
        <label className="space-y-1 text-sm">
          Quantity
          <input
            type="number"
            name="quantity"
            min={1}
            max={selectedProduct.stock}
            defaultValue={1}
            className="block w-24 rounded border px-3 py-2"
          />
        </label>
        <button type="submit" className="rounded bg-foreground px-4 py-2 text-background">
          Add to cart
        </button>
      </form>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Reviews</h2>
        <form action={addReviewAction} className="space-y-3 rounded border p-4">
          <input type="hidden" name="productId" value={selectedProduct.id} />
          <label className="block space-y-1 text-sm">
            Rating
            <select name="rating" defaultValue={5} className="w-28 rounded border px-3 py-2">
              {[5, 4, 3, 2, 1].map((rate) => (
                <option key={rate} value={rate}>
                  {rate}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 text-sm">
            Comment
            <textarea name="comment" required className="min-h-24 w-full rounded border px-3 py-2" />
          </label>
          <button type="submit" className="rounded border px-4 py-2">
            Submit review
          </button>
        </form>

        {reviews.length === 0 ? (
          <p className="text-sm text-zinc-600">There are no reviews for this product yet.</p>
        ) : (
          <div className="space-y-3">
            {reviews.map((review) => (
              <article key={review.id} className="rounded border p-3">
                <p className="text-sm font-medium">{review.user.email}</p>
                <p className="text-sm text-zinc-500">Rating: {review.rating}/5</p>
                <p className="text-sm">{review.comment}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Related products</h2>
        {relatedProducts.length === 0 ? (
          <p className="text-sm text-zinc-600">No related products.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {relatedProducts.map((product) => (
              <article key={product.id} className="rounded border p-3">
                <h3 className="font-medium">{product.name}</h3>
                <p className="text-sm text-zinc-600">{formatCurrency(product.price.toString())}</p>
                <Link href={`/products/${product.id}`} className="mt-2 inline-block text-sm underline">
                  Open
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
