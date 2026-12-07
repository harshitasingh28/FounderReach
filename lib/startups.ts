import rawStartups from "@/data/startups.json";
import { isPlaceholderRecord, validateDataset } from "@/lib/validators/startup-validator";

/**
 * The ONLY place the app reads the startup dataset.
 * Swapping placeholder data for verified data means editing data/startups.json. No code changes.
 */
const report = validateDataset(rawStartups);

/** Every record that passed validation, including placeholders. */
export const startups = report.accepted;
export const datasetReport = report;
export const getStartupById = (id: string) => startups.find((s) => s.id === id);

/** Real records only. Placeholders are never recommended or shown as facts. */
export const realStartups = startups.filter((s) => !isPlaceholderRecord(s));
export const placeholderCount = startups.length - realStartups.length;
export const rejectedCount = report.rejected.length;
