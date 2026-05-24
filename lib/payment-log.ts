import { prisma } from "@/lib/db";

export type PaymentEvent =
  | "checkout.initiated"
  | "redirect.arrived"
  | "webhook.received"
  | "verification.started"
  | "verification.passed"
  | "verification.failed"
  | "order.paid"
  | "order.failed";

export async function logPaymentEvent(
  orderId: string,
  event: PaymentEvent,
  details?: Record<string, unknown>,
): Promise<void> {
  try {
    await prisma.paymentLog.create({
      data: {
        orderId,
        event,
        details: details ? JSON.stringify(details) : null,
      },
    });
  } catch {
    // Logging should never break the payment flow
  }
}