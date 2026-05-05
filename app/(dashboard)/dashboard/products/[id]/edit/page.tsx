import { notFound } from "next/navigation";

import { requireSession } from "@/lib/auth";
import { getProductById } from "@/lib/products";
import { ProductForm } from "@/components/product/ProductForm";

import styles from "./page.module.css";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Edit Product — SellSnap",
};

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  if (!session?.user?.id) return null;

  const { id } = await params;
  const product = await getProductById(id, session.user.id);
  if (!product) notFound();

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Edit Product</h1>
        <p className={styles.subtitle}>
          Update your product details. Changes apply immediately to the payment link.
        </p>
      </div>
      <ProductForm
        mode="edit"
        defaultValues={{
          id: product.id,
          name: product.name,
          description: product.description,
          price: product.price,
          imageUrl: product.imageUrl,
        }}
      />
    </div>
  );
}
