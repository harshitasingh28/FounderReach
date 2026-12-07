import { describe, expect, it } from "vitest";
import { TRACKER_STATUSES, type TrackerEntry, type TrackerStatus } from "@/lib/types/email";
import { createEntry, filterEntries, removeEntry, sanitizeEntry, setNotes, setStatus, statusAfter, type WorkflowEvent } from "./tracker";

const entry = (over: Partial<TrackerEntry> = {}): TrackerEntry => ({
  ...createEntry({ id: "d1", startupId: "s1", companyName: "Alpha" }, new Date("2026-01-01T00:00:00Z")), id: "e1", ...over,
});

describe("tracker entries", () => {
  it("lists exactly the eight agreed statuses", () => {
    expect([...TRACKER_STATUSES]).toEqual(["Draft", "Reviewed", "Test Sent", "Contacted", "Replied", "Interview", "Rejected", "Archived"]);
  });
  it("a new entry starts as Draft with empty notes", () => {
    expect(entry()).toMatchObject({ status: "Draft", notes: "", companyName: "Alpha", draftId: "d1" });
  });
  it("updates a status and the date, leaving other entries alone", () => {
    const list = [entry(), entry({ id: "e2", companyName: "Beta" })];
    const next = setStatus(list, "e1", "Contacted", new Date("2026-02-01T00:00:00Z"));
    expect(next[0]).toMatchObject({ status: "Contacted", updatedAt: "2026-02-01T00:00:00.000Z" });
    expect(next[1].status).toBe("Draft");
  });
  it("ignores an invalid status", () => {
    expect(setStatus([entry()], "e1", "Hired" as TrackerStatus)[0].status).toBe("Draft");
  });
  it("edits notes (capped in length) and removes entries", () => {
    expect(setNotes([entry()], "e1", "Follow up on Monday")[0].notes).toBe("Follow up on Monday");
    expect(setNotes([entry()], "e1", "x".repeat(3000))[0].notes).toHaveLength(2000);
    expect(removeEntry([entry(), entry({ id: "e2" })], "e1").map((e) => e.id)).toEqual(["e2"]);
  });
  it("repairs bad saved data", () => {
    expect(sanitizeEntry(null)).toBeNull();
    expect(sanitizeEntry({ id: "1", startupId: "s", status: "Hired" })?.status).toBe("Draft");
  });
});

describe("filterEntries", () => {
  const list = [
    entry({ id: "a", companyName: "Alpha Pay", status: "Draft", updatedAt: "2026-01-01T00:00:00.000Z" }),
    entry({ id: "b", companyName: "Beta Labs", status: "Replied", updatedAt: "2026-03-01T00:00:00.000Z" }),
    entry({ id: "c", companyName: "Gamma Pay", status: "Replied", updatedAt: "2026-02-01T00:00:00.000Z" }),
  ];
  it("filters by status", () => expect(filterEntries(list, { status: "Replied", query: "" }).map((e) => e.id)).toEqual(["b", "c"]));
  it("searches by startup name, ignoring case", () => expect(filterEntries(list, { status: "all", query: " pay " }).map((e) => e.id)).toEqual(["c", "a"]));
  it("combines both and sorts newest first", () => {
    expect(filterEntries(list, { status: "Replied", query: "pay" }).map((e) => e.id)).toEqual(["c"]);
    expect(filterEntries(list, { status: "all", query: "" }).map((e) => e.id)).toEqual(["b", "c", "a"]);
  });
  it("returns nothing when nothing matches", () => expect(filterEntries(list, { status: "Interview", query: "" })).toEqual([]));
});

describe("automatic status changes (safety)", () => {
  const events: WorkflowEvent[] = ["reviewed", "edited", "test-sent"];
  const never: TrackerStatus[] = ["Contacted", "Replied", "Interview", "Rejected", "Archived"];

  it("no automatic event can ever produce Contacted, Replied, Interview, Rejected or Archived", () => {
    for (const from of ["Draft", "Reviewed", "Test Sent"] as TrackerStatus[]) {
      for (const event of events) expect(never).not.toContain(statusAfter(event, from));
    }
  });
  it("never changes a status the user set to a later stage", () => {
    for (const from of never) for (const event of events) expect(statusAfter(event, from)).toBe(from);
  });
  it("follows the expected early-stage steps", () => {
    expect(statusAfter("reviewed", "Draft")).toBe("Reviewed");
    expect(statusAfter("edited", "Reviewed")).toBe("Draft");
    expect(statusAfter("test-sent", "Reviewed")).toBe("Test Sent");
    expect(statusAfter("test-sent", "Draft")).toBe("Test Sent");
    expect(statusAfter("reviewed", "Test Sent")).toBe("Test Sent");
  });
});
