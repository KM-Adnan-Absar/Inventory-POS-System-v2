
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

    // Cashier can only see their own sales.
    const salesWhere =
      user.role === "CASHIER"
        ? { cashierId: user.id }
        : {};

    const [
      salesSummary,
      totalProducts,
      lowStockRows,
    ] = await Promise.all([
      prisma.sale.aggregate({
        where: salesWhere,
        _sum: {
          total: true,
        },
        _count: {
          _all: true,
        },
      }),

      prisma.product.count({
        where: {
          isActive: true,
        },
      }),

      prisma.$queryRaw<{ count: bigint }[]>`
        SELECT COUNT(*)::bigint AS count
        FROM "Product"
        WHERE "isActive" = true AND stock <= "reorderLevel"
      `,
    ]);

    const lowStockItems = Number(lowStockRows[0]?.count ?? 0);

    return NextResponse.json({
      totalRevenue: Number(salesSummary._sum.total ?? 0),
      totalOrders: salesSummary._count._all,
      totalProducts,
      lowStockItems,
    });
  } catch (error) {
    console.error("DASHBOARD SUMMARY ERROR:", error);

    return NextResponse.json(
      { message: "Failed to load dashboard summary." },
      { status: 500 }
    );
  }
}
