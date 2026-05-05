"use client";

import { useState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { AuthCardLayout } from "@/components/auth/AuthCardLayout";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError("Field cannot be empty");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const body = await res.json();

      if (!res.ok || !body.ok) {
        setError(body.error ?? "Something went wrong");
        return;
      }

      setSent(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  if (sent) {
    return (
      <AuthCardLayout mode="login" hideToggle title="Check your email" subtitle="If an account exists with that email, we&apos;ve sent a password reset link.">
        <p style={{ textAlign: "center", fontSize: "var(--text-sm)", color: "var(--color-ink-500)", margin: 0 }}>
          Didn&apos;t receive it?{" "}
          <button
            onClick={() => setSent(false)}
            style={{ background: "none", border: "none", padding: 0, color: "var(--color-brand-500)", cursor: "pointer", fontWeight: "var(--weight-medium)", fontSize: "inherit" }}
          >
            Try again
          </button>
        </p>
      </AuthCardLayout>
    );
  }

  return (
    <AuthCardLayout mode="login" hideToggle title="Forgot password?" subtitle="Enter the email address linked to your account">
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }} noValidate>
        <Input
          id="forgot-email"
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(null);
          }}
          error={error ?? undefined}
        />
        <Button type="submit" size="lg" fullWidth isLoading={isLoading}>
          Send reset link
        </Button>
        <p style={{ textAlign: "center", fontSize: "var(--text-sm)", color: "var(--color-ink-500)", margin: 0 }}>
          Remember your password?{" "}
          <Link href="/auth" style={{ color: "var(--color-brand-500)", fontWeight: "var(--weight-medium)", textDecoration: "none" }}>
            Log in
          </Link>
        </p>
      </form>
    </AuthCardLayout>
  );
}
