import type { CandidateProfile } from "@/lib/types/profile";
import type { Startup } from "@/lib/types/startup";
import { extractSkills } from "@/lib/skills/extract-skills";
import { OPEN_LOCATION_WORDS, SECTOR_KEYWORDS, STAGE_ORDER } from "@/lib/matching/vocab";
import { areaKey, containsTerm, sectorId, sectorIds, significantWords, skillKey, splitList, stageKey } from "@/lib/matching/normalize";

/**
 * The matching formula. Weights are points out of 100 and must add up to 100.
 *   score = sum over factors of (weight x how well the factor matched, from 0 to 1)
 * A factor that cannot be judged (data missing on either side) earns 0 points and is reported as "not evaluated".
 * Missing data therefore can never raise a score, and a score of 100 needs every factor to match fully.
 */
export const WEIGHTS = { skills: 35, projects: 25, interests: 15, industry: 10, location: 10, stage: 5 } as const;
export type ComponentKey = keyof typeof WEIGHTS;

export const COMPONENT_LABELS: Record<ComponentKey, string> = {
  skills: "Skills", projects: "Project relevance", interests: "Career interests",
  industry: "Industry experience", location: "Location", stage: "Startup stage",
};

/** Below this share of the 100 points being judgeable, a match is flagged as "limited data". */
export const LIMITED_DATA_THRESHOLD = 70;

export interface ComponentScore {
  key: ComponentKey;
  label: string;
  weight: number; // maximum points
  evaluated: boolean; // false when data was missing, so the factor could not be judged
  ratio: number; // 0 to 1
  points: number; // weight x ratio
  note: string; // plain-English explanation
}

export interface MatchResult {
  score: number; // whole number, 0 to 100
  breakdown: ComponentScore[];
  matchedSkills: string[];
  missingSkills: string[];
  reasons: string[]; // only positive evidence
  dataCoverage: number; // how many of the 100 points could be judged
  limitedData: boolean;
  limitedDataNotes: string[]; // which factors could not be judged, and why
}

/** What one factor returns: ratio is null when it cannot be judged. */
interface Factor { ratio: number | null; note: string; reasons?: string[] }

const lower = (s: string) => s.toLowerCase();
const isUnknown = (s: string) => !s.trim() || /^unknown$/i.test(s.trim());
const textOf = (entries: { title: string; description: string }[]) => entries.map((e) => `${e.title}\n${e.description}`).join("\n").trim();
const list = (items: string[], max = 4) => (items.length > max ? `${items.slice(0, max).join(", ")} and ${items.length - max} more` : items.join(", "));

/** The startup's skills with duplicates (by meaning) removed. */
function requiredSkills(startup: Startup): { name: string; key: string }[] {
  const seen = new Set<string>();
  const out: { name: string; key: string }[] = [];
  for (const name of startup.skills) {
    const key = skillKey(name);
    if (key && !seen.has(key)) { seen.add(key); out.push({ name: name.trim(), key }); }
  }
  return out;
}

// ---------- Factor 1: skills (35) ----------
function skillsFactor(p: CandidateProfile, s: Startup): Factor & { matched: string[]; missing: string[] } {
  const required = requiredSkills(s);
  if (required.length === 0) return { ratio: null, note: "This startup has no skills listed.", matched: [], missing: [] };
  if (p.skills.length === 0) return { ratio: null, note: "You have not added any skills yet.", matched: [], missing: required.map((r) => r.name) };
  const mine = new Set(p.skills.map(skillKey));
  const matched = required.filter((r) => mine.has(r.key)).map((r) => r.name);
  const missing = required.filter((r) => !mine.has(r.key)).map((r) => r.name);
  return {
    ratio: matched.length / required.length, matched, missing,
    note: `You have ${matched.length} of the ${required.length} skills this startup lists.`,
    reasons: matched.length ? [`You already have ${matched.length} of the ${required.length} skills they list: ${list(matched, 5)}.`] : [],
  };
}

// ---------- Factor 2: project relevance (25) ----------
// 70%: how many of the startup's skills your projects actually show.  30%: how many words from the startup description appear in your projects.
function projectsFactor(p: CandidateProfile, s: Startup): Factor {
  const text = textOf(p.projects);
  if (!text) return { ratio: null, note: "You have not added any projects yet." };
  const required = requiredSkills(s);
  const descWords = significantWords(s.description);
  if (required.length === 0 && descWords.size === 0) return { ratio: null, note: "This startup has no skills or description to compare." };

  const textLower = lower(text);
  const used = new Set(extractSkills(text).map((e) => skillKey(e.name)));
  const shown = required.filter((r) => used.has(r.key) || containsTerm(textLower, r.name)).map((r) => r.name);
  const tech = required.length ? shown.length / required.length : 0;

  const mine = significantWords(text);
  const shared = [...descWords].filter((w) => mine.has(w));
  const domain = descWords.size ? Math.min(1, shared.length / 3) : 0;

  const reasons: string[] = [];
  if (shown.length) reasons.push(`Your projects use ${list(shown)}, which this startup also uses.`);
  if (shared.length) reasons.push(`Your projects share vocabulary with their description: ${list(shared, 3)}.`);
  return {
    ratio: 0.7 * tech + 0.3 * domain, reasons,
    note: `Your projects show ${shown.length} of their ${required.length} skills and share ${shared.length} description word${shared.length === 1 ? "" : "s"} (3 counts as a full match).`,
  };
}

