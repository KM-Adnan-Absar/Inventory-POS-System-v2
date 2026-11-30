import { NextResponse } from "next/server";
import prisma from "@/src/lib/prisma";
import { authorize } from "@/src/lib/guard";
import { handleApiError } from "@/src/lib/errors";
import { setStock } from "@/src/lib/inventory";
import { createActivityLog } from "@/src/lib/create-activity-log";
import { stockAdjustmentSchema } from "@/src/lib/validations/stock";

export async function POST(request: Request) {
  try {
    const access = await authorize("manageInventory");
    if (access.response) return access.response;

    const user = access.user;
    const { productId, newStock, note } = stockAdjustmentSchema.parse(
      await request.json()
    );

    const result = await prisma.$transaction((tx) =>
      setStock(tx, { productId, newStock, note, userId: user.id })
    );

    await createActivityLog({
      userId: user.id,
      action: "ADJUSTMENT",
      entity: "INVENTORY",
      entityId: String(result.product.id),
      description: `Stock adjusted: ${result.product.name}`,
      metadata: {
        productId: result.product.id,
        productName: result.product.name,
        previousStock: result.previousStock,
        newStock: result.newStock,
        difference: Math.abs(result.newStock - result.previousStock),
        note: note ?? "",
      },
    });

    return NextResponse.json({
      message: "Stock adjusted successfully.",
      product: {
        id: result.product.id,
        name: result.product.name,
        stock: result.product.stock,
      },
      movement: result.movement,
    });
  } catch (error) {
    return handleApiError(error, "STOCK ADJUSTMENT ERROR");
  }
}
