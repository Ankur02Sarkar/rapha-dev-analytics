import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseWhatsAppExport } from "./parser";

describe("chat-export-sample.txt", () => {
  it("extracts taggers and preserves multi-line messages", () => {
    const text = readFileSync("chat-export-sample.txt", "utf8");
    const out = parseWhatsAppExport(text);

    expect(out.indexes.sendersWhoTagged).toContain("Aswanth RCure");
    expect(out.indexes.sendersWhoTagged).toContain("Ankur Sarkar");
    expect(out.stats.totalFixItemsTagged).toBeGreaterThan(0);

    const aswanth = out.indexes.messagesBySenderTagged["Aswanth RCure"] ?? [];
    expect(aswanth.some((m) => m.text.includes("- Checkout page new design implementation in progress"))).toBe(true);
  });
});
