import { NextResponse } from "next/server";
import prisma from "@/src/lib/prisma";
import { getCurrentUser } from "@/src/lib/require-auth";

export async function GET(request: Request) {
  const requestHeaders = request.headers;

  try {
    const user = await getCurrentUser(requestHeaders);

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized. Please login." },
        { status: 401 }
      );
    }

    const lowStockProducts = await prisma.$queryRaw<
      { id: number; name: string; sku: string; stock: number; reorderLevel: number }[]
    >`
      SELECT id, name, sku, stock, "reorderLevel"
      FROM "Product"
      WHERE "isActive" = true AND stock <= "reorderLevel"
      ORDER BY stock ASC
    `;

    return NextResponse.json(lowStockProducts);
  } catch (error) {
    console.error("LOW STOCK ALERT ERROR:", error);

    return NextResponse.json(
      { message: "Failed to load low stock products." },
      { status: 500 }
    );
  }
}