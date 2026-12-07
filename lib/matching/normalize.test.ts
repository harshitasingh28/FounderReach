import { describe, expect, it } from "vitest";
import { areaKey, cityOf, containsTerm, sectorIds, skillKey, stageKey } from "./normalize";

describe("normalize helpers", () => {
  it("skillKey treats spelling variants as one skill but keeps different skills apart", () => {
    expect(skillKey("ReactJS")).toBe(skillKey("react"));
    expect(skillKey("Node.js")).toBe(skillKey("node js"));
    expect(skillKey("React")).not.toBe(skillKey("React Native"));
    expect(skillKey("Java")).not.toBe(skillKey("JavaScript"));
  });
  it("containsTerm matches whole words only", () => {
    expect(containsTerm("send an email", "ai")).toBe(false);
    expect(containsTerm("an ai tool", "ai")).toBe(true);
    expect(containsTerm("machine learning models", "machine learning")).toBe(true);
    expect(containsTerm("", "ai")).toBe(false);
  });
  it("areaKey updates old city names and groups Delhi NCR", () => {
    expect(areaKey("Bangalore")).toBe("bengaluru");
    expect(areaKey("Gurgaon")).toBe(areaKey("Noida"));
    expect(areaKey("Pune")).toBe("pune");
  });
  it("stageKey reads common spellings and rejects unknown text", () => {
    expect(stageKey("Pre-seed")).toBe("preseed");
    expect(stageKey("Series A")).toBe("seriesa");
    expect(stageKey("Series D")).toBe("seriesc+");
    expect(stageKey("Unknown")).toBeNull();
    expect(stageKey("whenever")).toBeNull();
  });
  it("sectorIds understands multi-sector strings", () => {
    expect(sectorIds("AI / Developer Tools").sort()).toEqual(["ai", "devtools"]);
    expect(sectorIds("Space Mining")).toEqual([]);
  });
  it("cityOf takes the first part of a headquarters string", () => {
    expect(cityOf("Bengaluru, Karnataka, India")).toBe("Bengaluru");
  });
});
