import { z } from "zod";

/** Shared Zod primitives — reuse across services and apps (§19 packages/validation). */

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "invalid ObjectId");
export const uuid = z.string().uuid();
export const email = z.string().email().max(254);
export const password = z
  .string()
  .min(10, "password must be at least 10 characters")
  .max(128);
export const phone = z.string().regex(/^\+?[1-9]\d{6,14}$/, "invalid E.164 phone");

export const money = z.object({
  amount: z.number().int().min(0),
  currency: z.string().length(3),
});

export const address = z.object({
  line1: z.string().min(1).max(200),
  line2: z.string().max(200).optional(),
  city: z.string().min(1).max(100),
  state: z.string().min(1).max(100),
  postalCode: z.string().min(3).max(12),
  country: z.string().length(2),
  phone: phone.optional(),
});

export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.string().max(100).optional(),
});

export const slug = z
  .string()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "invalid slug");

/** Express-friendly: parse req.body/query, throw ZodError on failure. */
export function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  return schema.parse(body);
}
export function parseQuery<T>(schema: z.ZodType<T>, query: unknown): T {
  return schema.parse(query);
}
