jest.mock("@/lib/prisma", () => ({
  prisma: {
    product: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    cart: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    cartItem: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      upsert: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
    order: {
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

import { ShippingMethod } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  CartPageController,
  CheckoutController,
  ProductDetailPageController,
  ProductListPageController,
} from "@/lib/controllers";

const prismaMock = prisma as any;

describe("ProductListPageController", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("builds filters and sorting when fetching products", async () => {
    prismaMock.product.findMany.mockResolvedValue([]);

    const controller = new ProductListPageController();

    await controller.fetchProducts({
      categoryFilter: "Apparel",
      query: "helmet",
      sortOption: "price_asc",
    });

    expect(prismaMock.product.findMany).toHaveBeenCalledWith({
      where: {
        category: {
          equals: "Apparel",
          mode: "insensitive",
        },
        OR: [
          { name: { contains: "helmet", mode: "insensitive" } },
          { description: { contains: "helmet", mode: "insensitive" } },
        ],
      },
      orderBy: { price: "asc" },
    });
  });
});

describe("ProductDetailPageController", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("throws on invalid quantity", async () => {
    const controller = new ProductDetailPageController();

    await expect(controller.addToCart("u1", "p1", 0)).rejects.toThrow("Invalid quantity");
  });

  it("throws when requested quantity exceeds stock", async () => {
    prismaMock.cart.findUnique.mockResolvedValue({ id: "c1", userId: "u1" });
    prismaMock.product.findUnique.mockResolvedValue({ id: "p1", stock: 2, price: 100 });
    prismaMock.cartItem.findUnique.mockResolvedValue({ quantity: 2 });

    const controller = new ProductDetailPageController();

    await expect(controller.addToCart("u1", "p1", 1)).rejects.toThrow(
      "Insufficient stock for the requested quantity"
    );
  });
});

describe("CartPageController", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("updates quantity and recalculates cart total", async () => {
    prismaMock.cartItem.findUnique.mockResolvedValue({
      id: "i1",
      cartId: "c1",
      quantity: 1,
      product: { stock: 10, price: 120 },
      cart: { userId: "u1" },
    });
    prismaMock.cartItem.update.mockResolvedValue({});
    prismaMock.cartItem.findMany.mockResolvedValue([
      { quantity: 2, priceSnapshot: 120 },
      { quantity: 1, priceSnapshot: 50 },
    ]);
    prismaMock.cart.update.mockResolvedValue({});

    const controller = new CartPageController();
    const total = await controller.updateQuantity("i1", 2, "u1");

    expect(total).toBe(290);
    expect(prismaMock.cartItem.update).toHaveBeenCalledWith({
      where: { id: "i1" },
      data: { quantity: 2, priceSnapshot: 120 },
    });
    expect(prismaMock.cart.update).toHaveBeenCalledWith({
      where: { id: "c1" },
      data: { totalPrice: 290 },
    });
  });
});

describe("CheckoutController", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("validates address completeness", async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce({ address: "123 Main Street" });
    prismaMock.user.findUnique.mockResolvedValueOnce({ address: "123" });

    const controller = new CheckoutController();

    await expect(controller.validateAddress("u1")).resolves.toBe(true);
    await expect(controller.validateAddress("u1")).resolves.toBe(false);
  });

  it("rejects invalid payment details", async () => {
    const controller = new CheckoutController();

    await expect(
      controller.processPayment({
        cardHolder: "Jo",
        cardNumber: "123",
      })
    ).rejects.toThrow("Invalid payment details");
  });

  it("converts cart to order and clears cart", async () => {
    const controller = new CheckoutController();

    prismaMock.cart.findUnique.mockResolvedValue({
      id: "c1",
      userId: "u1",
      totalPrice: 350,
      items: [
        {
          productId: "p1",
          quantity: 2,
          priceSnapshot: 100,
          product: { id: "p1", name: "Helmet", stock: 10 },
        },
        {
          productId: "p2",
          quantity: 1,
          priceSnapshot: 150,
          product: { id: "p2", name: "Gloves", stock: 5 },
        },
      ],
    });

    prismaMock.user.findUnique.mockResolvedValue({ address: "123 Main Street" });

    const tx = {
      order: {
        create: jest.fn().mockResolvedValue({ id: "o1", items: [] }),
      },
      product: {
        update: jest.fn().mockResolvedValue({}),
      },
      cartItem: {
        deleteMany: jest.fn().mockResolvedValue({}),
      },
      cart: {
        update: jest.fn().mockResolvedValue({}),
      },
    };

    prismaMock.$transaction.mockImplementation(async (callback: (arg0: any) => any) => callback(tx));

    const result = await controller.convertCartToOrder("u1", {
      shippingMethod: ShippingMethod.STANDARD,
      paymentDetails: {
        cardHolder: "John Doe",
        cardNumber: "4111 1111 1111",
      },
    });

    expect(result).toEqual({ id: "o1", items: [] });
    expect(tx.order.create).toHaveBeenCalled();
    expect(tx.product.update).toHaveBeenCalledTimes(2);
    expect(tx.cartItem.deleteMany).toHaveBeenCalledWith({ where: { cartId: "c1" } });
    expect(tx.cart.update).toHaveBeenCalledWith({ where: { id: "c1" }, data: { totalPrice: 0 } });
  });
});
