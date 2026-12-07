/** Email style choices. Both are plain templates (no AI model is used). */
export type EmailStyle = "professional" | "friendly";

/** A saved email draft. Stored in this browser only. */
export interface EmailDraft {
  id: string;
  startupId: string;
  companyName: string;
  style: EmailStyle;
  variant: number; // which wording variant was used (changes when the user presses Regenerate)
  subject: string;
  body: string;
  personalization: string[]; // plain-English reasons shown under "Why this email is personalized"
  reviewed: boolean; // true only when the user marked it reviewed and has not edited it since
  createdAt: string; // ISO timestamps
  updatedAt: string;
}

/** Tracker statuses. Contacted and Replied are only ever set by the user, never automatically. */
export const TRACKER_STATUSES = [
  "Draft", "Reviewed", "Test Sent", "Contacted", "Replied", "Interview", "Rejected", "Archived",
] as const;
export type TrackerStatus = (typeof TRACKER_STATUSES)[number];

/** One row of the outreach tracker. One entry is created per saved draft. */
export interface TrackerEntry {
  id: string;
  draftId: string; // the draft this entry was created for (the draft may since have been deleted)
  startupId: string;
  companyName: string;
  status: TrackerStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}
