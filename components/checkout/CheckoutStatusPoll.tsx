"use client";

import { useState, useEffect, useCallback } from "react";

import { Spinner } from "@/components/ui/Spinner";

import styles from "./CheckoutStatusPoll.module.css";

type CheckoutStatusPollProps = {
  txRef: string;
  onStatusChange: (status: "paid" | "failed" | "pending") => void;
};

export function CheckoutStatusPoll({
  txRef,
  onStatusChange,
}: CheckoutStatusPollProps): React.ReactElement {
  const [, setAttempts] = useState(0);

  const poll = useCallback(async () => {
    try {
      const res = await fetch(`/api/orders/by-reference/${encodeURIComponent(txRef)}`);
      const body = await res.json();
      if (body.ok && body.data) {
        const status = body.data.status as "paid" | "failed" | "pending";
        if (status !== "pending") {
          onStatusChange(status);
          return true; // stop polling
        }
      }
    } catch {
      // Ignore poll errors, keep trying
    }
    return false;
  }, [txRef, onStatusChange]);

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    let stopped = false;

    async function doPoll() {
      const done = await poll();
      if (done || stopped) return;

      setAttempts((prev) => {
        const next = prev + 1;
        if (next >= 15) {
          // 30s max (15 × 2s) — stop polling
          onStatusChange("pending");
          return next;
        }
        timeoutId = setTimeout(doPoll, 2000);
        return next;
      });
    }

    void doPoll();
    return () => {
      stopped = true;
      clearTimeout(timeoutId);
    };
  }, [poll, onStatusChange]);

  return (
    <div className={styles.container}>
      <Spinner size={32} />
      <p className={styles.text}>We&apos;re confirming your payment…</p>
      <p className={styles.sub}>This usually takes a few seconds</p>
    </div>
  );
}
