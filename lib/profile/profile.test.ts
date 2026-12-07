import { describe, expect, it } from "vitest";
import type { CandidateProfile } from "@/lib/types/profile";
import {
  addTag, dedupeList, emptyProfile, normalizeProfile, parseStoredProfile, profileCompletion, validateProfile,
} from "./profile";

const valid = (): CandidateProfile => ({
  ...emptyProfile(),
  fullName: "Test Candidate",
  email: "test.candidate@example.com",
  skills: ["TypeScript", "React"],
});

describe("validateProfile", () => {
  it("accepts a valid profile with only the required fields", () => {
    expect(validateProfile(valid())).toEqual({ valid: true, errors: {} });
  });

  it("rejects a completely empty profile and names each missing required field", () => {
    const { valid: ok, errors } = validateProfile(emptyProfile());
    expect(ok).toBe(false);
    expect(Object.keys(errors).sort()).toEqual(["email", "fullName", "skills"]);
  });

  it("rejects each missing required field on its own", () => {
    expect(validateProfile({ ...valid(), fullName: "  " }).errors.fullName).toBeDefined();
    expect(validateProfile({ ...valid(), email: "" }).errors.email).toBeDefined();
    expect(validateProfile({ ...valid(), skills: [] }).errors.skills).toBeDefined();
  });

  it("rejects a badly formed email and phone, accepts an empty phone", () => {
    expect(validateProfile({ ...valid(), email: "not-an-email" }).errors.email).toBeDefined();
    expect(validateProfile({ ...valid(), phone: "abc" }).errors.phone).toBeDefined();
    expect(validateProfile({ ...valid(), phone: "123" }).errors.phone).toBeDefined();
    expect(validateProfile({ ...valid(), phone: "+91 98765 43210" }).valid).toBe(true);
  });

  it("treats duplicate skills as one and still validates", () => {
    const p = { ...valid(), skills: ["React", "react", " REACT "] };
    expect(validateProfile(p).valid).toBe(true);
    expect(normalizeProfile(p).skills).toEqual(["React"]);
  });

  it("requires a title for every project and experience entry", () => {
    const entry = { id: "1", title: "", description: "Built something" };
    expect(validateProfile({ ...valid(), projects: [entry] }).errors.projects).toBeDefined();
    expect(validateProfile({ ...valid(), experience: [entry] }).errors.experience).toBeDefined();
    expect(validateProfile({ ...valid(), projects: [{ ...entry, title: "Chat app" }] }).valid).toBe(true);
  });

  it("ignores completely empty entries instead of failing", () => {
    expect(validateProfile({ ...valid(), projects: [{ id: "1", title: " ", description: "" }] }).valid).toBe(true);
  });

  it("rejects over-long values", () => {
    expect(validateProfile({ ...valid(), fullName: "x".repeat(101) }).errors.fullName).toBeDefined();
    expect(validateProfile({ ...valid(), skills: ["y".repeat(51)] }).errors.skills).toBeDefined();
  });
});

describe("normalizeProfile and lists", () => {
  it("trims text, collapses spaces and drops blank skills", () => {
    const p = normalizeProfile({ ...valid(), fullName: "  Test   Candidate ", skills: ["", " Git ", "  "] });
    expect(p.fullName).toBe("Test Candidate");
    expect(p.skills).toEqual(["Git"]);
  });

  it("dedupeList keeps the first spelling", () => {
    expect(dedupeList(["Node.js", "node.js", "SQL"])).toEqual(["Node.js", "SQL"]);
  });

  it("addTag refuses empty and duplicate values", () => {
    expect(addTag(["React"], "Vue.js")).toEqual({ list: ["React", "Vue.js"], added: true });
    expect(addTag(["React"], "react")).toEqual({ list: ["React"], added: false });
    expect(addTag(["React"], "   ")).toEqual({ list: ["React"], added: false });
  });
});

describe("profileCompletion", () => {
  it("is 0% for an empty profile and lists everything missing", () => {
    const c = profileCompletion(emptyProfile());
    expect(c.percent).toBe(0);
    expect(c.missing).toHaveLength(10);
  });

  it("counts 10% per filled item", () => {
    expect(profileCompletion(valid()).percent).toBe(30);
  });

  it("reaches 100% when everything is filled", () => {
    const full: CandidateProfile = {
      ...valid(), phone: "+91 98765 43210", education: "B.Tech", projects: [{ id: "1", title: "P", description: "" }],
      experience: [{ id: "2", title: "E", description: "" }], preferredRole: "Intern", preferredLocation: "Bengaluru", careerInterests: ["AI"],
    };
    expect(profileCompletion(full)).toEqual({ percent: 100, missing: [] });
  });
});

describe("parseStoredProfile", () => {
  it("returns null for empty, invalid or non-object JSON", () => {
    expect(parseStoredProfile(null)).toBeNull();
    expect(parseStoredProfile("")).toBeNull();
    expect(parseStoredProfile("{not json")).toBeNull();
    expect(parseStoredProfile("[]")).toBeNull();
    expect(parseStoredProfile("42")).toBeNull();
  });

  it("restores a saved profile and repairs missing or wrong-typed fields", () => {
    const restored = parseStoredProfile(JSON.stringify({ fullName: "Test Candidate", skills: ["React", "react", 5], projects: "oops" }));
    expect(restored?.fullName).toBe("Test Candidate");
    expect(restored?.skills).toEqual(["React"]);
    expect(restored?.projects).toEqual([]);
    expect(restored?.careerInterests).toEqual([]);
  });

  it("round-trips a profile", () => {
    const p = { ...valid(), updatedAt: "2026-12-01T00:00:00.000Z" };
    expect(parseStoredProfile(JSON.stringify(p))).toEqual(p);
  });
});

describe("preferredStages (added in Phase 4)", () => {
  it("defaults to an empty list, including for profiles saved before the field existed", () => {
    expect(emptyProfile().preferredStages).toEqual([]);
    expect(parseStoredProfile(JSON.stringify({ fullName: "Old Profile" }))?.preferredStages).toEqual([]);
  });
  it("is cleaned, de-duplicated and validated", () => {
    expect(normalizeProfile({ ...valid(), preferredStages: ["Seed", " seed ", ""] }).preferredStages).toEqual(["Seed"]);
    expect(validateProfile({ ...valid(), preferredStages: ["Seed"] }).valid).toBe(true);
    expect(validateProfile({ ...valid(), preferredStages: Array.from({ length: 11 }, (_, i) => `s${i}`) }).errors.preferredStages).toBeDefined();
  });
  it("does not change the completion percentage", () => {
    expect(profileCompletion({ ...valid(), preferredStages: ["Seed"] }).percent).toBe(30);
  });
});
