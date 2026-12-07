import {
  EMAIL_VERIFICATION_STATUSES, SUGGESTED_SECTORS, SUGGESTED_STAGES, type Startup,
} from "@/lib/types/startup";

/** Any value containing this exact word marks a record as a stand-in, not real data. */
export const PLACEHOLDER = "PLACEHOLDER";

export interface ValidationResult {
  valid: boolean; // false if there is at least one error
  isPlaceholder: boolean; // true if the record still contains placeholder values
  errors: string[]; // problems that reject the record
  warnings: string[]; // things to double check, but not rejected
}

export interface ValidateOptions {
  /** Set to false ("strict") to reject placeholder records, e.g. before deploying real data. Default: true. */
  allowPlaceholders?: boolean;
  /** Used for the "date is not in the future" check. Mainly useful in tests. */
  now?: Date;
}

const REQUIRED_TEXT_FIELDS = [
  "id", "companyName", "description", "website", "sector", "headquarters",
  "startupStage", "founderName", "founderRole", "sourceNotes",
] as const;

const KNOWN_FIELDS = new Set<string>([
  ...REQUIRED_TEXT_FIELDS, "founderLinkedIn", "founderEmail", "emailVerificationStatus",
  "skills", "sourceUrls", "lastVerifiedAt",
]);

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isNonEmptyString = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const hasPlaceholderText = (v: string) => v.includes(PLACEHOLDER);

/** Checks the text looks like an email. This is syntax only: it does NOT prove the mailbox exists. */
export function isValidEmailSyntax(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** Is the value a valid calendar date written as YYYY-MM-DD? */
function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** True if any text anywhere inside the record contains PLACEHOLDER, or the id starts with "placeholder-". */
export function isPlaceholderRecord(record: unknown): boolean {
  if (typeof record === "string") return hasPlaceholderText(record);
  if (Array.isArray(record)) return record.some(isPlaceholderRecord);
  if (isObject(record)) {
    if (typeof record.id === "string" && record.id.startsWith("placeholder-")) return true;
    return Object.values(record).some(isPlaceholderRecord);
  }
  return false;
}

/** Validate ONE record. Never throws: bad input just produces errors. */
export function validateStartup(record: unknown, options: ValidateOptions = {}): ValidationResult {
  const { allowPlaceholders = true, now = new Date() } = options;
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!isObject(record)) {
    return { valid: false, isPlaceholder: false, errors: ["Record must be an object."], warnings };
  }

  const isPlaceholder = isPlaceholderRecord(record);
  if (isPlaceholder && !allowPlaceholders) {
    errors.push("Record still contains PLACEHOLDER values (strict mode).");
  }

  // 1. Required text fields
  for (const field of REQUIRED_TEXT_FIELDS) {
    if (!isNonEmptyString(record[field])) errors.push(`"${field}" is required and must be non-empty text.`);
  }

  // 2. id must be a slug so it is safe in URLs like /founder/[id]
  if (isNonEmptyString(record.id) && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(record.id)) {
    errors.push(`"id" must be a lowercase slug such as "example-company" (got "${record.id}").`);
  }

  // 3. website: a real http(s) URL, unless it is still a placeholder
  if (isNonEmptyString(record.website) && !hasPlaceholderText(record.website) && !isHttpUrl(record.website)) {
    errors.push(`"website" must be an http(s) URL (got "${record.website}").`);
  }

  // 4. sourceUrls: must exist and be a non-empty array of URLs (or placeholders)
  if (!Array.isArray(record.sourceUrls) || record.sourceUrls.length === 0) {
    errors.push('"sourceUrls" must be a non-empty array.');
  } else {
    record.sourceUrls.forEach((url, i) => {
      if (!isNonEmptyString(url)) errors.push(`"sourceUrls[${i}]" must be non-empty text.`);
      else if (!hasPlaceholderText(url) && !isHttpUrl(url)) errors.push(`"sourceUrls[${i}]" is not an http(s) URL ("${url}").`);
    });
  }

  // 5. skills: an array of text
  if (!Array.isArray(record.skills) || !record.skills.every(isNonEmptyString)) {
    errors.push('"skills" must be an array of non-empty text.');
  } else if (record.skills.length === 0) {
    warnings.push('"skills" is empty, so this startup cannot be matched on skills.');
  }

  // 6. founderLinkedIn: null or a URL
  const linkedIn = record.founderLinkedIn;
  if (linkedIn !== null && (!isNonEmptyString(linkedIn) || (!hasPlaceholderText(linkedIn) && !isHttpUrl(linkedIn)))) {
    errors.push('"founderLinkedIn" must be null or an http(s) URL.');
  }

  // 7. founderEmail: null, or valid syntax
  const email = record.founderEmail;
  if (email !== null) {
    if (!isNonEmptyString(email) || !isValidEmailSyntax(email)) {
      errors.push('"founderEmail" must be null or a valid email address.');
    } else if (record.emailVerificationStatus === "unknown") {
      warnings.push('"founderEmail" is present but unverified. Label it as unverified in the UI.');
    }
  }

  // 8. emailVerificationStatus must be allowed, and cannot claim more than the data supports
  const status = record.emailVerificationStatus;
  if (!(EMAIL_VERIFICATION_STATUSES as readonly unknown[]).includes(status)) {
    errors.push(`"emailVerificationStatus" must be one of: ${EMAIL_VERIFICATION_STATUSES.join(", ")}.`);
  } else if (email === null && status !== "unknown") {
    errors.push('"emailVerificationStatus" must be "unknown" when founderEmail is null.');
  }

  // 9. lastVerifiedAt: null or a real past/present date; never set on a placeholder
  const verifiedAt = record.lastVerifiedAt;
  if (verifiedAt !== null) {
    if (!isNonEmptyString(verifiedAt) || !isIsoDate(verifiedAt)) {
      errors.push('"lastVerifiedAt" must be null or a real date written as YYYY-MM-DD.');
    } else if (new Date(`${verifiedAt}T00:00:00Z`).getTime() > now.getTime()) {
      errors.push('"lastVerifiedAt" cannot be in the future.');
    } else if (isPlaceholder) {
      errors.push('"lastVerifiedAt" must be null on a placeholder record (nothing was actually checked).');
    }
  }
  if (status === "verified" && verifiedAt === null) {
    errors.push('"emailVerificationStatus" is "verified" but "lastVerifiedAt" is null.');
  }

  // 10. Catch typos such as "founderEmial"
  for (const key of Object.keys(record)) {
    if (!KNOWN_FIELDS.has(key)) warnings.push(`Unknown field "${key}" will be ignored.`);
  }

  // 11. Soft checks: unusual sector/stage values are allowed but flagged
  if (isNonEmptyString(record.sector) && !hasPlaceholderText(record.sector) && !(SUGGESTED_SECTORS as readonly string[]).includes(record.sector)) {
    warnings.push(`Sector "${record.sector}" is not in the suggested list.`);
  }
  if (isNonEmptyString(record.startupStage) && !hasPlaceholderText(record.startupStage) && !(SUGGESTED_STAGES as readonly string[]).includes(record.startupStage)) {
    warnings.push(`Stage "${record.startupStage}" is not in the suggested list.`);
  }

  return { valid: errors.length === 0, isPlaceholder, errors, warnings };
}

