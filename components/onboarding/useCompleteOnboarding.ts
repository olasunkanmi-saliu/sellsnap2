"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function useCompleteOnboarding() {
  const router = useRouter();
  const [isCompleting, setIsCompleting] = useState(false);

  useEffect(() => {
    router.prefetch("/dashboard");
  }, [router]);

  async function complete() {
    if (isCompleting) return;
    setIsCompleting(true);
    try {
      await fetch("/api/onboarding/complete", { method: "POST" });
    } catch {
      // Redirect even if API call fails
    }
    router.replace("/dashboard");
  }

  return { isCompleting, complete };
}
