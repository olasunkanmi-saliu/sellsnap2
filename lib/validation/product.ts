import { z } from "zod/v4";

export const createProductSchema = z.object({
  name: z.string().min(1, "Product name is required").max(100),
  description: z.string().max(2000).optional().default(""),
  price: z
    .number()
    .int("Price must be a whole number")
    .min(10000, "Minimum price is ₦100")
    .max(10_000_000, "Maximum price is ₦100,000"),
  imageUrl: z.string().url("Invalid image URL"),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;

export const updateProductSchema = createProductSchema.partial();

export type UpdateProductInput = z.infer<typeof updateProductSchema>;
