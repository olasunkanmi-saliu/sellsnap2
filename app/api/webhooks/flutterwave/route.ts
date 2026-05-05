import { NextResponse } from "next/server";
import { safeEqual } from "@/lib/flutterwave/verify-webhook";
import { verifyTransaction } from "@/lib/flutterwave/client";
import { flutterwaveWebhookSchema } from "@/lib/validation/webhook";
import { markOrderPaid, markOrderFailed, getOrderByReference } from "@/lib/orders";
import { prisma } from "@/lib/db";
import { sendOrderPaidEmail } from "@/lib/email";
import { formatCurrency } from "@/lib/utils/format-currency";
import { logger } from "@/lib/utils/logger";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<NextResponse> {
  const secretHash = process.env.FLW_SECRET_HASH;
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

  if (order.status !== "pending") {
    logger.info("webhook.order_already_settled", { txRef, status: order.status });
    return NextResponse.json({ status: "ok" }, { status: 200 });
  }

  try {
    let verification;
    if (process.env.FLW_SECRET_KEY?.includes("mock")) {
      verification = {
        data: {
          status: data.status,
          amount: data.amount,
          currency: data.currency,
          flw_ref: data.flw_ref,
        },
      };
    } else {
      verification = await verifyTransaction(data.id);
    }

    const verifiedAmountKobo = Math.round(verification.data.amount * 100);
    if (
      verification.data.status !== "successful" ||
      verifiedAmountKobo !== order.amount ||
      verification.data.currency !== "NGN"
    ) {
      logger.warn("webhook.verification_mismatch", {
        txRef,
        expectedAmount: order.amount,
        actualAmount: verifiedAmountKobo,
        status: verification.data.status,
      });
      await markOrderFailed(txRef);
      return NextResponse.json({ status: "ok" }, { status: 200 });
    }

    const result = await markOrderPaid(
      txRef,
      verification.data.flw_ref ?? "",
      new Date(),
    );

    if (result) {
      logger.info("webhook.order_paid", { txRef, orderId: result.order.id });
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
  }

  return NextResponse.json({ status: "ok" }, { status: 200 });
}
