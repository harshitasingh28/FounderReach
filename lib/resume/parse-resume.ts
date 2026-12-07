import type { ProfileEntry } from "@/lib/types/profile";
import { newId } from "@/lib/profile/profile";
import { extractSkills, type ExtractedSkill } from "@/lib/skills/extract-skills";

/** What we managed to read from the resume. Empty string / empty list means "not found". Nothing is guessed. */
export interface ParsedResume {
  fullName: string;
  email: string;
  phone: string;
  education: string;
  projects: ProfileEntry[];
  experience: ProfileEntry[];
  skills: ExtractedSkill[];
  found: string[]; // human-readable names of the parts that were found, e.g. ["name", "email"]
}

type SectionKey = "education" | "projects" | "experience" | "skills" | "other";

/** Heading text (lowercase) -> section. "other" headings only exist to mark where a section ends. */
const HEADINGS: Record<string, SectionKey> = {
  education: "education", "academic background": "education", academics: "education", "educational qualifications": "education",
  projects: "projects", "personal projects": "projects", "academic projects": "projects", "key projects": "projects", "selected projects": "projects",
  experience: "experience", "work experience": "experience", "professional experience": "experience",
  internships: "experience", "internship experience": "experience", "employment history": "experience", "work history": "experience",
  skills: "skills", "technical skills": "skills", "skills and tools": "skills", "technical skills and tools": "skills",
  technologies: "skills", "tech stack": "skills", "core competencies": "skills",
  summary: "other", "professional summary": "other", objective: "other", "career objective": "other", profile: "other", "about me": "other",
  certifications: "other", certificates: "other", achievements: "other", awards: "other", "awards and achievements": "other",
  interests: "other", hobbies: "other", "extracurricular activities": "other", extracurriculars: "other", "positions of responsibility": "other",
  languages: "other", publications: "other", references: "other", volunteering: "other", "courses": "other", "coursework": "other",
};

const BULLET = /^[•●◦▪▫‣∙·*\-–—]\s*/;
const JOB_WORDS = /\b(engineer|developer|intern|student|software|resume|curriculum|vitae|cv|analyst|designer|manager|programmer|full|stack|b\.?tech|bachelor|master)\b/i;

function headingOf(line: string): SectionKey | null {
  const t = line.replace(/[:\-–—_|]+$/, "").replace(/&/g, "and").trim().toLowerCase();
  return t.length <= 40 ? (HEADINGS[t] ?? null) : null;
}

/** Splits the resume into sections using the headings above. Lines before the first heading go to "header". */
function splitSections(lines: string[]): { header: string[]; sections: Record<SectionKey, string[]> } {
  const sections: Record<SectionKey, string[]> = { education: [], projects: [], experience: [], skills: [], other: [] };
  const header: string[] = [];
  let current: SectionKey | null = null;
  for (const line of lines) {
    const heading = headingOf(line);
    if (heading) current = heading;
    else if (current) sections[current].push(line);
    else header.push(line);
  }
  return { header, sections };
}

function findName(header: string[]): string {
  for (const line of header.slice(0, 6)) {
    if (line.length > 40 || /[@\d/:]/.test(line) || JOB_WORDS.test(line)) continue;
    if (!/^[A-Za-z][A-Za-z.'’-]*(\s+[A-Za-z][A-Za-z.'’-]*){1,3}$/.test(line)) continue;
    if (line.split(/\s+/).every((w) => /^[A-Z]/.test(w))) return line;
  }
  return "";
}

function findEmail(text: string): string {
  return text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/)?.[0] ?? "";
}

function findPhone(text: string): string {
  const indian = text.match(/(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/);
  if (indian) return indian[0].trim();
  return text.match(/\+\d{1,3}[\s-]?\(?\d{2,4}\)?[\s-]?\d{3,4}[\s-]?\d{3,4}\b/)?.[0].trim() ?? "";
}

/**
 * Turns the lines of a Projects or Experience section into entries.
 * A bullet line is a description. A non-bullet line starts a new entry once the previous entry already has bullets;
 * otherwise it is treated as part of the current entry's heading (for example "React, Node | Jan 2024").
 * A non-bullet line that starts in lowercase after a bullet is treated as a wrapped continuation of that bullet.
 */
function toEntries(lines: string[]): ProfileEntry[] {
  const entries: { title: string; desc: string[]; hasBullets: boolean }[] = [];
  let lastWasBullet = false;
  for (const line of lines) {
    const bullet = BULLET.test(line);
    const text = line.replace(BULLET, "").trim();
    if (!text) continue;
    const current = entries[entries.length - 1];
    if (bullet) {
      if (current) { current.desc.push(text); current.hasBullets = true; }
      else entries.push({ title: text.slice(0, 120), desc: [], hasBullets: false });
    } else if (!current || (current.hasBullets && !(lastWasBullet && /^[a-z]/.test(text)))) {
      entries.push({ title: text.slice(0, 120), desc: [], hasBullets: false });
    } else if (lastWasBullet) {
      current.desc[current.desc.length - 1] += " " + text;
    } else {
      current.desc.push(text);
    }
    lastWasBullet = bullet;
  }
  return entries.slice(0, 8).map((e) => ({ id: newId(), title: e.title, description: e.desc.join("\n") }));
}

/** Reads resume text and pulls out only what is really there. */
export function parseResumeText(rawText: string): ParsedResume {
  const lines = rawText.split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const text = lines.join("\n");
  const { header, sections } = splitSections(lines);

  const education = sections.education.join("\n").slice(0, 800);
  const parsed: ParsedResume = {
    fullName: findName(header),
    email: findEmail(text),
    phone: findPhone(text),
    education,
    projects: toEntries(sections.projects),
    experience: toEntries(sections.experience),
    skills: extractSkills(text),
    found: [],
  };

  if (parsed.fullName) parsed.found.push("name");
  if (parsed.email) parsed.found.push("email");
  if (parsed.phone) parsed.found.push("phone");
  if (parsed.education) parsed.found.push("education");
  if (parsed.projects.length) parsed.found.push(`${parsed.projects.length} project${parsed.projects.length > 1 ? "s" : ""}`);
  if (parsed.experience.length) parsed.found.push(`${parsed.experience.length} experience entr${parsed.experience.length > 1 ? "ies" : "y"}`);
  if (parsed.skills.length) parsed.found.push(`${parsed.skills.length} skill${parsed.skills.length > 1 ? "s" : ""}`);
  return parsed;
}
