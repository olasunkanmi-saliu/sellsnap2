"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { OnboardingStep } from "@/components/onboarding/OnboardingStep";
import styles from "./OnboardingCTA.module.css";

type ReadyStepProps = {
  firstName: string;
};

export function ReadyStep({ firstName }: ReadyStepProps) {
  const router = useRouter();
  const [hovered, setHovered] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);

  async function handleGoToDashboard() {
    setIsCompleting(true);
    try {
      await fetch("/api/onboarding/complete", { method: "POST" });
    } catch {
      // Redirect even if API call fails
    }
    router.replace("/dashboard");
  }

  return (
    <OnboardingStep
      step={3}
      title={firstName ? `You're ready, ${firstName}` : "You're ready"}
      titleIcon={<span style={{ fontSize: 24 }}>🎉</span>}
      subtitle="Add your first product to generate a payment link you can share anywhere."
      backHref="/onboarding?step=profile"
      primaryAction={
        <button
          type="button"
          onClick={handleGoToDashboard}
          disabled={isCompleting}
          className={styles.cta}
        >
          {isCompleting ? "Completing…" : "Finish"}
        </button>
      }
      footer={
        <button
          type="button"
          onClick={() => router.push("/dashboard/products/new")}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          style={{
            background: "none",
            border: "none",
            color: "var(--color-ink-500)",
            cursor: "pointer",
            fontSize: "var(--text-sm)",
            fontWeight: "var(--weight-medium)",
            padding: 0,
            textDecoration: hovered ? "underline" : "none",
          }}
        >
          Skip, add new product
        </button>
      }
    />
  );
}
