import { ProductForm } from "@/components/product/ProductForm";

import styles from "./page.module.css";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create product — SellSnap",
};

export default function NewProductPage() {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Create Product</h1>
        <p className={styles.subtitle}>
          Add a new product to generate a shareable payment link.
        </p>
      </div>
      <ProductForm />
    </div>
  );
}
