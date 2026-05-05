"use client";

import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { OnboardingStep } from "@/components/onboarding/OnboardingStep";
import styles from "./OnboardingCTA.module.css";

const FLOW = [
  {
    icon: "📸",
    title: "Upload",
    description: "Add your product with a name, price, and a single photo.",
  },
  {
    icon: "🔗",
    title: "Share",
    description: "We generate a payment link. Send it on WhatsApp, IG, or anywhere.",
  },
  {
    icon: "💰",
    title: "Get paid",
    description: "Customers pay instantly. The order shows up in your dashboard.",
  },
];

export function HowItWorksStep() {
  const router = useRouter();

  return (
    <OnboardingStep
      step={2}
      title="Here's how it works."
      subtitle="Three steps from product to payment."
      backHref="/onboarding?step=welcome"
      primaryAction={
        <button
          type="button"
          onClick={() => router.push("/onboarding?step=ready")}
          className={styles.cta}
        >
          Continue <ArrowRight size={20} aria-hidden="true" />
        </button>
      }
    >
      <ul
        style={{
          listStyle: "none",
          display: "flex",
          flexDirection: "column",
          gap: "var(--space-4)",
          padding: 0,
          margin: 0,
        }}
      >
        {FLOW.map((item) => (
          <li
            key={item.title}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--space-3)",
            }}
          >
            <span style={{ fontSize: 24, flexShrink: 0 }} aria-hidden="true">
              {item.icon}
            </span>
            <div>
              <p style={{ fontWeight: 600, margin: 0 }}>{item.title}</p>
              <p
                style={{
                  color: "var(--color-ink-500)",
                  fontSize: "var(--text-sm)",
                  margin: 0,
                }}
              >
                {item.description}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </OnboardingStep>
  );
}
