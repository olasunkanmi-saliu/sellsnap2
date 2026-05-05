import { getOrderByReference } from "@/lib/orders";
import { ConfirmClient } from "@/components/checkout/ConfirmClient";
import { prisma } from "@/lib/db";

import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Payment confirmation — SellSnap",
};

type Props = {
  searchParams: Promise<{ tx_ref?: string; transaction_id?: string }>;
  params: Promise<{ slug: string }>;
};

export default async function ConfirmPage({ searchParams, params }: Props) {
  const { tx_ref } = await searchParams;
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

  if (order) {
    const product = await prisma.product.findUnique({
      where: { id: order.productId },
      select: { name: true },
    });
    productName = product?.name;
  }

  const initialStatus = order?.status ?? "pending";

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
