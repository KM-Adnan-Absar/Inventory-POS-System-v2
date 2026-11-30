import { z } from "zod";

export const PAYMENT_METHODS = [
  "CASH",
  "CARD",
  "BKASH",
  "NAGAD",
  "ROCKET",
] as const;

export const saleSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z.number().int().positive().max(100000),
      })
    )
    .min(1, "Please add at least one product.")
    .max(200, "Too many items in one sale."),

  discount: z.number().min(0, "Invalid discount amount.").default(0),

  paidAmount: z.number().min(0, "Invalid paid amount."),

  paymentMethod: z.enum(PAYMENT_METHODS, {
    message: "Invalid payment method.",
  }),
});

export type SaleInput = z.infer<typeof saleSchema>;
