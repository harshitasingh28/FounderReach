import { SKILL_CATALOG } from "@/lib/skills/catalog";
import { CITY_ALIASES, NCR_CITIES, SECTOR_SYNONYMS, STAGE_ORDER, STOP_WORDS } from "@/lib/matching/vocab";

/** Short forms people type by hand that the skill catalogue does not list. */
const EXTRA_SKILL_ALIASES: Record<string, string> = {
  js: "JavaScript", ts: "TypeScript", node: "Node.js", "node js": "Node.js", "next js": "Next.js", "react js": "React",
  express: "Express.js", vue: "Vue.js", postgres: "PostgreSQL", mongo: "MongoDB", py: "Python",
};

const SKILL_ALIAS_TO_NAME = new Map<string, string>();
for (const skill of SKILL_CATALOG) {
  SKILL_ALIAS_TO_NAME.set(skill.name.toLowerCase(), skill.name);
  for (const alias of skill.aliases) SKILL_ALIAS_TO_NAME.set(alias, skill.name);
}
for (const [alias, name] of Object.entries(EXTRA_SKILL_ALIASES)) SKILL_ALIAS_TO_NAME.set(alias, name);

/** One comparable key per skill, so "ReactJS", "react.js" and "React" are treated as the same skill. */
export function skillKey(skill: string): string {
  const t = skill.trim().toLowerCase().replace(/\s+/g, " ");
  const known = SKILL_ALIAS_TO_NAME.get(t);
  return (known ?? t).toLowerCase().replace(/[^a-z0-9+#.]/g, "");
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Does the (lowercase) text contain this word or phrase as whole words? */
export function containsTerm(textLower: string, term: string): boolean {
  const t = term.trim().toLowerCase();
  if (!t) return false;
  return new RegExp(`(^|[^a-z0-9])${escapeRegExp(t)}($|[^a-z0-9])`).test(textLower);
}

/** Lowercase words of 5+ letters that are not very common words. A trailing "s" is dropped so payment = payments. */
export function significantWords(text: string): Set<string> {
  const out = new Set<string>();
  for (const w of text.toLowerCase().split(/[^a-z0-9]+/)) {
    if (w.length < 5 || STOP_WORDS.has(w)) continue;
    out.add(w.length > 5 && w.endsWith("s") ? w.slice(0, -1) : w);
  }
  return out;
}

/** Splits "AI / Developer Tools" or "FinTech, SaaS" into parts. */
export const splitList = (text: string) => text.split(/[\/,&|;]| and /i).map((p) => p.trim()).filter(Boolean);

/** Returns the sector id ("ai", "fintech"...) for a phrase, or null if we do not recognise it. */
export function sectorId(phrase: string): string | null {
  const t = phrase.trim().toLowerCase();
  for (const [id, words] of Object.entries(SECTOR_SYNONYMS)) if (words.includes(t)) return id;
  return null;
}

/** All recognised sector ids in a sector string such as "AI / SaaS". */
export function sectorIds(sector: string): string[] {
  const ids = splitList(sector).map(sectorId).filter((id): id is string => id !== null);
  const whole = sectorId(sector);
  return [...new Set(whole ? [...ids, whole] : ids)];
}

/** Maps a place name to an area key: old names are updated and Delhi NCR cities share one key. */
export function areaKey(place: string): string {
  const t = place.trim().toLowerCase();
  const city = CITY_ALIASES[t] ?? t;
  return NCR_CITIES.includes(city) ? "delhi ncr" : city;
}

/** The first part of "Bengaluru, Karnataka" is the city. */
export const cityOf = (headquarters: string) => headquarters.split(",")[0].trim();

/** "Series A", "series-a" and "SeriesA" all become "seriesa". Series D and later become "seriesc+". Unknown text returns null. */
export function stageKey(stage: string): string | null {
  const t = stage.trim().toLowerCase().replace(/[\s-]+/g, "");
  if (/^series[c-z]/.test(t)) return "seriesc+";
  const cleaned = t === "seriesc+" ? "seriesc+" : t;
  return STAGE_ORDER.includes(cleaned) ? cleaned : null;
}
