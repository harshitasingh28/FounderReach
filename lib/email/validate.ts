/**
 * Email text checks. No React or browser code in this file, so both the web pages and the server API route can import it.
 */
export const LIMITS = { subject: 150, body: 5000 } as const;

export interface DraftErrors { subject?: string; body?: string }

/** Checks a subject and body before saving, reviewing or test-sending. */
export function validateEmailDraft(input: { subject: string; body: string }): { valid: boolean; errors: DraftErrors } {
  const errors: DraftErrors = {};
  const subject = input.subject ?? "";
  const body = input.body ?? "";
  if (!subject.trim()) errors.subject = "Enter a subject.";
  else if (/[\r\n]/.test(subject)) errors.subject = "The subject must be a single line.";
  else if (subject.length > LIMITS.subject) errors.subject = `Keep the subject under ${LIMITS.subject} characters.`;
  if (!body.trim()) errors.body = "Write the email body.";
  else if (body.length > LIMITS.body) errors.body = `Keep the body under ${LIMITS.body} characters.`;
  return { valid: Object.keys(errors).length === 0, errors };
}

/** Square-bracket placeholders still in the text, e.g. "[Your name]". They must be replaced before the email is used. */
export function unresolvedPlaceholders(value: string): string[] {
  return [...new Set(value.match(/\[[^\]\n]{1,40}\]/g) ?? [])];
}
