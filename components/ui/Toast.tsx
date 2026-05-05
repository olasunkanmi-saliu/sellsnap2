"use client";

import { useEffect, useCallback } from "react";

import styles from "./Toast.module.css";

type ToastProps = {
  message: string;
  variant: "success" | "error" | "info";
  onDismiss: () => void;
};

export function Toast({
  message,
  variant,
  onDismiss,
}: ToastProps): React.ReactElement {
  const autoDismissMs = variant === "error" ? 6000 : 4000;

  const handleDismiss = useCallback(() => {
    onDismiss();
  }, [onDismiss]);

  useEffect(() => {
    const timer = setTimeout(handleDismiss, autoDismissMs);
    return () => clearTimeout(timer);
  }, [handleDismiss, autoDismissMs]);

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      aria-live={variant === "error" ? "assertive" : "polite"}
      className={`${styles.toast} ${styles[variant]}`}
    >
      <span className={styles.message}>{message}</span>
      <button
        onClick={handleDismiss}
        className={styles.dismiss}
        aria-label="Dismiss"
      >
        ×
      </button>
    </div>
  );
}
