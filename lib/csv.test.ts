import { describe, expect, it } from "vitest";
import type { Startup } from "@/lib/types/startup";
import { STARTUP_CSV_COLUMNS, startupsToCsv } from "./csv";

const row = (over: Partial<Startup> = {}): Startup => ({
  id: "test-record", companyName: "Test Co", description: "Plain text", website: "https://example.com",
  sector: "SaaS", headquarters: "Test City", startupStage: "Unknown", founderName: "Test Founder",
  founderRole: "Founder", founderLinkedIn: null, founderEmail: null, emailVerificationStatus: "unknown",
  skills: ["React", "Node.js"], sourceUrls: ["https://example.com/a"], sourceNotes: "Note", lastVerifiedAt: null, ...over,
});

describe("startupsToCsv", () => {
  it("writes a BOM, a header row and one line per record", () => {
    const lines = startupsToCsv([row(), row({ id: "two" })]).trimEnd().split("\r\n");
    expect(startupsToCsv([]).startsWith("\uFEFF")).toBe(true);
    expect(lines[0]).toBe("\uFEFF" + STARTUP_CSV_COLUMNS.join(","));
    expect(lines).toHaveLength(3);
  });

  it("leaves null values empty instead of writing the word null", () => {
    expect(startupsToCsv([row()])).not.toContain("null");
  });

  it("joins arrays with ' | ' so commas inside values are safe", () => {
    expect(startupsToCsv([row({ skills: ["React", "Node.js"] })])).toContain("React | Node.js");
  });

  it("quotes cells containing commas, quotes or line breaks", () => {
    const csv = startupsToCsv([row({ description: 'Says "hi", then\nleaves' })]);
    expect(csv).toContain('"Says ""hi"", then\nleaves"');
  });
});
