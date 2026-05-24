import { describe, expect, it } from "vitest";

import { getInitials } from "./initials";

describe("getInitials", () => {
  it("returns first + last initial for two-word names", () => {
    expect(getInitials("Ada Lovelace")).toBe("AL");
  });

  it("returns first + last initial for multi-word names", () => {
    expect(getInitials("Mary Anne Jones")).toBe("MJ");
  });

  it("returns first two letters for single-word names", () => {
    expect(getInitials("Lateefat")).toBe("LA");
  });

  it("uppercases lowercase input", () => {
    expect(getInitials("ada lovelace")).toBe("AL");
  });

  it("collapses repeated whitespace", () => {
    expect(getInitials("  Ada    Lovelace  ")).toBe("AL");
  });

  it('returns "?" for empty input', () => {
    expect(getInitials("")).toBe("?");
  });

  it('returns "?" for whitespace-only input', () => {
    expect(getInitials("   ")).toBe("?");
  });

  it("handles a single-letter single-word name", () => {
    expect(getInitials("X")).toBe("X");
  });
});