// ---------- Factor 3: career interests vs sector (15) ----------
function interestsFactor(p: CandidateProfile, s: Startup): Factor {
  if (p.careerInterests.length === 0) return { ratio: null, note: "You have not added any career interests yet." };
  if (isUnknown(s.sector)) return { ratio: null, note: "This startup's sector is unknown." };
  const sectors = new Set(sectorIds(s.sector));
  const sectorWords = splitList(s.sector).map(lower);
  for (const interest of p.careerInterests) {
    const id = sectorId(interest);
    if ((id && sectors.has(id)) || sectorWords.includes(lower(interest.trim()))) {
      return { ratio: 1, note: `Your interest "${interest}" matches the sector (${s.sector}).`, reasons: [`Your interest in ${interest} matches their sector (${s.sector}).`] };
    }
  }
  const desc = lower(s.description);
  const mentioned = p.careerInterests.find((i) => containsTerm(desc, i));
  if (mentioned) {
    return { ratio: 0.5, note: `"${mentioned}" appears in the description but not in the sector (${s.sector}).`, reasons: [`Their description mentions ${mentioned}, one of your interests.`] };
  }
  return { ratio: 0, note: `None of your interests match the sector (${s.sector}).` };
}

// ---------- Factor 4: industry experience (10) ----------
// Do your projects and experience mention words from the startup's industry? Two different words count as a full match.
function industryFactor(p: CandidateProfile, s: Startup): Factor {
  const text = lower(`${textOf(p.projects)}\n${textOf(p.experience)}`).trim();
  if (!text) return { ratio: null, note: "You have no projects or experience to compare." };
  const keywords = [...new Set(sectorIds(s.sector).flatMap((id) => SECTOR_KEYWORDS[id] ?? []))];
  if (keywords.length === 0) return { ratio: null, note: "We have no industry words for this startup's sector." };
  const hits = keywords.filter((k) => containsTerm(text, k));
  return {
    ratio: Math.min(1, hits.length / 2),
    note: `Your projects and experience mention ${hits.length} word${hits.length === 1 ? "" : "s"} from this industry (2 counts as a full match).`,
    reasons: hits.length ? [`Your work mentions ${list(hits, 3)}, which fits their industry.`] : [],
  };
}

// ---------- Factor 5: location (10) ----------
function locationFactor(p: CandidateProfile, s: Startup): Factor {
  if (!p.preferredLocation.trim()) return { ratio: null, note: "You have not set a preferred location." };
  if (isUnknown(s.headquarters)) return { ratio: null, note: "This startup's location is unknown." };
  const hq = new Set(splitList(s.headquarters).map(areaKey));
  const wanted = splitList(p.preferredLocation);
  const hit = wanted.find((w) => hq.has(areaKey(w)));
  if (hit) return { ratio: 1, note: `Based in ${s.headquarters}, which matches your preference (${hit}).`, reasons: [`They are based in ${s.headquarters}, one of your preferred locations.`] };
  const open = wanted.find((w) => OPEN_LOCATION_WORDS.some((o) => lower(w).includes(o)));
  if (open) return { ratio: 0.5, note: `You are open to "${open}", but we cannot confirm this startup's remote policy. Partial credit.` };
  return { ratio: 0, note: `Based in ${s.headquarters}, which is not in your preferred locations.` };
}

// ---------- Factor 6: stage (5) ----------
function stageFactor(p: CandidateProfile, s: Startup): Factor {
  const mine = p.preferredStages.map(stageKey).filter((k): k is string => k !== null);
  if (mine.length === 0) return { ratio: null, note: "You have not chosen preferred startup stages." };
  const theirs = stageKey(s.startupStage);
  if (theirs === null) return { ratio: null, note: "This startup's stage is unknown." };
  const distance = Math.min(...mine.map((m) => Math.abs(STAGE_ORDER.indexOf(m) - STAGE_ORDER.indexOf(theirs))));
  if (distance === 0) return { ratio: 1, note: `${s.startupStage} is one of your preferred stages.`, reasons: [`Their stage (${s.startupStage}) is one you prefer.`] };
  if (distance === 1) return { ratio: 0.5, note: `${s.startupStage} is right next to a stage you prefer. Partial credit.` };
  return { ratio: 0, note: `${s.startupStage} is not near your preferred stages.` };
}

/** Scores one startup for one candidate. Pure: same inputs always give the same result. */
export function matchStartup(profile: CandidateProfile, startup: Startup): MatchResult {
  const skills = skillsFactor(profile, startup);
  const factors: Record<ComponentKey, Factor> = {
    skills, projects: projectsFactor(profile, startup), interests: interestsFactor(profile, startup),
    industry: industryFactor(profile, startup), location: locationFactor(profile, startup), stage: stageFactor(profile, startup),
  };

  const breakdown = (Object.keys(WEIGHTS) as ComponentKey[]).map((key): ComponentScore => {
    const { ratio, note } = factors[key];
    const evaluated = ratio !== null;
    const r = evaluated ? Math.max(0, Math.min(1, ratio)) : 0;
    return { key, label: COMPONENT_LABELS[key], weight: WEIGHTS[key], evaluated, ratio: r, points: r * WEIGHTS[key], note };
  });

  const total = breakdown.reduce((sum, c) => sum + c.points, 0);
  const dataCoverage = breakdown.filter((c) => c.evaluated).reduce((sum, c) => sum + c.weight, 0);
  const reasons = (Object.keys(WEIGHTS) as ComponentKey[]).flatMap((k) => factors[k].reasons ?? []);

  return {
    score: Math.max(0, Math.min(100, Math.round(total))),
    breakdown, matchedSkills: skills.matched, missingSkills: skills.missing,
    reasons: reasons.length ? reasons : ["No clear overlap found yet. Adding more skills, projects and preferences can help."],
    dataCoverage, limitedData: dataCoverage < LIMITED_DATA_THRESHOLD,
    limitedDataNotes: breakdown.filter((c) => !c.evaluated).map((c) => `${c.label}: ${c.note}`),
  };
}
