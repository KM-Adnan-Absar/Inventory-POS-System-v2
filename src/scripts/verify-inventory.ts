import "dotenv/config";
import assert from "node:assert/strict";
import { Prisma } from "../generated/prisma/client";
import prisma from "../lib/prisma";
import { auth } from "../lib/auth";
import { decreaseStock, increaseStock, setStock } from "../lib/inventory";

/**
 * Integration check for the stock engine against a real database.
 *   npm run db:verify      (needs DATABASE_URL, run on a throw-away database)
 */
async function main() {
  const admin = await prisma.user.findFirstOrThrow({ where: { role: "SUPER_ADMIN" } });

  // 1. Seeded admin can sign in through Better Auth (password hash is compatible)
  const login = await auth.api.signInEmail({
    body: {
      email: process.env.SEED_ADMIN_EMAIL ?? "admin@stockpilot.local",
      password: process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe123!",
    },
  });
  assert.ok(login.token, "seeded admin can sign in");
  console.log("✓ seeded admin can sign in");

  const product = await prisma.product.create({
    data: {
      name: "Verify Item",
      sku: `VERIFY-${Date.now()}`,
      costPrice: new Prisma.Decimal(100),
      sellingPrice: new Prisma.Decimal(150),
      stock: 5,
    },
  });

  // 2. 12 concurrent sales of 1 unit against 5 in stock: exactly 5 may succeed
  const results = await Promise.allSettled(
    Array.from({ length: 12 }, () =>
      prisma.$transaction((tx) =>
        decreaseStock(tx, {
          productId: product.id,
          quantity: 1,
          userId: admin.id,
          type: "SALE",
          requireActive: true,
        })
      )
    )
  );
  const ok = results.filter((r) => r.status === "fulfilled").length;
  const afterSales = await prisma.product.findUniqueOrThrow({ where: { id: product.id } });
  assert.equal(ok, 5, "exactly 5 concurrent sales succeed");
  assert.equal(afterSales.stock, 0, "stock never goes negative");
  console.log("✓ 12 concurrent sales on 5 units -> 5 succeeded, stock = 0");

  // 3. Every successful sale wrote a ledger row with a consistent chain
  const movements = await prisma.inventoryMovement.findMany({
    where: { productId: product.id, type: "SALE" },
    orderBy: { id: "asc" },
  });
  assert.equal(movements.length, 5, "one SALE movement per sale");
  assert.deepEqual(
    movements.map((m) => [m.previousStock, m.newStock]),
    [[5, 4], [4, 3], [3, 2], [2, 1], [1, 0]],
    "previous/new stock chain is consistent"
  );
  console.log("✓ ledger has 5 SALE rows with a consistent stock chain");

  // 4. Purchase: weighted average cost (0 on hand -> uses the purchase cost)
  await prisma.$transaction((tx) =>
    increaseStock(tx, {
      productId: product.id, quantity: 10, unitCost: new Prisma.Decimal(80),
      userId: admin.id, type: "PURCHASE",
    })
  );
  await prisma.$transaction((tx) =>
    increaseStock(tx, {
      productId: product.id, quantity: 10, unitCost: new Prisma.Decimal(100),
      userId: admin.id, type: "PURCHASE",
    })
  );
  const afterPurchase = await prisma.product.findUniqueOrThrow({ where: { id: product.id } });
  assert.equal(afterPurchase.stock, 20);
  assert.equal(afterPurchase.costPrice.toString(), "90");
  console.log("✓ weighted average cost: 10 @ 80 + 10 @ 100 -> 90");

  // 5. Adjustment records the exact difference
  const adj = await prisma.$transaction((tx) =>
    setStock(tx, { productId: product.id, newStock: 17, userId: admin.id, note: "stock take" })
  );
  assert.equal(adj.previousStock, 20);
  assert.equal(adj.movement.quantity, 3);
  console.log("✓ adjustment 20 -> 17 recorded as 3");

  // 6. Insufficient stock is a clean error
  await assert.rejects(
    prisma.$transaction((tx) =>
      decreaseStock(tx, { productId: product.id, quantity: 999, userId: admin.id, type: "STOCK_OUT" })
    ),
    /Insufficient stock/
  );
  console.log("✓ over-selling is rejected with a clear message");

  await prisma.inventoryMovement.deleteMany({ where: { productId: product.id } });
  await prisma.product.delete({ where: { id: product.id } });
  console.log("\nAll checks passed.");
}

main()
  .catch((error) => {
    console.error("✗ FAILED", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
