import { describe, expect, it } from "vitest";
import { extractSkills } from "./extract-skills";

const names = (text: string) => extractSkills(text).map((s) => s.name);

describe("extractSkills", () => {
  it("returns nothing for empty or whitespace input", () => {
    expect(extractSkills("")).toEqual([]);
    expect(extractSkills("   \n\t ")).toEqual([]);
  });

  it("returns nothing when no known skill is mentioned (nothing is invented)", () => {
    expect(names("I enjoy hiking, reading and leading student clubs.")).toEqual([]);
  });

  it("finds the skills named in the brief", () => {
    const found = names("JavaScript, TypeScript, React, Next.js, Node.js, Python, Java, C++, SQL, MongoDB");
    expect(found).toEqual(["JavaScript", "TypeScript", "React", "Next.js", "Node.js", "Python", "Java", "C++", "SQL", "MongoDB"]);
  });

  it("does not find Java inside JavaScript, or SQL inside MySQL / PostgreSQL", () => {
    expect(names("JavaScript")).toEqual(["JavaScript"]);
    expect(names("MySQL and PostgreSQL")).toEqual(["MySQL", "PostgreSQL"]);
  });

  it("does not count React when the text says React Native", () => {
    expect(names("Built an app in React Native")).toEqual(["React Native"]);
    expect(names("React Native and React")).toEqual(["React Native", "React"]);
  });

  it("does not infer skills: Next.js does not imply React, Git is not found in GitHub", () => {
    expect(names("Next.js")).toEqual(["Next.js"]);
    expect(names("GitHub")).toEqual(["GitHub"]);
  });

  it("matches ignoring case and spelling variants, and reports one entry per skill", () => {
    const found = extractSkills("nodejs, NODE.JS and Node.js");
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ name: "Node.js", count: 3, matchedText: "nodejs" });
  });

  it("keeps duplicates out when two aliases point to the same skill", () => {
    expect(names("Postgres and PostgreSQL")).toEqual(["PostgreSQL"]);
  });

  it("only counts ordinary-English words when capitalised", () => {
    expect(names("I react quickly to feedback and write swift code")).toEqual([]);
    expect(names("React and Swift")).toEqual(["React", "Swift"]);
  });

  it("ignores words that are not skills: 'Go to market', 'express interest'", () => {
    expect(names("Go to market plan. Express interest in roles.")).toEqual([]);
    expect(names("Golang services")).toEqual(["Go"]);
  });

  it("handles punctuation next to skill names", () => {
    expect(names("Skills: C++, C#, Node.js.")).toEqual(["C++", "C#", "Node.js"]);
  });

  it("explains each match with the original text, category and count", () => {
    const [skill] = extractSkills("Worked with MongoDB twice: MongoDB Atlas.");
    expect(skill).toMatchObject({ name: "MongoDB", category: "Database", matchedText: "MongoDB", count: 2 });
  });

  it("orders skills by first appearance", () => {
    expect(names("Python then Docker then SQL")).toEqual(["Python", "Docker", "SQL"]);
  });
});
