import Link from "next/link";

import { Button } from "@/components/ui/Button";

export default function NotFound() {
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
      <h1 style={{ fontSize: "4rem", fontWeight: 700, color: "var(--color-ink-100)" }}>
        404
      </h1>
      <p style={{ fontSize: "1.25rem", fontWeight: 600 }}>Page not found</p>
      <p style={{ color: "var(--color-ink-500)" }}>
        The page you&apos;re looking for doesn&apos;t exist.
      </p>
      <Link href="/">
        <Button variant="primary">Back to home</Button>
      </Link>
    </div>
  );
}
