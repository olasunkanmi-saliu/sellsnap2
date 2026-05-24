import { z } from "zod/v4";

export const checkoutSchema = z.object({
  productId: z.string().min(1),
  buyerEmail: z.string().email().optional(),
}).strict();

export type CheckoutInput = z.infer<typeof checkoutSchema>;
