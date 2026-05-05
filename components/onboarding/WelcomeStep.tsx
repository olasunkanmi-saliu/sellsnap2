"use client";

import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { OnboardingStep } from "@/components/onboarding/OnboardingStep";
import styles from "./OnboardingCTA.module.css";

type WelcomeStepProps = {
  firstName: string;
};

export function WelcomeStep({ firstName }: WelcomeStepProps) {
  const router = useRouter();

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
          className={styles.cta}
        >
          Let&apos;s get started <ArrowRight size={20} aria-hidden="true" />
        </button>
      }
    />
  );
}
