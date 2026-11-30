# StockPilot — POS & Inventory Management

Next.js (App Router) · TypeScript · PostgreSQL · Prisma 7 · Better Auth · Tailwind CSS 4

## Quick start

```bash
cp .env.example .env            # then set BETTER_AUTH_SECRET (openssl rand -base64 32)
docker compose up -d            # PostgreSQL
npm install
npm run db:deploy               # apply migrations
SEED_DEMO=true npm run db:seed  # first SUPER_ADMIN (+ optional demo products)
npm run dev
```

Sign in with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` from `.env`, then create staff
from **Users → Add user**. Public sign up is disabled.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run typecheck` / `npm run lint` | TypeScript and ESLint |
| `npm test` | Unit tests (cost averaging, validation, permissions) |
| `npm run db:verify` | Integration check of the stock engine on a **throw-away** database (concurrent sales, ledger, average cost) |
| `npm run db:seed` | Creates the first SUPER_ADMIN (`SEED_DEMO=true` adds sample data) |

## Roles

`SUPER_ADMIN`, `ADMIN`, `MANAGER`, `CASHIER`, `STAFF`. Permissions live in `src/lib/permissions.ts`
and the sidebar only shows pages a role may open.

## How stock stays correct

All stock changes go through `src/lib/inventory.ts`. Each change locks the product row
(`SELECT … FOR UPDATE`), updates stock and writes an `InventoryMovement` in the same transaction,
so sales, purchases, stock-in/out and adjustments always reconcile and stock can never go negative.
Purchases update the product cost with a weighted average.

## Roadmap

Customers & due/credit, returns/refunds, tax, supplier payments, then AI features
(natural-language analytics, reorder forecasting, anomaly alerts, invoice-to-purchase).
