"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Info, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { EntryList } from "@/components/onboarding/entry-list";
import { ResumeUpload } from "@/components/onboarding/resume-upload";
import { TagInput } from "@/components/onboarding/tag-input";
import { emptyProfile, normalizeProfile, profileCompletion, validateProfile, type ProfileErrors, type ProfileField } from "@/lib/profile/profile";
import { deleteProfile, saveProfile } from "@/lib/profile/storage";
import { mergeParsedResume } from "@/lib/resume/merge";
import type { ParsedResume } from "@/lib/resume/parse-resume";
import type { ExtractedSkill } from "@/lib/skills/extract-skills";
import { SUGGESTED_SECTORS, SUGGESTED_STAGES } from "@/lib/types/startup";
import type { CandidateProfile } from "@/lib/types/profile";

const FIELD_LABELS: Record<ProfileField, string> = {
  fullName: "Full name", email: "Email", phone: "Phone", skills: "Skills", education: "Education", projects: "Projects",
  experience: "Experience", preferredRole: "Preferred role", preferredLocation: "Preferred location", careerInterests: "Career interests",
  preferredStages: "Preferred startup stages",
};

/** Used to tell whether the form has unsaved edits. Ignores the save timestamp. */
const snapshot = (p: CandidateProfile) => JSON.stringify({ ...normalizeProfile(p), updatedAt: null });

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">{children}</CardContent>
    </Card>
  );
}

