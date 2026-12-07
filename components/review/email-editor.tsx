"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CheckCircle2, Copy, FileText, Loader2, RefreshCw, Save, Send, ShieldCheck } from "lucide-react";
import { WebsiteLink, isVerified, scoreTone } from "@/components/discover/startup-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { countWords, generateEmail } from "@/lib/email/generate";
import { newDraft, unresolvedPlaceholders, validateEmailDraft, type DraftErrors } from "@/lib/email/drafts";
import { browserStores, markReviewed, recordTestSent, saveDraft } from "@/lib/email/workflow";
import { matchStartup } from "@/lib/matching/match";
import type { EmailDraft, EmailStyle } from "@/lib/types/email";
import type { CandidateProfile } from "@/lib/types/profile";
import type { Startup } from "@/lib/types/startup";
import { cn } from "@/lib/utils";

const STYLES: { value: EmailStyle; label: string }[] = [
  { value: "professional", label: "Professional" },
  { value: "friendly", label: "Friendly" },
];

/**
 * Generate, edit, save, copy, review and test-send ONE email. Created fresh (key) for each draft or startup,
 * so the starting values below are only read once.
 */
export function EmailEditor({ startup, profile, draft, drafts }: { startup: Startup; profile: CandidateProfile; draft?: EmailDraft; drafts: EmailDraft[] }) {
  const [style, setStyle] = useState<EmailStyle>(draft?.style ?? "professional");
  const [variant, setVariant] = useState(draft?.variant ?? 0);
  const [draftId, setDraftId] = useState<string | null>(draft?.id ?? null);
  const [subject, setSubject] = useState(() => draft?.subject ?? generateEmail(profile, startup, "professional", 0).subject);
  const [body, setBody] = useState(() => draft?.body ?? generateEmail(profile, startup, "professional", 0).body);
  const [personalization, setPersonalization] = useState(() => draft?.personalization ?? generateEmail(profile, startup, "professional", 0).personalization);
  const [omitted, setOmitted] = useState<string[]>(() => (draft ? [] : generateEmail(profile, startup, "professional", 0).omitted));
  // What the generator itself would write for the current style/variant: anything different means the user edited it.
  const [baseline, setBaseline] = useState(() => {
    const g = generateEmail(profile, startup, draft?.style ?? "professional", draft?.variant ?? 0);
    return { subject: g.subject, body: g.body };
  });
  const [errors, setErrors] = useState<DraftErrors>({});
  const [pending, setPending] = useState<null | { style: EmailStyle; variant: number }>(null);
  const [testTo, setTestTo] = useState(profile.email);
  const [confirmTest, setConfirmTest] = useState(false);
  const [sending, setSending] = useState(false);
  const [testResult, setTestResult] = useState<null | { ok: boolean; message: string }>(null);

  const saved = draftId ? drafts.find((d) => d.id === draftId) : undefined;
  const dirty = !saved || saved.subject !== subject || saved.body !== body;
  const edited = subject !== baseline.subject || body !== baseline.body;
  const words = countWords(body);
  const match = matchStartup(profile, startup);
  const placeholders = unresolvedPlaceholders(`${subject}\n${body}`);

  function applyGeneration(nextStyle: EmailStyle, nextVariant: number) {
    const g = generateEmail(profile, startup, nextStyle, nextVariant);
    setStyle(nextStyle); setVariant(nextVariant);
    setSubject(g.subject); setBody(g.body); setPersonalization(g.personalization); setOmitted(g.omitted);
    setBaseline({ subject: g.subject, body: g.body });
    setErrors({}); setTestResult(null);
  }
  /** Regenerate or change style. Asks first if that would throw away the user's edits. */
  function requestGeneration(nextStyle: EmailStyle, nextVariant: number) {
    if (edited) setPending({ style: nextStyle, variant: nextVariant });
    else applyGeneration(nextStyle, nextVariant);
  }

  function validate(): boolean {
    const result = validateEmailDraft({ subject, body });
    setErrors(result.errors);
    if (!result.valid) toast.error("Fix the highlighted fields first.");
    return result.valid;
  }

  function handleSave() {
    if (!validate()) return;
    const base = saved ?? newDraft(startup, { subject, body, personalization, omitted, wordCount: words }, style, variant);
    const result = saveDraft(browserStores, { ...base, style, variant, subject, body, personalization });
    if (!result.ok) { toast.error(result.error); return; }
    if (!draftId) {
      setDraftId(base.id);
      window.history.replaceState(null, "", `/review?draft=${base.id}`); // so a reload opens this draft
    }
    toast.success(saved ? "Draft updated." : "Draft saved in this browser.");
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
      toast.success("Copied. Paste it into your own email app.");
    } catch {
      toast.error("Could not copy automatically. Select the text and copy it by hand.");
    }
  }

  function handleReviewed() {
    if (!saved || dirty) { toast.error("Save your changes first, then mark the draft as reviewed."); return; }
    const result = markReviewed(browserStores, saved.id);
    if (!result.ok) toast.error(result.error);
    else toast.success("Marked as reviewed. Nothing was sent.");
  }

  function askTestSend() {
    if (!validate()) return;
    setConfirmTest(true);
  }

  async function sendTest() {
    setConfirmTest(false);
    setSending(true);
    setTestResult(null);
    try {
      const response = await fetch("/api/test-send", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: testTo, subject, body, confirm: true }),
      });
      const data: { ok?: boolean; message?: string } = await response.json().catch(() => ({}));
      const ok = response.ok && data.ok === true;
      setTestResult({ ok, message: data.message ?? (ok ? "Accepted." : "The test email was not sent.") });
      if (ok && draftId) recordTestSent(browserStores, draftId);
    } catch {
      setTestResult({ ok: false, message: "Could not reach the server. The test email was not sent." });
    } finally {
      setSending(false);
    }
  }

  const verified = isVerified(startup.lastVerifiedAt);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      {/* ---------- left: the email ---------- */}
      <div className="flex flex-col gap-4">
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Badge><FileText className="size-3" />Template-generated, not AI-generated</Badge>
              {saved?.reviewed && !dirty && <Badge className="bg-green-100 text-green-800"><CheckCircle2 className="size-3" />Reviewed</Badge>}
              {dirty && <Badge className="bg-[var(--warning-bg)] text-[var(--warning-fg)]">{saved ? "Unsaved changes" : "Not saved yet"}</Badge>}
            </div>
            <CardDescription>Written from fixed templates using only your profile and the verified record for {startup.companyName}. Edit anything before you use it.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Email style">
              {STYLES.map((s) => (
                <Button key={s.value} type="button" size="sm" variant={style === s.value ? "default" : "outline"} aria-pressed={style === s.value}
                  onClick={() => style !== s.value && requestGeneration(s.value, 0)}>{s.label}</Button>
              ))}
              <Button type="button" size="sm" variant="ghost" onClick={() => requestGeneration(style, variant + 1)}><RefreshCw className="size-4" />Regenerate</Button>
            </div>

            <Field label="Subject" htmlFor="subject" error={errors.subject}>
              <Input id="subject" value={subject} aria-invalid={!!errors.subject} aria-describedby={errors.subject ? "subject-error" : undefined}
                onChange={(e) => { setSubject(e.target.value); setErrors((x) => ({ ...x, subject: undefined })); }} />
            </Field>
            <Field label="Email" htmlFor="body" error={errors.body} hint={`${words} words. Around 100 to 150 reads best.`}>
              <Textarea id="body" rows={16} value={body} aria-invalid={!!errors.body} aria-describedby={errors.body ? "body-error" : undefined}
                onChange={(e) => { setBody(e.target.value); setErrors((x) => ({ ...x, body: undefined })); }} />
            </Field>

            {placeholders.length > 0 && (
              <p role="status" className="rounded-lg bg-[var(--warning-bg)] p-3 text-sm text-[var(--warning-fg)]">
                Replace {placeholders.join(", ")} before you use this email.
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <Button onClick={handleSave}><Save className="size-4" />{saved ? "Save changes" : "Save draft"}</Button>
              <Button variant="outline" onClick={handleCopy}><Copy className="size-4" />Copy email</Button>
              <Button variant="outline" onClick={handleReviewed}><CheckCircle2 className="size-4" />Mark as reviewed</Button>
              <Button variant="ghost" asChild><Link href="/drafts">All drafts</Link></Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ---------- right: facts, explanation, safe test send ---------- */}
      <div className="flex flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle>{startup.companyName}</CardTitle>
            <CardDescription>{startup.sector} · Stage: {startup.startupStage}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            <p>{startup.description}</p>
            <p><span className="text-muted-foreground">Location:</span> {startup.headquarters}</p>
            <p><span className="text-muted-foreground">Website:</span> <WebsiteLink url={startup.website} verified={verified} /></p>
            <p><span className="text-muted-foreground">Founder:</span> {startup.founderName}, {startup.founderRole}</p>
            <p className={cn("w-fit rounded-md px-2 py-1 text-xs font-medium", scoreTone(match.score))}>{match.score}% match with your profile</p>
            <details className="text-xs">
              <summary className="cursor-pointer font-medium">Sources</summary>
              <ul className="mt-1 space-y-1">{startup.sourceUrls.map((u) => <li key={u} className="break-all"><a href={u} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{u}</a></li>)}</ul>
            </details>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Why this email is personalized</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <ul className="list-disc space-y-1 pl-5">{personalization.map((p) => <li key={p}>{p}</li>)}</ul>
            {omitted.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground">Left out on purpose</p>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-muted-foreground">{omitted.map((o) => <li key={o}>{o}</li>)}</ul>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><ShieldCheck className="size-4 text-primary" />Safe test send</CardTitle>
            <CardDescription>Demo mode: FounderReach never emails founders. A test can go only to your own address, and only if the server owner has allowed it.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Field label="Send the test to" htmlFor="testTo"><Input id="testTo" type="email" value={testTo} onChange={(e) => setTestTo(e.target.value)} /></Field>
            <Button variant="outline" onClick={askTestSend} disabled={sending}>
              {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}Send test to myself
            </Button>
            {testResult && (
              <p role={testResult.ok ? "status" : "alert"} className={cn("rounded-lg p-3 text-sm", testResult.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800")}>{testResult.message}</p>
            )}
            <p className="text-xs text-muted-foreground">Preview and copy always work, even without email settings.</p>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={pending !== null} danger title="Replace your edits?" confirmLabel="Replace with a new version"
        description="You have changed this email. Generating a new version will replace your edits. Saved drafts are not affected until you save again."
        onConfirm={() => { if (pending) applyGeneration(pending.style, pending.variant); setPending(null); }} onCancel={() => setPending(null)}
      />
      <ConfirmDialog
        open={confirmTest} danger={false} title="Send a test email to yourself?" confirmLabel="Send test email"
        description={`This sends ONE test email to ${testTo || "(no address)"} only. It is not sent to ${startup.founderName} or anyone at ${startup.companyName}.`}
        onConfirm={sendTest} onCancel={() => setConfirmTest(false)}
      />
    </div>
  );
}
