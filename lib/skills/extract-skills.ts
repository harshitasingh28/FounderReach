import { SKILL_CATALOG, type SkillCategory, type SkillDefinition } from "@/lib/skills/catalog";

/** One skill found in the text, with the proof for why it was found. */
export interface ExtractedSkill {
  name: string; // the catalog name, e.g. "JavaScript"
  category: SkillCategory;
  matchedText: string; // exactly what the resume said, e.g. "js" or "Node.js"
  count: number; // how many times it appeared
  position: number; // where it first appeared (used for ordering)
}

const isWordChar = (ch: string | undefined) => ch !== undefined && /[A-Za-z0-9]/.test(ch);

/** Every alias with the skill it belongs to, longest first so "react native" is claimed before "react". */
const ALIASES = SKILL_CATALOG.flatMap((skill: SkillDefinition) =>
  skill.aliases.map((alias) => ({ alias, skill })),
).sort((a, b) => b.alias.length - a.alias.length);

/**
 * Finds catalog skills in plain text. The rules are simple and fixed:
 *  1. An alias only counts as a whole word, so "Java" is NOT found inside "JavaScript".
 *  2. Longer aliases are matched first and their text is "used up", so "React Native" is not also counted as "React".
 *  3. Nothing is inferred: "Next.js" does not imply "React", and a project name does not imply a language.
 *  4. Each skill is returned once, in the order it first appears.
 */
export function extractSkills(text: string): ExtractedSkill[] {
  if (!text || !text.trim()) return [];

  const lower = text.toLowerCase();
  const used = new Array<boolean>(text.length).fill(false);
  const found = new Map<string, ExtractedSkill>();

  for (const { alias, skill } of ALIASES) {
    let from = 0;
    for (;;) {
      const start = lower.indexOf(alias, from);
      if (start === -1) break;
      const end = start + alias.length;
      from = start + 1;

      const wholeWord = !isWordChar(text[start - 1]) && !isWordChar(text[end]);
      const capitalOk = !skill.capitalized || /[A-Z]/.test(text[start]);
      const free = !used.slice(start, end).some(Boolean);
      if (!wholeWord || !capitalOk || !free) continue;

      used.fill(true, start, end);
      const existing = found.get(skill.name);
      if (existing) {
        existing.count += 1;
        if (start < existing.position) {
          existing.position = start;
          existing.matchedText = text.slice(start, end);
        }
      } else {
        found.set(skill.name, {
          name: skill.name, category: skill.category, matchedText: text.slice(start, end), count: 1, position: start,
        });
      }
    }
  }
  return [...found.values()].sort((a, b) => a.position - b.position);
}
