import { z } from "zod";

export const transactionSchema = z.object({
  userId: z
    .string()
    .min(1, "userId is required")
    .max(64, "userId too long")
    .regex(/^[a-zA-Z0-9_-]+$/, "userId must be alphanumeric (letters, digits, _, -)"),

  amount: z
    .number({ required_error: "amount is required", invalid_type_error: "amount must be a number" })
    .positive("amount must be greater than 0")
    .max(1_000_000, "amount cannot exceed 1,000,000"),

  currency: z
    .string()
    .length(3, "currency must be a 3-letter ISO 4217 code")
    .toUpperCase()
    .default("USD"),

  idempotencyKey: z
    .string()
    .min(8, "idempotencyKey must be at least 8 characters")
    .max(128, "idempotencyKey too long")
    .regex(/^\S+$/, "idempotencyKey must not contain spaces"),

  description: z.string().max(256, "description too long").optional().default(""),
});
