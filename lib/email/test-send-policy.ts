import { validateEmailDraft } from "@/lib/email/validate";
import { isValidEmailSyntax } from "@/lib/validators/startup-validator";

/**
 * Server-side rules for the "send a test email" feature. These run on the server, so changing the web page cannot bypass them.
 *  - The ONLY recipients allowed are the addresses in TEST_EMAIL_ALLOWLIST (the user's own addresses).
 *  - One recipient per request. No lists, no bulk sending.
 *  - Any address that appears as a founder email in the dataset is always refused.
 *  - If SMTP is not configured, nothing is sent and the answer is "SMTP not configured."
 */

export interface SmtpConfig { host: string; port: number; secure: boolean; user: string; pass: string; from: string }
export type Env = Record<string, string | undefined>;

export type PolicyResult =
  | { ok: true; to: string; subject: string; body: string; smtp: SmtpConfig }
  | { ok: false; status: number; message: string };

const deny = (status: number, message: string): PolicyResult => ({ ok: false, status, message });
export const normalizeEmail = (e: string) => e.trim().toLowerCase();

/** "a@x.com, B@y.com" becomes ["a@x.com", "b@y.com"]. Invalid entries are ignored. */
export function parseAllowlist(raw: string | undefined): string[] {
  return (raw ?? "").split(/[,;\s]+/).map(normalizeEmail).filter((e) => e && isValidEmailSyntax(e));
}

/** Reads SMTP settings from environment variables. Returns null unless host and from-address are set. */
export function readSmtpConfig(env: Env): SmtpConfig | null {
  const host = env.SMTP_HOST?.trim();
  const from = (env.SMTP_FROM || env.SMTP_USER || "").trim();
  if (!host || !from) return null;
  const port = Number(env.SMTP_PORT) || 587;
  return { host, port, secure: env.SMTP_SECURE === "true" || port === 465, user: env.SMTP_USER?.trim() ?? "", pass: env.SMTP_PASS ?? "", from };
}

export function checkTestSend(
  input: { to?: unknown; subject?: unknown; body?: unknown; confirm?: unknown },
  env: Env,
  founderEmails: string[] = [],
): PolicyResult {
  if (input.confirm !== true) return deny(400, "Confirm the test send first.");
  if (typeof input.to !== "string" || typeof input.subject !== "string" || typeof input.body !== "string") {
    return deny(400, "A recipient, subject and body are required.");
  }
  const to = normalizeEmail(input.to);
  if (/[\s,;<>"]/.test(to) || !isValidEmailSyntax(to)) return deny(400, "Enter exactly one valid email address.");
  const content = validateEmailDraft({ subject: input.subject, body: input.body });
  if (!content.valid) return deny(400, Object.values(content.errors)[0] ?? "Invalid email.");

  const smtp = readSmtpConfig(env);
  if (!smtp) return deny(503, "SMTP not configured.");

  const allowlist = parseAllowlist(env.TEST_EMAIL_ALLOWLIST);
  if (allowlist.length === 0) return deny(403, "Test sending is off: no test address is configured in TEST_EMAIL_ALLOWLIST.");
  if (founderEmails.map(normalizeEmail).includes(to)) return deny(403, "This address belongs to a founder in the dataset. Founders are never emailed.");
  if (!allowlist.includes(to)) return deny(403, "This address is not allowed. Test emails can only go to addresses in TEST_EMAIL_ALLOWLIST.");

  return { ok: true, to, subject: input.subject, body: input.body, smtp };
}
