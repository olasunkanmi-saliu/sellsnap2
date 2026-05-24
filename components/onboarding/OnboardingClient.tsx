"use client";

import { WelcomeStep } from "./WelcomeStep";
import { ProfileStep } from "./ProfileStep";
import { ReadyStep } from "./ReadyStep";
import styles from "./OnboardingStep.module.css";

type OnboardingClientProps = {
  step: string;
  firstName: string;
  fullName: string;
  businessName: string;
};

export function OnboardingClient({ step, firstName, fullName, businessName }: OnboardingClientProps) {
  const content = (() => {
    switch (step) {
      case "profile":
        return <ProfileStep fullName={fullName} businessName={businessName} />;
      case "ready":
        return <ReadyStep firstName={firstName} />;
      default:
        return <WelcomeStep firstName={firstName} />;
    }
  })();

  return (
    <div key={step} className={styles.stepTransition}>
      {content}
    </div>
  );
}
