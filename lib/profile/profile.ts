import type { CandidateProfile, ProfileEntry } from "@/lib/types/profile";
import { isValidEmailSyntax } from "@/lib/validators/startup-validator";

export const LIMITS = {
  name: 100, shortText: 100, skill: 50, skills: 60, interests: 20, entries: 15,
  entryTitle: 120, entryDescription: 1000, education: 1000,
} as const;

/** Short random id for list entries. */
export const newId = () => crypto.randomUUID();

export function emptyProfile(): CandidateProfile {
  return {
    fullName: "", email: "", phone: "", skills: [], education: "", projects: [], experience: [],
    preferredRole: "", preferredLocation: "", careerInterests: [], preferredStages: [], updatedAt: null,
  };
}

const clean = (s: unknown) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "");

/** Trim, drop blanks and remove duplicates ignoring upper/lower case. The first spelling wins. */
export function dedupeList(items: unknown[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const value = clean(item);
    const key = value.toLowerCase();
    if (value && !seen.has(key)) {
      seen.add(key);
      out.push(value);
    }
  }
  return out;
}

/** Add one tag to a list. `added` is false when it was empty or already present. */
export function addTag(list: string[], raw: string): { list: string[]; added: boolean } {
  const next = dedupeList([...list, raw]);
  return { list: next, added: next.length > list.length };
}

function normalizeEntries(entries: ProfileEntry[]): ProfileEntry[] {
  return entries
    .map((e) => ({
      id: typeof e.id === "string" && e.id ? e.id : newId(),
      title: clean(e.title),
      description: typeof e.description === "string" ? e.description.trim() : "",
    }))
    .filter((e) => e.title || e.description); // an entry with nothing in it is dropped
}

/** Cleans a profile before validating or saving. Does not change the meaning of anything. */
export function normalizeProfile(p: CandidateProfile): CandidateProfile {
  return {
    fullName: clean(p.fullName),
    email: clean(p.email),
    phone: clean(p.phone),
    skills: dedupeList(p.skills),
    education: typeof p.education === "string" ? p.education.trim() : "",
    projects: normalizeEntries(p.projects),
    experience: normalizeEntries(p.experience),
    preferredRole: clean(p.preferredRole),
    preferredLocation: clean(p.preferredLocation),
    careerInterests: dedupeList(p.careerInterests),
    preferredStages: dedupeList(p.preferredStages ?? []), // older saved profiles do not have this field
    updatedAt: p.updatedAt ?? null,
  };
}

export type ProfileField =
  | "fullName" | "email" | "phone" | "skills" | "education" | "projects" | "experience"
  | "preferredRole" | "preferredLocation" | "careerInterests" | "preferredStages";
export type ProfileErrors = Partial<Record<ProfileField, string>>;

/** Checks a profile and returns one message per problem field. Works on a normalized copy. */
export function validateProfile(profile: CandidateProfile): { valid: boolean; errors: ProfileErrors } {
  const p = normalizeProfile(profile);
  const errors: ProfileErrors = {};

  if (!p.fullName) errors.fullName = "Enter your full name.";
  else if (p.fullName.length > LIMITS.name) errors.fullName = `Keep your name under ${LIMITS.name} characters.`;

  if (!p.email) errors.email = "Enter your email address.";
  else if (!isValidEmailSyntax(p.email)) errors.email = "That email address does not look right.";

  if (p.phone) {
    const digits = p.phone.replace(/\D/g, "");
    if (!/^[\d\s()+-]+$/.test(p.phone) || digits.length < 7 || digits.length > 15) {
      errors.phone = "Enter a valid phone number, or leave it empty.";
    }
  }

  if (p.skills.length === 0) errors.skills = "Add at least one skill.";
  else if (p.skills.length > LIMITS.skills) errors.skills = `Keep it to ${LIMITS.skills} skills or fewer.`;
  else if (p.skills.some((s) => s.length > LIMITS.skill)) errors.skills = `Each skill must be under ${LIMITS.skill} characters.`;

  if (p.education.length > LIMITS.education) errors.education = `Keep education under ${LIMITS.education} characters.`;

  for (const [field, label] of [["projects", "project"], ["experience", "experience entry"]] as const) {
    const list = p[field];
    if (list.length > LIMITS.entries) errors[field] = `Keep it to ${LIMITS.entries} entries or fewer.`;
    else if (list.some((e) => !e.title)) errors[field] = `Every ${label} needs a title.`;
    else if (list.some((e) => e.title.length > LIMITS.entryTitle || e.description.length > LIMITS.entryDescription)) {
      errors[field] = `A ${label} is too long. Shorten the title or description.`;
    }
  }

  if (p.preferredRole.length > LIMITS.shortText) errors.preferredRole = "Too long.";
  if (p.preferredLocation.length > LIMITS.shortText) errors.preferredLocation = "Too long.";
  if (p.careerInterests.length > LIMITS.interests || p.careerInterests.some((s) => s.length > LIMITS.skill)) {
    errors.careerInterests = `Use up to ${LIMITS.interests} short interests.`;
  }

  if (p.preferredStages.length > 10 || p.preferredStages.some((s) => s.length > LIMITS.skill)) {
    errors.preferredStages = "Use up to 10 short stage names.";
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

const COMPLETION_ITEMS: { label: string; done: (p: CandidateProfile) => boolean }[] = [
  { label: "Full name", done: (p) => !!p.fullName },
  { label: "Email", done: (p) => !!p.email },
  { label: "Phone", done: (p) => !!p.phone },
  { label: "Skills", done: (p) => p.skills.length > 0 },
  { label: "Education", done: (p) => !!p.education },
  { label: "Projects", done: (p) => p.projects.length > 0 },
  { label: "Experience", done: (p) => p.experience.length > 0 },
  { label: "Preferred role", done: (p) => !!p.preferredRole },
  { label: "Preferred location", done: (p) => !!p.preferredLocation },
  { label: "Career interests", done: (p) => p.careerInterests.length > 0 },
];

/** Each of the 10 items is worth 10%. `missing` lists what is still empty. */
export function profileCompletion(profile: CandidateProfile): { percent: number; missing: string[] } {
  const p = normalizeProfile(profile);
  const missing = COMPLETION_ITEMS.filter((i) => !i.done(p)).map((i) => i.label);
  return { percent: Math.round(((COMPLETION_ITEMS.length - missing.length) / COMPLETION_ITEMS.length) * 100), missing };
}

/** Rebuilds a profile from saved JSON. Returns null if it is unreadable. Never throws. */
export function parseStoredProfile(raw: string | null): CandidateProfile | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) return null;
  const d = data as Record<string, unknown>;
  const list = (v: unknown) => (Array.isArray(v) ? v : []);
  const entries = (v: unknown): ProfileEntry[] =>
    list(v).filter((e): e is Record<string, unknown> => typeof e === "object" && e !== null)
      .map((e) => ({ id: typeof e.id === "string" ? e.id : "", title: clean(e.title), description: typeof e.description === "string" ? e.description : "" }));
  return normalizeProfile({
    fullName: clean(d.fullName), email: clean(d.email), phone: clean(d.phone),
    skills: list(d.skills) as string[], education: typeof d.education === "string" ? d.education : "",
    projects: entries(d.projects), experience: entries(d.experience),
    preferredRole: clean(d.preferredRole), preferredLocation: clean(d.preferredLocation),
    careerInterests: list(d.careerInterests) as string[],
    preferredStages: list(d.preferredStages) as string[],
    updatedAt: typeof d.updatedAt === "string" ? d.updatedAt : null,
  });
}
