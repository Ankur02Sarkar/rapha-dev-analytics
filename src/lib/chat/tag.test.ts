import { describe, expect, it } from "vitest";
import { hasPawanTag } from "./tag";

describe("hasPawanTag", () => {
  it("matches canonical unicode isolate form", () => {
    expect(hasPawanTag("@⁨Pawan Raphacure⁩ hi")).toBe(true);
  });

  it("matches normalized form after stripping isolates", () => {
    expect(hasPawanTag("@\u2068Pawan Raphacure\u2069 hi")).toBe(true);
  });

  it("does not match when absent", () => {
    expect(hasPawanTag("hello")).toBe(false);
  });
});

