import "dotenv/config";
import { Prisma } from "../src/generated/prisma/client";
import prisma from "../src/lib/prisma";
import { createUserWithPassword } from "../src/lib/create-user";

/**
 * npm run db:seed
 *  - creates the first SUPER_ADMIN (SEED_ADMIN_* env vars) if there is none
 *  - SEED_DEMO=true also adds sample categories and products
 */
async function main() {
  const email = (process.env.SEED_ADMIN_EMAIL ?? "admin@stockpilot.local").toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe123!";
  const name = process.env.SEED_ADMIN_NAME ?? "Super Admin";

  const existingAdmin = await prisma.user.findFirst({
    where: { role: "SUPER_ADMIN" },
  });

  if (existingAdmin) {
    console.log(`Super admin already exists: ${existingAdmin.email}`);
  } else {
    const admin = await createUserWithPassword({
      name,
      email,
      password,
      role: "SUPER_ADMIN",
    });
    console.log(`Created SUPER_ADMIN ${admin.email}. Change the password after first login.`);
  }

  if (process.env.SEED_DEMO === "true") {
    await seedDemoData();
  }
}

async function seedDemoData() {
  const categoryNames = ["Beverages", "Snacks", "Grocery", "Household", "Personal Care"];

  for (const name of categoryNames) {
    await prisma.category.upsert({ where: { name }, update: {}, create: { name } });
  }

  const categories = await prisma.category.findMany();
  const idOf = (name: string) => categories.find((c) => c.name === name)!.id;

  const products = [
    ["Mineral Water 1L", "BEV-001", "Beverages", 18, 25, 120],
    ["Orange Juice 250ml", "BEV-002", "Beverages", 28, 40, 60],
    ["Cola 500ml", "BEV-003", "Beverages", 32, 45, 80],
    ["Potato Chips", "SNK-001", "Snacks", 22, 35, 70],
    ["Chocolate Bar", "SNK-002", "Snacks", 35, 55, 4],
    ["Biscuit Pack", "SNK-003", "Snacks", 20, 30, 90],
    ["Basmati Rice 5kg", "GRC-001", "Grocery", 520, 640, 25],
    ["Soybean Oil 1L", "GRC-002", "Grocery", 165, 190, 40],
    ["Sugar 1kg", "GRC-003", "Grocery", 110, 130, 3],
    ["Dishwash Liquid", "HSE-001", "Household", 85, 120, 35],
    ["Laundry Powder 1kg", "HSE-002", "Household", 140, 180, 28],
    ["Shampoo 200ml", "PRC-001", "Personal Care", 150, 210, 22],
    ["Toothpaste 100g", "PRC-002", "Personal Care", 70, 95, 45],
  ] as const;

  for (const [name, sku, category, cost, price, stock] of products) {
    await prisma.product.upsert({
      where: { sku },
      update: {},
      create: {
        name,
        sku,
        categoryId: idOf(category),
        costPrice: new Prisma.Decimal(cost),
        sellingPrice: new Prisma.Decimal(price),
        stock,
        reorderLevel: 10,
      },
    });
  }

  console.log("Demo categories and products added.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
