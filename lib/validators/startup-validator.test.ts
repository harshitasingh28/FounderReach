import { describe, expect, it } from "vitest";
import rawStartups from "@/data/startups.json";
import { isPlaceholderRecord, isValidEmailSyntax, validateDataset, validateStartup } from "./startup-validator";

/** A well-formed record used ONLY in tests. "example.com" is a reserved fake domain, not a real company. */
const fixture = () => ({
  id: "test-record",
  companyName: "Test Record Co",
  description: "A fixture used only by unit tests.",
  website: "https://example.com",
  sector: "SaaS",
  headquarters: "Test City",
  startupStage: "Unknown",
  founderName: "Test Founder",
  founderRole: "Founder",
  founderLinkedIn: null,
  founderEmail: null,
  emailVerificationStatus: "unknown",
  skills: ["TypeScript"],
  sourceUrls: ["https://example.com/about"],
  sourceNotes: "Test fixture.",
  lastVerifiedAt: null,
});

describe("validateStartup", () => {
  it("accepts a complete record and does not flag it as a placeholder", () => {
    const r = validateStartup(fixture());
    expect(r.valid).toBe(true);
    expect(r.isPlaceholder).toBe(false);
    expect(r.errors).toEqual([]);
  });

  it("rejects non-objects", () => {
    expect(validateStartup(null).valid).toBe(false);
    expect(validateStartup("text").valid).toBe(false);
  });

  it("rejects a missing or empty required field", () => {
    expect(validateStartup({ ...fixture(), companyName: "" }).valid).toBe(false);
    const { description: _omit, ...withoutDescription } = fixture();
    void _omit;
    expect(validateStartup(withoutDescription).errors.join()).toContain('"description"');
  });

  it("rejects missing, empty or non-array sourceUrls", () => {
    expect(validateStartup({ ...fixture(), sourceUrls: [] }).valid).toBe(false);
    expect(validateStartup({ ...fixture(), sourceUrls: "https://example.com" }).valid).toBe(false);
    const { sourceUrls: _omit, ...without } = fixture();
    void _omit;
    expect(validateStartup(without).valid).toBe(false);
  });

  it("rejects a sourceUrl that is not a URL (unless it is a placeholder)", () => {
    expect(validateStartup({ ...fixture(), sourceUrls: ["not a url"] }).valid).toBe(false);
  });

  it("rejects an invalid website on a real record", () => {
    expect(validateStartup({ ...fixture(), website: "example.com" }).valid).toBe(false);
  });

  it("accepts a null email and a well-formed email, rejects a malformed one", () => {
    expect(validateStartup(fixture()).valid).toBe(true);
    expect(validateStartup({ ...fixture(), founderEmail: "someone@example.com" }).valid).toBe(true);
    expect(validateStartup({ ...fixture(), founderEmail: "not-an-email" }).valid).toBe(false);
    expect(validateStartup({ ...fixture(), founderEmail: "a@b" }).valid).toBe(false);
  });

  it("warns when an email is present but unverified", () => {
    const r = validateStartup({ ...fixture(), founderEmail: "someone@example.com" });
    expect(r.warnings.join()).toContain("unverified");
  });

  it("rejects a verification status that claims more than the data supports", () => {
    expect(validateStartup({ ...fixture(), emailVerificationStatus: "verified" }).valid).toBe(false); // no email
    expect(
      validateStartup({ ...fixture(), founderEmail: "a@example.com", emailVerificationStatus: "verified" }).valid,
    ).toBe(false); // no lastVerifiedAt
    expect(
      validateStartup({
        ...fixture(), founderEmail: "a@example.com", emailVerificationStatus: "verified", lastVerifiedAt: "2026-01-02",
      }, { now: new Date("2026-06-01") }).valid,
    ).toBe(true);
    expect(validateStartup({ ...fixture(), emailVerificationStatus: "bogus" }).valid).toBe(false);
  });

  it("validates lastVerifiedAt as a real, non-future date", () => {
    const now = new Date("2026-06-01");
    expect(validateStartup({ ...fixture(), lastVerifiedAt: "2026-05-01" }, { now }).valid).toBe(true);
    expect(validateStartup({ ...fixture(), lastVerifiedAt: "2026-02-31" }, { now }).valid).toBe(false);
    expect(validateStartup({ ...fixture(), lastVerifiedAt: "01/05/2026" }, { now }).valid).toBe(false);
    expect(validateStartup({ ...fixture(), lastVerifiedAt: "2027-01-01" }, { now }).valid).toBe(false);
  });

  it("rejects a bad id slug and warns about unknown fields", () => {
    expect(validateStartup({ ...fixture(), id: "Has Spaces" }).valid).toBe(false);
    expect(validateStartup({ ...fixture(), founderEmial: null }).warnings.join()).toContain("founderEmial");
  });

  it("identifies placeholder records and rejects them in strict mode", () => {
    const placeholder = { ...fixture(), id: "placeholder-9", companyName: "PLACEHOLDER Co", website: "PLACEHOLDER", sourceUrls: ["PLACEHOLDER"] };
    expect(isPlaceholderRecord(placeholder)).toBe(true);
    expect(validateStartup(placeholder).valid).toBe(true);
    expect(validateStartup(placeholder).isPlaceholder).toBe(true);
    expect(validateStartup(placeholder, { allowPlaceholders: false }).valid).toBe(false);
  });

  it("never lets a placeholder claim it was verified", () => {
    const r = validateStartup({ ...fixture(), companyName: "PLACEHOLDER Co", lastVerifiedAt: "2026-01-01" }, { now: new Date("2026-06-01") });
    expect(r.valid).toBe(false);
  });
});

describe("isValidEmailSyntax", () => {
  it("checks syntax only", () => {
    expect(isValidEmailSyntax("a@b.co")).toBe(true);
    expect(isValidEmailSyntax("a b@c.com")).toBe(false);
  });
});

describe("validateDataset", () => {
  it("accepts the shipped dataset and it meets the data-quality rules", () => {
    const report = validateDataset(rawStartups, { allowPlaceholders: false }); // strict: no placeholders allowed
    expect(report.rejected).toEqual([]);
    expect(report.placeholderCount).toBe(0);
    expect(report.accepted.length).toBeGreaterThan(0);
    for (const s of report.accepted) {
      expect(s.sourceUrls.length, `${s.id} needs sources`).toBeGreaterThan(0);
      expect(s.founderEmail, `${s.id} must not carry an invented email`).toBeNull();
      expect(s.emailVerificationStatus).toBe("unknown");
      expect(s.lastVerifiedAt, `${s.id} needs a verification date`).not.toBeNull();
    }
  });

  it("rejects duplicate ids and reports which record failed", () => {
    const report = validateDataset([fixture(), fixture(), { ...fixture(), id: "ok-2", sourceUrls: [] }]);
    expect(report.accepted).toHaveLength(1);
    expect(report.rejected.map((r) => r.index)).toEqual([1, 2]);
    expect(report.rejected[0].errors.join()).toContain("Duplicate id");
  });

  it("rejects a dataset that is not an array", () => {
    expect(validateDataset({}).rejected).toHaveLength(1);
  });
});
