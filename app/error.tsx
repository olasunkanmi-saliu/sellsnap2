"use client";

import Link from "next/link";

import { Button } from "@/components/ui/Button";

export default function GlobalError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100dvh",
        padding: "2rem",
        textAlign: "center",
        gap: "1rem",
        fontFamily: "var(--font-sans)",
      }}
    >
      <h1 style={{ fontSize: "1.5rem", fontWeight: 700 }}>
        Something went wrong
      </h1>
      <p style={{ color: "var(--color-ink-500)" }}>
        We encountered an unexpected error. Please try again.
      </p>
      <div style={{ display: "flex", gap: "0.75rem" }}>
        <Button onClick={reset} variant="primary">
          Try again
        </Button>
        <Link href="/">
          <Button variant="secondary">Go home</Button>
        </Link>
      </div>
    </div>
  );
}
