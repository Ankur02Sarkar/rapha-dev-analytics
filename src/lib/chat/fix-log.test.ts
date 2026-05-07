import { describe, expect, it } from "vitest";
import { countFixItems } from "./fix-log";

describe("countFixItems", () => {
  it("counts bullet lines that start with '-'", () => {
    const text = ["- fix A", "- fix B", "- fix C"].join("\n");
    expect(countFixItems(text)).toBe(3);
  });

  it("ignores '-' in non-bullet text", () => {
    const text = "@Pawan\nfixed checkout (/checkout-v2)";
    expect(countFixItems(text)).toBe(0);
  });

  it("counts bullets even with leading whitespace", () => {
    const text = ["  - fix A", "\t- fix B"].join("\n");
    expect(countFixItems(text)).toBe(2);
  });
});

