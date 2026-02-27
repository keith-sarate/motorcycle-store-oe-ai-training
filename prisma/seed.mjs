import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  await prisma.review.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();

  const userPassword = await bcrypt.hash("123456", 10);

  const user = await prisma.user.create({
    data: {
      email: "customer@motorcycle.store",
      password: userPassword,
      address: "1000 Bike Ave - Sao Paulo/SP",
      cart: {
        create: {
          totalPrice: 0,
        },
      },
    },
  });

  const products = await prisma.product.createManyAndReturn({
    data: [
      {
        name: "Street Pro Full-Face Helmet",
        description: "Full-face helmet with anti-scratch visor and removable lining.",
        category: "Helmets",
        price: 899.9,
        stock: 25,
      },
      {
        name: "Waterproof Touring Jacket",
        description: "Touring jacket with shoulder and elbow protection.",
        category: "Apparel",
        price: 1299.5,
        stock: 12,
      },
      {
        name: "Sport Carbon Gloves",
        description: "Sport gloves with carbon fiber reinforcement and ventilation.",
        category: "Apparel",
        price: 349.9,
        stock: 35,
      },
      {
        name: "Rear Tire 180/55",
        description: "High-performance tire for urban and highway riding.",
        category: "Tires",
        price: 780,
        stock: 18,
      },
      {
        name: "520 Chain Kit",
        description: "Complete kit with chain, front sprocket, and rear sprocket for street bikes.",
        category: "Parts",
        price: 459,
        stock: 20,
      },
      {
        name: "Escape Slip-On Titanium",
        description: "Titanium sport slip-on exhaust with lower weight and improved throttle response.",
        category: "Performance",
        price: 1890,
        stock: 8,
      },
    ],
  });

  await prisma.review.createMany({
    data: [
      {
        userId: user.id,
        productId: products[0].id,
        rating: 5,
        comment: "Excellent build quality and very comfortable.",
      },
      {
        userId: user.id,
        productId: products[1].id,
        rating: 4,
        comment: "Great for long trips, worth the investment.",
      },
    ],
  });

  console.log("Seed completed successfully.");
  console.log("Test user: customer@motorcycle.store / 123456");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
