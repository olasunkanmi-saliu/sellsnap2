import { describe, expect, it } from "vitest";

import { formatCurrency, koboToMajor } from "./format-currency";

describe("formatCurrency", () => {
  it("formats a typical kobo amount as NGN with the naira symbol and 2 decimals", () => {
    // Intl output may use the regular ASCII naira sign or the NBSP-grouped variant
    // depending on Node ICU build — assert structure rather than exact bytes.
    const out = formatCurrency(125000);
    expect(out).toMatch(/₦\s?1[,. ]?250\.00/);
  });

  it("formats 10,000 kobo as ₦100.00", () => {
    expect(formatCurrency(10000)).toMatch(/₦\s?100\.00/);
  });

  it("formats zero as ₦0.00", () => {
    expect(formatCurrency(0)).toMatch(/₦\s?0\.00/);
  });

  it("preserves fractional kobo (e.g. ₦1,250.50)", () => {
    expect(formatCurrency(125050)).toMatch(/₦\s?1[,. ]?250\.50/);
  });

  it("always shows exactly 2 decimal places, never more", () => {
    expect(formatCurrency(12345)).toMatch(/\.\d{2}\b/);
    expect(formatCurrency(12345)).not.toMatch(/\.\d{3,}/);
  });
});

describe("koboToMajor", () => {
  it("converts kobo to major naira", () => {
    expect(koboToMajor(10000)).toBe(100);
    expect(koboToMajor(125000)).toBe(1250);
  });

  it("rounds non-integer kobo before dividing", () => {
    expect(koboToMajor(10000.4)).toBe(100);
  });

  it("returns 0 for 0 kobo", () => {
    expect(koboToMajor(0)).toBe(0);
  });
});
