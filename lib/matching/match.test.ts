import { describe, expect, it } from "vitest";
import { emptyProfile } from "@/lib/profile/profile";
import { fakeProfile, fakeStartup } from "./fixtures";
import { WEIGHTS, matchStartup, type ComponentKey } from "./match";

const part = (r: ReturnType<typeof matchStartup>, key: ComponentKey) => r.breakdown.find((c) => c.key === key)!;

describe("weights", () => {
  it("add up to exactly 100 and follow the agreed formula", () => {
    expect(WEIGHTS).toEqual({ skills: 35, projects: 25, interests: 15, industry: 10, location: 10, stage: 5 });
    expect(Object.values(WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100);
  });
});

describe("skills (35%)", () => {
  it("scores an exact match of every listed skill as full points", () => {
    const r = matchStartup(fakeProfile(), fakeStartup());
    expect(part(r, "skills").points).toBe(35);
    expect(r.matchedSkills).toEqual(["React", "Node.js", "MongoDB", "TypeScript"]);
    expect(r.missingSkills).toEqual([]);
  });

  it("gives partial credit for a partial match and lists what is missing", () => {
    const r = matchStartup(fakeProfile({ skills: ["React", "Python"] }), fakeStartup());
    expect(part(r, "skills").ratio).toBeCloseTo(0.25);
    expect(part(r, "skills").points).toBeCloseTo(8.75);
    expect(r.matchedSkills).toEqual(["React"]);
    expect(r.missingSkills).toEqual(["Node.js", "MongoDB", "TypeScript"]);
  });

  it("scores zero (but is evaluated) when no skills match", () => {
    const r = matchStartup(fakeProfile({ skills: ["Rust Lang"] }), fakeStartup());
    expect(part(r, "skills")).toMatchObject({ evaluated: true, points: 0 });
    expect(r.matchedSkills).toEqual([]);
  });

  it("treats spelling variants as the same skill", () => {
    const r = matchStartup(fakeProfile({ skills: ["ReactJS", "nodejs", "mongo db", "ts"] }), fakeStartup());
    expect(part(r, "skills").ratio).toBe(1);
  });

  it("ignores duplicate skills on the startup side", () => {
    const r = matchStartup(fakeProfile({ skills: ["React"] }), fakeStartup({ skills: ["React", "reactjs"] }));
    expect(part(r, "skills").ratio).toBe(1);
  });
});

describe("projects (25%)", () => {
  it("rewards projects that use the startup's skills and share its vocabulary", () => {
    expect(part(matchStartup(fakeProfile(), fakeStartup()), "projects").points).toBe(25);
  });
  it("gives partial credit when projects only show some of the skills", () => {
    const p = fakeProfile({ projects: [{ id: "1", title: "Todo app", description: "A small app built with React." }] });
    const c = part(matchStartup(p, fakeStartup()), "projects");
    expect(c.points).toBeGreaterThan(0);
    expect(c.points).toBeLessThan(25 * 0.4);
  });
  it("is not evaluated without projects", () => {
    expect(part(matchStartup(fakeProfile({ projects: [] }), fakeStartup()), "projects")).toMatchObject({ evaluated: false, points: 0 });
  });
});

describe("career interests (15%)", () => {
  it("matches an interest to the sector, including synonyms", () => {
    expect(part(matchStartup(fakeProfile({ careerInterests: ["Payments"] }), fakeStartup()), "interests").ratio).toBe(1);
    expect(part(matchStartup(fakeProfile({ careerInterests: ["Machine Learning"] }), fakeStartup({ sector: "AI" })), "interests").ratio).toBe(1);
  });
  it("gives half credit when only the description mentions the interest, zero when nothing matches", () => {
    const s = fakeStartup({ description: "Payments for gaming studios." });
    expect(part(matchStartup(fakeProfile({ careerInterests: ["gaming"] }), s), "interests").ratio).toBe(0.5);
    expect(part(matchStartup(fakeProfile({ careerInterests: ["HealthTech"] }), fakeStartup()), "interests")).toMatchObject({ ratio: 0, evaluated: true });
  });
});

describe("industry experience (10%)", () => {
  it("needs two different industry words for full credit; one word is half", () => {
    const one = fakeProfile({ projects: [{ id: "1", title: "App", description: "Handled payments." }] });
    expect(part(matchStartup(one, fakeStartup()), "industry").ratio).toBe(0.5);
    expect(part(matchStartup(fakeProfile(), fakeStartup()), "industry").ratio).toBe(1);
  });
  it("is not evaluated for a sector we have no words for", () => {
    expect(part(matchStartup(fakeProfile(), fakeStartup({ sector: "Space Mining" })), "industry").evaluated).toBe(false);
  });
});

describe("location (10%)", () => {
  const ratio = (loc: string, hq = "Bengaluru, Karnataka") => part(matchStartup(fakeProfile({ preferredLocation: loc }), fakeStartup({ headquarters: hq })), "location").ratio;
  it("matches the city, old city names, lists and the Delhi NCR area", () => {
    expect(ratio("Bengaluru")).toBe(1);
    expect(ratio("Bangalore")).toBe(1);
    expect(ratio("Mumbai, Bengaluru")).toBe(1);
    expect(ratio("Delhi NCR", "Gurugram, Haryana")).toBe(1);
  });
  it("gives partial credit when open to anywhere, and zero for a different city", () => {
    expect(ratio("Remote")).toBe(0.5);
    expect(ratio("Mumbai")).toBe(0);
  });
});

describe("stage (5%)", () => {
  const ratio = (stage: string, prefers = ["Seed"]) => part(matchStartup(fakeProfile({ preferredStages: prefers }), fakeStartup({ startupStage: stage })), "stage").ratio;
  it("full for the same stage, half for a neighbouring stage, zero otherwise", () => {
    expect(ratio("Seed")).toBe(1);
    expect(ratio("series a")).toBe(0.5);
    expect(ratio("Series B")).toBe(0);
  });
  it("is not evaluated when the startup stage is Unknown", () => {
    expect(part(matchStartup(fakeProfile(), fakeStartup({ startupStage: "Unknown" })), "stage").evaluated).toBe(false);
  });
});

describe("missing data", () => {
  it("an empty candidate scores 0, with nothing evaluated and limited data flagged", () => {
    const r = matchStartup(emptyProfile(), fakeStartup());
    expect(r.score).toBe(0);
    expect(r.dataCoverage).toBe(0);
    expect(r.limitedData).toBe(true);
    expect(r.breakdown.every((c) => !c.evaluated)).toBe(true);
    expect(r.limitedDataNotes).toHaveLength(6);
  });

  it("a candidate with only skills gets only the skills points and is flagged as limited", () => {
    const r = matchStartup({ ...emptyProfile(), skills: ["React", "Node.js", "MongoDB", "TypeScript"] }, fakeStartup());
    expect(r.score).toBe(35);
    expect(r.dataCoverage).toBe(35);
    expect(r.limitedData).toBe(true);
  });

  it("a startup with no usable data scores 0 even for a complete candidate", () => {
    const bare = fakeStartup({ skills: [], description: "", sector: "Unknown", headquarters: "Unknown", startupStage: "Unknown" });
    const r = matchStartup(fakeProfile(), bare);
    expect(r.score).toBe(0);
    expect(r.limitedData).toBe(true);
  });

  it("missing data never produces a perfect score", () => {
    const r = matchStartup(fakeProfile(), fakeStartup({ startupStage: "Unknown" }));
    expect(r.score).toBe(95);
    expect(r.limitedData).toBe(false);
    expect(r.limitedDataNotes).toHaveLength(1);
  });
});

describe("score boundaries and explainability", () => {
  it("a candidate matching every factor scores exactly 100 with full coverage", () => {
    const r = matchStartup(fakeProfile(), fakeStartup());
    expect(r.score).toBe(100);
    expect(r.dataCoverage).toBe(100);
    expect(r.limitedData).toBe(false);
  });

  it("always returns a whole number from 0 to 100", () => {
    const skillSets = [[], ["React"], ["React", "Node.js", "MongoDB", "TypeScript"], ["Cobol"]];
    const locations = ["", "Bengaluru", "Remote", "Pune"];
    for (const skills of skillSets) for (const preferredLocation of locations) {
      const { score } = matchStartup(fakeProfile({ skills, preferredLocation }), fakeStartup());
      expect(Number.isInteger(score)).toBe(true);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    }
  });

  it("the breakdown has all six factors and its points add up to the score", () => {
    const r = matchStartup(fakeProfile({ skills: ["React", "Go"], preferredLocation: "Pune" }), fakeStartup());
    expect(r.breakdown.map((c) => c.key)).toEqual(["skills", "projects", "interests", "industry", "location", "stage"]);
    expect(r.breakdown.map((c) => c.weight)).toEqual([35, 25, 15, 10, 10, 5]);
    expect(Math.round(r.breakdown.reduce((s, c) => s + c.points, 0))).toBe(r.score);
    expect(r.breakdown.every((c) => c.note.length > 0 && c.points <= c.weight)).toBe(true);
  });

  it("gives reasons only for real evidence", () => {
    const strong = matchStartup(fakeProfile(), fakeStartup());
    expect(strong.reasons.join(" ")).toContain("Node.js");
    const none = matchStartup(emptyProfile(), fakeStartup());
    expect(none.reasons).toHaveLength(1);
    expect(none.reasons[0]).toContain("No clear overlap");
  });

  it("is deterministic", () => {
    expect(matchStartup(fakeProfile(), fakeStartup())).toEqual(matchStartup(fakeProfile(), fakeStartup()));
  });
});
