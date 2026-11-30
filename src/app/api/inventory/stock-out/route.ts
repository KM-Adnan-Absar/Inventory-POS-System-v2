import { NextResponse } from "next/server";
import prisma from "@/src/lib/prisma";
import { authorize } from "@/src/lib/guard";
import { handleApiError } from "@/src/lib/errors";
import { decreaseStock } from "@/src/lib/inventory";
import { createActivityLog } from "@/src/lib/create-activity-log";
import { stockChangeSchema } from "@/src/lib/validations/stock";

export async function POST(request: Request) {
  try {
    const access = await authorize("manageInventory");
    if (access.response) return access.response;

    const user = access.user;
    const { productId, quantity, note } = stockChangeSchema.parse(
      await request.json()
    );

    const result = await prisma.$transaction((tx) =>
      decreaseStock(tx, {
        productId,
        quantity,
        note,
        userId: user.id,
        type: "STOCK_OUT",
      })
    );

    await createActivityLog({
      userId: user.id,
      action: "STOCK_OUT",
      entity: "INVENTORY",
      entityId: String(result.product.id),
      description: `Stock removed: ${result.product.name}`,
      metadata: {
        productId: result.product.id,
        productName: result.product.name,
        quantity,
        previousStock: result.previousStock,
        newStock: result.newStock,
        note: note ?? "",
      },
    });

    return NextResponse.json({
      message: "Stock removed successfully.",
      product: {
        id: result.product.id,
        name: result.product.name,
        stock: result.product.stock,
      },
      movement: result.movement,
    });
  } catch (error) {
    return handleApiError(error, "STOCK STOCK_OUT ERROR");
  }
}
