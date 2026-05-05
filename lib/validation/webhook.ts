import { z } from "zod/v4";

export const flutterwaveWebhookSchema = z.object({
  event: z.literal("charge.completed"),
  data: z.object({
    id: z.number(),
    tx_ref: z.string(),
    flw_ref: z.string().optional(),
    amount: z.number(),
    currency: z.string(),
    status: z.enum(["successful", "failed", "pending"]),
    payment_type: z.string(),
    created_at: z.string(),
    customer: z.object({
      email: z.string().email(),
      name: z.string().optional(),
    }),
    meta: z.record(z.string(), z.unknown()).optional(),
  }),
});

export type FlutterwaveWebhook = z.infer<typeof flutterwaveWebhookSchema>;
