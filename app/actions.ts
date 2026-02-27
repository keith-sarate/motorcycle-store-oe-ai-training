"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ShippingMethod } from "@prisma/client";
import { z } from "zod";
import { clearSessionCookie, getSession, hashPassword, setSessionCookie, verifyPassword } from "@/lib/auth";
import {
  CartPageController,
  CheckoutController,
  ProductDetailPageController,
} from "@/lib/controllers";
import { prisma } from "@/lib/prisma";

const signUpSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  address: z.string().min(8),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export async function signupAction(formData: FormData) {
  const parsed = signUpSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    address: formData.get("address"),
  });

  if (!parsed.success) {
    redirect("/signup?error=Invalid data");
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });

  if (existingUser) {
    redirect("/signup?error=Email already registered");
  }

  const user = await prisma.user.create({
    data: {
      email: parsed.data.email,
      password: await hashPassword(parsed.data.password),
      address: parsed.data.address,
      cart: {
        create: {
          totalPrice: 0,
        },
      },
    },
  });

  await setSessionCookie({ userId: user.id, email: user.email });
  redirect("/products");
}

export async function loginAction(formData: FormData) {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    redirect("/login?error=Invalid data");
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });

  if (!user) {
    redirect("/login?error=User not found");
  }

  const isValid = await verifyPassword(parsed.data.password, user.password);

  if (!isValid) {
    redirect("/login?error=Incorrect password");
  }

  await setSessionCookie({ userId: user.id, email: user.email });
  redirect("/products");
}

export async function logoutAction() {
  await clearSessionCookie();
  redirect("/");
}

export async function addToCartAction(formData: FormData) {
  const session = await getSession();

  if (!session) {
    redirect("/login?error=Sign in to add items");
  }

  const productId = String(formData.get("productId") ?? "");
  const quantity = Number(formData.get("quantity") ?? 1);

  try {
    const controller = new ProductDetailPageController();
    await controller.addToCart(session.userId, productId, quantity);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to add item";
    redirect(`/products/${productId}?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/cart");
  revalidatePath("/products");
  redirect("/cart");
}

export async function updateCartItemAction(formData: FormData) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  const itemID = String(formData.get("itemID") ?? "");
  const qty = Number(formData.get("qty") ?? 1);

  try {
    const controller = new CartPageController();
    await controller.updateQuantity(itemID, qty, session.userId);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update item";
    redirect(`/cart?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/cart");
  redirect("/cart");
}

export async function removeCartItemAction(formData: FormData) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  const itemID = String(formData.get("itemID") ?? "");

  try {
    const controller = new CartPageController();
    await controller.removeItem(itemID, session.userId);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to remove item";
    redirect(`/cart?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/cart");
  redirect("/cart");
}

export async function checkoutAction(formData: FormData) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  const address = String(formData.get("address") ?? "").trim();
  const shippingMethod = String(formData.get("shippingMethod") ?? "STANDARD");
  const cardHolder = String(formData.get("cardHolder") ?? "");
  const cardNumber = String(formData.get("cardNumber") ?? "");

  if (!address || address.length < 8) {
    redirect("/checkout?error=Invalid address");
  }

  await prisma.user.update({
    where: { id: session.userId },
    data: { address },
  });

  try {
    const controller = new CheckoutController();
    await controller.convertCartToOrder(session.userId, {
      shippingMethod:
        shippingMethod === "EXPRESS" ? ShippingMethod.EXPRESS : ShippingMethod.STANDARD,
      paymentDetails: {
        cardHolder,
        cardNumber,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to process checkout";
    redirect(`/checkout?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/cart");
  revalidatePath("/orders");
  revalidatePath("/products");
  redirect("/orders?success=Order created successfully");
}

export async function addReviewAction(formData: FormData) {
  const session = await getSession();

  if (!session) {
    redirect("/login?error=Sign in to review products");
  }

  const productId = String(formData.get("productId") ?? "");
  const rating = Number(formData.get("rating") ?? 5);
  const comment = String(formData.get("comment") ?? "").trim();

  if (!comment || rating < 1 || rating > 5) {
    redirect(`/products/${productId}?error=Invalid review`);
  }

  try {
    await prisma.review.create({
      data: {
        userId: session.userId,
        productId,
        rating,
        comment,
      },
    });
  } catch {
    redirect(`/products/${productId}?error=Could not submit your review`);
  }

  revalidatePath(`/products/${productId}`);
  redirect(`/products/${productId}`);
}
