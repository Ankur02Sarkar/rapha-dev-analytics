import { describe, expect, it } from "vitest";
import { parseWhatsAppExport } from "./parser";

describe("parseWhatsAppExport", () => {
  it("parses multi-line messages until next date header", () => {
    const input = [
      `03/02/2026, 6:34\u202fpm - Aswanth RCure: @\u2068Pawan Raphacure\u2069 `,
      "Started working on new checkout page design.",
      `03/02/2026, 6:58\u202fpm - Ankur Sarkar: @\u2068Pawan Raphacure\u2069 fixed checkout page issues`,
    ].join("\n");

    const out = parseWhatsAppExport(input);

    expect(out.messages.length).toBe(2);
    expect(out.messages[0]?.sender).toBe("Aswanth RCure");
    expect(out.messages[0]?.hasPawanTag).toBe(true);
    expect(out.messages[0]?.text).toBe("@\u2068Pawan Raphacure\u2069 \nStarted working on new checkout page design.");
    expect(out.messages[0]?.isFixLog).toBe(false);
    expect(out.messages[0]?.fixCount).toBe(0);
    expect(out.indexes.sendersWhoTagged).toContain("Aswanth RCure");
    expect(out.indexes.sendersWhoTagged).toContain("Ankur Sarkar");
    expect(out.stats.totalTagged).toBe(2);
  });

  it("ignores system lines without sender", () => {
    const input = ["23/01/2026, 3:41 pm - You were added"].join("\n");
    const out = parseWhatsAppExport(input);
    expect(out.messages.length).toBe(0);
  });

  it("excludes media omitted", () => {
    const input = ["21/01/2026, 11:44 pm - Pawan Raphacure: <Media omitted>"].join("\n");
    const out = parseWhatsAppExport(input);
    expect(out.messages.length).toBe(0);
  });
});
