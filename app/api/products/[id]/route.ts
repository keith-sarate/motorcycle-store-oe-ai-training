import { NextResponse } from "next/server";
import { ProductDetailPageController } from "@/lib/controllers";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const route = await params;
  const controller = new ProductDetailPageController();
  const details = await controller.getProductDetails(route.id);

  if (!details) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  return NextResponse.json(details);
}
