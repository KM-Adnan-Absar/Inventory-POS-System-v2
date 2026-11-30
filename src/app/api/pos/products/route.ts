import { NextResponse } from "next/server";
import prisma from "@/src/lib/prisma";
import { authorize } from "@/src/lib/guard";
import { handleApiError } from "@/src/lib/errors";

/** Lightweight product list for the POS screen (active products only). */
export async function GET() {
  try {
    const access = await authorize("createSale");
    if (access.response) return access.response;

    const [products, categories] = await Promise.all([
      prisma.product.findMany({
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          sku: true,
          barcode: true,
          sellingPrice: true,
          stock: true,
          reorderLevel: true,
          categoryId: true,
        },
        orderBy: { name: "asc" },
      }),
      prisma.category.findMany({
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
    ]);

    return NextResponse.json({
      products: products.map((product) => ({
        ...product,
        sellingPrice: product.sellingPrice.toString(),
      })),
      categories,
    });
  } catch (error) {
    return handleApiError(error, "GET POS PRODUCTS ERROR");
  }
}
