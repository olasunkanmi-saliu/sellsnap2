import { notFound } from "next/navigation";

import { getProductBySlug } from "@/lib/products";
import { ProductShowcase } from "@/components/product/ProductShowcase";
import { PayNowButton } from "@/components/checkout/PayNowButton";
import { formatCurrency } from "@/lib/utils/format-currency";

import styles from "./page.module.css";

import type { Metadata } from "next";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return { title: "Product not found — SellSnap" };
  }

  const price = formatCurrency(product.price);

  return {
    title: `${product.name} — ${price}`,
    description: product.description || `Buy ${product.name} for ${price}`,
    openGraph: {
      title: `${product.name} — ${price}`,
      description: product.description || `Buy ${product.name} for ${price}`,
      images: [{ url: product.imageUrl }],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} — ${price}`,
      description: product.description || `Buy ${product.name} for ${price}`,
      images: [product.imageUrl],
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return (
      <div className={styles.unavailable}>
        <h1>This product is no longer available</h1>
        <p>The seller may have removed this product.</p>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <ProductShowcase
        imageUrl={product.imageUrl}
        name={product.name}
        price={product.price}
        description={product.description}
        sellerName={product.user.businessName}
      />
      <div className={styles.paySpace} />
      <PayNowButton productId={product.id} />
    </div>
  );
}
