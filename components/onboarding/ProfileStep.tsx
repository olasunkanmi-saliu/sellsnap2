"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, User } from "lucide-react";

import { OnboardingStep } from "@/components/onboarding/OnboardingStep";
import { OnboardingPreview, InfoBanner } from "@/components/onboarding/Preview";
import { useCompleteOnboarding } from "@/components/onboarding/useCompleteOnboarding";
import { getInitials } from "@/lib/utils/initials";
import styles from "./OnboardingCTA.module.css";

type ProfileStepProps = {
  fullName: string;
  businessName: string;
};

export function ProfileStep({ fullName, businessName }: ProfileStepProps) {
  const router = useRouter();
  const { isCompleting, complete } = useCompleteOnboarding();
  const initial = getInitials(fullName || businessName).charAt(0);

  return (
    <OnboardingStep
      step={2}
      title="Your Profile Looks Great"
      titleIcon={<User size={22} aria-hidden="true" />}
      subtitle={<>Buyers see this on every product page.<br />Update anytime in Settings.</>}
      primaryAction={
        <button
          type="button"
          onClick={() => router.push("/onboarding?step=ready")}
          className={`${styles.cta} ${styles.ctaFullWidth}`}
        >
          Looks Good, Continue <ArrowRight size={20} aria-hidden="true" />
        </button>
      }
      footer={
        <div className={styles.footerRow}>
          <Link href="/onboarding?step=welcome" className={styles.skip}>
            Go back
          </Link>
          <button
            type="button"
            onClick={complete}
            disabled={isCompleting}
            aria-busy={isCompleting}
            className={styles.skip}
          >
            <span aria-live="polite">
              {isCompleting ? "Skipping…" : "Skip"}
            </span>
          </button>
        </div>
      }
    >
      <OnboardingPreview
        avatarInitial={initial}
        rows={[
          { label: "Full name", value: fullName || "—" },
          { label: "Business name", value: businessName || "—" },
        ]}
      />
    </OnboardingStep>
  );
}
