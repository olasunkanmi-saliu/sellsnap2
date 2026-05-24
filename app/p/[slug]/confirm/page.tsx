import { getOrderByReference, markOrderPaid } from "@/lib/orders";
import { ConfirmClient } from "@/components/checkout/ConfirmClient";
import { prisma } from "@/lib/db";
import { verifyTransaction } from "@/lib/flutterwave/client";
import { formatCurrency } from "@/lib/utils/format-currency";
import { sendOrderPaidEmail } from "@/lib/email";
import { logger } from "@/lib/utils/logger";
import { logPaymentEvent } from "@/lib/payment-log";

import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Payment confirmation — SellSnap",
};

type Props = {
  searchParams: Promise<{ tx_ref?: string; transaction_id?: string; status?: string }>;
  params: Promise<{ slug: string }>;
};

export default async function ConfirmPage({ searchParams, params }: Props) {
  const { tx_ref, transaction_id, status: flwStatus } = await searchParams;
  const { slug } = await params;

  if (!tx_ref) {
    return (
      <div style={{ textAlign: "center", padding: "4rem" }}>
        <h1>No transaction reference found</h1>
        <p>Please check your payment link.</p>
      </div>
    );
  }

  // Look up the order and product name
  const order = await getOrderByReference(tx_ref);

  let productName: string | undefined;
  let initialStatus = order?.status ?? "pending";

  if (order) {
    void logPaymentEvent(order.id, "redirect.arrived", {
      flwStatus,
      transactionId: transaction_id,
    });

    const product = await prisma.product.findUnique({
      where: { id: order.productId },
      include: { user: true },
    });
    productName = product?.name;

    // Proactively verify with Flutterwave if redirected back with a transaction_id
    // This handles cases where the webhook is delayed or fails to arrive
    if (
      product &&
      initialStatus === "pending" &&
      flwStatus === "successful" &&
      transaction_id
    ) {
      void logPaymentEvent(order.id, "verification.started", {
        source: "confirm_page",
        transactionId: transaction_id,
      });

      try {
        const verification = await verifyTransaction(Number(transaction_id));

        if (
          verification.data.status === "successful" &&
          verification.data.tx_ref === tx_ref &&
          Math.round(verification.data.amount * 100) >= order.amount &&
          verification.data.currency === "NGN"
        ) {
          const gwRef = verification.data.flw_ref;
          if (!gwRef) {
            logger.warn("confirm_page.missing_flw_ref", { txRef: tx_ref });
          }

          const result = await markOrderPaid(
            tx_ref,
            gwRef ?? "",
            new Date(),
          );

          if (result) {
            initialStatus = "paid";
            void logPaymentEvent(order.id, "order.paid", {
              source: "confirm_page",
              gatewayReference: verification.data.flw_ref,
              amount: order.amount,
            });
            void sendOrderPaidEmail(
              product.user.email,
              product.user.name,
              product.name,
              formatCurrency(order.amount),
              order.buyerEmail,
            );
          } else {
            // markOrderPaid returned null — the webhook may have beaten us.
            // Re-read the order to reflect the true status.
            const refreshed = await getOrderByReference(tx_ref);
            if (refreshed?.status === "paid") {
              initialStatus = "paid";
            }
          }
        } else {
          void logPaymentEvent(order.id, "verification.failed", {
            source: "confirm_page",
            reason: "amount_mismatch",
            expectedAmount: order.amount,
            actualAmount: Math.round(verification.data.amount * 100),
            flwStatus: verification.data.status,
            currency: verification.data.currency,
          });
        }
      } catch (err) {
        void logPaymentEvent(order.id, "verification.failed", {
          source: "confirm_page",
          reason: "api_error",
          error: String(err),
        });
      }
    }
  }

  // Fallback: re-check order status in case the webhook already settled it
  // while we were verifying (or if verification was skipped entirely).
  if (initialStatus === "pending" && order) {
    const refreshed = await getOrderByReference(tx_ref);
    if (refreshed?.status === "paid") {
      initialStatus = "paid";
    }
  }

  return (
    <div style={{ minHeight: "100dvh", background: "var(--color-surface)" }}>
      <ConfirmClient
        txRef={tx_ref}
        initialStatus={initialStatus as "paid" | "failed" | "pending"}
        productName={productName}
      />
    </div>
  );
}
