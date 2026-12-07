import type { EmailDraft, EmailStyle } from "@/lib/types/email";
import type { Startup } from "@/lib/types/startup";
import { createListStore, type WriteResult } from "@/lib/storage/list-store";
import type { GeneratedEmail } from "@/lib/email/generate";

// Re-exported so existing imports keep working. The code lives in validate.ts so server code can use it without React.
export { LIMITS, unresolvedPlaceholders, validateEmailDraft, type DraftErrors } from "@/lib/email/validate";

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown) => (typeof v === "string" ? v : "");

/** Turns one saved item into a safe EmailDraft, or null if it is unusable. Never throws. */
export function sanitizeDraft(raw: unknown): EmailDraft | null {
  if (!isObject(raw) || !text(raw.id) || !text(raw.startupId)) return null;
  const now = new Date().toISOString();
  return {
    id: text(raw.id), startupId: text(raw.startupId), companyName: text(raw.companyName) || "Unknown company",
    style: raw.style === "friendly" ? "friendly" : "professional",
    variant: typeof raw.variant === "number" && raw.variant >= 0 ? Math.floor(raw.variant) : 0,
    subject: text(raw.subject), body: text(raw.body),
    personalization: Array.isArray(raw.personalization) ? raw.personalization.filter((p): p is string => typeof p === "string") : [],
    reviewed: raw.reviewed === true,
    createdAt: text(raw.createdAt) || now, updatedAt: text(raw.updatedAt) || now,
  };
}

export const draftStore = createListStore<EmailDraft>("founderreach:drafts:v1", sanitizeDraft);

export function newDraft(startup: Startup, email: GeneratedEmail, style: EmailStyle, variant: number, now = new Date()): EmailDraft {
  const stamp = now.toISOString();
  return {
    id: crypto.randomUUID(), startupId: startup.id, companyName: startup.companyName, style, variant,
    subject: email.subject, body: email.body, personalization: email.personalization, reviewed: false, createdAt: stamp, updatedAt: stamp,
  };
}

export type DraftStore = { read: () => EmailDraft[]; write: (items: EmailDraft[]) => WriteResult };

/** Insert a draft, or replace the one with the same id. Newest edits first. */
export function upsertDraft(list: EmailDraft[], draft: EmailDraft): EmailDraft[] {
  return [draft, ...list.filter((d) => d.id !== draft.id)];
}
export const removeDraft = (list: EmailDraft[], id: string) => list.filter((d) => d.id !== id);
