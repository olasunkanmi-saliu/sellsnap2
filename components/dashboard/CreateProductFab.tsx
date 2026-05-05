"use client";

import Link from "next/link";
import { Plus } from "lucide-react";

import styles from "./CreateProductFab.module.css";

export function CreateProductFab(): React.ReactElement {
  return (
    <Link href="/dashboard/products/new" className={styles.fab} aria-label="Create product">
      <Plus size={24} aria-hidden="true" />
    </Link>
  );
}
