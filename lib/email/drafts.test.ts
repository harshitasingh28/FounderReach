import { describe, expect, it } from "vitest";
import type { EmailDraft, TrackerEntry } from "@/lib/types/email";
import { createListStore } from "@/lib/storage/list-store";
import { fakeProfile, fakeStartup } from "@/lib/matching/fixtures";
import { sanitizeEntry } from "@/lib/tracker/tracker";
import { generateEmail } from "./generate";
import { newDraft, sanitizeDraft, unresolvedPlaceholders, validateEmailDraft } from "./drafts";
import { deleteDraft, markReviewed, recordTestSent, saveDraft, type Stores } from "./workflow";

/** An in-memory stand-in for the browser's localStorage. */
function memoryStorage(failWrites = false): Storage {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => { if (failWrites) throw new Error("quota exceeded"); data.set(k, v); },
    removeItem: (k) => void data.delete(k), clear: () => data.clear(), key: () => null, get length() { return data.size; },
  };
}
const makeStores = (storage = memoryStorage()): Stores => ({
  drafts: createListStore<EmailDraft>("t:drafts", sanitizeDraft, () => storage),
  tracker: createListStore<TrackerEntry>("t:tracker", sanitizeEntry, () => storage),
});
const startup = fakeStartup();
const sample = () => newDraft(startup, generateEmail(fakeProfile(), startup, "professional"), "professional", 0);

describe("validateEmailDraft", () => {
  it("accepts a normal subject and body", () => expect(validateEmailDraft({ subject: "Hello", body: "Hi there" }).valid).toBe(true));
  it("rejects an empty or blank subject and body", () => {
    expect(validateEmailDraft({ subject: "", body: "x" }).errors.subject).toBeDefined();
    expect(validateEmailDraft({ subject: "   ", body: "x" }).errors.subject).toBeDefined();
    expect(validateEmailDraft({ subject: "x", body: "" }).errors.body).toBeDefined();
    expect(validateEmailDraft({ subject: "x", body: " \n " }).errors.body).toBeDefined();
  });
  it("rejects a subject with a line break (header injection) and over-long text", () => {
    expect(validateEmailDraft({ subject: "Hi\r\nBcc: a@b.com", body: "x" }).errors.subject).toBeDefined();
    expect(validateEmailDraft({ subject: "x".repeat(151), body: "x" }).errors.subject).toBeDefined();
    expect(validateEmailDraft({ subject: "x", body: "y".repeat(5001) }).errors.body).toBeDefined();
  });
});

describe("unresolvedPlaceholders / sanitizeDraft", () => {
  it("finds square-bracket placeholders", () => {
    expect(unresolvedPlaceholders("Hi [Your name] and [Your name], see [link]")).toEqual(["[Your name]", "[link]"]);
    expect(unresolvedPlaceholders("No placeholders here")).toEqual([]);
  });
  it("drops junk and repairs partial data", () => {
    expect(sanitizeDraft(null)).toBeNull();
    expect(sanitizeDraft({ id: "1" })).toBeNull();
    const d = sanitizeDraft({ id: "1", startupId: "s", subject: 5, style: "weird", variant: -3 })!;
    expect(d).toMatchObject({ subject: "", style: "professional", variant: 0, reviewed: false });
  });
});

