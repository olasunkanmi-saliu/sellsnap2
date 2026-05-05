"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { AuthCardLayout } from "@/components/auth/AuthCardLayout";

function ResetPasswordInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("Invalid or missing reset token");
      return;
    }

    if (!password) {
      setError("Field cannot be empty");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const body = await res.json();

      if (!res.ok || !body.ok) {
        setError(body.error ?? "Something went wrong");
        return;
      }

      router.push("/auth?reset=success");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  if (!token) {
    return (
      <AuthCardLayout mode="login" hideToggle title="Invalid link" subtitle="This password reset link is invalid or has expired.">
        <Button variant="secondary" size="lg" fullWidth onClick={() => router.push("/auth/forgot-password")}>
          Request a new reset link
        </Button>
      </AuthCardLayout>
    );
  }

  return (
    <AuthCardLayout mode="login" hideToggle title="Reset password" subtitle="Enter your new password">
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }} noValidate>
        <Input
          id="reset-password"
          label="New password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setError(null);
          }}
          error={error ?? undefined}
        />
        <Button type="submit" size="lg" fullWidth isLoading={isLoading}>
          Reset password
        </Button>
      </form>
    </AuthCardLayout>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordInner />
    </Suspense>
  );
}
