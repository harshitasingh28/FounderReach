import type { EmailDraft } from "@/lib/types/email";
import type { TrackerEntry } from "@/lib/types/email";
import type { WriteResult } from "@/lib/storage/list-store";
import { draftStore, removeDraft, upsertDraft, unresolvedPlaceholders, validateEmailDraft } from "@/lib/email/drafts";
import { createEntry, statusAfter, trackerStore, type WorkflowEvent } from "@/lib/tracker/tracker";

/** The two stores. Passed in so tests can use in-memory ones. */
export interface Stores {
  drafts: { read: () => EmailDraft[]; write: (items: EmailDraft[]) => WriteResult };
  tracker: { read: () => TrackerEntry[]; write: (items: TrackerEntry[]) => WriteResult };
}
export const browserStores: Stores = { drafts: draftStore, tracker: trackerStore };

const fail = (error: string): WriteResult => ({ ok: false, error });

/** Moves the tracker entry for a draft along one automatic step (if the draft has an entry). */
function advance(stores: Stores, draftId: string, event: WorkflowEvent, now: Date): WriteResult {
  const entries = stores.tracker.read();
  const next = entries.map((e) => (e.draftId === draftId ? { ...e, status: statusAfter(event, e.status), updatedAt: now.toISOString() } : e));
  return stores.tracker.write(next);
}

/**
 * Saves a draft (new or existing). A new draft gets a tracker entry with status "Draft".
 * If the text changed, the draft is no longer "reviewed".
 */
export function saveDraft(stores: Stores, draft: EmailDraft, now = new Date()): WriteResult {
  const check = validateEmailDraft(draft);
  if (!check.valid) return fail(Object.values(check.errors)[0] ?? "Invalid draft.");
  const existing = stores.drafts.read().find((d) => d.id === draft.id);
  const changed = !existing || existing.subject !== draft.subject || existing.body !== draft.body;
  const toSave: EmailDraft = {
    ...draft, updatedAt: now.toISOString(), createdAt: existing?.createdAt ?? draft.createdAt,
    reviewed: changed ? false : draft.reviewed,
  };
  const written = stores.drafts.write(upsertDraft(stores.drafts.read(), toSave));
  if (!written.ok) return written;

  const entries = stores.tracker.read();
  if (!entries.some((e) => e.draftId === draft.id)) return stores.tracker.write([createEntry(toSave, now), ...entries]);
  return changed ? advance(stores, draft.id, "edited", now) : { ok: true };
}

/** The user marks a saved draft as reviewed. Refused if the text is invalid or still has [placeholders]. */
export function markReviewed(stores: Stores, draftId: string, now = new Date()): WriteResult {
  const draft = stores.drafts.read().find((d) => d.id === draftId);
  if (!draft) return fail("Save the draft before marking it as reviewed.");
  const check = validateEmailDraft(draft);
  if (!check.valid) return fail(Object.values(check.errors)[0] ?? "Invalid draft.");
  const left = unresolvedPlaceholders(`${draft.subject}\n${draft.body}`);
  if (left.length) return fail(`Replace ${left.join(", ")} before marking this as reviewed.`);
  const written = stores.drafts.write(upsertDraft(stores.drafts.read(), { ...draft, reviewed: true, updatedAt: now.toISOString() }));
  return written.ok ? advance(stores, draftId, "reviewed", now) : written;
}

/** Call only after the server confirmed the SMTP server accepted a test email. */
export function recordTestSent(stores: Stores, draftId: string, now = new Date()): WriteResult {
  return advance(stores, draftId, "test-sent", now);
}

/** Deletes a draft. Its tracker entry is kept (the user may have notes on it) and shows "draft deleted". */
export function deleteDraft(stores: Stores, draftId: string): WriteResult {
  return stores.drafts.write(removeDraft(stores.drafts.read(), draftId));
}