describe("saving drafts (persistence)", () => {
  it("saves a new draft, creates a tracker entry with status Draft, and survives a 'reload'", () => {
    const storage = memoryStorage();
    const stores = makeStores(storage);
    const draft = sample();
    expect(saveDraft(stores, draft).ok).toBe(true);
    const reloaded = makeStores(storage); // a fresh store reading the same storage, like a page reload
    expect(reloaded.drafts.read()).toHaveLength(1);
    expect(reloaded.drafts.read()[0]).toMatchObject({ id: draft.id, companyName: "Test Startup", subject: draft.subject });
    expect(reloaded.tracker.read()).toHaveLength(1);
    expect(reloaded.tracker.read()[0]).toMatchObject({ draftId: draft.id, status: "Draft", companyName: "Test Startup" });
  });

  it("updates an existing draft instead of adding another", () => {
    const stores = makeStores();
    const draft = sample();
    saveDraft(stores, draft, new Date("2026-01-01T00:00:00Z"));
    saveDraft(stores, { ...draft, body: "A new body" }, new Date("2026-01-02T00:00:00Z"));
    expect(stores.drafts.read()).toHaveLength(1);
    expect(stores.tracker.read()).toHaveLength(1);
    const saved = stores.drafts.read()[0];
    expect(saved.body).toBe("A new body");
    expect(saved.createdAt).toBe(draft.createdAt);
    expect(saved.updatedAt).toBe("2026-01-02T00:00:00.000Z");
  });

  it("refuses to save an empty subject or body and writes nothing", () => {
    const stores = makeStores();
    expect(saveDraft(stores, { ...sample(), subject: "" }).ok).toBe(false);
    expect(saveDraft(stores, { ...sample(), body: "  " }).ok).toBe(false);
    expect(stores.drafts.read()).toEqual([]);
    expect(stores.tracker.read()).toEqual([]);
  });

  it("deletes a draft but keeps its tracker entry", () => {
    const stores = makeStores();
    const draft = sample();
    saveDraft(stores, draft);
    expect(deleteDraft(stores, draft.id).ok).toBe(true);
    expect(stores.drafts.read()).toEqual([]);
    expect(stores.tracker.read()).toHaveLength(1);
  });

  it("copes with corrupted saved data and blocked storage", () => {
    const storage = memoryStorage();
    storage.setItem("t:drafts", "{not json");
    expect(makeStores(storage).drafts.read()).toEqual([]);
    storage.setItem("t:drafts", JSON.stringify([{ id: "1", startupId: "s", subject: "a", body: "b" }, "junk", null]));
    expect(makeStores(storage).drafts.read()).toHaveLength(1);
    const blocked = makeStores(memoryStorage(true));
    expect(saveDraft(blocked, sample()).ok).toBe(false);
  });
});

describe("review and test-sent workflow", () => {
  it("marking reviewed needs a saved draft, then moves the tracker to Reviewed", () => {
    const stores = makeStores();
    const draft = sample();
    expect(markReviewed(stores, draft.id).ok).toBe(false);
    saveDraft(stores, draft);
    expect(markReviewed(stores, draft.id).ok).toBe(true);
    expect(stores.drafts.read()[0].reviewed).toBe(true);
    expect(stores.tracker.read()[0].status).toBe("Reviewed");
  });

  it("will not mark a draft reviewed while a [placeholder] remains", () => {
    const stores = makeStores();
    const draft = { ...sample(), body: "Best regards,\n[Your name]" };
    saveDraft(stores, draft);
    const result = markReviewed(stores, draft.id);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toContain("[Your name]");
    expect(stores.tracker.read()[0].status).toBe("Draft");
  });

  it("editing a reviewed draft clears the review and returns the tracker to Draft", () => {
    const stores = makeStores();
    const draft = sample();
    saveDraft(stores, draft);
    markReviewed(stores, draft.id);
    saveDraft(stores, { ...stores.drafts.read()[0], body: "Edited after review" });
    expect(stores.drafts.read()[0].reviewed).toBe(false);
    expect(stores.tracker.read()[0].status).toBe("Draft");
  });

  it("a test send moves Draft or Reviewed to Test Sent, but never overrides a later status", () => {
    const stores = makeStores();
    const draft = sample();
    saveDraft(stores, draft);
    recordTestSent(stores, draft.id);
    expect(stores.tracker.read()[0].status).toBe("Test Sent");
    stores.tracker.write(stores.tracker.read().map((e) => ({ ...e, status: "Replied" as const })));
    recordTestSent(stores, draft.id);
    expect(stores.tracker.read()[0].status).toBe("Replied");
  });
});
