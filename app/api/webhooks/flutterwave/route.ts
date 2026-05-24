import { NextResponse } from "next/server";
import { safeEqual } from "@/lib/flutterwave/verify-webhook";
import { verifyTransaction } from "@/lib/flutterwave/client";
import { flutterwaveWebhookSchema } from "@/lib/validation/webhook";
import { markOrderPaid, markOrderFailed, getOrderByReference } from "@/lib/orders";
import { prisma } from "@/lib/db";
import { sendOrderPaidEmail } from "@/lib/email";
import { formatCurrency } from "@/lib/utils/format-currency";
import { logger } from "@/lib/utils/logger";
import { logPaymentEvent } from "@/lib/payment-log";
import { env } from "@/lib/env";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<NextResponse> {
  const secretHash = env.FLW_SECRET_HASH;
  const signature = request.headers.get("verif-hash");

  if (!secretHash || !signature || !safeEqual(signature, secretHash)) {
    logger.warn("webhook.invalid_signature");
    return NextResponse.json({ status: "error" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ status: "error" }, { status: 400 });
  }

  const parsed = flutterwaveWebhookSchema.safeParse(body);
  if (!parsed.success) {
    logger.warn("webhook.invalid_body", { errors: parsed.error.flatten() });
    return NextResponse.json({ status: "ok" }, { status: 200 });
  }

  const { data } = parsed.data;
  const txRef = data.tx_ref;

  logger.info("webhook.received", { txRef, event: parsed.data.event });

  const order = await getOrderByReference(txRef);
  if (!order) {
    logger.warn("webhook.order_not_found", { txRef });
    return NextResponse.json({ status: "ok" }, { status: 200 });
  }

  void logPaymentEvent(order.id, "webhook.received", {
    flwEventId: data.id,
    flwStatus: data.status,
  });

  if (order.status !== "pending") {
    logger.info("webhook.order_already_settled", { txRef, status: order.status });
    return NextResponse.json({ status: "ok" }, { status: 200 });
  }

  void logPaymentEvent(order.id, "verification.started", {
    source: "webhook",
    transactionId: data.id,
  });

  try {
    const verification = await verifyTransaction(data.id);

    const verifiedAmountKobo = Math.round(verification.data.amount * 100);
    if (
      verification.data.status !== "successful" ||
      verifiedAmountKobo < order.amount ||
      verification.data.currency !== "NGN"
    ) {
      logger.warn("webhook.verification_mismatch", {
        txRef,
        expectedAmount: order.amount,
        actualAmount: verifiedAmountKobo,
        status: verification.data.status,
      });
      void logPaymentEvent(order.id, "verification.failed", {
        source: "webhook",
        reason: "amount_mismatch",
        expectedAmount: order.amount,
        actualAmount: verifiedAmountKobo,
        flwStatus: verification.data.status,
        currency: verification.data.currency,
      });
      await markOrderFailed(txRef);
      void logPaymentEvent(order.id, "order.failed", {
        source: "webhook",
        reason: "verification_failed",
      });
      return NextResponse.json({ status: "ok" }, { status: 200 });
    }

    void logPaymentEvent(order.id, "verification.passed", {
      source: "webhook",
      chargedAmount: verifiedAmountKobo,
    });

    const gwRef = verification.data.flw_ref;
    if (!gwRef) {
      logger.warn("webhook.missing_flw_ref", { txRef });
    }

    const result = await markOrderPaid(
      txRef,
      gwRef ?? "",
      new Date(),
    );

    if (result) {
      logger.info("webhook.order_paid", { txRef, orderId: result.order.id });
      void logPaymentEvent(order.id, "order.paid", {
        source: "webhook",
        gatewayReference: gwRef,
        amount: order.amount,
      });
      try {
        const product = await prisma.product.findUnique({
          where: { id: order.productId },
          include: { user: true },
        });

        if (product) {
          void sendOrderPaidEmail(
            product.user.email,
            product.user.name,
            product.name,
            formatCurrency(order.amount),
            order.buyerEmail,
          );
        }
      } catch (emailErr) {
        logger.error("webhook.email_failed", { txRef, error: String(emailErr) });
      }
    }
  } catch (err) {
    logger.error("webhook.verification_error", { txRef, error: String(err) });
    void logPaymentEvent(order.id, "verification.failed", {
      source: "webhook",
      reason: "api_error",
      error: String(err),
    });
    return NextResponse.json({ status: "error" }, { status: 500 });
  }

  return NextResponse.json({ status: "ok" }, { status: 200 });
}
