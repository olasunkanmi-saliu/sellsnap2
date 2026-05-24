import { redirect } from "next/navigation";

import { requireSession } from "@/lib/auth";
import { OnboardingClient } from "@/components/onboarding/OnboardingClient";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Get started — SellSnap",
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<{ step?: string }>;
};

export default async function OnboardingPage({ searchParams }: Props) {
  const session = await requireSession();
  if (!session?.user) redirect("/auth");

  const { step } = await searchParams;

  if (!step) {
    redirect("/onboarding?step=welcome");
  }

  const fullName = session.user.name ?? "";
  const firstName = fullName.split(/\s+/)[0] ?? "there";
  const businessName =
    (session.user as { businessName?: string }).businessName ?? "";

  return (
    <OnboardingClient
      step={step}
      firstName={firstName}
      fullName={fullName}
      businessName={businessName}
    />
  );
}
