import { describe, expect, it } from "vitest";

import { sanitizePriceInput } from "./sanitize-price";

describe("sanitizePriceInput", () => {
  it("passes a clean integer through unchanged", () => {
    expect(sanitizePriceInput("20000")).toBe("20000");
  });

  it("preserves a single decimal point with kobo", () => {
    expect(sanitizePriceInput("20000.50")).toBe("20000.50");
  });

  it("strips currency symbols and commas", () => {
    expect(sanitizePriceInput("₦20,000.50")).toBe("20000.50");
  });

  it("collapses multiple decimal points to one", () => {
    expect(sanitizePriceInput("1.2.3")).toBe("1.23");
  });

  it("limits the fractional part to 2 digits", () => {
    expect(sanitizePriceInput("12.345")).toBe("12.34");
  });

  it("strips alphabetic and other characters", () => {
    expect(sanitizePriceInput("abc100xyz.5")).toBe("100.5");
  });

  it("returns an empty string for empty input", () => {
    expect(sanitizePriceInput("")).toBe("");
  });

  it("returns just the dot when the user types a leading decimal", () => {
    // Allow this transitional state — the form should reject it on submit
    // via a non-finite check, but the input field shouldn't fight the user.
    expect(sanitizePriceInput(".50")).toBe(".50");
  });
});
