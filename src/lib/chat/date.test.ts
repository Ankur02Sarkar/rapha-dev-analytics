import { describe, expect, it } from "vitest";
import { isDateKeyInRange } from "./date";

describe("isDateKeyInRange", () => {
  it("includes within range", () => {
    expect(isDateKeyInRange("2026-02-03", "2026-02-01", "2026-02-05")).toBe(true);
  });

  it("excludes below start", () => {
    expect(isDateKeyInRange("2026-02-01", "2026-02-02", "2026-02-05")).toBe(false);
  });

  it("excludes above end", () => {
    expect(isDateKeyInRange("2026-02-06", "2026-02-02", "2026-02-05")).toBe(false);
  });
});

