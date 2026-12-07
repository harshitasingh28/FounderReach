import { beforeEach, describe, expect, it, vi } from "vitest";

const sendMail = vi.fn();
vi.mock("nodemailer", () => ({ default: { createTransport: vi.fn(() => ({ sendMail })) } }));

import { POST } from "@/app/api/test-send/route";
import { checkTestSend, parseAllowlist, readSmtpConfig } from "./test-send-policy";

const ME = "me@example.com";
const smtpEnv = { SMTP_HOST: "smtp.test.local", SMTP_PORT: "587", SMTP_USER: "user", SMTP_PASS: "secret-password", SMTP_FROM: "noreply@example.com", TEST_EMAIL_ALLOWLIST: ME };
const good = { to: ME, subject: "Hello", body: "Body text", confirm: true };

describe("parseAllowlist / readSmtpConfig", () => {
  it("splits, lowercases and drops invalid entries", () => {
    expect(parseAllowlist("A@x.com, b@y.com; nope  C@z.com")).toEqual(["a@x.com", "b@y.com", "c@z.com"]);
    expect(parseAllowlist(undefined)).toEqual([]);
    expect(parseAllowlist("")).toEqual([]);
  });
  it("needs a host and a from-address", () => {
    expect(readSmtpConfig({})).toBeNull();
    expect(readSmtpConfig({ SMTP_HOST: "h" })).toBeNull();
    expect(readSmtpConfig({ SMTP_HOST: "h", SMTP_FROM: "f@x.com" })).toMatchObject({ port: 587, secure: false });
    expect(readSmtpConfig({ SMTP_HOST: "h", SMTP_FROM: "f@x.com", SMTP_PORT: "465" })?.secure).toBe(true);
  });
});

describe("checkTestSend (the server rules)", () => {
  const check = (input: object, env: Record<string, string | undefined> = smtpEnv, founders: string[] = []) => checkTestSend(input, env, founders);
  const message = (r: ReturnType<typeof check>) => (r.ok ? "" : r.message);

  it("allows an allow-listed address (case-insensitively)", () => {
    expect(check(good).ok).toBe(true);
    expect(check({ ...good, to: "ME@Example.com" }).ok).toBe(true);
  });
  it("requires explicit confirmation", () => expect(check({ ...good, confirm: false })).toMatchObject({ ok: false, status: 400 }));
  it("rejects missing or non-text fields", () => {
    expect(check({ to: ME, subject: "s" })).toMatchObject({ ok: false, status: 400 });
    expect(check({ ...good, to: ["a@b.com"] })).toMatchObject({ ok: false, status: 400 });
  });
  it("rejects invalid, empty and multiple recipients", () => {
    for (const to of ["", "not-an-email", "a@b.com,c@d.com", "a@b.com c@d.com", "a@b.com;c@d.com", "Name <a@b.com>"]) {
      expect(check({ ...good, to }), to).toMatchObject({ ok: false, status: 400 });
    }
  });
  it("rejects an empty subject, an empty body and a subject with a line break", () => {
    expect(check({ ...good, subject: "" }).ok).toBe(false);
    expect(check({ ...good, body: " " }).ok).toBe(false);
    expect(check({ ...good, subject: "Hi\nBcc: x@y.com" }).ok).toBe(false);
  });
  it("says 'SMTP not configured.' when email settings are missing", () => {
    expect(check(good, {})).toMatchObject({ ok: false, status: 503, message: "SMTP not configured." });
    expect(check(good, { TEST_EMAIL_ALLOWLIST: ME })).toMatchObject({ status: 503 });
  });
  it("refuses everything when the allowlist is empty", () => {
    expect(check(good, { ...smtpEnv, TEST_EMAIL_ALLOWLIST: "" })).toMatchObject({ ok: false, status: 403 });
  });
  it("refuses addresses that are not allow-listed", () => {
    const r = check({ ...good, to: "founder@somecompany.com" });
    expect(r).toMatchObject({ ok: false, status: 403 });
    expect(message(r)).toContain("not allowed");
  });
  it("refuses a founder's address from the dataset even if it was put on the allowlist", () => {
    const r = check(good, { ...smtpEnv, TEST_EMAIL_ALLOWLIST: `${ME},founder@co.com` }, ["Founder@Co.com"]);
    expect(check({ ...good, to: "founder@co.com" }, { ...smtpEnv, TEST_EMAIL_ALLOWLIST: `${ME},founder@co.com` }, ["Founder@Co.com"])).toMatchObject({ ok: false, status: 403 });
    expect(r.ok).toBe(true); // the owner's own address is still fine
  });
});

describe("POST /api/test-send", () => {
  const call = (payload: unknown, raw?: string) =>
    POST(new Request("http://localhost/api/test-send", { method: "POST", headers: { "Content-Type": "application/json" }, body: raw ?? JSON.stringify(payload) }));
  const setEnv = (env: Record<string, string>) => {
    for (const k of ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "SMTP_FROM", "SMTP_SECURE", "TEST_EMAIL_ALLOWLIST"]) vi.stubEnv(k, env[k] ?? "");
  };
  beforeEach(() => { vi.unstubAllEnvs(); sendMail.mockReset(); sendMail.mockResolvedValue({ messageId: "x" }); });

  it("does not send, and does not pretend to, when SMTP is not configured", async () => {
    setEnv({});
    const res = await call(good);
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ ok: false, message: "SMTP not configured." });
    expect(sendMail).not.toHaveBeenCalled();
  });
  it("never sends to a recipient that is not allow-listed", async () => {
    setEnv(smtpEnv);
    for (const to of ["founder@company.com", "someone@gmail.com"]) {
      const res = await call({ ...good, to });
      expect(res.status).toBe(403);
      expect((await res.json()).ok).toBe(false);
    }
    expect(sendMail).not.toHaveBeenCalled();
  });
  it("never sends to several recipients at once", async () => {
    setEnv(smtpEnv);
    expect((await call({ ...good, to: `${ME},founder@company.com` })).status).toBe(400);
    expect(sendMail).not.toHaveBeenCalled();
  });
  it("sends exactly one email to the allow-listed address, clearly marked as a test", async () => {
    setEnv(smtpEnv);
    const res = await call(good);
    expect(res.status).toBe(200);
    expect((await res.json()).ok).toBe(true);
    expect(sendMail).toHaveBeenCalledTimes(1);
    const mail = sendMail.mock.calls[0][0];
    expect(mail.to).toBe(ME);
    expect(mail.cc).toBeUndefined();
    expect(mail.bcc).toBeUndefined();
    expect(mail.subject).toBe("[FounderReach TEST] Hello");
    expect(mail.text).toContain("not sent to any founder");
  });
  it("reports failure (and no secrets) when the SMTP server fails", async () => {
    setEnv(smtpEnv);
    sendMail.mockRejectedValue(new Error("auth failed for user:secret-password"));
    const res = await call(good);
    const text = JSON.stringify(await res.json());
    expect(res.status).toBe(502);
    expect(text).toContain('"ok":false');
    expect(text).not.toContain("secret-password");
  });
  it("rejects a request that is not valid JSON and one without confirmation", async () => {
    setEnv(smtpEnv);
    expect((await call(null, "{oops")).status).toBe(400);
    expect((await call({ ...good, confirm: undefined })).status).toBe(400);
    expect(sendMail).not.toHaveBeenCalled();
  });
});
