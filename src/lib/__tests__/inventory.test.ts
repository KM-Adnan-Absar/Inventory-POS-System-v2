import { describe, expect, it } from "vitest";
import { Prisma } from "../../generated/prisma/client";
import { weightedAverageCost } from "../inventory";
import { saleSchema } from "../validations/sale";
import { hasPermission } from "../permissions";

const D = (value: number | string) => new Prisma.Decimal(value);

describe("weightedAverageCost", () => {
  it("averages old and new stock by quantity", () => {
    const cost = weightedAverageCost({
      currentStock: 10,
      currentCost: D(100),
      addedQuantity: 10,
      addedUnitCost: D(120),
    });
    expect(cost.toString()).toBe("110");
  });

  it("uses the new cost when there is no stock on hand", () => {
    const cost = weightedAverageCost({
      currentStock: 0,
      currentCost: D(100),
      addedQuantity: 5,
      addedUnitCost: D(90),
    });
    expect(cost.toString()).toBe("90");
  });

  it("rounds to 2 decimal places", () => {
    const cost = weightedAverageCost({
      currentStock: 3,
      currentCost: D(10),
      addedQuantity: 4,
      addedUnitCost: D(11),
    });
    expect(cost.toString()).toBe("10.57");
  });
});

describe("saleSchema", () => {
  const valid = {
    items: [{ productId: 1, quantity: 2 }],
    paidAmount: 100,
    paymentMethod: "CASH",
  };

  it("accepts a valid sale and defaults discount to 0", () => {
    const parsed = saleSchema.parse(valid);
    expect(parsed.discount).toBe(0);
  });

  it("rejects empty carts, bad quantities and unknown payment methods", () => {
    expect(() => saleSchema.parse({ ...valid, items: [] })).toThrow();
    expect(() =>
      saleSchema.parse({ ...valid, items: [{ productId: 1, quantity: 0 }] })
    ).toThrow();
    expect(() => saleSchema.parse({ ...valid, paymentMethod: "CHEQUE" })).toThrow();
    expect(() => saleSchema.parse({ ...valid, discount: -5 })).toThrow();
  });
});

describe("permissions", () => {
  it("lets cashiers sell but not manage inventory or view reports", () => {
    expect(hasPermission("CASHIER", "createSale")).toBe(true);
    expect(hasPermission("CASHIER", "manageInventory")).toBe(false);
    expect(hasPermission("CASHIER", "viewReports")).toBe(false);
  });

  it("only lets admins manage users", () => {
    expect(hasPermission("ADMIN", "manageUsers")).toBe(true);
    expect(hasPermission("MANAGER", "manageUsers")).toBe(false);
  });
});
