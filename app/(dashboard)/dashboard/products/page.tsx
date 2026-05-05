import Link from "next/link";
import { Package } from "lucide-react";

import { requireSession } from "@/lib/auth";
import { getProductsByUser } from "@/lib/products";
import { ProductCard } from "@/components/product/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";

import styles from "./page.module.css";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Products — SellSnap",
};

export default async function ProductsPage() {
  const session = await requireSession();
  if (!session?.user?.id) return null;

  const products = await getProductsByUser(session.user.id);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Products</h1>
          <p className={styles.subtitle}>
            You have {products.length} active {products.length === 1 ? "product" : "products"}.
          </p>
        </div>
        <Link href="/dashboard/products/new">
          <Button variant="primary" size="md">
            Create product
          </Button>
        </Link>
      </div>

      {products.length === 0 ? (
        <EmptyState
          icon={<Package size={24} aria-hidden="true" />}
          title="No products yet"
          description="Create your first product to generate a payment link and start selling."
          action={
            <Link href="/dashboard/products/new">
              <Button variant="primary">Create product</Button>
            </Link>
          }
        />
      ) : (
        <div className={styles.grid}>
          {products.map((product) => (
            <ProductCard
              key={product.id}
              id={product.id}
              name={product.name}
              price={product.price}
              imageUrl={product.imageUrl}
              slug={product.slug}
            />
          ))}
        </div>
      )}
    </div>
  );
}
