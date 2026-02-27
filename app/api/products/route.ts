import { NextResponse } from "next/server";
import { ProductListPageController } from "@/lib/controllers";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const controller = new ProductListPageController();
  const products = await controller.fetchProducts({
    categoryFilter: searchParams.get("category") ?? undefined,
    sortOption: searchParams.get("sort") ?? undefined,
    query: searchParams.get("q") ?? undefined,
  });

  return NextResponse.json({ products });
}
