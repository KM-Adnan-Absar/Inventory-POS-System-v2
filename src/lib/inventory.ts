import { Prisma } from "../generated/prisma/client";
import type { InventoryMovementType } from "../generated/prisma/client";
import { AppError } from "./errors";

export type Tx = Prisma.TransactionClient;

type LockedProduct = {
  id: number;
  name: string;
  sku: string;
  stock: number;
  costPrice: string;
  sellingPrice: string;
  isActive: boolean;
};

/**
 * Lock the product row (SELECT ... FOR UPDATE) so previousStock/newStock
 * and the weighted average cost are always computed from a consistent value,
 * even when many cashiers sell at the same time.
 */
export async function lockProduct(tx: Tx, productId: number) {
  const rows = await tx.$queryRaw<LockedProduct[]>`
    SELECT id, name, sku, stock,
           "costPrice"::text AS "costPrice",
           "sellingPrice"::text AS "sellingPrice",
           "isActive"
    FROM "Product"
    WHERE id = ${productId}
    FOR UPDATE
  `;

  const product = rows[0];

  if (!product) {
    throw new AppError("Product not found.", 404);
  }

  return product;
}

type MovementArgs = {
  productId: number;
  userId: string;
  type: InventoryMovementType;
  note?: string | null;
};

async function writeMovement(
  tx: Tx,
  args: MovementArgs & {
    quantity: number;
    previousStock: number;
    newStock: number;
  }
) {
  return tx.inventoryMovement.create({
    data: {
      productId: args.productId,
      type: args.type,
      quantity: args.quantity,
      previousStock: args.previousStock,
      newStock: args.newStock,
      note: args.note ?? null,
      createdById: args.userId,
    },
  });
}

/** Add stock. Optionally updates the weighted average cost price. */
export async function increaseStock(
  tx: Tx,
  args: MovementArgs & { quantity: number; unitCost?: Prisma.Decimal }
) {
  const locked = await lockProduct(tx, args.productId);
  const previousStock = locked.stock;
  const newStock = previousStock + args.quantity;

  let costPrice: Prisma.Decimal | undefined;

  if (args.unitCost) {
    costPrice = weightedAverageCost({
      currentStock: previousStock,
      currentCost: new Prisma.Decimal(locked.costPrice),
      addedQuantity: args.quantity,
      addedUnitCost: args.unitCost,
    });
  }

  const product = await tx.product.update({
    where: { id: args.productId },
    data: { stock: newStock, ...(costPrice ? { costPrice } : {}) },
  });

  const movement = await writeMovement(tx, {
    ...args,
    previousStock,
    newStock,
  });

  return { product, movement, previousStock, newStock };
}

/** Remove stock. Throws if there is not enough stock. */
export async function decreaseStock(
  tx: Tx,
  args: MovementArgs & { quantity: number; requireActive?: boolean }
) {
  const locked = await lockProduct(tx, args.productId);

  if (args.requireActive && !locked.isActive) {
    throw new AppError(`${locked.name} is unavailable.`);
  }

  if (locked.stock < args.quantity) {
    throw new AppError(
      `Insufficient stock for ${locked.name}. Available: ${locked.stock}`
    );
  }

  const previousStock = locked.stock;
  const newStock = previousStock - args.quantity;

  const product = await tx.product.update({
    where: { id: args.productId },
    data: { stock: newStock },
  });

  const movement = await writeMovement(tx, {
    ...args,
    previousStock,
    newStock,
  });

  return { product, movement, previousStock, newStock, locked };
}

/** Set stock to an exact number (stock take / correction). */
export async function setStock(
  tx: Tx,
  args: Omit<MovementArgs, "type"> & { newStock: number }
) {
  const locked = await lockProduct(tx, args.productId);
  const previousStock = locked.stock;

  const product = await tx.product.update({
    where: { id: args.productId },
    data: { stock: args.newStock },
  });

  const movement = await writeMovement(tx, {
    ...args,
    type: "ADJUSTMENT",
    quantity: Math.abs(args.newStock - previousStock),
    previousStock,
    newStock: args.newStock,
  });

  return { product, movement, previousStock, newStock: args.newStock };
}

/**
 * New cost = (currentStock * currentCost + addedQty * addedCost) / (currentStock + addedQty)
 * When there is no stock on hand, the new purchase cost is used as is.
 */
export function weightedAverageCost(input: {
  currentStock: number;
  currentCost: Prisma.Decimal;
  addedQuantity: number;
  addedUnitCost: Prisma.Decimal;
}) {
  const { currentStock, currentCost, addedQuantity, addedUnitCost } = input;

  if (currentStock <= 0) {
    return addedUnitCost.toDecimalPlaces(2);
  }

  const totalValue = currentCost
    .mul(currentStock)
    .add(addedUnitCost.mul(addedQuantity));

  return totalValue.div(currentStock + addedQuantity).toDecimalPlaces(2);
}
