import { emptyProfile } from "@/lib/profile/profile";
import type { CandidateProfile } from "@/lib/types/profile";
import type { Startup } from "@/lib/types/startup";

/**
 * TEST DATA ONLY. These builders make clearly fake records (example.com) for unit tests.
 * They are never loaded by the app and are not part of data/startups.json.
 */
export const fakeStartup = (over: Partial<Startup> = {}): Startup => ({
  id: "test-startup", companyName: "Test Startup",
  description: "A payments platform for merchants that processes online transactions.",
  website: "https://example.com", sector: "FinTech", headquarters: "Bengaluru, Karnataka", startupStage: "Seed",
  founderName: "Test Founder", founderRole: "Founder", founderLinkedIn: null, founderEmail: null,
  emailVerificationStatus: "unknown", skills: ["React", "Node.js", "MongoDB", "TypeScript"],
  sourceUrls: ["https://example.com/about"], sourceNotes: "Test fixture.", lastVerifiedAt: null, ...over,
});

/** A candidate who matches fakeStartup() on every factor. */
export const fakeProfile = (over: Partial<CandidateProfile> = {}): CandidateProfile => ({
  ...emptyProfile(), fullName: "Test Candidate", email: "test@example.com",
  skills: ["React", "Node.js", "MongoDB", "TypeScript"],
  projects: [{ id: "p1", title: "Payments dashboard", description: "Built a payments dashboard with React, Node.js, MongoDB and TypeScript to track merchant transactions." }],
  careerInterests: ["FinTech"], preferredLocation: "Bengaluru", preferredStages: ["Seed"], ...over,
});

/** TEST DATA ONLY: three records shaped like the original Phase 2 placeholders, used to prove they are never recommended. */
export const placeholderStartups = (): Startup[] =>
  [1, 2, 3].map((n) => ({
    id: `placeholder-${n}`, companyName: `PLACEHOLDER Company ${n}`, description: "PLACEHOLDER: replace with a verified description.",
    website: "PLACEHOLDER", sector: "PLACEHOLDER", headquarters: "PLACEHOLDER", startupStage: "PLACEHOLDER",
    founderName: `PLACEHOLDER Founder ${n}`, founderRole: "PLACEHOLDER", founderLinkedIn: null, founderEmail: null,
    emailVerificationStatus: "unknown" as const, skills: ["PLACEHOLDER"], sourceUrls: ["PLACEHOLDER"],
    sourceNotes: "PLACEHOLDER", lastVerifiedAt: null,
  }));
