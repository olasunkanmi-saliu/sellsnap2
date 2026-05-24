"use client";

import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { OnboardingStep } from "@/components/onboarding/OnboardingStep";
import { useCompleteOnboarding } from "@/components/onboarding/useCompleteOnboarding";
import styles from "./OnboardingCTA.module.css";

type WelcomeStepProps = {
  firstName: string;
};

export function WelcomeStep({ firstName }: WelcomeStepProps) {
  const router = useRouter();
  const { isCompleting, complete } = useCompleteOnboarding();

  return (
    <OnboardingStep
      step={1}
      title={`Welcome to SellSnap, ${firstName}`}
      titleIcon={<span style={{ fontSize: 24 }}>👋</span>}
      subtitle="Create payment links in seconds. Sell instantly on WhatsApp or Instagram"
      primaryAction={
        <button
          type="button"
          onClick={() => router.push("/onboarding?step=profile")}
          className={`${styles.cta} ${styles.ctaMobileFullWidth}`}
        >
          Let&apos;s Get Started <ArrowRight size={20} aria-hidden="true" />
        </button>
      }
      footer={
        <button
          type="button"
          onClick={complete}
          disabled={isCompleting}
          aria-busy={isCompleting}
          className={styles.skip}
        >
          <span aria-live="polite">
            {isCompleting ? "Skipping…" : "Skip Onboarding"}
          </span>
        </button>
      }
    />
  );
}
