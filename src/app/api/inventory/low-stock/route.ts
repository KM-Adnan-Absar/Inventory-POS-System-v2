import { NextResponse } from "next/server";
import prisma from "@/src/lib/prisma";
import { getCurrentUser } from "@/src/lib/require-auth";
import { hasPermission } from "@/src/lib/permissions";

export async function GET(request: Request) {
  const requestHeaders = request.headers;

  try {
    // Check login
    const user = await getCurrentUser(requestHeaders);

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized. Please login." },
        { status: 401 }
      );
    }

    // Check permission
    if (!hasPermission(user.role ?? "", "manageInventory")) {
      return NextResponse.json(
        { message: "You do not have permission." },
        { status: 403 }
      );
    }

    // Active products at or below their reorder level
    const lowStockProducts = await prisma.$queryRaw<
      { id: number; name: string; sku: string; stock: number; reorderLevel: number }[]
    >`
      SELECT id, name, sku, stock, "reorderLevel"
      FROM "Product"
      WHERE "isActive" = true AND stock <= "reorderLevel"
      ORDER BY stock ASC
    `;

    return NextResponse.json({
      total: lowStockProducts.length,
      lowStockProducts,
    });
  } catch (error) {
    console.error("LOW STOCK ERROR:", error);

    return NextResponse.json(
      { message: "Failed to fetch low stock products." },
      { status: 500 }
    );
  }
}