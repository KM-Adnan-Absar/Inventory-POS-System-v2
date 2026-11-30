import { z } from "zod";
import { ALL_ROLES } from "../permissions";

export const createUserSchema = z.object({
  name: z.string().trim().min(2, "Name is required."),
  email: z.string().trim().toLowerCase().email("Valid email is required."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  role: z.enum(ALL_ROLES as [string, ...string[]]).default("CASHIER"),
});
