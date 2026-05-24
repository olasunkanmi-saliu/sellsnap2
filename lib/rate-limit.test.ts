import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { rateLimit } from "./rate-limit";

function makeRequest(ip = "1.2.3.4"): Request {
  return new Request("http://localhost/", {
    headers: { "x-forwarded-for": ip },
  });
}

describe("rateLimit", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows the first request from a fresh IP", () => {
    const result = rateLimit(makeRequest(), {
      key: "test-allow-first",
      max: 3,
      windowMs: 60_000,
    });
    expect(result).toBeNull();
  });

  it("allows requests up to the configured max", () => {
    const opts = { key: "test-up-to-max", max: 3, windowMs: 60_000 };
    expect(rateLimit(makeRequest(), opts)).toBeNull();
    expect(rateLimit(makeRequest(), opts)).toBeNull();
    expect(rateLimit(makeRequest(), opts)).toBeNull();
  });

  it("returns a 429 with Retry-After once the limit is exceeded", () => {
    const opts = { key: "test-over-limit", max: 2, windowMs: 60_000 };
    rateLimit(makeRequest(), opts);
    rateLimit(makeRequest(), opts);
    const blocked = rateLimit(makeRequest(), opts);

    expect(blocked).not.toBeNull();
    expect(blocked!.status).toBe(429);
    const retryAfter = blocked!.headers.get("Retry-After");
    expect(retryAfter).not.toBeNull();
    expect(Number(retryAfter)).toBeGreaterThan(0);
  });

  it("includes a JSON error body when limited", async () => {
    const opts = { key: "test-error-body", max: 1, windowMs: 60_000 };
    rateLimit(makeRequest(), opts);
    const blocked = rateLimit(makeRequest(), opts);
    const body = await blocked!.json();
    expect(body).toEqual({
      error: "Too many requests. Please try again shortly.",
    });
  });

  it("isolates buckets by IP", () => {
    const opts = { key: "test-isolation-by-ip", max: 1, windowMs: 60_000 };
    expect(rateLimit(makeRequest("1.1.1.1"), opts)).toBeNull();
    // Same key, different IP — should still be allowed
    expect(rateLimit(makeRequest("2.2.2.2"), opts)).toBeNull();
    // Same IP again — now exceeds
    expect(rateLimit(makeRequest("1.1.1.1"), opts)).not.toBeNull();
  });

  it("isolates buckets by key", () => {
    const ip = "9.9.9.9";
    expect(
      rateLimit(makeRequest(ip), { key: "test-iso-keyA", max: 1, windowMs: 60_000 }),
    ).toBeNull();
    // Same IP, different key — independent bucket
    expect(
      rateLimit(makeRequest(ip), { key: "test-iso-keyB", max: 1, windowMs: 60_000 }),
    ).toBeNull();
  });

  it("resets the bucket once the window expires", () => {
    const opts = { key: "test-window-reset", max: 1, windowMs: 60_000 };
    expect(rateLimit(makeRequest(), opts)).toBeNull();
    expect(rateLimit(makeRequest(), opts)).not.toBeNull();

    // Advance past the window
    vi.advanceTimersByTime(61_000);
    expect(rateLimit(makeRequest(), opts)).toBeNull();
  });

  it("falls back to x-real-ip when x-forwarded-for is missing", () => {
    const reqA = new Request("http://localhost/", {
      headers: { "x-real-ip": "5.5.5.5" },
    });
    const reqB = new Request("http://localhost/", {
      headers: { "x-real-ip": "5.5.5.5" },
    });
    const opts = { key: "test-real-ip", max: 1, windowMs: 60_000 };
    expect(rateLimit(reqA, opts)).toBeNull();
    expect(rateLimit(reqB, opts)).not.toBeNull();
  });

  it("uses the leftmost address from a comma-separated x-forwarded-for", () => {
    const reqA = new Request("http://localhost/", {
      headers: { "x-forwarded-for": "10.0.0.1, 8.8.8.8" },
    });
    const reqB = new Request("http://localhost/", {
      headers: { "x-forwarded-for": "10.0.0.1, 4.4.4.4" },
    });
    const opts = { key: "test-xff-leftmost", max: 1, windowMs: 60_000 };
    expect(rateLimit(reqA, opts)).toBeNull();
    // Same leftmost IP — should be limited even though the chain differs
    expect(rateLimit(reqB, opts)).not.toBeNull();
  });
});
