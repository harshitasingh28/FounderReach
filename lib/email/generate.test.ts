import { describe, expect, it } from "vitest";
import { emptyProfile } from "@/lib/profile/profile";
import { fakeProfile, fakeStartup } from "@/lib/matching/fixtures";
import { skillKey } from "@/lib/matching/normalize";
import { extractSkills } from "@/lib/skills/extract-skills";
import { unresolvedPlaceholders } from "./drafts";
import { countWords, generateEmail } from "./generate";

const full = () => fakeProfile({
  education: "B.Tech Computer Science, Example Institute of Technology, 2023 - 2027",
  experience: [{ id: "e1", title: "Web Development Intern, Example Labs", description: "" }],
  preferredRole: "Software Engineering Intern",
});

describe("generateEmail", () => {
  it("writes a professional email with every required part", () => {
    const e = generateEmail(full(), fakeStartup(), "professional");
    expect(e.subject).toContain("Test Startup");
    expect(e.body.startsWith("Dear Test Founder,")).toBe(true);
    expect(e.body).toContain("My name is Test Candidate (B.Tech Computer Science");       // introduction
    expect(e.body).toContain("Test Startup");                                               // interest in the company
    expect(e.body).toContain("A payments platform for merchants");                         // verified description
    expect(e.body).toMatch(/React.*Node\.js/);                                              // relevant skills
    expect(e.body).toContain("Payments dashboard");                                         // project from the profile
    expect(e.body).toContain("Software Engineering Intern");                                // opportunity request
    expect(e.body).toMatch(/Best regards,\nTest Candidate\ntest@example\.com$/);            // closing
  });

  it("stays near 100 to 150 words", () => {
    for (const style of ["professional", "friendly"] as const) {
      for (let variant = 0; variant < 3; variant++) {
        const { wordCount, body } = generateEmail(full(), fakeStartup(), style, variant);
        expect(wordCount).toBe(countWords(body));
        expect(wordCount).toBeGreaterThanOrEqual(95);
        expect(wordCount).toBeLessThanOrEqual(150);
      }
    }
  });

  it("friendly style sounds different and uses the founder's first name", () => {
    const pro = generateEmail(full(), fakeStartup(), "professional");
    const friendly = generateEmail(full(), fakeStartup(), "friendly");
    expect(friendly.body.startsWith("Hi Test,")).toBe(true);
    expect(friendly.body).not.toBe(pro.body);
    expect(friendly.subject).not.toBe(pro.subject);
  });

  it("only names skills that are on the candidate's profile", () => {
    const profile = fakeProfile({ skills: ["React", "Node.js"], projects: [{ id: "p", title: "Todo app", description: "Built with React, Node.js and Rust." }] });
    const mine = new Set(profile.skills.map(skillKey));
    for (const style of ["professional", "friendly"] as const) {
      const body = generateEmail(profile, fakeStartup(), style).body;
      for (const skill of extractSkills(body)) expect(mine.has(skillKey(skill.name)), `${skill.name} is not on the profile`).toBe(true);
    }
  });

  it("never claims the company is hiring or invents facts about it", () => {
    const e = generateEmail(full(), fakeStartup(), "professional");
    expect(e.body).not.toMatch(/hiring|open position|vacanc|we met|as you know/i);
    expect(e.omitted.join(" ")).toContain("Hiring status");
  });

  it("leaves out sentences whose facts are missing instead of guessing", () => {
    const bare = { ...emptyProfile(), fullName: "Test Candidate", email: "test@example.com", skills: ["React"] };
    const e = generateEmail(bare, fakeStartup(), "professional");
    expect(e.body).not.toMatch(/I have built|My experience|fits my interest|looking for a/);
    expect(e.body).not.toContain("(");
    expect(e.body).toContain("internship opportunities at Test Startup");
    expect(e.omitted.join(" ")).toContain("No projects");
  });

  it("uses a visible placeholder when the name is missing, and it can be detected", () => {
    const e = generateEmail({ ...full(), fullName: "" }, fakeStartup(), "professional");
    expect(e.body).toContain("[Your name]");
    expect(unresolvedPlaceholders(e.body)).toEqual(["[Your name]"]);
  });

  it("uses a plain greeting when the founder is unknown", () => {
    const startup = fakeStartup({ founderName: "Unknown" });
    expect(generateEmail(full(), startup, "professional").body.startsWith("Hello,")).toBe(true);
    expect(generateEmail(full(), startup, "friendly").body.startsWith("Hello,")).toBe(true);
  });

  it("states the candidate's own skills when none overlap, without claiming an overlap", () => {
    const e = generateEmail(fakeProfile({ skills: ["Rust Lang"], projects: [] }), fakeStartup({ skills: ["Java"] }), "professional");
    expect(e.body).toContain("I work with Rust Lang.");
    expect(e.body).not.toContain("overlap");
  });

  it("does not quote a very long description, and falls back to the sector", () => {
    const long = "word ".repeat(40).trim() + ".";
    const e = generateEmail(full(), fakeStartup({ description: long }), "professional");
    expect(e.body).not.toContain("word word word");
    expect(e.body).toContain("its work in FinTech");
  });

  it("regenerating (next variant) changes the wording and wraps around after three", () => {
    const a = generateEmail(full(), fakeStartup(), "professional", 0);
    const b = generateEmail(full(), fakeStartup(), "professional", 1);
    expect(b.body).not.toBe(a.body);
    expect(generateEmail(full(), fakeStartup(), "professional", 3)).toEqual(a);
  });

  it("is deterministic and explains where each part came from", () => {
    const a = generateEmail(full(), fakeStartup(), "friendly", 2);
    expect(generateEmail(full(), fakeStartup(), "friendly", 2)).toEqual(a);
    expect(a.personalization.length).toBeGreaterThan(3);
    expect(a.personalization.join(" ")).toContain("verified record");
  });
});
