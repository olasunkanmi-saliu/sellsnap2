"use client";

import { useState, useCallback } from "react";

import { CheckoutStatusPoll } from "@/components/checkout/CheckoutStatusPoll";
import { PaymentResult } from "@/components/checkout/PaymentResult";

type ConfirmClientProps = {
  txRef: string;
  initialStatus: "paid" | "failed" | "pending";
  productName?: string;
};

export function ConfirmClient({
  txRef,
  initialStatus,
  productName,
}: ConfirmClientProps) {
  const [status, setStatus] = useState(initialStatus);

  const handleStatusChange = useCallback((newStatus: "paid" | "failed" | "pending") => {
    setStatus(newStatus);
  }, []);

  if (status === "pending") {
    return <CheckoutStatusPoll txRef={txRef} onStatusChange={handleStatusChange} />;
  }

  return <PaymentResult status={status} productName={productName} />;
}
