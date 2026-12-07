import { describe, expect, it } from "vitest";
import { emptyProfile } from "@/lib/profile/profile";
import { mergeParsedResume } from "./merge";
import { parseResumeText } from "./parse-resume";

/** Made-up resume text used only for tests. */
const SAMPLE = `Aarav Testperson
aarav.test@example.com | +91 98765 43210
EDUCATION
B.Tech Computer Science, Example Institute of Technology, 2023 - 2027
SKILLS
JavaScript, TypeScript, React, Next.js, Node.js, MongoDB
PROJECTS
Expense Tracker
• Built a dashboard using React and Node.js with MongoDB storage
• Added login and wrote REST APIs that handle
large requests
Chat App | React Native, Socket.IO
• Real-time messaging with WebSockets
EXPERIENCE
Web Development Intern, Example Labs
• Worked on a Next.js landing page
• Fixed bugs in a Python script
CERTIFICATIONS
Cloud basics course`;

describe("parseResumeText", () => {
  it("returns empty results for empty text", () => {
    const r = parseResumeText("");
    expect(r).toMatchObject({ fullName: "", email: "", phone: "", education: "", projects: [], experience: [], skills: [], found: [] });
  });

  it("extracts contact details", () => {
    const r = parseResumeText(SAMPLE);
    expect(r.fullName).toBe("Aarav Testperson");
    expect(r.email).toBe("aarav.test@example.com");
    expect(r.phone).toBe("+91 98765 43210");
  });

  it("extracts education without pulling in the next section", () => {
    expect(parseResumeText(SAMPLE).education).toBe("B.Tech Computer Science, Example Institute of Technology, 2023 - 2027");
  });

  it("splits projects into titled entries with bullet descriptions and joins wrapped lines", () => {
    const { projects } = parseResumeText(SAMPLE);
    expect(projects.map((p) => p.title)).toEqual(["Expense Tracker", "Chat App | React Native, Socket.IO"]);
    expect(projects[0].description.split("\n")).toHaveLength(2);
    expect(projects[0].description).toContain("handle large requests");
  });

  it("extracts experience and stops at the next heading", () => {
    const { experience } = parseResumeText(SAMPLE);
    expect(experience).toHaveLength(1);
    expect(experience[0].title).toBe("Web Development Intern, Example Labs");
    expect(experience[0].description).not.toContain("Cloud basics");
  });

  it("extracts skills from the whole resume with evidence", () => {
    const names = parseResumeText(SAMPLE).skills.map((s) => s.name);
    expect(names).toEqual(expect.arrayContaining(["JavaScript", "React", "React Native", "Python", "REST APIs", "WebSockets"]));
    expect(names).not.toContain("Java");
  });

  it("does not make up a name when the first lines are not a name", () => {
    expect(parseResumeText("Software Engineer Intern\n+91 98765 43210").fullName).toBe("");
    expect(parseResumeText("resume of a student\nSKILLS\nPython").fullName).toBe("");
  });

  it("leaves missing parts empty instead of guessing", () => {
    const r = parseResumeText("Aarav Testperson\nSKILLS\nPython");
    expect(r.email).toBe("");
    expect(r.phone).toBe("");
    expect(r.projects).toEqual([]);
    expect(r.found).toEqual(["name", "1 skill"]);
  });

  it("recognises headings written in capitals with a colon", () => {
    expect(parseResumeText("Aarav Testperson\nEDUCATION:\nB.Tech\nPROJECTS:\nApp\n• Did X").projects).toHaveLength(1);
  });
});

describe("mergeParsedResume", () => {
  it("fills empty fields and reports what it filled", () => {
    const { profile, filled } = mergeParsedResume(emptyProfile(), parseResumeText(SAMPLE));
    expect(profile.fullName).toBe("Aarav Testperson");
    expect(profile.skills).toContain("React");
    expect(profile.projects).toHaveLength(2);
    expect(filled).toEqual(expect.arrayContaining(["name", "email", "phone", "education", "projects", "experience"]));
  });

  it("never overwrites what the user already typed", () => {
    const mine = { ...emptyProfile(), fullName: "My Own Name", skills: ["Rust Lang"], projects: [{ id: "1", title: "Mine", description: "" }] };
    const { profile } = mergeParsedResume(mine, parseResumeText(SAMPLE));
    expect(profile.fullName).toBe("My Own Name");
    expect(profile.projects).toEqual(mine.projects);
    expect(profile.skills[0]).toBe("Rust Lang");
    expect(profile.skills).toContain("React");
  });

  it("does not duplicate skills that are already in the profile", () => {
    const { profile } = mergeParsedResume({ ...emptyProfile(), skills: ["react"] }, parseResumeText("Aarav Testperson\nSkills\nReact, Git"));
    expect(profile.skills).toEqual(["react", "Git"]);
  });
});
