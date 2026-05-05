import { notFound } from "next/navigation";

import { requireSession } from "@/lib/auth";
import { getProductById } from "@/lib/products";
import { formatCurrency } from "@/lib/utils/format-currency";
import { ShareLinkCard } from "@/components/product/ShareLinkCard";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Share your product — SellSnap",
};

export default async function ShareProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  if (!session?.user?.id) return null;

  const { id } = await params;
  const product = await getProductById(id, session.user.id);
  if (!product) notFound();

  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const productLink = `${appUrl}/p/${product.slug}`;

  return (
    <ShareLinkCard
      productName={product.name}
      productLink={productLink}
      formattedPrice={formatCurrency(product.price)}
    />
  );
}
