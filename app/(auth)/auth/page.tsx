"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AuthCardLayout } from "@/components/auth/AuthCardLayout";
import { LoginForm } from "@/components/auth/LoginForm";
import { SignupForm } from "@/components/auth/SignupForm";

function AuthPageInner() {
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") === "signup" ? "signup" : "login";
  const step = searchParams.get("step") === "2" ? 2 : 1;
  const hideToggle = mode === "signup" && step === 2;
  const resetSuccess = searchParams.get("reset") === "success";

  return (
    <AuthCardLayout
      title={mode === "login" ? "Welcome back" : "Create your account"}
      subtitle={mode === "login" ? "Log in to your dashboard" : undefined}
      mode={mode}
      hideToggle={hideToggle}
    >
      {resetSuccess && mode === "login" && (
        <p style={{
          fontSize: "var(--text-sm)",
          color: "var(--color-success-500, #16a34a)",
          background: "var(--color-success-50, #f0fdf4)",
          padding: "var(--space-3)",
          borderRadius: "var(--radius-md)",
          margin: "0 0 var(--space-4)",
          textAlign: "center",
        }} role="alert">
          Password reset successful. Log in with your new password.
        </p>
      )}
      {mode === "login" ? <LoginForm /> : <SignupForm />}
    </AuthCardLayout>
  );
}

export default function AuthPage() {
  return (
    <Suspense>
      <AuthPageInner />
    </Suspense>
  );
}
