"use client";

import { useState } from "react";
import { Lock } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { BuyerEmailField } from "./BuyerEmailField";

import styles from "./PayNowButton.module.css";

type PayNowButtonProps = {
  productId: string;
};

export function PayNowButton({
  productId,
}: PayNowButtonProps): React.ReactElement {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");

  async function handlePay() {
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, buyerEmail: email || undefined }), // Never send amount — server derives it
      });

      const body = await res.json();

      if (!res.ok || !body.ok) {
        setError(body.error ?? "Something went wrong. Please try again.");
        return;
      }

      // Full-page redirect — no popup, safe for WhatsApp in-app browser
      window.location.href = body.data.checkoutUrl;
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className={styles.card}>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <BuyerEmailField
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Button
        size="lg"
        fullWidth
        isLoading={isLoading}
        onClick={handlePay}
      >
        Pay Now
      </Button>
      <p className={styles.secured}>
        <Lock size={14} aria-hidden="true" />
        Secured by Flutterwave
      </p>
    </div>
  );
}
