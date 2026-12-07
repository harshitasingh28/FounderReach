import nodemailer from "nodemailer";
import { NextResponse } from "next/server";
import { checkTestSend } from "@/lib/email/test-send-policy";
import { startups } from "@/lib/startups";

/**
 * POST /api/test-send  { to, subject, body, confirm: true }
 * Sends ONE test email to an address the owner listed in TEST_EMAIL_ALLOWLIST. Nothing else can be sent.
 * It only reports success after the SMTP server accepted the message.
 */
export async function POST(request: Request) {
  let input: Record<string, unknown> = {};
  try {
    const parsed: unknown = await request.json();
    if (typeof parsed === "object" && parsed !== null) input = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, message: "The request was not valid JSON." }, { status: 400 });
  }

  const founderEmails = startups.map((s) => s.founderEmail).filter((e): e is string => !!e);
  const result = checkTestSend(input, process.env, founderEmails);
  if (!result.ok) return NextResponse.json({ ok: false, message: result.message }, { status: result.status });

  const { smtp, to, subject, body } = result;
  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host, port: smtp.port, secure: smtp.secure, connectionTimeout: 10_000, greetingTimeout: 10_000,
      ...(smtp.user ? { auth: { user: smtp.user, pass: smtp.pass } } : {}),
    });
    await transporter.sendMail({
      from: smtp.from, to,
      subject: `[FounderReach TEST] ${subject}`,
      text: `${body}\n\n--\nThis is a FounderReach test email sent only to your own address. It was not sent to any founder.`,
    });
    return NextResponse.json({ ok: true, message: `The SMTP server accepted the test email for ${to}. Check your inbox (and spam folder).` });
  } catch {
    // Details are not returned to the browser so SMTP settings are never leaked.
    return NextResponse.json({ ok: false, message: "The SMTP server rejected or could not send the test email. Check the SMTP settings on the server." }, { status: 502 });
  }
}
