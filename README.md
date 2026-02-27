# Motorcycle Store - Complete Ecommerce (Next.js + PostgreSQL)

This is a simple ecommerce project with:

- User authentication (signup/login/logout)
- Product listing page (PLP) with filters, search, and sorting
- Product detail page (PDP) with reviews and related products
- Cart with quantity updates, item removal, and total calculation
- Checkout with address validation, simulated payment, and cart-to-order conversion
- Order history
- PostgreSQL database with Prisma and versioned SQL migration

## Stack

- Next.js 16 (App Router) + TypeScript
- Prisma ORM
- PostgreSQL
- Tailwind CSS
- Cookie-based session + JWT (`jose`)

## Implemented Data Model (Summary)

### Core Data Models

- `User`: id, email, password, address
- `Product`: id, name, description, category, price, stock
- `Cart`: id, userId, totalPrice
- `Order`: id, userId, status, totalAmount, shippingMethod, shippingAddress, paymentReference

### Relationship Helper Models

- `CartItem` (Cart x Product composition)
- `OrderItem` (order line items)
- `Review` (PDP reviews)

### Main Relationships

- 1 User -> 1 Cart
- 1 User -> N Orders
- 1 Cart -> N CartItems
- 1 Order -> N OrderItems
- Product linked to CartItems/OrderItems/Reviews

## Logic Layers (Per Diagram)

File: `lib/controllers.ts`

- `ProductListPageController`
  - `fetchProducts()`
  - `applyFilters(criteria)`
  - `search(query)`
- `ProductDetailPageController`
  - `getProductDetails(id)`
  - `addToCart(quantity)`
- `CartPageController`
  - `updateQuantity(itemID, qty)`
  - `removeItem(itemID)`
  - `calculateTotal()`
- `CheckoutController`
  - `validateAddress()`
  - `processPayment()` (simulated)
  - `convertCartToOrder()`

## Route Structure

- `/` home
- `/signup` signup
- `/login` login
- `/logout` logout
- `/products` catalog (PLP)
- `/products/[id]` product details (PDP)
- `/cart` cart
- `/checkout` checkout
- `/orders` orders
- `/api/products` product listing API
- `/api/products/[id]` product details API

## Database, Migrations, and Seed

### Relevant Files

- Prisma schema: `prisma/schema.prisma`
- Initial SQL migration: `prisma/migrations/20260227130000_init/migration.sql`
- Migration lock: `prisma/migrations/migration_lock.toml`
- Seed script: `prisma/seed.mjs`

### Environment Variables

1. Copy the example file:

```bash
cp .env.example .env
```

2. Adjust if needed:

- `DATABASE_URL` (PostgreSQL)
- `AUTH_SECRET` (JWT secret)

## How to Run the Project

### 1) Start PostgreSQL with Docker

```bash
docker compose up -d
```

This starts a local PostgreSQL instance at `localhost:5432` with:

- database: `motorcycle_store`
- user: `postgres`
- password: `postgres`

### 2) Install dependencies

```bash
npm install
```

### 3) Apply database migrations

```bash
npx prisma migrate dev
```

### 4) Seed sample data

```bash
npm run prisma:seed
```

Seed test user:

- email: `customer@motorcycle.store`
- password: `123456`

### 5) Run the app

```bash
npm run dev
```

Open: `http://localhost:3000`

## Useful Scripts

- `npm run dev` -> development mode
- `npm run build` -> production build
- `npm run start` -> run production server
- `npm run lint` -> lint
- `npm run test` -> run Jest unit tests
- `npm run test:watch` -> run tests in watch mode
- `npm run test:coverage` -> run tests with coverage report
- `npm run prisma:generate` -> generate Prisma Client
- `npm run prisma:migrate` -> run Prisma migrate dev
- `npm run prisma:seed` -> populate sample data

## Test Coverage (Jest)

The project includes a Jest test suite focused on business logic and utility functions.

Current scope:

- `lib/controllers.ts`: product listing filters/sorting, cart operations, checkout validation, and cart-to-order flow
- `lib/format.ts`: currency formatting behavior

Run coverage:

```bash
npm run test:coverage
```

Coverage reports are generated in the `coverage/` directory.

## Recommended Functional Test Flow

1. Create an account at `/signup` (or use the seed user)
2. Browse `/products` using filters/search
3. Open `/products/[id]`, add items to cart, and submit a review
4. Update items in `/cart`
5. Place an order at `/checkout`
6. Verify results at `/orders`

## Notes

- Payment is simulated in `CheckoutController.processPayment()`.
- Stock is validated in both `addToCart` and `convertCartToOrder`.
- The cart is automatically cleared after order creation.
