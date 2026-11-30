import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/src/generated/prisma/client";
import prisma from "@/src/lib/prisma";
import { authorize } from "@/src/lib/guard";
import { AppError, handleApiError } from "@/src/lib/errors";
import { decreaseStock } from "@/src/lib/inventory";
import { createActivityLog } from "@/src/lib/create-activity-log";
import { saleSchema } from "@/src/lib/validations/sale";

const MAX_PAGE_SIZE = 100;

function serializeSale<
  T extends {
    subtotal: Prisma.Decimal;
    discount: Prisma.Decimal;
    total: Prisma.Decimal;
    paidAmount: Prisma.Decimal;
    changeAmount: Prisma.Decimal;
    items: {
      unitPrice: Prisma.Decimal;
      lineTotal: Prisma.Decimal;
      costPrice?: Prisma.Decimal;
    }[];
  },
>(sale: T) {
  return {
    ...sale,
    subtotal: sale.subtotal.toString(),
    discount: sale.discount.toString(),
    total: sale.total.toString(),
    paidAmount: sale.paidAmount.toString(),
    changeAmount: sale.changeAmount.toString(),
    items: sale.items.map((item) => ({
      ...item,
      unitPrice: item.unitPrice.toString(),
      lineTotal: item.lineTotal.toString(),
      ...(item.costPrice ? { costPrice: item.costPrice.toString() } : {}),
    })),
  };
}

/**
 * Paginated sales history + summary.
 * Products for the POS screen are served by /api/pos/products.
 */
export async function GET(request: NextRequest) {
  try {
    const access = await authorize("createSale");
    if (access.response) return access.response;

    const user = access.user;
    const params = request.nextUrl.searchParams;

    const page = Math.max(1, Number(params.get("page")) || 1);
    const limit = Math.min(
      MAX_PAGE_SIZE,
      Math.max(1, Number(params.get("limit")) || 20)
    );
    const query = params.get("q")?.trim();

    const where: Prisma.SaleWhereInput = {
      ...(user.role === "CASHIER" ? { cashierId: user.id } : {}),
      ...(query
        ? { invoiceNumber: { contains: query, mode: "insensitive" } }
        : {}),
    };

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [sales, total, allTime, today] = await Promise.all([
      prisma.sale.findMany({
        where,
        include: {
          cashier: { select: { name: true, email: true } },
          items: {
            select: {
              id: true,
              productName: true,
              sku: true,
              quantity: true,
              unitPrice: true,
              lineTotal: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.sale.count({ where }),
      prisma.sale.aggregate({ where, _sum: { total: true }, _count: true }),
      prisma.sale.aggregate({
        where: { ...where, createdAt: { gte: startOfToday } },
        _sum: { total: true },
        _count: true,
      }),
    ]);

    return NextResponse.json({
      sales: sales.map(serializeSale),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      summary: {
        totalSales: allTime._count,
        totalRevenue: allTime._sum.total?.toString() ?? "0",
        todaySales: today._count,
        todayRevenue: today._sum.total?.toString() ?? "0",
      },
    });
  } catch (error) {
    return handleApiError(error, "GET SALES ERROR");
  }
}

export async function POST(request: Request) {
  try {
    const access = await authorize("createSale");
    if (access.response) return access.response;

    const user = access.user;
    const input = saleSchema.parse(await request.json());

    // Merge duplicate lines and lock products in a stable order (no deadlocks).
    const quantities = new Map<number, number>();
    for (const item of input.items) {
      quantities.set(
        item.productId,
        (quantities.get(item.productId) ?? 0) + item.quantity
      );
    }
    const lines = [...quantities.entries()].sort((a, b) => a[0] - b[0]);

    const invoiceNumber = createInvoiceNumber("SP");

    const sale = await prisma.$transaction(
      async (tx) => {
        let subtotal = new Prisma.Decimal(0);
        const saleItems: Prisma.SaleItemCreateWithoutSaleInput[] = [];

        for (const [productId, quantity] of lines) {
          const { locked } = await decreaseStock(tx, {
            productId,
            quantity,
            userId: user.id,
            type: "SALE",
            note: `Sale ${invoiceNumber}`,
            requireActive: true,
          });

          // Price always comes from the database, never from the client.
          const unitPrice = new Prisma.Decimal(locked.sellingPrice);
          const lineTotal = unitPrice.mul(quantity);
          subtotal = subtotal.add(lineTotal);

          saleItems.push({
            product: { connect: { id: productId } },
            productName: locked.name,
            sku: locked.sku,
            quantity,
            unitPrice,
            costPrice: new Prisma.Decimal(locked.costPrice),
            lineTotal,
          });
        }

        const discount = new Prisma.Decimal(input.discount).toDecimalPlaces(2);

        if (discount.greaterThan(subtotal)) {
          throw new AppError("Discount cannot exceed subtotal.");
        }

        const total = subtotal.sub(discount);
        const paid = new Prisma.Decimal(input.paidAmount).toDecimalPlaces(2);

        if (paid.lessThan(total)) {
          throw new AppError("Paid amount is less than total amount.");
        }

        return tx.sale.create({
          data: {
            invoiceNumber,
            subtotal,
            discount,
            total,
            paidAmount: paid,
            changeAmount: paid.sub(total),
            paymentMethod: input.paymentMethod,
            cashierId: user.id,
            items: { create: saleItems },
          },
          include: { items: true },
        });
      },
      { timeout: 15000, maxWait: 10000 }
    );

    await createActivityLog({
      userId: user.id,
      action: "CREATE",
      entity: "SALE",
      entityId: String(sale.id),
      description: `Completed sale: ${sale.invoiceNumber}`,
      metadata: {
        invoiceNumber: sale.invoiceNumber,
        total: sale.total.toString(),
        paymentMethod: sale.paymentMethod,
        itemCount: sale.items.length,
      },
    });

    return NextResponse.json(
      {
        message: "Sale completed successfully.",
        sale: serializeSale(sale),
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, "CREATE SALE ERROR");
  }
}

function createInvoiceNumber(prefix: string) {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const random = crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase();

  return `${prefix}-${date}-${random}`;
}
