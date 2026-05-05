"use client";

import Link from "next/link";

type SignupCtaProps = {
  className?: string;
  children: React.ReactNode;
};

export function SignupCta({ className, children }: SignupCtaProps): React.ReactElement {
  return (
    <Link
      href="/auth?mode=signup"
      className={className}
      onClick={() => {
        sessionStorage.setItem("signup-autofocus-name", "1");
      }}
    >
      {children}
    </Link>
  );
}
