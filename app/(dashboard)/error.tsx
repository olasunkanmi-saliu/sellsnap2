"use client";

import { Button } from "@/components/ui/Button";

import styles from "./error.module.css";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Something went wrong</h1>
      <p className={styles.description}>
        We encountered an unexpected error. Please try again.
      </p>
      <p className={styles.detail}>{error.message}</p>
      <Button onClick={reset} variant="primary">
        Try again
      </Button>
    </div>
  );
}