/** The whole "My background" form. `saved` is what is currently stored in the browser (null if nothing yet). */
export function ProfileWorkspace({ saved }: { saved: CandidateProfile | null }) {
  const [draft, setDraft] = useState<CandidateProfile>(saved ?? emptyProfile());
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [evidence, setEvidence] = useState<ExtractedSkill[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [uploadKey, setUploadKey] = useState(0);

  const completion = profileCompletion(draft);
  const dirty = snapshot(draft) !== snapshot(saved ?? emptyProfile());

  function update<K extends ProfileField>(field: K, value: CandidateProfile[K]) {
    setDraft((d) => ({ ...d, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }

  function handleParsed(parsed: ParsedResume) {
    const { profile, filled } = mergeParsedResume(draft, parsed);
    setDraft(profile);
    setEvidence(parsed.skills);
    if (parsed.found.length === 0) toast.warning("We read the PDF but found no details we recognise. Please fill in the profile by hand.");
    else if (filled.length === 0) toast.info("Resume read. Everything it contained is already in your profile.");
    else toast.success(`Filled from your resume: ${filled.join(", ")}. Please check it, then save.`);
  }

  function handleSave() {
    const clean = normalizeProfile(draft);
    const result = validateProfile(clean);
    setErrors(result.errors);
    if (!result.valid) {
      toast.error("Some fields need attention before saving.");
      return;
    }
    const saveResult = saveProfile(clean);
    if (!saveResult.ok) { toast.error(saveResult.error); return; }
    setDraft(saveResult.profile);
    toast.success("Profile saved in this browser.");
  }

  function handleDelete() {
    setConfirmDelete(false);
    if (!deleteProfile()) { toast.error("Your browser blocked deleting. Check that storage is allowed for this site."); return; }
    setDraft(emptyProfile());
    setErrors({});
    setEvidence([]);
    setUploadKey((k) => k + 1);
    toast.success("Profile deleted from this browser.");
  }

  const errorList = Object.entries(errors).filter(([, message]) => message) as [ProfileField, string][];

  return (
    <div className="flex flex-col gap-6">
      <ResumeUpload key={uploadKey} onParsed={handleParsed} onRemove={() => { setEvidence([]); toast("Resume removed. Details already in your profile were kept."); }} />
      <p className="-mt-3 flex items-start gap-2 text-xs text-muted-foreground">
        <Info className="mt-0.5 size-3.5 shrink-0" />
        Details from a resume only fill empty fields and add new skills. Anything you have typed is never overwritten.
      </p>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-4 pt-5">
          <div className="min-w-48 flex-1">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-medium">Profile completion</span>
              <span className="font-semibold">{completion.percent}%</span>
            </div>
            <Progress value={completion.percent} label="Profile completion" />
            <p className="mt-2 text-xs text-muted-foreground">
              {completion.missing.length === 0 ? "Everything is filled in." : `Still empty: ${completion.missing.join(", ")}.`}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {dirty ? <Badge className="bg-[var(--warning-bg)] text-[var(--warning-fg)]">Unsaved changes</Badge> : saved && <Badge>Saved</Badge>}
            <Button onClick={handleSave}><Save className="size-4" />Save profile</Button>
          </div>
        </CardContent>
      </Card>

      {errorList.length > 0 && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p className="font-medium">Please fix these before saving:</p>
          <ul className="mt-1 list-disc pl-5">{errorList.map(([field, message]) => <li key={field}>{FIELD_LABELS[field]}: {message}</li>)}</ul>
        </div>
      )}

      <Section title="About you" description="We only pre-fill these from your resume when we can read them. Check them carefully.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="fullName" error={errors.fullName}>
            <Input id="fullName" autoComplete="name" value={draft.fullName} aria-invalid={!!errors.fullName} aria-describedby={errors.fullName ? "fullName-error" : undefined} onChange={(e) => update("fullName", e.target.value)} />
          </Field>
          <Field label="Email" htmlFor="email" error={errors.email}>
            <Input id="email" type="email" autoComplete="email" value={draft.email} aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} onChange={(e) => update("email", e.target.value)} />
          </Field>
          <Field label="Phone (optional)" htmlFor="phone" error={errors.phone}>
            <Input id="phone" type="tel" autoComplete="tel" value={draft.phone} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "phone-error" : undefined} onChange={(e) => update("phone", e.target.value)} />
          </Field>
        </div>
        <Field label="Education" htmlFor="education" error={errors.education} hint="One item per line, for example degree, college and years.">
          <Textarea id="education" value={draft.education} onChange={(e) => update("education", e.target.value)} />
        </Field>
      </Section>

      <Section title="Skills" description="Only skills that appear in your resume are added automatically. Add or remove any you like.">
        <TagInput id="skills" values={draft.skills} onChange={(v) => update("skills", v)} placeholder="Add a skill, e.g. TypeScript" hasError={!!errors.skills} />
        {errors.skills && <p id="skills-error" role="alert" className="-mt-2 text-xs font-medium text-red-600">{errors.skills}</p>}
        {evidence.length > 0 && (
          <details className="rounded-lg border border-border bg-background p-3 text-sm">
            <summary className="cursor-pointer font-medium">How were these skills found?</summary>
            <p className="mt-2 text-xs text-muted-foreground">Each skill below was matched to words in your resume. Skills you added by hand are not listed here.</p>
            <ul className="mt-2 grid gap-1 sm:grid-cols-2">
              {evidence.map((s) => (
                <li key={s.name}><strong>{s.name}</strong> <span className="text-muted-foreground">found as “{s.matchedText}”{s.count > 1 ? `, ${s.count} times` : ""}</span></li>
              ))}
            </ul>
          </details>
        )}
      </Section>

      <Section title="Projects" description="Short descriptions work best. Only list things you really built.">
        <EntryList idPrefix="project" singular="project" entries={draft.projects} onChange={(v) => update("projects", v)} error={errors.projects} titlePlaceholder="Project name" descriptionPlaceholder="What you built and the technologies you used" />
      </Section>

      <Section title="Experience" description="Internships, jobs, open-source work or leadership roles.">
        <EntryList idPrefix="experience" singular="experience entry" entries={draft.experience} onChange={(v) => update("experience", v)} error={errors.experience} titlePlaceholder="Role and organisation" descriptionPlaceholder="What you did" />
      </Section>

      <Section title="What you are looking for" description="Used later to rank startups. Nothing here is filled from your resume.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Preferred role" htmlFor="preferredRole" error={errors.preferredRole}>
            <Input id="preferredRole" placeholder="e.g. Software Engineering Intern" value={draft.preferredRole} onChange={(e) => update("preferredRole", e.target.value)} />
          </Field>
          <Field label="Preferred location" htmlFor="preferredLocation" error={errors.preferredLocation}>
            <Input id="preferredLocation" placeholder="e.g. Bengaluru, Remote" value={draft.preferredLocation} onChange={(e) => update("preferredLocation", e.target.value)} />
          </Field>
        </div>
        <Field label="Career interests" htmlFor="careerInterests" error={errors.careerInterests}>
          <TagInput id="careerInterests" values={draft.careerInterests} onChange={(v) => update("careerInterests", v)} placeholder="Add an interest, e.g. AI" suggestions={SUGGESTED_SECTORS} hasError={!!errors.careerInterests} />
        </Field>
        <Field label="Preferred startup stages (optional)" htmlFor="preferredStages" error={errors.preferredStages} hint="Used by the matching engine on the Discover page.">
          <TagInput id="preferredStages" values={draft.preferredStages} onChange={(v) => update("preferredStages", v)} placeholder="Add a stage, e.g. Seed" suggestions={SUGGESTED_STAGES.filter((s) => s !== "Unknown")} hasError={!!errors.preferredStages} />
        </Field>
      </Section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button onClick={handleSave}><Save className="size-4" />Save profile</Button>
        {saved && (
          <Button variant="outline" onClick={() => setConfirmDelete(true)}><Trash2 className="size-4" />Delete profile</Button>
        )}
      </div>

      <ConfirmDialog
        open={confirmDelete} title="Delete your profile?" confirmLabel="Delete profile"
        description="This removes your saved profile from this browser. This cannot be undone. Your resume PDF is not affected because it was never stored."
        onConfirm={handleDelete} onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
