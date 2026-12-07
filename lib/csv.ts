import type { Startup } from "@/lib/types/startup";

/** CSV column order. Typed with keyof Startup, so a misspelt column is a compile error. */
export const STARTUP_CSV_COLUMNS: (keyof Startup)[] = [
  "id", "companyName", "description", "website", "sector", "headquarters", "startupStage",
  "founderName", "founderRole", "founderLinkedIn", "founderEmail", "emailVerificationStatus",
  "skills", "sourceUrls", "sourceNotes", "lastVerifiedAt",
];

/** Wrap in quotes (and double any quotes inside) if the text has a comma, quote or line break. */
function escapeCell(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function toCell(value: Startup[keyof Startup]): string {
  if (value === null) return ""; // unknown stays empty, never invented
  if (Array.isArray(value)) return escapeCell(value.join(" | ")); // " | " because skills may contain commas
  return escapeCell(String(value));
}

/** Convert startups to CSV text. Starts with a BOM so Excel reads non-English characters correctly. */
export function startupsToCsv(startups: Startup[]): string {
  const header = STARTUP_CSV_COLUMNS.join(",");
  const rows = startups.map((s) => STARTUP_CSV_COLUMNS.map((col) => toCell(s[col])).join(","));
  return "\uFEFF" + [header, ...rows].join("\r\n") + "\r\n";
}
