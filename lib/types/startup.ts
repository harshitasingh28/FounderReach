/**
 * Data shapes for the startup dataset (data/startups.json).
 * One record = one startup + the founder we suggest contacting. The JSON file is "flat"
 * (no nesting) so it is easy to edit by hand and to export as a CSV row.
 */

/** How far we have checked an email address. Only "verified" means a real check passed. */
export const EMAIL_VERIFICATION_STATUSES = [
  "unknown", // nothing checked (always the case when founderEmail is null)
  "syntax_valid", // looks like an email; says nothing about whether it works
  "mx_valid", // the domain can receive email; still does not prove this mailbox exists
  "verified", // checked with a reputable verification service (needs lastVerifiedAt)
  "invalid", // a check failed
] as const;
export type EmailVerificationStatus = (typeof EMAIL_VERIFICATION_STATUSES)[number];

/** Suggested values. Not enforced (the validator only warns), so real data is never blocked. */
export const SUGGESTED_SECTORS = [
  "AI", "SaaS", "FinTech", "Developer Tools", "Enterprise Software", "HealthTech", "EdTech", "E-commerce",
] as const;
export const SUGGESTED_STAGES = [
  "Pre-seed", "Seed", "Series A", "Series B", "Series C+", "Growth", "Public", "Unknown",
] as const;

/** Facts about the company. */
export interface Company {
  id: string; // lowercase slug, unique, e.g. "example-company"
  companyName: string;
  description: string;
  website: string; // official site, https://...
  sector: string;
  headquarters: string;
  startupStage: string; // use "Unknown" if not verified
  skills: string[]; // technologies / domains the company works with (used by the matcher)
  sourceUrls: string[]; // where each fact was checked (at least one)
  sourceNotes: string; // plain-English note on what each source confirmed
  lastVerifiedAt: string | null; // YYYY-MM-DD, only set when a human actually checked
}

/** Facts about the founder we suggest contacting. */
export interface Founder {
  founderName: string;
  founderRole: string;
  founderLinkedIn: string | null; // a public profile URL, never scraped
  founderEmail: string | null; // null unless a real, publicly sourced address is confirmed
  emailVerificationStatus: EmailVerificationStatus;
}

/** One row of data/startups.json. */
export type Startup = Company & Founder;
