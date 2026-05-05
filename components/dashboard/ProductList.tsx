"use client";

import { useState } from "react";
import Link from "next/link";
import { ProductCard } from "@/components/product/ProductCard";

import styles from "./ProductList.module.css";

type ProductListProps = {
  products: {
    id: string;
    name: string;
    price: number;
    imageUrl: string;
    slug: string;
  }[];
};

export function ProductList({ products }: ProductListProps): React.ReactElement {
  const [productList, setProductList] = useState(products);

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this product?")) return;

    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setProductList((prev) => prev.filter((p) => p.id !== id));
      }
    } catch {
      // Silently fail - user can retry
    }
  }

  if (productList.length === 0) {
    return (
      <p className={styles.empty}>
        No products yet.{" "}
        <Link href="/dashboard/products/new" className={styles.createLink}>
          Create one
        </Link>
      </p>
    );
  }

  return (
    <div className={styles.grid}>
      {productList.map((product) => (
        <ProductCard
          key={product.id}
          id={product.id}
          name={product.name}
          price={product.price}
          imageUrl={product.imageUrl}
          slug={product.slug}
          onDelete={handleDelete}
        />
      ))}
    </div>
  );
}