export interface RejectedRecord {
  index: number;
  id: string | null;
  errors: string[];
}

export interface DatasetReport {
  accepted: Startup[]; // records that passed (the app only ever uses these)
  rejected: RejectedRecord[]; // records that failed, with reasons
  placeholderCount: number; // how many accepted records are still placeholders
  warnings: string[];
}

/** Validate a whole startups.json. Also rejects duplicate ids. */
export function validateDataset(records: unknown, options: ValidateOptions = {}): DatasetReport {
  const report: DatasetReport = { accepted: [], rejected: [], placeholderCount: 0, warnings: [] };
  if (!Array.isArray(records)) {
    report.rejected.push({ index: -1, id: null, errors: ["Dataset must be a JSON array of records."] });
    return report;
  }

  const seenIds = new Set<string>();
  records.forEach((record, index) => {
    const result = validateStartup(record, options);
    const id = isObject(record) && typeof record.id === "string" ? record.id : null;
    const errors = [...result.errors];

    if (id !== null) {
      if (seenIds.has(id)) errors.push(`Duplicate id "${id}".`);
      seenIds.add(id);
    }

    if (errors.length > 0) {
      report.rejected.push({ index, id, errors });
      return;
    }
    report.accepted.push(record as Startup);
    if (result.isPlaceholder) report.placeholderCount += 1;
    result.warnings.forEach((w) => report.warnings.push(`${id ?? `#${index}`}: ${w}`));
  });
  return report;
}
