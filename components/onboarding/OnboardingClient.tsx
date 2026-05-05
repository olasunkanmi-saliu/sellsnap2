"use client";

import { WelcomeStep } from "./WelcomeStep";
import { ProfileStep } from "./ProfileStep";
import { ReadyStep } from "./ReadyStep";

type OnboardingClientProps = {
  step: string;
  firstName: string;
  fullName: string;
  businessName: string;
};

export function OnboardingClient({ step, firstName, fullName, businessName }: OnboardingClientProps) {
  switch (step) {
    case "profile":
      return <ProfileStep fullName={fullName} businessName={businessName} />;
    case "ready":
      return <ReadyStep firstName={firstName} />;
    default:
      return <WelcomeStep firstName={firstName} />;
  }
}
