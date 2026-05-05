import { timingSafeEqual } from "node:crypto";

/**
 * Constant-time string comparison for webhook signature verification.
 * v3 webhooks use a static-string compare on the `verif-hash` header.
 * Per flutterwave skill §7.1.
 */
export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");

  if (ab.length !== bb.length) {
    // Timing-safe even on length mismatch — compare against self to avoid leaking info
    timingSafeEqual(ab, Buffer.alloc(ab.length));
    return false;
  }

  return timingSafeEqual(ab, bb);
}
