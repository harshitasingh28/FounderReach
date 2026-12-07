"use client";

import { useSearchParams } from "next/navigation";
import { FileQuestion, Mail, UserRound } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { EmailEditor } from "@/components/review/email-editor";
import { Skeleton } from "@/components/ui/skeleton";
import { draftStore } from "@/lib/email/drafts";
import { useStoredProfile } from "@/lib/profile/use-stored-profile";
import type { Startup } from "@/lib/types/startup";

/**
 * Decides what the Review page shows:
 *   /review?startup=ID  generate a new email for that startup
 *   /review?draft=ID    open a saved draft
 */
export function ReviewClient({ startups }: { startups: Startup[] }) {
  const params = useSearchParams();
  const startupParam = params.get("startup");
  const draftParam = params.get("draft");
  const { ready: profileReady, profile } = useStoredProfile();
  const { ready: draftsReady, items: drafts } = draftStore.useItems();

  if (!profileReady || !draftsReady) {
    return <div className="space-y-4" aria-busy="true" aria-label="Loading"><Skeleton className="h-12" /><Skeleton className="h-96" /></div>;
  }
  if (!draftParam && !startupParam) {
    return <EmptyState icon={Mail} title="No email selected" description="Open a saved draft, or pick a startup on Discover and choose Generate email. Test sends only go to your own address." actionLabel="Go to drafts" actionHref="/drafts" />;
  }

  const draft = draftParam ? drafts.find((d) => d.id === draftParam) : undefined;
  if (draftParam && !draft) {
    return <EmptyState icon={FileQuestion} title="Draft not found" description="This draft may have been deleted, or it was saved in a different browser." actionLabel="Go to drafts" actionHref="/drafts" />;
  }
  const startup = startups.find((s) => s.id === (draft?.startupId ?? startupParam));
  if (!startup) {
    return <EmptyState icon={FileQuestion} title="Startup not found" description="This startup is not in the verified dataset, so an email cannot be written for it." actionLabel="Discover startups" actionHref="/discover" />;
  }
  if (!profile) {
    return <EmptyState icon={UserRound} title="Add your background first" description="Emails are written from your saved profile, so there is nothing to write from yet." actionLabel="Add your background" actionHref="/onboarding" />;
  }

  return <EmailEditor key={draft?.id ?? `new-${startup.id}`} startup={startup} profile={profile} draft={draft} drafts={drafts} />;
}
