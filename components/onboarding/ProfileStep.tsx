"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, User } from "lucide-react";

import { OnboardingStep } from "@/components/onboarding/OnboardingStep";
import { OnboardingPreview, InfoBanner } from "@/components/onboarding/Preview";
import { getInitials } from "@/lib/utils/initials";
import styles from "./OnboardingCTA.module.css";

type ProfileStepProps = {
  fullName: string;
  businessName: string;
};

export function ProfileStep({ fullName, businessName }: ProfileStepProps) {
  const router = useRouter();
  const [isSkipping, setIsSkipping] = useState(false);
  const initial = getInitials(fullName || businessName).charAt(0);

  async function handleSkip() {
    setIsSkipping(true);
    try {
      await fetch("/api/onboarding/complete", { method: "POST" });
    } catch {
      // Redirect even if API call fails
    }
    router.replace("/dashboard");
  }

  return (
    <OnboardingStep
      step={2}
      title="Your profile looks great"
      titleIcon={<User size={22} aria-hidden="true" />}
      subtitle="Here's how buyers will see your seller details on every product page. You can update these anytime from Settings."
      backHref="/onboarding?step=welcome"
      primaryAction={
        <button
          type="button"
          onClick={() => router.push("/onboarding?step=ready")}
          className={styles.cta}
        >
          Looks good, continue <ArrowRight size={20} aria-hidden="true" />
        </button>
      }
      footer={
        <button
          type="button"
          onClick={handleSkip}
          disabled={isSkipping}
          style={{
            background: "none",
            border: "none",
            color: "var(--color-ink-500)",
            cursor: "pointer",
            fontSize: "var(--text-sm)",
            fontWeight: "var(--weight-medium)",
            padding: 0,
          }}
        >
          {isSkipping ? "Skipping…" : "Skip onboarding"}
        </button>
      }
    >
      <OnboardingPreview
        avatarInitial={initial}
        rows={[
          { label: "Full name", value: fullName || "—" },
          { label: "Business name", value: businessName || "—" },
        ]}
      />
      <InfoBanner>
        Your payment link will show your business name to buyers.
      </InfoBanner>
    </OnboardingStep>
  );
}
