import type { CandidateProfile } from "@/lib/types/profile";
import { dedupeList } from "@/lib/profile/profile";
import type { ParsedResume } from "@/lib/resume/parse-resume";

/**
 * Applies a parsed resume to the profile WITHOUT overwriting anything the user already typed:
 *  - single fields (name, email, phone, education) are filled only when empty
 *  - skills are added to the existing list (duplicates ignored)
 *  - projects and experience are filled only when that list is empty
 * `filled` names what changed, so the screen can tell the user exactly what happened.
 */
export function mergeParsedResume(profile: CandidateProfile, parsed: ParsedResume): { profile: CandidateProfile; filled: string[] } {
  const next: CandidateProfile = { ...profile };
  const filled: string[] = [];

  for (const [field, label] of [["fullName", "name"], ["email", "email"], ["phone", "phone"], ["education", "education"]] as const) {
    if (!next[field].trim() && parsed[field]) {
      next[field] = parsed[field];
      filled.push(label);
    }
  }

  const mergedSkills = dedupeList([...next.skills, ...parsed.skills.map((s) => s.name)]);
  if (mergedSkills.length > next.skills.length) {
    filled.push(`${mergedSkills.length - next.skills.length} skill${mergedSkills.length - next.skills.length > 1 ? "s" : ""}`);
    next.skills = mergedSkills;
  }

  if (next.projects.length === 0 && parsed.projects.length) { next.projects = parsed.projects; filled.push("projects"); }
  if (next.experience.length === 0 && parsed.experience.length) { next.experience = parsed.experience; filled.push("experience"); }

  return { profile: next, filled };
}
