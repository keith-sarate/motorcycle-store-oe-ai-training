import { Prisma, ShippingMethod } from "@prisma/client";
import { prisma } from "@/lib/prisma";

function decimalToNumber(value: Prisma.Decimal | number) {
  if (typeof value === "number") {
    return value;
  }

  return Number(value.toString());
}

function mapSortOption(sortOption?: string): Prisma.ProductOrderByWithRelationInput {
  switch (sortOption) {
    case "price_asc":
      return { price: "asc" };
    case "price_desc":
      return { price: "desc" };
    case "name":
      return { name: "asc" };
    default:
      return { createdAt: "desc" };
  }
}

async function ensureCartForUser(userId: string) {
  const existingCart = await prisma.cart.findUnique({
    where: { userId },
  });

  if (existingCart) {
    return existingCart;
  }

  return prisma.cart.create({
    data: {
      userId,
      totalPrice: 0,
    },
  });
}

async function recalculateCartTotal(cartId: string, tx: Prisma.TransactionClient = prisma) {
  const items = await tx.cartItem.findMany({
    where: { cartId },
  });

  const total = items.reduce((sum, item) => {
    const line = decimalToNumber(item.priceSnapshot) * item.quantity;
    return sum + line;
  }, 0);

  await tx.cart.update({
    where: { id: cartId },
    data: {
      totalPrice: total,
    },
  });

  return total;
}

export class ProductListPageController {
  async fetchProducts(params: {
    categoryFilter?: string;
    sortOption?: string;
    query?: string;
  }) {
    return prisma.product.findMany({
      where: {
        ...(params.categoryFilter
          ? {
              category: {
                equals: params.categoryFilter,
                mode: "insensitive",
              },
            }
          : {}),
        ...(params.query
          ? {
              OR: [
                { name: { contains: params.query, mode: "insensitive" } },
                { description: { contains: params.query, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: mapSortOption(params.sortOption),
    });
  }

  async applyFilters(criteria: { categoryFilter?: string; sortOption?: string }) {
    return this.fetchProducts({
      categoryFilter: criteria.categoryFilter,
      sortOption: criteria.sortOption,
    });
  }

  async search(query: string) {
    return this.fetchProducts({ query });
  }
}

export class ProductDetailPageController {
  async getProductDetails(id: string) {
    const selectedProduct = await prisma.product.findUnique({
      where: { id },
      include: {
        reviews: {
          include: {
            user: {
              select: {
                email: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    if (!selectedProduct) {
      return null;
    }

    const relatedProducts = await prisma.product.findMany({
      where: {
        category: selectedProduct.category,
        id: {
          not: selectedProduct.id,
        },
      },
      take: 4,
      orderBy: {
        createdAt: "desc",
      },
    });

    return {
      selectedProduct,
      reviews: selectedProduct.reviews,
      relatedProducts,
    };
  }

  async addToCart(userId: string, productId: string, quantity: number) {
    if (quantity <= 0) {
      throw new Error("Invalid quantity");
    }

    const cart = await ensureCartForUser(userId);

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new Error("Product not found");
    }

    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
    });

    const nextQuantity = (existingItem?.quantity ?? 0) + quantity;

    if (nextQuantity > product.stock) {
      throw new Error("Insufficient stock for the requested quantity");
    }

    await prisma.cartItem.upsert({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
      create: {
        cartId: cart.id,
        productId,
        quantity,
        priceSnapshot: product.price,
      },
      update: {
        quantity: nextQuantity,
        priceSnapshot: product.price,
      },
    });

    await recalculateCartTotal(cart.id);
  }
}

export class CartPageController {
  async updateQuantity(itemID: string, qty: number, userId: string) {
    if (qty <= 0) {
      throw new Error("Invalid quantity");
    }

    const item = await prisma.cartItem.findUnique({
      where: { id: itemID },
      include: { product: true, cart: true },
    });

    if (!item || item.cart.userId !== userId) {
      throw new Error("Cart item not found");
    }

    if (qty > item.product.stock) {
      throw new Error("Insufficient stock");
    }

    await prisma.cartItem.update({
      where: { id: itemID },
      data: { quantity: qty, priceSnapshot: item.product.price },
    });

    return this.calculateTotal(item.cartId);
  }

  async removeItem(itemID: string, userId: string) {
    const item = await prisma.cartItem.findUnique({
      where: { id: itemID },
      include: {
        cart: true,
      },
    });

    if (!item || item.cart.userId !== userId) {
      throw new Error("Cart item not found");
    }

    await prisma.cartItem.delete({
      where: { id: itemID },
    });

    return this.calculateTotal(item.cartId);
  }

  async calculateTotal(cartID: string) {
    return recalculateCartTotal(cartID);
  }
}

type CheckoutInput = {
  shippingMethod: ShippingMethod;
  paymentDetails: {
    cardHolder: string;
    cardNumber: string;
  };
};

export class CheckoutController {
  async validateAddress(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        address: true,
      },
    });

    return Boolean(user?.address && user.address.trim().length > 5);
  }

  async processPayment(paymentDetails: CheckoutInput["paymentDetails"]) {
    const cardNumber = paymentDetails.cardNumber.replace(/\s+/g, "");

    if (cardNumber.length < 12 || paymentDetails.cardHolder.trim().length < 3) {
      throw new Error("Invalid payment details");
    }

    const paymentReference = `PAY-${Date.now()}`;

    return {
      approved: true,
      paymentReference,
    };
  }

  async convertCartToOrder(userId: string, input: CheckoutInput) {
    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new Error("Cart is empty");
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        address: true,
      },
    });

    if (!user?.address) {
      throw new Error("Missing shipping address");
    }

    const shippingAddress = user.address;

    const payment = await this.processPayment(input.paymentDetails);

    const order = await prisma.$transaction(async (tx) => {
      for (const item of cart.items) {
        if (item.quantity > item.product.stock) {
          throw new Error(`Insufficient stock for ${item.product.name}`);
        }
      }

      const createdOrder = await tx.order.create({
        data: {
          userId,
          status: "PAID",
          shippingMethod: input.shippingMethod,
          shippingAddress,
          paymentReference: payment.paymentReference,
          totalAmount: cart.totalPrice,
          items: {
            create: cart.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.priceSnapshot,
              lineTotal: decimalToNumber(item.priceSnapshot) * item.quantity,
            })),
          },
        },
        include: {
          items: true,
        },
      });

      for (const item of cart.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              decrement: item.quantity,
            },
          },
        });
      }

      await tx.cartItem.deleteMany({
        where: { cartId: cart.id },
      });

      await tx.cart.update({
        where: { id: cart.id },
        data: {
          totalPrice: 0,
        },
      });

      return createdOrder;
    });

    return order;
  }
}
