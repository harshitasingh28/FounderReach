import { TRACKER_STATUSES, type TrackerEntry, type TrackerStatus } from "@/lib/types/email";
import { createListStore } from "@/lib/storage/list-store";

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown) => (typeof v === "string" ? v : "");
export const isStatus = (v: unknown): v is TrackerStatus => (TRACKER_STATUSES as readonly unknown[]).includes(v);

export function sanitizeEntry(raw: unknown): TrackerEntry | null {
  if (!isObject(raw) || !text(raw.id) || !text(raw.startupId)) return null;
  const now = new Date().toISOString();
  return {
    id: text(raw.id), draftId: text(raw.draftId), startupId: text(raw.startupId),
    companyName: text(raw.companyName) || "Unknown company", status: isStatus(raw.status) ? raw.status : "Draft",
    notes: text(raw.notes), createdAt: text(raw.createdAt) || now, updatedAt: text(raw.updatedAt) || now,
  };
}

export const trackerStore = createListStore<TrackerEntry>("founderreach:tracker:v1", sanitizeEntry);

export function createEntry(draft: { id: string; startupId: string; companyName: string }, now = new Date()): TrackerEntry {
  const stamp = now.toISOString();
  return { id: crypto.randomUUID(), draftId: draft.id, startupId: draft.startupId, companyName: draft.companyName, status: "Draft", notes: "", createdAt: stamp, updatedAt: stamp };
}

/** The user changes a status or note by hand. */
export function setStatus(list: TrackerEntry[], id: string, status: TrackerStatus, now = new Date()): TrackerEntry[] {
  if (!isStatus(status)) return list;
  return list.map((e) => (e.id === id ? { ...e, status, updatedAt: now.toISOString() } : e));
}
export function setNotes(list: TrackerEntry[], id: string, notes: string, now = new Date()): TrackerEntry[] {
  return list.map((e) => (e.id === id ? { ...e, notes: notes.slice(0, 2000), updatedAt: now.toISOString() } : e));
}
export const removeEntry = (list: TrackerEntry[], id: string) => list.filter((e) => e.id !== id);

/**
 * The ONLY automatic status changes. They are deliberately limited to the early steps of the workflow.
 * Nothing here can ever produce Contacted, Replied, Interview, Rejected or Archived: those are set by the user alone.
 */
export type WorkflowEvent = "reviewed" | "edited" | "test-sent";
export function statusAfter(event: WorkflowEvent, current: TrackerStatus): TrackerStatus {
  if (event === "reviewed") return current === "Draft" ? "Reviewed" : current;
  if (event === "edited") return current === "Reviewed" ? "Draft" : current;
  return current === "Draft" || current === "Reviewed" ? "Test Sent" : current;
}

export interface TrackerFilters { status: TrackerStatus | "all"; query: string }
export function filterEntries(list: TrackerEntry[], f: TrackerFilters): TrackerEntry[] {
  const q = f.query.trim().toLowerCase();
  return list
    .filter((e) => (f.status === "all" || e.status === f.status) && (!q || e.companyName.toLowerCase().includes(q)))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
