"use client";

import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { logger } from "@/lib/utils/logger";

function MockPaymentContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const txRef = searchParams.get("tx_ref");
  const amount = searchParams.get("amount");
  const orderId = searchParams.get("order_id");
  const redirectUrl = searchParams.get("redirect_url");

  const handleSimulatePayment = async (status: "successful" | "failed") => {
    setLoading(true);
    try {
      const response = await fetch("/api/webhooks/flutterwave", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "verif-hash": "mock-secret-hash", // Must match FLW_SECRET_HASH in .env.local
        },
        body: JSON.stringify({
          event: "charge.completed",
          data: {
            id: 123456,
            tx_ref: txRef,
            flw_ref: "mock-flw-ref",
            amount: Number(amount),
            currency: "NGN",
            status: status === "successful" ? "successful" : "failed",
            payment_type: "card",
            created_at: new Date().toISOString(),
            customer: {
              email: "mock-buyer@example.com",
            },
          },
        }),
      });

      if (response.ok) {
        if (redirectUrl) {
          router.push(`${redirectUrl}?status=${status}&tx_ref=${txRef}`);
        } else {
          alert(`Payment ${status}!`);
        }
      } else {
        alert("Webhook simulation failed. Check server logs.");
      }
    } catch (err) {
      console.error(err);
      alert("Error simulating payment.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      minHeight: '100vh',
      padding: '2rem',
      backgroundColor: 'var(--color-bg-subtle)'
    }}>
      <Card style={{ maxWidth: '400px', width: '100%', padding: '2rem' }}>
        <h1 style={{ marginBottom: '1rem', fontSize: '1.5rem', fontWeight: 'bold' }}>
          🛠️ Mock Payment Gateway
        </h1>
        <p style={{ marginBottom: '1.5rem', color: 'var(--color-text-muted)' }}>
          This is a simulated payment page for development. No real money will be charged.
        </p>

        <div style={{ marginBottom: '2rem', fontSize: '0.9rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span>Reference:</span>
            <span style={{ fontWeight: '600' }}>{txRef}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Amount:</span>
            <span style={{ fontWeight: '600' }}>₦{amount}</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <Button 
            onClick={() => handleSimulatePayment("successful")} 
            disabled={loading}
          >
            {loading ? "Simulating..." : "Simulate Success"}
          </Button>
          <Button 
            variant="secondary" 
            onClick={() => handleSimulatePayment("failed")} 
            disabled={loading}
          >
            Simulate Failure
          </Button>
        </div>
      </Card>
    </div>
  );
}

export default function MockPaymentPage() {
  return (
    <Suspense fallback={<div>Loading mock gateway...</div>}>
      <MockPaymentContent />
    </Suspense>
  );
}
