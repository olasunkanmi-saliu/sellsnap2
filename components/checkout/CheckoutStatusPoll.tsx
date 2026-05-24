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
  const [timedOut, setTimedOut] = useState(false);
  const [checking, setChecking] = useState(false);

  const poll = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetch(`/api/orders/by-reference/${encodeURIComponent(txRef)}?_t=${Date.now()}`);
      const body = await res.json();
      if (body.ok && body.data) {
        const status = body.data.status as "paid" | "failed" | "pending";
        if (status !== "pending") {
          onStatusChange(status);
          return true;
        }
      }
    } catch {
      // Ignore poll errors, keep trying
    }
    return false;
  }, [txRef, onStatusChange]);

  useEffect(() => {
    if (timedOut) return;

    let timeoutId: ReturnType<typeof setTimeout>;
    let stopped = false;
    let attempts = 0;

    async function doPoll() {
      if (stopped) return;
      const done = await poll();
      if (done || stopped) return;

      attempts++;
      if (attempts >= 90) {
        // 3 minutes (90 × 2s) — show manual retry
        setTimedOut(true);
        return;
      }
      timeoutId = setTimeout(doPoll, 2000);
    }

    void doPoll();
    return () => {
      stopped = true;
      clearTimeout(timeoutId);
    };
  }, [poll, timedOut]);

  async function handleManualCheck() {
    setChecking(true);
    await poll();
    setChecking(false);
  }

  if (timedOut) {
    return (
      <div className={styles.container}>
        <div className={styles.timedOut}>
          <p className={styles.text}>Still confirming your payment…</p>
          <p className={styles.sub}>
            Your payment was received by Flutterwave but we&apos;re waiting for final confirmation.
          </p>
          <button
            type="button"
            className={styles.retryButton}
            onClick={handleManualCheck}
            disabled={checking}
          >
            {checking ? "Checking…" : "Check payment status"}
          </button>
          <p className={styles.hint}>
            You can safely close this page and check your order status later.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Spinner size={32} />
      <p className={styles.text}>We&apos;re confirming your payment…</p>
      <p className={styles.sub}>This usually takes a few seconds</p>
    </div>
  );
}
