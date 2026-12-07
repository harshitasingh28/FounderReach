import { describe, expect, it } from "vitest";
import { ALL, DEFAULT_FILTERS, applyFilters, filterOptions, rankStartups } from "./discover";
import { fakeProfile, fakeStartup, placeholderStartups } from "./fixtures";

const strong = fakeStartup({ id: "strong", companyName: "Zeta Pay" });
const weak = fakeStartup({ id: "weak", companyName: "Alpha Health", sector: "HealthTech", headquarters: "Mumbai, Maharashtra", startupStage: "Series A", skills: ["Cobol"], description: "Clinic software." });
const mid = fakeStartup({ id: "mid", companyName: "Mid Dev", sector: "SaaS", headquarters: "Pune, Maharashtra", startupStage: "Seed", skills: ["React", "Cobol"] });
const all = [weak, strong, mid];

describe("rankStartups", () => {
  it("excludes placeholder records", () => {
    const placeholders = placeholderStartups();
    expect(rankStartups(fakeProfile(), placeholders)).toEqual([]);
    expect(rankStartups(fakeProfile(), [...placeholders, strong]).map((i) => i.startup.id)).toEqual(["strong"]);
  });

  it("excludes a record that is only partly placeholder", () => {
    expect(rankStartups(fakeProfile(), [fakeStartup({ description: "PLACEHOLDER: describe me" })])).toEqual([]);
  });

  it("sorts best match first and breaks ties alphabetically", () => {
    const ids = rankStartups(fakeProfile(), all).map((i) => i.startup.id);
    expect(ids[0]).toBe("strong");
    expect(ids[ids.length - 1]).toBe("weak");
    const tie = rankStartups(fakeProfile(), [fakeStartup({ id: "b", companyName: "Bravo" }), fakeStartup({ id: "a", companyName: "Alpha" })]);
    expect(tie.map((i) => i.startup.companyName)).toEqual(["Alpha", "Bravo"]);
  });

  it("returns alphabetical, unscored results when there is no profile", () => {
    const ranked = rankStartups(null, all);
    expect(ranked.map((i) => i.startup.companyName)).toEqual(["Alpha Health", "Mid Dev", "Zeta Pay"]);
    expect(ranked.every((i) => i.match === null)).toBe(true);
  });

  it("returns an empty list for an empty dataset", () => {
    expect(rankStartups(fakeProfile(), [])).toEqual([]);
  });
});

describe("applyFilters", () => {
  const items = rankStartups(fakeProfile(), all);
  const names = (f: Partial<typeof DEFAULT_FILTERS>) => applyFilters(items, { ...DEFAULT_FILTERS, ...f }).map((i) => i.startup.companyName);

  it("returns everything with default filters, best match first", () => {
    expect(names({})[0]).toBe("Zeta Pay");
    expect(names({})).toHaveLength(3);
  });
  it("searches by startup name, ignoring case and spaces at the ends", () => {
    expect(names({ query: "  zETa " })).toEqual(["Zeta Pay"]);
    expect(names({ query: "nothing like this" })).toEqual([]);
  });
  it("filters by sector, location (city) and stage", () => {
    expect(names({ sector: "HealthTech" })).toEqual(["Alpha Health"]);
    expect(names({ location: "Pune" })).toEqual(["Mid Dev"]);
    expect(names({ stage: "Series A" })).toEqual(["Alpha Health"]);
    expect(names({ stage: "Seed" }).sort()).toEqual(["Mid Dev", "Zeta Pay"]);
  });
  it("combines filters", () => {
    expect(names({ stage: "Seed", sector: "SaaS" })).toEqual(["Mid Dev"]);
    expect(names({ stage: "Seed", sector: "HealthTech" })).toEqual([]);
  });
  it("sorts alphabetically on request", () => {
    expect(names({ sort: "name" })).toEqual(["Alpha Health", "Mid Dev", "Zeta Pay"]);
  });
  it("sorts by score descending", () => {
    const scores = applyFilters(items, { ...DEFAULT_FILTERS, sort: "match" }).map((i) => i.match!.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });
  it("falls back to alphabetical when there are no scores", () => {
    const unscored = rankStartups(null, all);
    expect(applyFilters(unscored, { ...DEFAULT_FILTERS, sort: "match" }).map((i) => i.startup.companyName)).toEqual(["Alpha Health", "Mid Dev", "Zeta Pay"]);
  });
  it("treats ALL as no filter", () => {
    expect(names({ sector: ALL, location: ALL, stage: ALL })).toHaveLength(3);
  });
});

describe("filterOptions", () => {
  it("lists the distinct, sorted values found in the real data", () => {
    expect(filterOptions(rankStartups(null, all))).toEqual({
      sectors: ["FinTech", "HealthTech", "SaaS"], locations: ["Bengaluru", "Mumbai", "Pune"], stages: ["Seed", "Series A"],
    });
  });
});
