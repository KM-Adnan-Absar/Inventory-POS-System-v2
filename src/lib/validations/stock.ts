import { z } from "zod";

const note = z
  .string()
  .trim()
  .max(500)
  .nullish()
  .transform((value) => value || null);

export const stockChangeSchema = z.object({
  productId: z.coerce.number().int().positive("Invalid product."),
  quantity: z.coerce.number().int().positive("Quantity must be at least 1."),
  note,
});

export const stockAdjustmentSchema = z.object({
  productId: z.coerce.number().int().positive("Invalid product."),
  newStock: z.coerce.number().int().min(0, "Stock cannot be negative."),
  note,
});
