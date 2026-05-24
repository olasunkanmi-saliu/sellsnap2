import { createId } from "@paralleldrive/cuid2";

import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { initiatePayment } from "@/lib/flutterwave/client";
import { koboToMajor } from "@/lib/utils/format-currency";
import { NotFoundError } from "@/lib/utils/errors";
import { logPaymentEvent } from "@/lib/payment-log";

/**
 * Create a checkout session: looks up product, creates pending Order,
 * initiates Flutterwave payment, returns the hosted checkout URL.
 *
 * The amount NEVER comes from the client — it is read from the DB.
 */
export async function createCheckoutSession(
  productId: string,
  buyerEmail?: string,
): Promise<{ checkoutUrl: string; orderId: string }> {
  const product = await prisma.product.findFirst({
    where: { id: productId },
    include: { user: true },
  });

  if (!product) throw new NotFoundError("product");

  const txRef = `ss_${createId()}`;
  const email = buyerEmail ?? `buyer-${txRef}@sellsnap.dev`;

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours

  const order = await prisma.order.create({
    data: {
      productId: product.id,
      amount: product.price,
      status: "pending",
      transactionReference: txRef,
      buyerEmail: buyerEmail ?? null,
      expiresAt,
    },
  });

  const flw = await initiatePayment({
    txRef,
    amount: koboToMajor(product.price),
    currency: "NGN",
    redirectUrl: `${env.APP_URL}/p/${product.slug}/confirm`,
    customer: {
      email,
      name: product.user.businessName,
    },
    customizations: {
      title: product.user.businessName,
      description: product.name,
    },
    meta: {
      orderId: order.id,
      productId: product.id,
      sellerId: product.userId,
    },
  });

  void logPaymentEvent(order.id, "checkout.initiated", {
    flwLink: flw.data.link,
  });

  return {
    checkoutUrl: flw.data.link,
    orderId: order.id,
  };
}
