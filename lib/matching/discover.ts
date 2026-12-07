import type { CandidateProfile } from "@/lib/types/profile";
import type { Startup } from "@/lib/types/startup";
import { isPlaceholderRecord } from "@/lib/validators/startup-validator";
import { matchStartup, type MatchResult } from "@/lib/matching/match";
import { cityOf } from "@/lib/matching/normalize";

/** A startup plus its match. `match` is null when there is no saved profile to compare against. */
export interface ScoredStartup { startup: Startup; match: MatchResult | null }

const byName = (a: Startup, b: Startup) => a.companyName.localeCompare(b.companyName, "en", { sensitivity: "base" });

/** Placeholder records are never recommended. */
export const isRecommendable = (s: Startup) => !isPlaceholderRecord(s);

/**
 * Scores every real startup for the candidate and sorts best match first (ties: alphabetical).
 * With no profile, startups are returned alphabetically without scores.
 */
export function rankStartups(profile: CandidateProfile | null, startups: Startup[]): ScoredStartup[] {
  const real = startups.filter(isRecommendable);
  if (!profile) return real.sort(byName).map((startup) => ({ startup, match: null }));
  return real
    .map((startup) => ({ startup, match: matchStartup(profile, startup) }))
    .sort((a, b) => (b.match?.score ?? 0) - (a.match?.score ?? 0) || byName(a.startup, b.startup));
}

export type SortMode = "match" | "name";
export interface DiscoverFilters { query: string; sector: string; location: string; stage: string; sort: SortMode }
export const ALL = "all";
export const DEFAULT_FILTERS: DiscoverFilters = { query: "", sector: ALL, location: ALL, stage: ALL, sort: "match" };

/** Applies search, filters and sorting. "match" sort falls back to alphabetical when there are no scores. */
export function applyFilters(items: ScoredStartup[], f: DiscoverFilters): ScoredStartup[] {
  const q = f.query.trim().toLowerCase();
  const kept = items.filter(({ startup: s }) =>
    (!q || s.companyName.toLowerCase().includes(q)) &&
    (f.sector === ALL || s.sector === f.sector) &&
    (f.location === ALL || cityOf(s.headquarters) === f.location) &&
    (f.stage === ALL || s.startupStage === f.stage));
  const useScores = f.sort === "match" && kept.every((i) => i.match !== null);
  return [...kept].sort((a, b) =>
    useScores ? (b.match?.score ?? 0) - (a.match?.score ?? 0) || byName(a.startup, b.startup) : byName(a.startup, b.startup));
}

/** The values offered in each filter dropdown, taken from the real data. */
export function filterOptions(items: ScoredStartup[]) {
  const uniq = (values: string[]) => [...new Set(values.filter((v) => v.trim()))].sort((a, b) => a.localeCompare(b));
  return {
    sectors: uniq(items.map((i) => i.startup.sector)),
    locations: uniq(items.map((i) => cityOf(i.startup.headquarters))),
    stages: uniq(items.map((i) => i.startup.startupStage)),
  };
}
