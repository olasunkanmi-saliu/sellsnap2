import { NextResponse } from "next/server";

/**
 * Lightweight in-memory rate limiter for Next.js Route Handlers.
 *
 * SCOPE: this is a per-instance rate limit. It does NOT survive serverless cold
 * starts and does NOT coordinate across multiple instances. It is sufficient for
 * casual abuse mitigation (e.g. forgot-password flooding from a single IP) but
 * will not stop a determined attacker hitting multiple regions.
 *
 * Production upgrade path: replace `buckets` with Upstash Redis (or any shared
 * KV) + sliding-window algorithm. The function signature stays the same so call
 * sites don't need to change.
 */

type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();

// Periodically prune expired buckets so the map doesn't grow unbounded.
// The interval is intentionally non-aggressive (every 5 min) — we just want to
// avoid retaining old entries indefinitely on long-lived processes.
const PRUNE_INTERVAL_MS = 5 * 60_000;
let lastPruneAt = Date.now();

function pruneIfNeeded(now: number) {
  if (now - lastPruneAt < PRUNE_INTERVAL_MS) return;
  lastPruneAt = now;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

function getClientIp(request: Request): string {
  // Vercel + most CDNs expose the original client IP via x-forwarded-for.
  // Fall back to x-real-ip, then to a placeholder so we never key on undefined.
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const real = request.headers.get("x-real-ip");
  if (real) return real;
  return "unknown";
}

type RateLimitOptions = {
  /** Logical bucket name — e.g. "forgot-password", "signup". Keeps buckets distinct per route. */
  key: string;
  /** Max requests allowed per window. */
  max: number;
  /** Window length in milliseconds. */
  windowMs: number;
};

/**
 * Rate-limit policy for each protected route. Centralizing here lets you tune
 * one route without grepping the codebase, and keeps the math reviewable in
 * one place.
 */
export const RATE_LIMITS = {
  signup: { key: "signup", max: 10, windowMs: 60_000 },
  forgotPassword: { key: "forgot-password", max: 5, windowMs: 60_000 },
  resetPassword: { key: "reset-password", max: 10, windowMs: 60_000 },
  checkout: { key: "checkout", max: 10, windowMs: 60_000 },
  orderStatus: { key: "order-status", max: 20, windowMs: 60_000 },
} as const satisfies Record<string, RateLimitOptions>;

/**
 * Check the request against the rate limit. Returns a 429 NextResponse if the
 * caller has exceeded the limit, or `null` if they're allowed through.
 *
 * Usage:
 *   const limited = rateLimit(request, { key: "signup", max: 5, windowMs: 60_000 });
 *   if (limited) return limited;
 */
export function rateLimit(
  request: Request,
  { key, max, windowMs }: RateLimitOptions,
): NextResponse | null {
  const now = Date.now();
  pruneIfNeeded(now);

  const ip = getClientIp(request);
  const bucketKey = `${key}:${ip}`;

  const existing = buckets.get(bucketKey);

  if (!existing || existing.resetAt <= now) {
    buckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return null;
  }

  if (existing.count >= max) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSec),
        },
      },
    );
  }

  existing.count += 1;
  return null;
}
